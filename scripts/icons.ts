/** Builds the home-screen icons from the fish drawing. */
import sharp from 'sharp';
import { fish } from '../src/content/drawings/fish.ts';
import { toSvg } from './svg.ts';
const inner = toSvg(fish, 8, true, 330).replace('<svg ', '<svg x="91" y="91" ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#1f7a7d"/><rect x="62" y="74" width="388" height="364" rx="22" fill="#fffdf8" transform="rotate(-4 256 256)"/>${inner}</svg>`;
for (const s of [180, 192, 512]) await sharp(Buffer.from(svg)).resize(s, s).png().toFile(`public/icon-${s}.png`);
