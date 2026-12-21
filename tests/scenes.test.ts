import { expect, it } from 'vitest';
import { butterflyScene } from '../src/animation/scenes/butterfly.ts';

/** A canvas that accepts every call and draws nothing. */
const g = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) as unknown as CanvasRenderingContext2D;

it('flies the butterfly to the flower that was tapped, and keeps it on stage', () => {
  const scene = butterflyScene();
  const s = { W: 1330, H: 890 };
  const seen: { x: number; y: number; size: number }[] = [];
  const pup = { ratio: 1.1, flip: false, draw: (_: unknown, o: { x: number; y: number; size: number }) => { seen.push(o); } } as never;
  const run = (seconds: number) => { for (let i = 0; i < seconds * 60; i++) scene.frame({ g, ...s, t: i / 60, dt: 1 / 60, pup }); };
  run(1);
  scene.tap(0.17 * s.W, 0.5 * s.H, s);
  seen.length = 0;
  run(5);
  expect(Math.min(...seen.map((o) => Math.abs(o.x - 0.17 * s.W)))).toBeLessThan(30);
  expect(Math.min(...seen.map((o) => o.y - o.size / 2))).toBeGreaterThanOrEqual(0);
});
