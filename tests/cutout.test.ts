import { expect, it } from 'vitest';
import { analyse } from '../src/cutout/cutout.ts';

it('finds nothing on a blank page', () => {
  const data = new Uint8ClampedArray(400 * 300 * 4);
  for (let i = 0; i < 400 * 300; i++) { const n = 232 + ((i * 7919) % 5); data[i * 4] = n; data[i * 4 + 1] = n; data[i * 4 + 2] = n - 4; data[i * 4 + 3] = 255; }
  expect(analyse({ data, width: 400, height: 300 }).found).toBe(false);
});

it('copes with a tiny picture', () => {
  expect(() => analyse({ data: new Uint8ClampedArray(4 * 4 * 4).fill(255), width: 4, height: 4 })).not.toThrow();
});
