import { Bits, type Scene, TAU, ease, follow, note, pick, rand, shade, sheet, star } from '../kit.ts';
import { sfx } from '../sound.ts';

const TUNE = [523, 659, 784, 659, 587, 698, 880, 698, 659, 784, 1046, 784, 698, 587, 494, 587];
const PARTY = ['#ffd23f', '#ff7fa5', '#7cd8f0', '#a48cff', '#8fe08a'];

export function dancerScene(): Scene {
  const bits = new Bits();
  let clock = 0, beat = -1, spin = -1, side = 0;
  return {
    backdrop(g, s) {
      g.fillStyle = '#4b2a6b';
      g.fillRect(0, 0, s.W, s.H);
      for (let i = 0; i < 26; i++) star(g, (((i * 197) % 100) / 100) * s.W, (((i * 61) % 60) / 100) * s.H, 5 + (i % 4) * 3, '#8d63b8', i);
      sheet(g, '#e0a35f', () => g.ellipse(s.W / 2, s.H * 0.95, s.W * 0.62, s.H * 0.2, 0, 0, TAU));
      g.strokeStyle = '#c98848';
      g.lineWidth = 4;
      for (let i = -5; i <= 5; i++) { g.beginPath(); g.moveTo(s.W / 2 + i * s.W * 0.05, s.H * 0.76); g.lineTo(s.W / 2 + i * s.W * 0.13, s.H); g.stroke(); }
      for (const d of [-1, 1]) for (let i = 0; i < 4; i++) sheet(g, i % 2 ? '#d43a5e' : '#b92a4d', () => { const x = d < 0 ? -30 + i * s.W * 0.035 : s.W + 30 - i * s.W * 0.035, w = d * s.W * 0.055; g.moveTo(x, -20); g.quadraticCurveTo(x - w * 0.4, s.H * 0.6, x - w * 0.2, s.H + 20); g.lineTo(x - w * 2.2, s.H + 20); g.lineTo(x - w * 2.2, -20); }, 10);
      sheet(g, '#d43a5e', () => { g.rect(-20, -40, s.W + 40, 70); const n = Math.round(s.W / 150), r = s.W / n / 2; for (let i = 0; i < n; i++) { g.moveTo(r * (2 * i + 2), 28); g.arc(r * (2 * i + 1), 28, r, 0, Math.PI); } }, -10);
    },
    frame({ g, W, H, t, dt, pup }) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      [['#ffe08a', 0.24, 0.5], ['#ff9ec2', 0.76, 0.6], ['#9fe0ff', 0.5, 0.4]].forEach(([c, lx, sp], i) => {
        const aim = W / 2 + Math.sin(t * Number(sp) + i * 2) * W * 0.12;
        g.globalAlpha = 0.17;
        g.fillStyle = String(c);
        g.beginPath();
        g.moveTo(Number(lx) * W, -10);
        g.lineTo(aim - 170, H * 0.92);
        g.lineTo(aim + 170, H * 0.92);
        g.fill();
      });
      g.restore();
      clock += dt;
      const b = Math.floor(clock / 0.36);
      if (b !== beat) { beat = b; sfx.note(TUNE[b % TUNE.length]); if (b % 3 === 0) bits.add({ x: W * rand(0.2, 0.8), y: H * 0.66, vx: rand(-30, 30), vy: rand(-120, -70), life: 2.4, r: rand(14, 22), paint: (q, x, y, r) => note(q, x, y, r, pick(PARTY.slice(0, 1))) }); if (spin < 0 && b % 16 === 12) spin = 0; }
      const ph = (clock / 0.36) * Math.PI, bounce = Math.abs(Math.sin(ph / 2 + 0.4)), sway = Math.sin(ph / 3);
      side = follow(side, Math.sin(ph / 12) * W * 0.12, 3, dt);
      if (spin >= 0) { spin += dt / 1.3; if (spin > 1) spin = -1; }
      const turn = spin >= 0 ? Math.cos(ease(spin) * TAU * 2) : 1;
      const size = Math.min(H * 0.66, (W * 0.6) / pup.ratio), x = W / 2 + side, foot = H * 0.9;
      const lift = bounce * 20 + (spin >= 0 ? Math.sin(spin * Math.PI) * 46 : 0);
      shade(g, x, foot, size * pup.ratio * 0.3, 0.3);
      pup.draw(g, {
        x, y: foot - lift, ay: 1, ax: 0.46, size, sx: Math.sign(turn || 1) * Math.max(0.1, Math.abs(turn)), rot: sway * 0.06, sy: 0.98 + bounce * 0.035,
        bend: (u, v) => {
          const arm = ease((0.42 - v) / 0.25) * ease((Math.abs(u - 0.48) - 0.14) / 0.12), skirt = ease(1 - Math.abs(v - 0.68) / 0.14), out = u - 0.48;
          return [arm * Math.sin(ph / 2 + v * 4) * 0.045 + (0.6 - v) * sway * 0.06, arm * Math.cos(ph / 2) * 0.025 * Math.sign(out) + skirt * Math.sin(ph / 1.5 + u * 8) * 0.02 - skirt * Math.abs(out) * (spin >= 0 ? 0.16 : 0.03) * bounce];
        },
      });
      bits.frame(g, dt);
    },
    tap(x, y) {
      if (spin < 0) spin = 0;
      sfx.sparkle();
      for (let i = 0; i < 26; i++) { const c = pick(PARTY); bits.add({ x, y, vx: rand(-320, 320), vy: rand(-420, -60), g: 520, life: rand(1, 1.8), r: rand(7, 14), paint: (g, a, b, r, k) => star(g, a, b, r, c, k * 6) }); }
    },
  };
}
