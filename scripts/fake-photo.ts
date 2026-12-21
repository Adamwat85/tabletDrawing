/** Makes a "photo" of a guided drawing as a child might colour it, plus the true outline to compare with. */
import sharp from 'sharp';
import type { Drawing } from '../src/content/types.ts';

export interface Look { tilt?: number; shadow?: boolean; lamp?: boolean; table?: boolean; pencil?: boolean; patchy?: boolean; gaps?: boolean; seed?: number }
export const SIZE = 900;

export async function fakePhoto(d: Drawing, o: Look = {}) {
  const list = d.steps.flatMap((s) => s.strokes).map((k, i) => ({ k, i })).sort((a, b) => (a.k.z ?? 0) - (b.k.z ?? 0) || a.i - b.i).map((x) => x.k);
  const seed = o.seed ?? 3;
  const place = `translate(${SIZE / 2} ${SIZE / 2}) rotate(${o.tilt ?? 0}) scale(1.62) translate(-200 -200)`;
  const ink = o.pencil ? '#6f6f76' : '#2a2a30', wide = o.pencil ? 2 : 3.6;
  const dash = o.gaps ? 'stroke-dasharray="70 5"' : '';
  const defs = `<defs>
    <filter id="hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="9" xChannelSelector="R" yChannelSelector="G"/></filter>
    <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="7" height="7" fill="#fff" fill-opacity="${o.patchy ? 0.62 : 0.2}"/><rect width="7" height="4" fill="#fff" fill-opacity="0"/><rect width="${o.patchy ? 3 : 1.5}" height="7" fill="#fff" fill-opacity="${o.patchy ? 0.5 : 0.35}"/></pattern>
    <linearGradient id="day" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="${o.lamp ? '#5a3a10' : '#20242c'}" stop-opacity=".34"/></linearGradient>
    <filter id="blur"><feGaussianBlur stdDeviation="26"/></filter></defs>`;
  const art = list.map((k) => {
    const line = `stroke="${ink}" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round" ${dash}`;
    if (k.dot) return `<path d="${k.d}" fill="${ink}" ${line}/>`;
    if (!k.fill) return `<path d="${k.d}" fill="none" ${line}/>`;
    return `<path d="${k.d}" fill="${k.fill}" ${line}/>${k.fill.startsWith('#fff') ? '' : `<path d="${k.d}" fill="url(#hatch)"/>`}`;
  }).join('');
  const paper = o.table ? `<rect width="100%" height="100%" fill="#9a6a43"/><rect x="60" y="40" width="800" height="820" fill="#f4f1ea" transform="rotate(${(o.tilt ?? 0) / 2} 450 450)"/>` : `<rect width="100%" height="100%" fill="${o.lamp ? '#f3e2bd' : '#eeefec'}"/>`;
  const shadow = o.shadow ? `<path d="M-60 520L420 760L380 960L-60 960Z" fill="#101820" opacity=".3" filter="url(#blur)"/>` : '';
  const wrap = (body: string) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${defs}${body}</svg>`);
  const base = await sharp(wrap(`${paper}<g filter="url(#hand)"><g transform="${place}">${art}</g></g><rect width="100%" height="100%" fill="url(#day)"/>${shadow}`)).removeAlpha().raw().toBuffer();
  // Sensor noise, repeatable.
  let r = seed * 7919 + 1;
  const px = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < SIZE * SIZE; i++) {
    r = (r * 1103515245 + 12345) & 0x7fffffff;
    const n = ((r >> 8) % 13) - 6;
    for (let c = 0; c < 3; c++) px[i * 4 + c] = base[i * 3 + c] + n;
    px[i * 4 + 3] = 255;
  }
  const solid = list.map((k) => `<path d="${k.d}" fill="${k.fill || k.dot ? '#fff' : 'none'}" stroke="#fff" stroke-width="${wide}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  const truth = await sharp(wrap(`<rect width="100%" height="100%" fill="#000"/><g filter="url(#hand)"><g transform="${place}">${solid}</g></g>`)).greyscale().raw().toBuffer();
  return { img: { data: px, width: SIZE, height: SIZE }, truth };
}
