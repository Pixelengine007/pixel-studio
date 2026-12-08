# Hearsay: every sound made by the game's own synth (rendered offline in the browser), measured twice: as headphones play it
# and as a small phone speaker does (nothing below about 400 Hz, little above 10 kHz). Levels are A-weighted, over the
# loudest 125 ms, in dB below full scale, so the numbers follow how loud a sound feels at its loudest, roughly. Also a whole run's sound, checked for clipping.
# usage: [HS_POLICY=naive] [HS_NAMES=a,b,c] hs_sound.py [game] [run-seconds]   (game folder default hearsay; run-seconds 0 skips the whole run)
import sys, base64, io, wave
import numpy as np
from scipy import signal
sys.path.insert(0, '/home/claude/pixel-studio/tools')
from playwright.sync_api import sync_playwright
from browser import launch, open_game, serve_repo
GAME = sys.argv[1] if len(sys.argv) > 1 else 'hearsay'
RUN = float(sys.argv[2]) if len(sys.argv) > 2 else 150
RATE = 44100
import os
POLICY = os.environ.get('HS_POLICY', 'intended')
HP = signal.butter(4, 400, 'highpass', fs=RATE, output='sos')
LP = signal.butter(2, 10000, 'lowpass', fs=RATE, output='sos')

def a_weight(x):
    # A-weighting applied in the frequency domain
    f = np.fft.rfftfreq(len(x), 1 / RATE); f2 = f * f
    ra = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * np.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2) + 1e-30)
    return np.fft.irfft(np.fft.rfft(x) * ra * 10 ** (2.0 / 20), len(x))

def level(x):
    # how loud it feels at its loudest: A-weighted level over the loudest 125 ms (a sound level meter's "fast" maximum)
    if not np.any(x): return -120.0
    y = a_weight(x) ** 2; n = int(0.125 * RATE)
    m = np.convolve(y, np.ones(n) / n, mode='valid') if len(y) > n else np.array([np.mean(y)])
    return 10 * np.log10(np.max(m) + 1e-20)

def phone(x): return signal.sosfilt(LP, signal.sosfilt(HP, x))

def decode(b64):
    w = wave.open(io.BytesIO(base64.b64decode(b64)))
    return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768

def describe(name, x):
    pk = 20 * np.log10(np.max(np.abs(x)) + 1e-12)
    full, ph = level(x), level(phone(x))
    act = np.nonzero(np.abs(x) > np.max(np.abs(x)) * 0.05)[0]; dur = (act[-1] - act[0]) / RATE if len(act) else 0
    sp = np.abs(np.fft.rfft(x)) ** 2; f = np.fft.rfftfreq(len(x), 1 / RATE); cen = float(np.sum(f * sp) / (np.sum(sp) + 1e-20))
    low = float(np.sum(sp[f < 400]) / (np.sum(sp) + 1e-20))
    return f"{name:9s} peak {pk:6.1f} dB | heard: headphones {full:6.1f} dBA, phone speaker {ph:6.1f} dBA (lost {full - ph:4.1f} dB) | {low * 100:3.0f}% of energy below 400 Hz | centre {cen:5.0f} Hz | {dur:4.2f} s"

with serve_repo() as base, sync_playwright() as p:
    b = launch(p); errors = []
    page = open_game(b, base, GAME, 'clip', 3, errors, '')
    names = page.evaluate("() => { const S = window.__studio; const seen = []; const f = S.sfx; return ['tap','go','door','refuse','quarrel','bell','dusk','knock','taken','won','lost']; }")
    if os.environ.get('HS_NAMES'): names = os.environ['HS_NAMES'].split(',')      # another game's sounds, e.g. HS_NAMES=ding,out,step
    for n in names:
        b64 = page.evaluate("async (n) => { const S = window.__studio; S.soundLog.length = 0; S.soundLog.push({ name: n, t: 0.05, pitch: 1 }); return await S.renderAudio(2.2, 0); }", n)
        print(describe(n, decode(b64)))
    if RUN > 0:
        # a whole week with the intended player; its sound log rendered in pieces and joined
        page.evaluate("""([secs, POL]) => { const S = window.__studio; S.soundLog.length = 0; const f = S.api.policies[POL]; let i = 0;
            while (S.api.status().state === 'playing' && i < secs * 60) { S.setInput(f(S.api.observe(), i)); S.step(1); i++; } }""", [RUN, POLICY])
        log = page.evaluate("() => window.__studio.soundLog.map((e) => [e.name, Math.round(e.t * 100) / 100])")
        parts = []
        for s0 in range(0, int(RUN) + 1, 30):
            parts.append(decode(page.evaluate("async ([a, n]) => await window.__studio.renderAudio(n, a)", [s0, 30])))
        mix = np.concatenate(parts)
        counts = {}
        for n_, t_ in log: counts[n_] = counts.get(n_, 0) + 1
        print(f"whole run: {len(log)} sounds {counts} | mix peak {20 * np.log10(np.max(np.abs(mix)) + 1e-12):.1f} dB | samples over full scale: {int(np.sum(np.abs(mix) >= 0.999))}")
        tp = int(np.argmax(np.abs(mix))) / RATE
        print(f"  loudest moment at {tp:.2f} s, sounds around it: {[(n_, t_) for n_, t_ in log if tp - 1.7 <= t_ <= tp + 0.05]}")
        gaps = np.diff([t_ for _, t_ in log]) if len(log) > 1 else []
        if len(gaps): print(f"longest silence between sounds: {max(gaps):.1f} s")
    print('errors', errors[:2])
    b.close()
