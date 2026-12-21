/** Picture of results: my mask tinted green, the marked one outlined in red. Usage: node scripts/eval-sheet.ts from count out.jpg */
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { analyse } from '../src/cutout/cutout.ts';
const [from = '0', n = '40', out = 'test-data/sheet.jpg'] = process.argv.slice(2);
const rows = JSON.parse(readFileSync('test-data/eval.json', 'utf8')).slice(+from, +from + +n);
const sub = JSON.parse(readFileSync('test-data/meta/sub.json', 'utf8'));
const S = 230, W = 10;
const tiles = await Promise.all(rows.map(async (r: any, k: number) => {
  const { data, info } = await sharp('test-data/meta/img/' + r.file).rotate().removeAlpha().extract({ left: r.left, top: r.top, width: r.width, height: r.height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { mask: m } = analyse({ data: new Uint8ClampedArray(data), width: info.width, height: info.height });
  const px = Buffer.alloc(m.width * m.height * 4);
  for (let i = 0; i < m.data.length; i++) { px[i * 4] = m.data[i] ? 0 : 255; px[i * 4 + 1] = m.data[i] ? 200 : 0; px[i * 4 + 2] = m.data[i] ? 60 : 200; px[i * 4 + 3] = m.data[i] ? 80 : 50; }
  const raw = sub[r.file][0].seg; const seg: number[][] = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${info.width}" height="${info.height}">${seg.map((s) => `<polygon points="${s.map((v, i) => (i % 2 ? v - r.top : v - r.left)).join(' ')}" fill="none" stroke="red" stroke-width="2"/>`).join('')}</svg>`;
  const ov = await sharp(px, { raw: { width: m.width, height: m.height, channels: 4 } }).resize(info.width, info.height, { fit: 'fill' }).png().toBuffer();
  const im = await sharp(Buffer.from(data), { raw: { width: info.width, height: info.height, channels: 4 } }).composite([{ input: ov }, { input: Buffer.from(svg) }]).png().toBuffer();
  const lab = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S - 4}" height="${S - 4}"><text x="3" y="14" font-size="14" fill="#fff" stroke="#000" stroke-width=".5">${r.file.slice(0, 4)} ${r.tol.toFixed(2)}</text></svg>`);
  return { input: await sharp(await sharp(im).resize(S - 4, S - 4, { fit: 'contain', background: '#333' }).png().toBuffer()).composite([{ input: lab }]).png().toBuffer(), left: (k % W) * S, top: Math.floor(k / W) * S };
}));
await sharp({ create: { width: W * S, height: Math.ceil(rows.length / W) * S, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 80 }).toFile(out);
