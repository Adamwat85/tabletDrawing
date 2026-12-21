import { Bits, type Scene, TAU, disc, ease, follow, heart, pick, rand, shade, sheet } from '../kit.ts';
import { sfx } from '../sound.ts';

export function catScene(): Scene {
  const bits = new Bits();
  let ball = -1, target = 0, roll = 0, rest = 1, lean = 0, hop = -1, purr = 0, beat = 0;
  let trail: number[] = [];
  let box = { x: 0, y: 0, w: 1, h: 1 };
  return {
    backdrop(g, s) {
      g.fillStyle = '#ffd9b0';
      g.fillRect(0, 0, s.W, s.H);
      for (let x = 30; x < s.W; x += 90) for (let y = 40, k = 0; y < s.H * 0.7; y += 80, k++) disc(g, x + (k % 2) * 45, y, 7, '#ffc78f');
      sheet(g, '#fff6e6', () => g.roundRect(s.W * 0.08, s.H * 0.09, 270, 270, 16));
      g.fillStyle = '#8bd0ee';
      g.fillRect(s.W * 0.08 + 20, s.H * 0.09 + 20, 230, 230);
      disc(g, s.W * 0.08 + 185, s.H * 0.09 + 75, 32, '#ffd23f');
      g.fillStyle = '#fff6e6';
      g.fillRect(s.W * 0.08 + 128, s.H * 0.09 + 10, 14, 250);
      g.fillRect(s.W * 0.08 + 10, s.H * 0.09 + 128, 250, 14);
      sheet(g, '#c9794a', () => g.rect(-20, s.H * 0.7, s.W + 40, s.H));
      g.fillStyle = '#b5673b';
      for (let i = 0; i < 5; i++) g.fillRect(0, s.H * (0.76 + i * 0.055), s.W, 4);
      sheet(g, '#5fb0a5', () => g.ellipse(s.W / 2, s.H * 0.88, s.W * 0.4, s.H * 0.1, 0, 0, TAU), 6);
      g.strokeStyle = '#fff6e6';
      g.lineWidth = 7;
      g.setLineDash([22, 16]);
      g.beginPath();
      g.ellipse(s.W / 2, s.H * 0.88, s.W * 0.37, s.H * 0.083, 0, 0, TAU);
      g.stroke();
      g.setLineDash([]);
    },
    frame({ g, W, H, t, dt, pup }) {
      if (ball < 0) { ball = W * 0.8; target = W * 0.22; }
      const R = 44, floor = H * 0.93;
      rest -= dt;
      if (rest < 0) { rest = rand(1.8, 3.2); target = target > W / 2 ? W * rand(0.12, 0.3) : W * rand(0.7, 0.88); if (Math.random() < 0.6) hop = 0; }
      const before = ball;
      ball = follow(ball, target, 1.7, dt);
      roll += (ball - before) / R;
      trail = [ball, ...trail].slice(0, 70);
      purr = Math.max(0, purr - dt);
      lean = follow(lean, purr > 0 ? 0 : (ball / W - 0.5) * 2, 3, dt);
      if (hop >= 0) { hop += dt * 1.9; if (hop > 1) hop = -1; }
      const up = hop >= 0 ? Math.sin(hop * Math.PI) : 0;
      const size = Math.min(H * 0.6, (W * 0.5) / pup.ratio), w = size * pup.ratio;
      const cx = W / 2 + lean * 50 * (0.4 + up), foot = H * 0.9;
      box = { x: cx - w / 2, y: foot - size, w, h: size };
      shade(g, cx, foot, w * (0.5 - up * 0.12));
      const buzz = purr > 0 ? Math.sin(t * 90) * 0.004 : 0, breath = Math.sin(t * (purr > 0 ? 4 : 2.2)) * 0.012;
      const tail = Math.sin(t * 2.6) + Math.sin(t * 1.1) * 0.6;
      pup.draw(g, {
        x: cx, y: foot - up * H * 0.13, ay: 1, size, sy: 1 + up * 0.06, sx: 1 - up * 0.03,
        bend: (u, v) => {
          const head = ease((0.55 - v) / 0.35), tw = ease((u - 0.72) / 0.2) * ease((v - 0.45) / 0.15) * ease((1 - v) / 0.35);
          return [(1 - v) * (1 - v) * lean * 0.13 + buzz + tw * tail * 0.035 + (u - 0.5) * breath * 1.4, -head * breath * 1.4 - (1 - v) * breath + head * (u - 0.5) * lean * 0.12 + tw * tail * 0.018];
        },
      });
      g.strokeStyle = '#e0457b';
      g.lineWidth = 5;
      g.lineJoin = 'round';
      g.beginPath();
      trail.forEach((x, i) => g.lineTo(x, floor + R - 6 + Math.sin(x * 0.05) * 5 - (i ? 0 : 8)));
      g.stroke();
      shade(g, ball, floor + R - 2, R);
      disc(g, ball, floor, R, '#f0568c');
      g.save();
      g.translate(ball, floor);
      g.rotate(roll);
      g.strokeStyle = '#c93368';
      g.lineWidth = 4;
      for (const a of [0, 1.05, 2.1]) { g.rotate(a); g.beginPath(); g.ellipse(0, 0, R * 0.94, R * 0.42, 0, 0, TAU); g.stroke(); }
      g.restore();
      if (purr > 0) { beat -= dt; if (beat < 0) { beat = 0.22; bits.add({ x: cx + rand(-w, w) * 0.35, y: foot - size * rand(0.6, 0.95), vx: rand(-30, 30), vy: rand(-130, -80), life: 1.6, r: rand(14, 26), paint: (q, x, y, r) => heart(q, x, y, r, pick(['#f0568c'])) }); } }
      bits.frame(g, dt);
    },
    tap(x, y) {
      if (x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h) { purr = 2.4; hop = -1; sfx.purr(); }
      else { target = x; rest = 2.4; hop = 0; sfx.meow(); }
    },
  };
}
