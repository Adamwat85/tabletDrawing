import { type Scene, cloud, disc, ease, follow, rand, shade, sheet } from '../kit.ts';
import { sfx } from '../sound.ts';

export function turtleScene(): Scene {
  let x = -1, dir = -1, turn = -1, step = 0, hide = 0, hideFor = 0;
  let prints: { x: number; y: number }[] = [];
  let lastPrint = 0;
  return {
    backdrop(g, s) {
      g.fillStyle = '#bfeaf5';
      g.fillRect(0, 0, s.W, s.H);
      disc(g, s.W * 0.2, s.H * 0.17, 70, '#ffd23f');
      cloud(g, s.W * 0.68, s.H * 0.14, 58);
      sheet(g, '#3fa9cf', () => g.rect(-20, s.H * 0.4, s.W + 40, s.H));
    },
    frame({ g, W, H, t, dt, pup }) {
      ['#5cc0dc', '#8bdcea', '#e9fbff'].forEach((c, i) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(-10, H * 0.7);
        for (let q = -10; q <= W + 20; q += 20) g.lineTo(q, H * (0.47 + i * 0.045) + Math.sin(q * 0.012 + t * (1 - i * 0.2) + i) * 9 + Math.sin(t * 0.8) * 10 * i);
        g.lineTo(W + 10, H * 0.7);
        g.fill();
      });
      g.fillStyle = '#f6d998';
      g.beginPath();
      g.moveTo(-10, H + 10);
      for (let q = -10; q <= W + 20; q += 20) g.lineTo(q, H * 0.595 + Math.sin(q * 0.006 + 1) * 12);
      g.lineTo(W + 10, H + 10);
      g.fill();
      // Palm, shells, starfish.
      const px = W * 0.9, py = H * 0.68;
      g.strokeStyle = '#a4703f';
      g.lineWidth = 26;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(px, py);
      g.quadraticCurveTo(px + 26, py - 170, px - 24, py - 330);
      g.stroke();
      for (let i = 0; i < 6; i++) {
        const a = -2.9 + i * 0.52 + Math.sin(t * 0.9 + i) * 0.04;
        g.save();
        g.translate(px - 24, py - 330);
        g.rotate(a);
        g.fillStyle = i % 2 ? '#3f9c5e' : '#55b571';
        g.beginPath();
        g.moveTo(0, 0);
        g.quadraticCurveTo(90, -44, 176, 26);
        g.quadraticCurveTo(80, 12, 0, 0);
        g.fill();
        g.restore();
      }
      for (const [sx, sy, c] of [[0.08, 0.93, '#ff9d8a'], [0.55, 0.96, '#fff3e0'], [0.78, 0.92, '#ffb7c9']] as const) { disc(g, sx * W, sy * H, 19, c, 15); g.strokeStyle = 'rgba(120,60,40,.35)'; g.lineWidth = 3; for (const o of [-9, 0, 9]) { g.beginPath(); g.moveTo(sx * W + o, sy * H - 11); g.lineTo(sx * W + o * 0.3, sy * H + 12); g.stroke(); } }

      const ground = H * 0.88, size = Math.min(H * 0.42, (W * 0.5) / pup.ratio), w = size * pup.ratio;
      if (x < 0) x = W * 0.66;
      hideFor = Math.max(0, hideFor - dt);
      hide = follow(hide, hideFor > 0.9 ? 1 : hideFor > 0.35 ? 0.55 : 0, hideFor > 0.9 ? 14 : 6, dt);
      const go = 1 - Math.min(1, hide * 2);
      step += dt * 3.4 * go;
      x += dir * 42 * go * (0.55 + 0.45 * Math.abs(Math.sin(step))) * dt;
      if (x < w * 0.55) dir = 1; else if (x > W - w * 0.55) dir = -1;
      turn = follow(turn, dir, 2.5, dt);
      if (Math.abs(x - lastPrint) > 46) { lastPrint = x; prints = [...prints, { x: x - dir * w * 0.3, y: ground + rand(-3, 6) }].slice(-14); }
      prints.forEach((p, i) => disc(g, p.x, p.y + 4, 13, `rgba(190,140,70,${(i + 1) / prints.length * 0.5})`, 5));
      shade(g, x, ground, w * 0.45);
      pup.draw(g, {
        x, y: ground - Math.abs(Math.sin(step)) * 7 + hide * size * 0.13, ay: 1, size, sx: -Math.sign(turn || 1) * Math.max(0.15, Math.abs(turn)), rot: Math.sin(step) * 0.018,
        bend: (u, v) => {
          const leg = ease((v - 0.72) / 0.28), head = ease((0.26 - u) / 0.2), tuck = 0.78 * Math.min(1, hide) * ease((0.255 - u) / 0.05);
          return [Math.sin(step + (u > 0.6 ? Math.PI : 0)) * 0.035 * leg * go + tuck * (0.24 - u) + head * Math.sin(step * 0.5) * 0.012 * go, -leg * hide * (v - 0.72) * 0.8 - tuck * (v - 0.62) + head * Math.sin(step) * 0.014 * go - Math.max(0, Math.cos(step + (u > 0.6 ? Math.PI : 0))) * 0.03 * leg * go];
        },
      });
    },
    tap(tx) { if (hideFor > 0) return; hideFor = 2; sfx.shell(); if (Math.random() < 0.5) dir = tx < x ? 1 : -1; },
  };
}
