import { describe, expect, it } from 'vitest';
import { fakePhoto, SIZE, type Look } from '../scripts/fake-photo.ts';
import { DRAWINGS } from '../src/content/drawings/index.ts';
import { analyse } from '../src/cutout/cutout.ts';

function overlap(mask: { data: Uint8Array; width: number; height: number }, truth: Uint8Array): number {
  let both = 0, any = 0;
  for (let y = 0; y < mask.height; y++) for (let x = 0; x < mask.width; x++) {
    const t = truth[Math.floor(((y + 0.5) * SIZE) / mask.height) * SIZE + Math.floor(((x + 0.5) * SIZE) / mask.width)] > 127 ? 1 : 0;
    const m = mask.data[y * mask.width + x];
    both += t & m; any += t | m;
  }
  return both / any;
}

/** One file per kind of photo, so they run side by side. */
export function cutsOut(name: string, look: Look): void {
  describe(name, () => {
    for (const d of DRAWINGS) it(d.id, async () => {
      const { img, truth } = await fakePhoto(d, look);
      const r = analyse(img);
      expect(r.found).toBe(true);
      expect(overlap(r.mask, truth)).toBeGreaterThan(0.9);
    }, 20000);
  });
}
