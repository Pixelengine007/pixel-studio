#!/usr/bin/env python3
"""Near-duplicate check for the idea loop (ideas/ in this repo).

A pitch is embedded as "one line + you do + you decide" with the sentence-transformers model
all-MiniLM-L6-v2 (mean pooling, L2-normalised, as sentence-transformers does for this model) and
compared by cosine similarity. A pitch scoring above the cut-off against an avoid-list item, or
against another pitch of the same cycle, is a near-duplicate. The cut-off is `dupe_cut` in
ideas/check-settings.json (set in setup by reading pairs near it by hand; see ideas/calibration.md).

The model is the fp32 ONNX export of all-MiniLM-L6-v2 (Xenova/all-MiniLM-L6-v2, the same weights).
huggingface.co is not reachable from the cloud workspace, so the files come from the npm package
@maycombhq/embed-model, which repackages them; the ONNX file is only used if its sha256 equals the
official file's (checked against the Hugging Face page on 13 Dec 2026). Files are cached outside the
repo in ~/.cache/pixel-studio/minilm/ (90 MB; never commit them).

Usage:
  dupes.py check PITCHES.jsonl          near-duplicates of each pitch: against the avoid list and against
                                        the other pitches in the file. Prints a table, writes nothing.
                                        --json prints one JSON line per pitch instead.
  dupes.py similar TEXT [-k 30]         the k avoid-list items most similar to TEXT (the avoid sample
                                        for the generation prompt)
  dupes.py pairs [-n 20] [--around X] [--only r,w,p-]
                                        pairs inside the avoid list nearest the cut-off (or X), to read by
                                        hand when the cut-off is set; --only keeps ids with those prefixes
  dupes.py selftest                     embeds the model card's example sentences and compares with the
                                        values printed on the card
A pitch line needs at least one of: one_line, you_do, you_decide (also accepted: one line, you do, ...).
"""
import argparse
import hashlib
import io
import json
import os
import sys
import tarfile
import tempfile
import urllib.request
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[2]
AVOID = REPO / "ideas" / "avoid-list.jsonl"
SETTINGS = REPO / "ideas" / "check-settings.json"
CACHE = Path(os.environ.get("MINILM_DIR", Path.home() / ".cache" / "pixel-studio" / "minilm"))
NPM_TARBALL = "https://registry.npmjs.org/@maycombhq/embed-model/-/embed-model-2.0.0-beta.1.tgz"
# sha256 of Xenova/all-MiniLM-L6-v2 onnx/model.onnx (Hugging Face file page, checked 13 Dec 2026)
MODEL_SHA = "759c3cd2b7fe7e93933ad23c4c9181b7396442a2ed746ec7c1d46192c469c46e"
TOKENIZER_SHA = "da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0"
MAX_TOKENS = 256


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_model():
    model, tok = CACHE / "model.onnx", CACHE / "tokenizer.json"
    if model.exists() and tok.exists() and sha256(model) == MODEL_SHA and sha256(tok) == TOKENIZER_SHA:
        return model, tok
    CACHE.mkdir(parents=True, exist_ok=True)
    print("fetching all-MiniLM-L6-v2 (90 MB) from the npm registry ...", file=sys.stderr)
    data = urllib.request.urlopen(NPM_TARBALL, timeout=600).read()
    with tempfile.TemporaryDirectory() as tmp:  # an empty folder of its own: the tarball is untrusted
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tf:
            for name in ("package/model.onnx", "package/tokenizer.json"):
                member = tf.getmember(name)
                if not member.isfile():
                    sys.exit(f"{name} in the package is not a plain file")
                with tf.extractfile(member) as src, open(Path(tmp) / Path(name).name, "wb") as dst:
                    dst.write(src.read())
        for fname, want in (("model.onnx", MODEL_SHA), ("tokenizer.json", TOKENIZER_SHA)):
            got = sha256(Path(tmp) / fname)
            if got != want:
                sys.exit(f"{fname}: sha256 {got} is not the pinned {want}; refusing to use it")
            os.replace(Path(tmp) / fname, CACHE / fname)
    return model, tok


class Embedder:
    def __init__(self):
        import onnxruntime as ort
        from tokenizers import Tokenizer
        model, tok = ensure_model()
        so = ort.SessionOptions()
        so.log_severity_level = 3
        self.sess = ort.InferenceSession(str(model), so, providers=["CPUExecutionProvider"])
        self.inputs = {i.name for i in self.sess.get_inputs()}
        self.tok = Tokenizer.from_file(str(tok))
        self.tok.enable_truncation(MAX_TOKENS)
        self.tok.no_padding()
        cache_file = CACHE / "embeddings.json"
        self.cache_file = cache_file
        try:
            self.cache = json.loads(cache_file.read_text())
        except Exception:
            self.cache = {}
        self.dirty = False

    def _run(self, texts):
        encs = self.tok.encode_batch(texts)
        n = max(len(e.ids) for e in encs)
        ids = np.zeros((len(encs), n), dtype=np.int64)
        mask = np.zeros_like(ids)
        for i, e in enumerate(encs):
            ids[i, : len(e.ids)] = e.ids
            mask[i, : len(e.ids)] = 1
        feed = {"input_ids": ids, "attention_mask": mask}
        if "token_type_ids" in self.inputs:
            feed["token_type_ids"] = np.zeros_like(ids)
        hidden = self.sess.run(None, feed)[0]  # last_hidden_state: batch x tokens x 384
        m = mask[:, :, None].astype(np.float32)
        pooled = (hidden * m).sum(1) / np.clip(m.sum(1), 1e-9, None)
        return pooled / np.clip(np.linalg.norm(pooled, axis=1, keepdims=True), 1e-12, None)

    def embed(self, texts):
        keys = [hashlib.sha1(t.encode("utf-8")).hexdigest() for t in texts]
        todo = sorted({(k, t) for k, t in zip(keys, texts) if k not in self.cache}, key=lambda kt: len(kt[1]))
        for i in range(0, len(todo), 64):
            batch = todo[i : i + 64]
            vecs = self._run([t for _, t in batch])
            for (k, _), v in zip(batch, vecs):
                self.cache[k] = [round(float(x), 7) for x in v]
            self.dirty = True
        if self.dirty:
            self.cache_file.write_text(json.dumps(self.cache))
            self.dirty = False
        out = np.array([self.cache[k] for k in keys], dtype=np.float32)
        return out / np.clip(np.linalg.norm(out, axis=1, keepdims=True), 1e-12, None)


def field(d, *names):
    for n in names:
        if d.get(n):
            return str(d[n]).strip()
    return ""


def pitch_text(d):
    """one line + you do + you decide, the text the plan says to embed."""
    parts = [field(d, "one_line", "one line", "One line"), field(d, "you_do", "you do", "You do"),
             field(d, "you_decide", "you decide", "You decide")]
    text = " ".join(p.rstrip(".") + "." for p in parts if p)
    if not text:
        raise ValueError(f"pitch has no one line / you do / you decide: {d}")
    return text


def load_jsonl(path):
    with open(path, encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def settings():
    try:
        return json.loads(SETTINGS.read_text())
    except FileNotFoundError:
        return {}


def cut_value(args):
    return args.cut if args.cut is not None else settings().get("dupe_cut", 0.8)


def norm_name(name):
    import re
    return re.sub(r"[^a-z0-9]+", "", re.sub(r"\(.*?\)", "", (name or "").lower()))


def compared(avoid):
    """Items compared by meaning. Items kept by name only (no description in the notes) are checked by name."""
    return [a for a in avoid if a.get("status") != "duplicate" and not a.get("name_only")]


def cmd_check(args):
    cut = cut_value(args)
    pitches = load_jsonl(args.pitches)
    all_avoid = load_jsonl(AVOID)
    names = {norm_name(a["name"]): a["id"] for a in all_avoid}
    avoid = compared(all_avoid)
    emb = Embedder()
    P = emb.embed([pitch_text(p) for p in pitches])
    A = emb.embed([pitch_text(a) for a in avoid])
    sa = P @ A.T
    sp = P @ P.T
    np.fill_diagonal(sp, -1)
    for i, p in enumerate(pitches):
        j = int(sa[i].argmax())
        k = int(sp[i].argmax()) if len(pitches) > 1 else -1
        res = {
            "id": p.get("id"), "name": p.get("name") or p.get("Name"),
            "avoid_max": round(float(sa[i, j]), 3), "avoid_nearest": avoid[j].get("id"), "avoid_name": avoid[j].get("name"),
            "cycle_max": round(float(sp[i, k]), 3) if k >= 0 else None,
            "cycle_nearest": (pitches[k].get("id") or pitches[k].get("name")) if k >= 0 else None,
        }
        res["same_name"] = names.get(norm_name(res["name"]))
        res["near_duplicate"] = res["avoid_max"] > cut or (res["cycle_max"] or -1) > cut
        if args.json:
            print(json.dumps(res, ensure_ascii=False))
        else:
            flag = "DUPE" if res["near_duplicate"] else ("NAME" if res["same_name"] else "ok  ")
            print(f"{flag} {res['name']!s:24.24} avoid {res['avoid_max']:.3f} {res['avoid_name']!s:22.22} cycle {res['cycle_max']}")
    print(f"# cut-off {cut}", file=sys.stderr)


def cmd_similar(args):
    avoid = compared(load_jsonl(AVOID))
    emb = Embedder()
    q = emb.embed([args.text])[0]
    A = emb.embed([pitch_text(a) for a in avoid])
    s = A @ q
    for j in np.argsort(-s)[: args.k]:
        a = avoid[j]
        print(json.dumps({"id": a["id"], "name": a["name"], "one_line": a["one_line"], "sim": round(float(s[j]), 3)}, ensure_ascii=False))


def cmd_pairs(args):
    avoid = compared(load_jsonl(AVOID))
    if args.only:
        pre = tuple(args.only.split(","))
        avoid = [a for a in avoid if a["id"].startswith(pre)]
    emb = Embedder()
    A = emb.embed([pitch_text(a) for a in avoid])
    S = A @ A.T
    iu = np.triu_indices(len(avoid), 1)
    vals = S[iu]
    around = args.around if args.around is not None else cut_value(args)
    order = np.argsort(np.abs(vals - around))[: args.n]
    order = sorted(order, key=lambda o: -vals[o])
    for o in order:
        i, j = iu[0][o], iu[1][o]
        print(json.dumps({"sim": round(float(vals[o]), 3),
                          "a": f"{avoid[i]['id']} {avoid[i]['name']} | {avoid[i]['one_line']}",
                          "b": f"{avoid[j]['id']} {avoid[j]['name']} | {avoid[j]['one_line']}"}, ensure_ascii=False))
    hist = np.histogram(vals, bins=[-1, 0.5, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9, 1.01])
    print("# pairs per band: " + ", ".join(f"{hist[1][b]:.2f}-{hist[1][b+1]:.2f}: {hist[0][b]}" for b in range(len(hist[0]))), file=sys.stderr)


def cmd_selftest(args):
    """The first six values of "This is an example sentence" equal sentence-transformers' own output for
    all-MiniLM-L6-v2 (6.76568896e-02, 6.34959713e-02, 4.87131476e-02, 7.93049634e-02, 3.74480598e-02,
    2.65277782e-03). The package's MODEL-CARD.md prints other values: those come from Transformers.js,
    which loads the int8-quantised model by default, not this fp32 file."""
    emb = Embedder()
    v = emb._run(["This is an example sentence"])
    ref = [6.76568896e-02, 6.34959713e-02, 4.87131476e-02, 7.93049634e-02, 3.74480598e-02, 2.65277782e-03]
    err = float(np.abs(v[0, :6] - np.array(ref)).max())
    print(f"first values {np.round(v[0, :6], 8)}; max difference from sentence-transformers' output {err:.2e}")
    if err > 1e-5:
        sys.exit("selftest FAILED")
    print("selftest ok")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--cut", type=float, default=None, help="override the cut-off in ideas/check-settings.json")
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("check"); c.add_argument("pitches"); c.add_argument("--json", action="store_true")
    s = sub.add_parser("similar"); s.add_argument("text"); s.add_argument("-k", type=int, default=30)
    p = sub.add_parser("pairs"); p.add_argument("-n", type=int, default=20); p.add_argument("--around", type=float, default=None)
    p.add_argument("--only", default=None, help="only avoid-list ids starting with these prefixes, e.g. r,w,p-")
    sub.add_parser("selftest")
    args = ap.parse_args()
    {"check": cmd_check, "similar": cmd_similar, "pairs": cmd_pairs, "selftest": cmd_selftest}[args.cmd](args)


if __name__ == "__main__":
    main()
