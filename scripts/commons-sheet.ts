import { readdirSync } from 'node:fs';
import sharp from 'sharp';
import { analyse, evenLight, maskToAlpha } from '../src/cutout/cutout.ts';
const files = readdirSync('test-data/commons').filter((f) => f.endsWith('.jpg'));
const S = 230, W = 8;
const tiles: any[] = [];
for (const [k, f] of files.entries()) {
  const { data, info } = await sharp('test-data/commons/' + f).rotate().resize(1000, 1000, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const img = { data: new Uint8ClampedArray(data), width: info.width, height: info.height };
  const a = analyse(img);
  const lit = evenLight(img, a.paper, a.mask.width, a.mask.height);
  const al = maskToAlpha(a.mask, img.width, img.height);
  for (let i = 0; i < al.length; i++) lit.data[i * 4 + 3] = al[i];
  const raw = { width: info.width, height: info.height, channels: 4 as const };
  const t = async (d: Buffer, bg: string) => sharp(await sharp(d, { raw }).png().toBuffer()).resize(S - 4, S - 4, { fit: 'contain', background: bg }).flatten({ background: bg }).png().toBuffer();
  tiles.push({ input: await t(data, '#333'), left: ((k * 2) % W) * S, top: Math.floor((k * 2) / W) * S });
  tiles.push({ input: await t(Buffer.from(lit.data), '#3aa7c4'), left: ((k * 2 + 1) % W) * S, top: Math.floor((k * 2) / W) * S });
}
await sharp({ create: { width: W * S, height: Math.ceil((files.length * 2) / W) * S, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 82 }).toFile('test-data/sheet-c2.jpg');
