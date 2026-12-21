import { Bits, type Scene, cloud, disc, ease, flower, follow, hills, rand, shade } from '../kit.ts';
import { sfx } from '../sound.ts';

export function horseScene(): Scene {
  const bits = new Bits();
  let far = 0, run = 0, jump = -1, fence = -300, beat = 0, tilt = 0;
  return {
    backdrop(g, s) {
      g.fillStyle = '#ffe0b8';
      g.fillRect(0, 0, s.W, s.H);
      disc(g, s.W * 0.7, s.H * 0.3, 90, '#ff9f5a');
      cloud(g, s.W * 0.25, s.H * 0.16, 56, '#fff3e2');
      hills(g, s, '#c9a3c9', s.H * 0.47, 60, 1.4, 0.8);
      hills(g, s, '#a58bc0', s.H * 0.56, 34, 1.9, 2.4);
    },
    frame({ g, W, H, dt, pup }) {
      // The horse faces left, so the meadow slides to the right.
      far += dt * 430;
      const band = (c: string, y: number, amp: number, k: number, len: number) => {
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(-10, H + 10);
        for (let q = -10; q <= W + 20; q += 20) g.lineTo(q, y + Math.sin((q - far * k) / len) * amp);
        g.lineTo(W + 10, H + 10);
        g.fill();
      };
      band('#8fcf7a', H * 0.62, 20, 0.25, 190);
      for (let i = 0; i < 5; i++) { const q = (((far * 0.4 + i * (W + 240) / 5) % (W + 240)) + W + 240) % (W + 240) - 120; disc(g, q, H * 0.63, 46, '#4aa062', 56); disc(g, q + 34, H * 0.65, 34, '#3f9258', 42); }
      band('#64b963', H * 0.72, 10, 0.6, 240);
      band('#4ba654', H * 0.9, 7, 1, 130);

      const ground = H * 0.87, size = Math.min(H * 0.56, (W * 0.5) / pup.ratio), w = size * pup.ratio, cx = W * 0.55;
      fence += dt * 430;
      if (fence > W + 200) fence = -rand(300, 1100);
      const paintFence = () => { g.fillStyle = '#fff6e6'; for (const o of [-52, 40]) g.fillRect(fence + o, ground - 88, 15, 94); for (const o of [-74, -40]) g.fillRect(fence - 62, ground + o, 128, 13); };
      if (jump < 0 && fence > cx - w * 0.5 - 260 && fence < cx - w * 0.5 - 200) { jump = 0; sfx.whoosh(); }
      if (jump >= 0) { jump += dt / 1.15; if (jump > 1) { jump = -1; sfx.hoof(); } }
      const air = jump >= 0 ? Math.sin(jump * Math.PI) : 0;
      const pace = jump >= 0 ? 0.25 : 1;
      run += dt * 11 * pace;
      beat -= dt * pace;
      if (beat < 0) { beat = 0.29; if (jump < 0) { sfx.hoof(); bits.add({ x: cx + w * 0.3, y: ground, vx: rand(120, 240), vy: rand(-90, -30), life: 0.6, r: rand(9, 16), paint: (q, a, b, r) => disc(q, a, b, r, 'rgba(255,240,210,.7)') }); } }
      tilt = follow(tilt, jump >= 0 ? Math.cos(jump * Math.PI) * 0.24 : Math.sin(run) * 0.055, 12, dt);
      paintFence();
      shade(g, cx, ground + 4, w * (0.42 - air * 0.14));
      pup.draw(g, {
        x: cx, y: ground - air * H * 0.24 - Math.abs(Math.sin(run)) * 20 * pace, ay: 1, size, rot: tilt,
        bend: (u, v) => {
          const leg = ease((v - 0.6) / 0.4), front = u < 0.52, inner = (u > 0.42 && u < 0.52) || (u > 0.55 && u < 0.7);
          const swing = jump >= 0 ? (front ? -0.09 : 0.1) * air : Math.sin(run + (front ? 0 : 2.3) + (inner ? 0.9 : 0)) * 0.1;
          const tail = ease((u - 0.82) / 0.15), maneK = ease((0.4 - v) / 0.25) * ease((u - 0.24) / 0.12);
          return [swing * leg + tail * (0.05 + Math.sin(run * 0.8 + v * 6) * 0.035) + maneK * Math.sin(run + v * 9) * 0.012, -leg * (jump >= 0 ? air * 0.09 : Math.max(0, Math.cos(run + (front ? 0 : 2.3) + (inner ? 0.9 : 0))) * 0.06) - tail * 0.05];
        },
      });
      for (let i = 0; i < 9; i++) { const q = (((far + i * (W + 100) / 9) % (W + 100)) + W + 100) % (W + 100) - 50; flower(g, q, H * (0.94 + (i % 3) * 0.02), 13, ['#fff', '#ffb3c8', '#ffe27a'][i % 3], '#ff9f3c'); }
      bits.frame(g, dt);
    },
    tap() { if (jump < 0) { jump = 0; sfx.neigh(); } },
  };
}
