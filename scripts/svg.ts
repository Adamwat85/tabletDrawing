import type { Drawing } from '../src/content/types.ts';
/** The drawing up to a step as an SVG string; the newest lines in orange. */
export function toSvg(d: Drawing, upTo: number, colour: boolean, size = 400): string {
  const list = d.steps.slice(0, upTo + 1).flatMap((s, i) => s.strokes.map((k) => ({ ...k, now: !colour && i === upTo })));
  const body = list.map((k, i) => ({ k, i })).sort((a, b) => (a.k.z ?? 0) - (b.k.z ?? 0) || a.i - b.i).map(({ k }) => {
    const ink = k.now ? '#f0561d' : '#23303b';
    return `<path d="${k.d}" fill="${k.dot ? ink : k.fill ? (colour ? k.fill : '#fff') : 'none'}" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 400 400">${body}</svg>`;
}
