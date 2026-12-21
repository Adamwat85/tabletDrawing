/** Pictures of made-up photos next to their cut-outs, and JPEG files for trying the app by hand. */
import sharp from 'sharp';
import { DRAWINGS } from '../src/content/drawings/index.ts';
import { analyse, evenLight, maskToAlpha } from '../src/cutout/cutout.ts';
import { SIZE, fakePhoto } from './fake-photo.ts';
const S = 300, tiles: any[] = [];
const looks = [{ shadow: true, tilt: 5 }, { lamp: true, table: true, tilt: -7 }, { patchy: true, pencil: true }, { gaps: true, shadow: true, patchy: true }];
await Promise.all(DRAWINGS.map(async (d, r) => {
  const { img } = await fakePhoto(d, { ...looks[r % 4], seed: r + 2 });
  await sharp(Buffer.from(img.data), { raw: { width: SIZE, height: SIZE, channels: 4 } }).removeAlpha().jpeg({ quality: 88 }).toFile(`test-data/fake-${d.id}.jpg`);
  const a = analyse(img), lit = evenLight(img, a.paper, a.mask.width, a.mask.height), al = maskToAlpha(a.mask, SIZE, SIZE);
  for (let i = 0; i < al.length; i++) lit.data[i * 4 + 3] = al[i];
  for (const [k, b] of [img.data, lit.data].entries()) tiles.push({ input: await sharp(Buffer.from(b), { raw: { width: SIZE, height: SIZE, channels: 4 } }).resize(S - 4).flatten({ background: '#3a66c4' }).png().toBuffer(), left: ((r % 4) * 2 + k) * S, top: Math.floor(r / 4) * S });
}));
await sharp({ create: { width: 8 * S, height: 2 * S, channels: 3, background: '#111' } }).composite(tiles).jpeg({ quality: 85 }).toFile('test-data/sheet-f.jpg');
