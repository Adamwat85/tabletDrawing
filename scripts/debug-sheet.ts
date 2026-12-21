/** For given files: photo | paper estimate | sheet | ink | mask. Usage: node scripts/debug-sheet.ts out.jpg 0035 0321 ... */
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { analyse } from '../src/cutout/cutout.ts';
const [out, ...ids] = process.argv.slice(2);
const rows = JSON.parse(readFileSync('test-data/eval.json', 'utf8'));
const S = 200;
const tiles: any[] = [];
for (const [ri, id] of ids.entries()) {
  const r = rows.find((q: any) => q.file.startsWith(id));
  const { data, info } = await sharp('test-data/meta/img/' + r.file).rotate().removeAlpha().extract({ left: r.left, top: r.top, width: r.width, height: r.height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const a = analyse({ data: new Uint8ClampedArray(data), width: info.width, height: info.height });
  const { width: w, height: h } = a.mask;
  const pap = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) pap[i * 3 + c] = a.paper[c][i];
  const g = (m: Uint8Array) => sharp(Buffer.from(m.map((v) => v * 255)), { raw: { width: w, height: h, channels: 1 } });
  const imgs = [sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }), sharp(pap, { raw: { width: w, height: h, channels: 3 } }), g(a.debug.sheet), g(a.debug.ink), g(a.mask.data)];
  for (const [i, im] of imgs.entries()) {
    const png = await im.png().toBuffer();
    tiles.push({ input: await sharp(png).resize(S - 4, S - 4, { fit: 'contain', background: '#335' }).png().toBuffer(), left: ((ri % 2) * 5 + i) * S, top: Math.floor(ri / 2) * S });
  }
}
await sharp({ create: { width: 10 * S, height: Math.ceil(ids.length / 2) * S, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 80 }).toFile(out);
