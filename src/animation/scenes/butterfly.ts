import { Bits, type Scene, cloud, disc, flower, follow, hills, pick, rand } from '../kit.ts';
import { sfx } from '../sound.ts';

const SPOTS = [[0.17, 0.5, 58, '#ff7f9f'], [0.42, 0.62, 48, '#ffffff'], [0.64, 0.5, 60, '#b79bff'], [0.86, 0.6, 52, '#ffb04d']] as const;

export function butterflyScene(): Scene {
  const bits = new Bits();
  let x = -1, y = 0, at = 1, stay = 0, flap = 0, tilt = 0;
  return {
    backdrop(g, s) {
      g.fillStyle = '#c9ecff';
      g.fillRect(0, 0, s.W, s.H);
      cloud(g, s.W * 0.2, s.H * 0.14, 54);
      cloud(g, s.W * 0.78, s.H * 0.2, 66);
      hills(g, s, '#a9dd8b', s.H * 0.62, 34, 1.1, 2);
      hills(g, s, '#7cc96f', s.H * 0.76, 22, 1.5, 0.4);
      for (const [fx, fy, r, c] of SPOTS) flower(g, fx * s.W, fy * s.H, r, c, '#ffd23f', s.H * (0.98 - fy));
      hills(g, s, '#53b35d', s.H * 0.91, 10, 2.4, 1);
      for (let i = 0; i < 14; i++) flower(g, (((i * 173) % 100) / 100) * s.W, s.H * (0.94 + (i % 3) * 0.02), 10, pick(['#fff', '#ffd1df', '#ffe27a']), '#ff9f3c');
    },
    frame({ g, W, H, t, dt, pup }) {
      const size = Math.min(H * 0.44, (W * 0.4) / pup.ratio);
      if (x < 0) { x = W * 0.8; y = H * 0.2; }
      const [fx, fy, fr] = SPOTS[at];
      const gx = fx * W, gy = fy * H - fr * 0.6 - size * 0.3, far = Math.hypot(gx - x, gy - y);
      const flying = far > 26;
      const px = x;
      x = follow(x, gx + (flying ? Math.sin(t * 2.1) * 60 : 0), 1.1, dt);
      y = follow(y, gy + (flying ? Math.sin(t * 3.3) * 50 - Math.min(90, far * 0.25) : 0), 1.3, dt);
      tilt = follow(tilt, Math.max(-0.4, Math.min(0.4, ((x - px) / Math.max(dt, 0.001)) * 0.0012)), 4, dt);
      if (!flying) { stay += dt; if (stay > 2.6) { stay = 0; at = (at + 1 + Math.floor(Math.random() * 3)) % SPOTS.length; } }
      flap += dt * (flying ? 15 : 3.2);
      const open = flying ? 0.62 + 0.38 * Math.cos(flap) : 0.8 + 0.2 * Math.cos(flap);
      pup.draw(g, {
        x, y: Math.max(size * 0.54, y + (flying ? Math.sin(flap) * 7 : 0)), size, rot: tilt,
        bend: (u, v) => { const d = u - 0.5, a = Math.max(0, Math.abs(d) - 0.05); return [Math.sign(d) * a * (open - 1), -a * (1 - open) * 0.42 + Math.sin(flap - a * 5) * a * 0.05 * (v > 0.5 ? 1 : 0.5)]; },
      });
      if (flying && Math.random() < dt * 9) bits.add({ x: x + rand(-40, 40), y: y + size * 0.3, vx: rand(-15, 15), vy: rand(20, 50), life: 1.3, r: rand(3, 6), paint: (q, a, b, r) => disc(q, a, b, r, '#fff6b8') });
      bits.frame(g, dt);
    },
    tap(tx, ty, s) {
      sfx.flutter();
      stay = 0;
      const near = SPOTS.map(([fx, fy], i) => ({ i, d: Math.hypot(fx * s.W - tx, fy * s.H - ty) })).sort((a, b) => a.d - b.d);
      at = near[0].i === at ? near[1].i : near[0].i;
      for (let i = 0; i < 16; i++) bits.add({ x: tx, y: ty, vx: rand(-160, 160), vy: rand(-200, 20), g: 240, life: 1.2, r: rand(6, 12), paint: (g, a, b, r, k) => { g.fillStyle = '#ff9ec2'; g.beginPath(); g.ellipse(a, b, r, r * 0.5, k * 6, 0, 7); g.fill(); } });
    },
  };
}
