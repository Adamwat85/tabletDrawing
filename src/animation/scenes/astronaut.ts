import { Bits, type Scene, TAU, disc, ease, follow, pick, rand, sheet, star } from '../kit.ts';
import { sfx } from '../sound.ts';

export function astronautScene(): Scene {
  const bits = new Bits();
  let roll = -1, dirRoll = 1, x = -1, y = 0, gx = 0.5, gy = 0.5, hold = 0, rocket = -0.3;
  return {
    backdrop(g, s) {
      g.fillStyle = '#1b1f4b';
      g.fillRect(0, 0, s.W, s.H);
      for (const [c, k] of [['#262c66', 1], ['#333b83', 0.72], ['#4049a0', 0.45]] as const) sheet(g, c, () => g.ellipse(s.W * 0.62, s.H * 0.4, s.W * 0.52 * k, s.H * 0.46 * k, -0.4, 0, TAU), 18);
      for (let i = 0; i < 70; i++) disc(g, (((i * 271) % 997) / 997) * s.W, (((i * 433) % 991) / 991) * s.H, 1.5 + (i % 4), i % 5 ? '#fff' : '#ffe08a');
      sheet(g, '#ff9f5a', () => g.arc(s.W * 0.86, s.H * 0.2, 78, 0, TAU));
      disc(g, s.W * 0.86 - 24, s.H * 0.2 - 18, 17, '#f08440');
      disc(g, s.W * 0.86 + 28, s.H * 0.2 + 22, 24, '#f08440');
      g.strokeStyle = '#ffe0a8';
      g.lineWidth = 11;
      g.beginPath();
      g.ellipse(s.W * 0.86, s.H * 0.2, 128, 26, -0.3, 0.1, Math.PI - 0.1);
      g.stroke();
      sheet(g, '#6fd0c3', () => g.arc(s.W * 0.12, s.H * 0.26, 46, 0, TAU));
      sheet(g, '#d9d6e8', () => g.arc(s.W * 0.42, s.H * 1.75, s.H * 0.95, 0, TAU));
      for (const [cx, cy, r] of [[0.2, 0.93, 44], [0.46, 0.88, 30], [0.66, 0.96, 52]]) disc(g, cx * s.W, cy * s.H, r, '#bdb9d2', r * 0.4);
    },
    frame({ g, W, H, t, dt, pup }) {
      for (let i = 0; i < 12; i++) { const k = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.9); star(g, (((i * 389) % 97) / 97) * W, (((i * 151) % 83) / 83) * H * 0.75, 5 + k * 6, `rgba(255,240,180,${0.25 + k * 0.6})`, t * 0.3 + i); }
      rocket += dt * 0.07;
      if (rocket > 1.3) rocket = -0.5;
      g.save();
      g.translate(rocket * W, H * (0.68 - rocket * 0.5));
      g.rotate(1.05);
      g.fillStyle = Math.sin(t * 30) > 0 ? '#ffd23f' : '#ff8a3c';
      g.beginPath(); g.moveTo(-10, 32); g.lineTo(0, 66 + Math.sin(t * 40) * 9); g.lineTo(10, 32); g.fill();
      g.fillStyle = '#ff5d5d';
      g.beginPath(); g.moveTo(-15, 12); g.lineTo(-30, 38); g.lineTo(-12, 32); g.moveTo(15, 12); g.lineTo(30, 38); g.lineTo(12, 32); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.moveTo(0, -46); g.bezierCurveTo(24, -22, 20, 14, 13, 34); g.lineTo(-13, 34); g.bezierCurveTo(-20, 14, -24, -22, 0, -46); g.fill();
      disc(g, 0, -8, 8, '#4aa8e0');
      g.restore();

      if (x < 0) { x = W * 0.5; y = H * 0.5; }
      hold -= dt;
      if (hold < 0) { hold = rand(3.5, 5.5); gx = rand(0.32, 0.68); gy = rand(0.42, 0.56); }
      x = follow(x, gx * W + Math.sin(t * 0.7) * 34, 0.7, dt);
      y = follow(y, gy * H + Math.sin(t * 1.1) * 30, 0.8, dt);
      if (roll >= 0) { roll += dt / 1.7; if (roll > 1) roll = -1; }
      const size = Math.min(H * 0.6, (W * 0.56) / pup.ratio);
      pup.draw(g, {
        x, y, size, rot: Math.sin(t * 0.6) * 0.16 + (roll >= 0 ? ease(roll) * TAU * dirRoll : 0),
        bend: (u, v) => {
          const wave = ease((0.45 - v) / 0.3) * ease((u - 0.68) / 0.18), legs = ease((v - 0.68) / 0.32), low = ease((0.3 - u) / 0.2) * ease((v - 0.4) / 0.2) * (1 - legs);
          return [wave * Math.sin(t * 5) * 0.055 + legs * Math.sin(t * 1.5 + (u > 0.5 ? 1.4 : 0)) * 0.045 + low * Math.sin(t * 1.3) * 0.03, wave * Math.cos(t * 5) * 0.012 + legs * Math.sin(t * 1.2 + (u > 0.5 ? 2 : 0)) * 0.022 + low * Math.sin(t * 1.7) * 0.03];
        },
      });
      bits.frame(g, dt);
    },
    tap(tx, ty, s) {
      if (roll < 0) { roll = 0; dirRoll = tx > x ? 1 : -1; }
      gx = Math.min(0.75, Math.max(0.25, tx / s.W));
      hold = 3;
      sfx.whoosh();
      sfx.sparkle();
      for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, c = pick(['#ffd23f', '#fff', '#7cd8f0', '#ff9ec2']), v = rand(120, 330); bits.add({ x: tx, y: ty, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.9, 1.6), r: rand(7, 15), paint: (g, q, w, r, k) => star(g, q, w, r, c, k * 5) }); }
    },
  };
}
