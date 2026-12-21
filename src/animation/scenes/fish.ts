import { Bits, type Scene, TAU, disc, ease, follow, hills, rand, sheet } from '../kit.ts';
import { sfx } from '../sound.ts';

export function fishScene(): Scene {
  const bits = new Bits();
  let x = -1, y = 0, dir = -1, turn = -1, hurry = 0, wag = 0, wait = 0;
  const bubble = (bx: number, by: number, r: number) => bits.add({
    x: bx, y: by, vx: rand(-20, 20), vy: rand(-190, -90), life: rand(2, 4), r,
    paint: (g, px, py, pr, k) => { const sx = px + Math.sin(k * 14) * 8; disc(g, sx, py, pr, 'rgba(255,255,255,.35)'); g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 2.5; g.stroke(); disc(g, sx - pr * 0.35, py - pr * 0.35, pr * 0.2, '#fff'); },
  });
  return {
    backdrop(g, s) {
      g.fillStyle = '#7fd4e6';
      g.fillRect(0, 0, s.W, s.H);
      ['#5cc0dc', '#3ea8cf', '#2b8fbd'].forEach((c, i) => hills(g, s, c, s.H * (0.14 + i * 0.2), 22, 2 + i * 0.6, i * 1.7));
      hills(g, s, '#1f77a6', s.H * 0.74, 34, 1.2, 0.6);
      hills(g, s, '#f3d79b', s.H * 0.88, 16, 1.5, 2);
      for (const [cx, c, k] of [[0.12, '#ff7a6b', 1], [0.88, '#ff9f5a', 0.8]] as const) sheet(g, c, () => {
        for (let i = -2; i <= 2; i++) { const bx = s.W * cx + i * 34 * k, h = (170 - Math.abs(i) * 34) * k; g.roundRect(bx - 13 * k, s.H * 0.9 - h, 26 * k, h + 20, 13 * k); }
      }, 8);
      for (let i = 0; i < 9; i++) disc(g, ((i * 137) % 100) / 100 * s.W, s.H * (0.93 + (i % 3) * 0.02), 9 + (i % 4) * 4, i % 2 ? '#e0bd78' : '#cfa761', 7);
    },
    frame({ g, W, H, t, dt, pup }) {
      if (x < 0) { x = W * 0.62; y = H * 0.45; }
      for (let i = 0; i < 6; i++) {
        const bx = W * [0.03, 0.22, 0.27, 0.7, 0.75, 0.97][i], h = [190, 260, 180, 240, 160, 230][i];
        g.strokeStyle = i % 2 ? '#2f9e74' : '#48b98a';
        g.lineWidth = 17;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(bx, H * 0.95);
        for (let k = 1; k <= 8; k++) g.lineTo(bx + Math.sin(t * 1.4 + k * 0.55 + i) * k * 4.5, H * 0.95 - (h * k) / 8);
        g.stroke();
      }
      hurry = follow(hurry, 0, 0.9, dt);
      const size = Math.min(H * 0.42, (W * 0.44) / pup.ratio), half = (size * pup.ratio) / 2;
      const speed = 95 + hurry * 420;
      x += dir * speed * dt;
      if (x < half + 20) dir = 1; else if (x > W - half - 20) dir = -1;
      turn = follow(turn, dir, 5, dt);
      y = H * 0.45 + Math.sin(t * 0.8) * H * 0.1;
      wag += dt * (6 + hurry * 14);
      pup.draw(g, {
        x, y, size, rot: Math.cos(t * 0.8) * 0.07 * -dir, sx: -Math.sign(turn || 1) * Math.max(0.12, Math.abs(turn)),
        bend: (u, v) => { const k = ease((u - 0.25) / 0.75); return [Math.sin(wag) * -0.05 * k * (u - 0.4), Math.sin(wag - u * 3.4) * (0.018 + 0.085 * k) + Math.sin(wag * 0.7 + v * 5) * 0.006]; },
      });
      wait -= dt;
      if (wait < 0) { wait = rand(0.5, 1.4); bubble(x + dir * half * 0.95, y, rand(7, 15)); }
      bits.frame(g, dt);
    },
    tap(tx, ty) {
      hurry = 1;
      if (Math.abs(tx - x) > 60) dir = tx > x ? 1 : -1;
      sfx.bubble();
      for (let i = 0; i < 14; i++) bubble(tx + Math.cos((i / 14) * TAU) * 30, ty + rand(-20, 20), rand(8, 24));
    },
  };
}
