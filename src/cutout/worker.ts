import { type Analysis, type RgbaImage, analyse, evenLight, maskToAlpha } from './cutout.ts';

export type Ask =
  | { id: number; kind: 'load'; img: RgbaImage }
  | { id: number; kind: 'find'; bias: number }
  | { id: number; kind: 'cut'; mask: Uint8Array };
export type Found = { id: number; mask: Uint8Array; w: number; h: number; found: boolean };
export type Cut = { id: number; img: RgbaImage | null };

let photo: RgbaImage | null = null;
let last: Analysis | null = null;
const reply = (m: Found | Cut | { id: number; error: string }, move: Transferable[] = []) => (self as unknown as Worker).postMessage(m, move);

/** The drawing alone: light evened out, everything outside the mask transparent, trimmed to size. */
function cutOut(img: RgbaImage, a: Analysis, mask: Uint8Array): RgbaImage | null {
  const lit = evenLight(img, a.paper, a.mask.width, a.mask.height);
  const alpha = maskToAlpha({ data: mask, width: a.mask.width, height: a.mask.height }, img.width, img.height);
  let x0 = img.width, y0 = img.height, x1 = -1, y1 = -1;
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) {
    const v = alpha[y * img.width + x];
    lit.data[(y * img.width + x) * 4 + 3] = v;
    if (v > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  }
  if (x1 - x0 < 8 || y1 - y0 < 8) return null;
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) out.set(lit.data.subarray(((y + y0) * img.width + x0) * 4, ((y + y0) * img.width + x0 + w) * 4), y * w * 4);
  return { data: out, width: w, height: h };
}

self.onmessage = (e: MessageEvent<Ask>) => {
  const m = e.data;
  try {
    if (m.kind === 'load') { photo = m.img; last = null; reply({ id: m.id, img: null }); return; }
    if (!photo) throw new Error('no photo');
    if (m.kind === 'find') {
      last = analyse(photo, { bias: m.bias });
      reply({ id: m.id, mask: last.mask.data.slice(), w: last.mask.width, h: last.mask.height, found: last.found });
      return;
    }
    if (!last || m.mask.length !== last.mask.data.length) throw new Error('no mask');
    const img = cutOut(photo, last, m.mask);
    reply({ id: m.id, img }, img ? [img.data.buffer as ArrayBuffer] : []);
  } catch (err) {
    reply({ id: m.id, error: err instanceof Error ? err.message : 'failed' });
  }
};
