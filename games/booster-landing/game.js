// BOOSTER LANDING (arcade #100): bring a falling rocket booster down upright on a drone ship at sea.
// Hold to fire the engine (it costs fuel), let go to fall. Touch down slowly, on the deck, while the deck is level.
(function () {
  'use strict';
  const BX = 180, DECK = 548, GRAV = 62, THRUST = 150;
  const RD = [   // the ship comes in, holds under the pad for 'hold' seconds, sails off, and comes back from the other side
    { goal: 1, time: 22, hold: 3.6, away: 0.6, amp: 150, roll: 0.05, deck: 92, fuel: 6.5 }, { goal: 2, time: 30, hold: 3.2, away: 0.8, amp: 150, roll: 0.07, deck: 88, fuel: 6.0 },
    { goal: 2, time: 30, hold: 2.9, away: 0.9, amp: 150, roll: 0.09, deck: 84, fuel: 5.6 }, { goal: 2, time: 30, hold: 2.6, away: 1.0, amp: 150, roll: 0.11, deck: 80, fuel: 5.3 },
    { goal: 2, time: 30, hold: 2.4, away: 1.1, amp: 150, roll: 0.12, deck: 76, fuel: 5.0 },
  ];
  function shipAt(d, tau) { const P = 2.8 + d.hold + d.away, n = Math.floor(tau / P), t = tau - n * P, side = n % 2 ? 1 : -1; if (t < 1.4) return BX + side * d.amp * (1 - t / 1.4) * (1 - t / 1.4); if (t < 1.4 + d.hold) return BX; if (t < 2.8 + d.hold) { const k = (t - 1.4 - d.hold) / 1.4; return BX - side * d.amp * k * k; } return BX - side * d.amp; }
  Arcade.run({
    slug: 'booster-landing', title: 'BOOSTER LANDING', sub: 'HOLD TO FIRE THE ENGINE, LET GO TO FALL. LAND SLOWLY ON THE SHIP WHILE THE DECK IS LEVEL.', lives: 5,
    hint: { type: 'hold', x: 180, y: 380 },
    setup(G) { return {}; },
    round(G, w, r) { const d = RD[r - 1]; w.d = d; G.goal = d.goal; G.limit = d.time; w.ph = 0; this.reset(G, w); },
    reset(G, w) { w.b = { y: 150, vy: 55, fuel: w.d.fuel, burn: false, state: 'fly', t: 0 }; },
    bg(G, w, b, P) {
      P.sky(b, 40, 470, ['#2a2a6a', '#3e3a80', '#5a4a94', '#7a5aa0', '#a86aa0', '#d8809a', '#f0a090', '#f8c08a']);
      b.disc(290, 400, 26, '#ffe0a0', 5, 0, 1); P.cloud(b, 80, 160, 60, '#f0c8e0'); P.cloud(b, 270, 250, 80, '#f8d8e8');
      P.water(b, 470, 640, '#2a5a9a', 0, 3); b.rect(0, 470, 360, 2, '#ffd0a0', 4, 0, 1);
    },
    update(G, w, dt) {
      const d = w.d, I = G.in, k = w.b; w.ph += dt;
      w.sx = shipAt(d, w.ph); w.roll = Math.sin(w.ph * 2.1 + 1) * d.roll;
      if (k.state !== 'fly') { k.t += dt; if (k.t > 1.2) this.reset(G, w); return; }
      k.burn = I.down && k.fuel > 0; if (k.burn) { k.fuel -= dt; if (G.rand() < 0.5) G.sfx('whoosh', 0.6); }
      k.vy += (GRAV - (k.burn ? THRUST : 0)) * dt; k.y += k.vy * dt; if (k.y < 60) { k.y = 60; k.vy = Math.max(0, k.vy); }
      if (k.burn && G.rand() < 0.8) G.parts.push({ x: BX + G.rnd(-4, 4), y: k.y + 46, vx: G.rnd(-30, 30), vy: G.rnd(40, 90), c: G.pick(['#f4f0e8', '#d8d0e0', '#ffd060']), life: 0.6, s: 2, g: -40 });
      const deckY = DECK + (BX - w.sx) * Math.tan(w.roll);
      if (k.y + 44 >= deckY - 2) {
        const on = Math.abs(BX - w.sx) < d.deck / 2 - 2;
        if (on && k.vy < 60 && Math.abs(w.roll) < 0.1) { k.state = 'landed'; k.t = 0; k.y = deckY - 44; G.add(Math.round(30 + k.fuel * 10) * G.round, BX, k.y - 20); G.gain(1); G.callout(k.vy < 22 ? 'PERFECT LANDING!' : 'LANDED!', '#7cf08a'); G.sfx('great'); }
        else if (on || k.y + 44 > 520) { k.state = 'crash'; k.t = 0; G.burst(BX, k.y + 30, 30, ['#ff8a2a', '#ffd84a', '#4a4a5a'], 160); G.sfx(on ? 'crash' : 'splash'); G.hurt(on ? (k.vy >= 60 ? 'TOO FAST!' : 'TIPPED OVER!') : 'MISSED THE SHIP!'); }
      }
      if (k.y + 44 > 540 && Math.abs(BX - w.sx) >= d.deck / 2 - 6 && k.state === 'fly') { k.state = 'crash'; k.t = 0; G.burst(BX, 540, 24, ['#e8f4ff', '#8ac0f0'], 140); G.sfx('splash'); G.hurt('MISSED THE SHIP!'); }
    },
    draw(G, w, b, P) {
      const d = w.d, k = w.b, sx = w.sx, roll = w.roll || 0;
      // the drone ship: hull and deck tilt with the roll
      const pts = (dx, dy) => [sx + dx * Math.cos(roll) - dy * Math.sin(roll), DECK + dx * Math.sin(roll) + dy * Math.cos(roll)];
      const hw = d.deck / 2 + 10, id = G.id();
      b.poly([pts(-hw, 0), pts(hw, 0), pts(hw - 10, 26), pts(-hw + 10, 26)], '#4a4e60', (px, py) => (py < DECK + 6 ? 4 : 2), id);
      b.poly([pts(-d.deck / 2, -2), pts(d.deck / 2, -2), pts(d.deck / 2, 2), pts(-d.deck / 2, 2)], '#c8c8d0', 4, id);
      const [cx, cy] = pts(0, 0); b.line(cx - 12, cy - 1, cx + 12, cy + 1, '#ffd84a', 4, 2, id); b.line(cx - 12, cy + 1, cx + 12, cy - 1, '#ffd84a', 4, 2, id);
      b.outline(id, false); b.ell(sx, DECK + 30, hw, 4, '#5a8ad0', 5);
      // the booster
      if (k.state !== 'crash') {
        const y = k.y, bid = G.id();
        if (k.burn) { b.ell(BX, y + 54, 5, 10, '#ffd84a', 5, 0, 1); b.ell(BX, y + 50, 3, 6, '#ffffff', 5, 0, 1); b.light(BX, y + 52, 40, 1.3); }
        b.rect(BX - 7, y - 40, 14, 84, '#f4f4f8', (px) => (px < 3 ? 5 : px > 10 ? 3 : 4), bid); b.rect(BX - 7, y - 40, 14, 8, '#2a2a34', 2, bid); b.rect(BX - 7, y + 10, 14, 3, '#2a2a34', 2, bid);
        b.rect(BX - 11, y - 30, 4, 6, '#5a5a6a', 3, bid); b.rect(BX + 7, y - 30, 4, 6, '#5a5a6a', 3, bid); b.rect(BX - 5, y + 44, 10, 4, '#3a3a44', 2, bid);
        const legs = Math.max(0, Math.min(1, (y - 380) / 100)); b.line(BX - 5, y + 30, BX - 5 - legs * 10, y + 46, '#2a2a34', 2, 2, bid); b.line(BX + 5, y + 30, BX + 5 + legs * 10, y + 46, '#2a2a34', 2, 2, bid);
        b.outline(bid);
      }
      P.bar(b, 20, 52, 60, 5, k.fuel / d.fuel, '#ffb03a'); P.text(b, 'FUEL', 20, 60, '#ffe0b0');
      const sp = Math.round(k.vy); P.text(b, 'SPEED ' + Math.max(0, sp), 340, 52, sp < 60 ? '#7cf08a' : '#ff6a5a', 'r');
      P.text(b, Math.abs(roll) < 0.1 ? 'DECK LEVEL' : 'DECK ROLLING', 340, 62, Math.abs(roll) < 0.1 ? '#7cf08a' : '#ffb07a', 'r');
    },
    observe(G, w) { return { y: w.b.y, vy: w.b.vy, fuel: w.b.fuel, ph: w.ph, hold: w.d.hold, away: w.d.away, roll: w.d.roll, state: w.b.state }; },
    intended(o) {
      if (o.state !== 'fly') return { down: false };
      const gap = DECK - (o.y + 44), P = 2.8 + o.hold + o.away, t = o.ph % P, T = Math.max(0, gap - 20) / 38;
      const open = (t + T > 1.3 && t + T < 1.4 + o.hold - 0.2) || (t + T - P > 1.3 && t + T - P < 1.4 + o.hold - 0.2);
      if (gap > 180) return { down: o.vy > 70, x: 180, y: 380 };
      const lvl = Math.abs(Math.sin((o.ph + T) * 2.1 + 1)) * o.roll < 0.085, target = open && (gap > 70 || lvl) ? (gap < 60 ? 26 : 38) : -3;
      return { down: o.vy > target, x: 180, y: 380 };
    },
  });
})();
