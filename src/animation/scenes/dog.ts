import { Bits, type Scene, cloud, disc, ease, flower, follow, hills, rand, shade, sheet } from '../kit.ts';
import { sfx } from '../sound.ts';

export function dogScene(): Scene {
  const bits = new Bits();
  let x = -1, face = -1, bx = 0, from = 0, to = 0, fly = 0, leap = -1, run = 0;
  const toss = (target: number) => { from = bx; to = target; fly = 0; };
  return {
    backdrop(g, s) {
      g.fillStyle = '#aee3f7';
      g.fillRect(0, 0, s.W, s.H);
      disc(g, s.W * 0.86, s.H * 0.15, 62, '#ffd23f');
      cloud(g, s.W * 0.22, s.H * 0.17, 62);
      cloud(g, s.W * 0.6, s.H * 0.11, 42);
      hills(g, s, '#8fd07c', s.H * 0.55, 30, 1.2, 1);
      for (const [tx, k] of [[0.1, 1], [0.74, 0.8], [0.92, 1.1]]) {
        const y = s.H * 0.66, X = s.W * tx;
        sheet(g, '#8a5a3c', () => g.roundRect(X - 16 * k, y - 150 * k, 32 * k, 170 * k, 8), 6);
        sheet(g, '#3f9c5e', () => { for (const [dx, dy, r] of [[-48, -150, 58], [48, -150, 58], [0, -205, 70], [0, -140, 60]]) { g.moveTo(X + (dx + r) * k, y + dy * k); g.arc(X + dx * k, y + dy * k, r * k, 0, 7); } }, 8);
      }
      hills(g, s, '#5fb864', s.H * 0.7, 14, 1.6, 3);
      hills(g, s, '#4aa556', s.H * 0.86, 12, 2.2, 0);
      for (let i = 0; i < 12; i++) flower(g, (((i * 211) % 100) / 100) * s.W, s.H * (0.9 + (i % 4) * 0.025), 11, ['#fff', '#ffb3c8', '#ffe27a'][i % 3], '#ff9f3c');
    },
    frame({ g, W, H, dt, pup }) {
      const ground = H * 0.88, size = Math.min(H * 0.46, (W * 0.42) / pup.ratio), w = size * pup.ratio;
      if (x < 0) { x = W * 0.72; bx = W * 0.3; from = W * 0.7; to = W * 0.25; }
      fly += dt / 1.9;
      const k = Math.min(1, fly);
      bx = from + (to - from) * k;
      const by = ground - 26 - Math.sin(k * Math.PI) * H * 0.42 - (fly > 1 && fly < 1.35 ? Math.sin(((fly - 1) / 0.35) * Math.PI) * 60 : 0);
      if (fly > 1.75) toss(to > W / 2 ? W * rand(0.14, 0.32) : W * rand(0.68, 0.86));
      const goal = bx + (bx < x ? w * 0.42 : -w * 0.42), before = x;
      x = follow(x, Math.min(W - w * 0.45, Math.max(w * 0.45, goal)), 1.9, dt);
      const speed = Math.abs(x - before) / Math.max(dt, 0.001);
      if (Math.abs(bx - x) > w * 0.2) face = follow(face, bx < x ? -1 : 1, 8, dt);
      run += dt * (4 + Math.min(12, speed * 0.035));
      if (leap < 0 && fly > 0.62 && fly < 0.7) leap = 0;
      if (leap >= 0) { leap += dt * 1.6; if (leap > 1) leap = -1; }
      const go = Math.min(1, speed / 130), up = (leap >= 0 ? Math.sin(leap * Math.PI) * H * 0.16 : 0) + Math.abs(Math.sin(run)) * 16 * go;
      shade(g, x, ground, w * 0.42);
      pup.draw(g, {
        x, y: ground - up, ay: 1, size, sx: -Math.sign(face || 1) * Math.max(0.15, Math.abs(face)), rot: (leap >= 0 ? Math.cos(leap * Math.PI) * 0.22 : Math.sin(run) * 0.04 * go) * -face * -1,
        bend: (u, v) => {
          const leg = ease((v - 0.58) / 0.42), tail = ease((u - 0.8) / 0.15) * ease((0.6 - v) / 0.3), ear = ease((0.45 - v) / 0.2) * ease((0.5 - u) / 0.3);
          return [Math.sin(run + (u > 0.55 ? 2.6 : 0) + (u % 0.25 > 0.12 ? 1.2 : 0)) * 0.075 * leg * go + Math.sin(run * 1.6 + 1) * 0.045 * tail, -Math.max(0, Math.cos(run + (u > 0.55 ? 2.6 : 0))) * 0.035 * leg * go + Math.sin(run) * 0.012 * ear];
        },
      });
      shade(g, bx, ground + 4, 24, 0.14);
      disc(g, bx, by, 27, '#ff5d47');
      g.strokeStyle = '#fff';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(bx - 27 + Math.sin(fly * 9) * 6, by, 27, -0.9, 0.9);
      g.stroke();
      bits.frame(g, dt);
    },
    tap(tx, _ty, s) {
      sfx.bark();
      if (leap < 0) leap = 0;
      toss(Math.min(s.W * 0.9, Math.max(s.W * 0.1, tx)));
      for (let i = 0; i < 8; i++) bits.add({ x: x + rand(-60, 60), y: s.H * 0.88, vx: rand(-120, 120), vy: rand(-220, -90), g: 500, life: 0.7, r: rand(5, 9), paint: (g, px, py, r) => disc(g, px, py, r, '#8fd07c') });
    },
  };
}
