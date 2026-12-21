/** Contact sheet of every step of every drawing. Usage: node scripts/steps-sheet.ts out.jpg [id...] */
import sharp from 'sharp';
import { DRAWINGS } from '../src/content/drawings/index.ts';
import { toSvg } from './svg.ts';
const [out, ...ids] = process.argv.slice(2);
const list = DRAWINGS.filter((d) => !ids.length || ids.includes(d.id));
const S = ids.length ? 300 : 210;
const tiles: any[] = [];
for (const [r, d] of list.entries()) for (let i = 0; i < d.steps.length; i++) {
  const svg = toSvg(d, i, i === d.steps.length - 1, S - 6);
  tiles.push({ input: await sharp(Buffer.from(svg)).flatten({ background: '#fff' }).png().toBuffer(), left: i * S, top: r * S });
}
await sharp({ create: { width: 10 * S, height: list.length * S, channels: 3, background: '#9ab' } }).composite(tiles).jpeg({ quality: 85 }).toFile(out);
