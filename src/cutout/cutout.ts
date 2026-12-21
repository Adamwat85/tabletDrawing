import { type Component, boxBlur, components, convexHullMask, count, distanceTo, flood, floodFromBorder } from './raster.ts';

/**
 * Finds the drawing in a photo of a sheet of paper and separates it from the white around it.
 *
 *  1. find the sheet, so the table around it is ignored
 *  2. estimate the colour of the empty paper, so shadows and yellow lamps are cancelled out
 *  3. mark ink: anything darker than its surroundings, or more colourful than the paper
 *  4. bridge small gaps in the outline, then flood from outside; what stays dry is the drawing
 *  5. keep the main figure and shave off white slivers along its edge
 */

export interface RgbaImage { data: Uint8ClampedArray; width: number; height: number }

export interface CutoutOptions {
  /** -1 (take less) .. 1 (take more). */
  bias?: number;
}

export interface Mask { data: Uint8Array; width: number; height: number }

const WORK_SIZE = 640;

export function downscale(img: RgbaImage, maxSide: number): RgbaImage {
  const f = Math.max(img.width, img.height) / maxSide;
  if (f <= 1) return img;
  const w = Math.max(1, Math.round(img.width / f));
  const h = Math.max(1, Math.round(img.height / f));
  const out = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor((y * img.height) / h);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * img.height) / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor((x * img.width) / w);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * img.width) / w));
      let r = 0, g = 0, b = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const i = (yy * img.width + xx) * 4;
        r += img.data[i]; g += img.data[i + 1]; b += img.data[i + 2]; n++;
      }
      const o = (y * w + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = 255;
    }
  }
  return { data: out, width: w, height: h };
}

type Planes = [Float32Array, Float32Array, Float32Array];

function planes(img: RgbaImage): Planes {
  const n = img.width * img.height;
  const p: Planes = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) p[c][i] = img.data[i * 4 + c];
  return p;
}

/** The sheet of paper when it lies on something visibly different. Returns all ones when the photo is only paper. */
function findSheet(p: Planes, w: number, h: number): Uint8Array {
  const n = w * h;
  const all = new Uint8Array(n).fill(1);
  const s = p.map((c) => boxBlur(c, w, h, 2)) as Planes;
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) lum[i] = (s[0][i] + s[1][i] + s[2][i]) / 3;
  const hist = new Float64Array(256);
  for (let i = 0; i < n; i++) hist[Math.min(255, lum[i] | 0)]++;
  let total = 0;
  for (let i = 0; i < 256; i++) total += i * hist[i];
  let wb = 0, sb = 0, best = 0, thr = 0;
  for (let t = 0; t < 256; t++) {
    wb += hist[t];
    if (!wb || wb === n) continue;
    sb += t * hist[t];
    const v = wb * (n - wb) * (sb / wb - (total - sb) / (n - wb)) ** 2;
    if (v > best) { best = v; thr = t; }
  }
  const bright = new Uint8Array(n);
  for (let i = 0; i < n; i++) bright[i] = lum[i] > thr ? 1 : 0;
  const { labels, list } = components(bright, w, h);
  if (!list.length) return all;
  const main = list.reduce((a, b) => (b.area > a.area ? b : a));
  const only = new Uint8Array(n);
  for (let i = 0; i < n; i++) only[i] = labels[i] === main.label ? 1 : 0;
  const hull = convexHullMask(only, w, h);
  const hullArea = count(hull);
  if (hullArea < n * 0.3 || hullArea > n * 0.985 || main.area / hullArea < 0.6) return all;
  // Outside must look like a table, not like the same paper in shade or behind a line of ink.
  const inside: number[] = [], outside: number[] = [];
  for (let i = 0; i < n; i += 5) (hull[i] ? inside : outside).push(lum[i]);
  inside.sort((a, b) => a - b);
  outside.sort((a, b) => a - b);
  if (outside.length < 20 || outside[Math.floor(outside.length * 0.8)] > inside[inside.length >> 1] * 0.6) return all;
  const step = 4;
  let edge = 0, sharp = 0;
  for (let y = step; y < h - step; y++) for (let x = step; x < w - step; x++) {
    const i = y * w + x;
    if (!hull[i] || (hull[i - 1] && hull[i + 1] && hull[i - w] && hull[i + w])) continue;
    edge++;
    let dx = 0, dy = 0;
    for (let c = 0; c < 3; c++) { dx += Math.abs(s[c][i - step] - s[c][i + step]); dy += Math.abs(s[c][i - step * w] - s[c][i + step * w]); }
    if (Math.max(dx, dy) > 60) sharp++;
  }
  if (!edge || sharp / edge < 0.55) return all;
  const inv = hull.map((v) => 1 - v);
  const d = distanceTo(inv, w, h);
  const margin = Math.max(w, h) * 0.012;
  return hull.map((_, i) => (d[i] > margin ? 1 : 0));
}

/** Least-squares quadratic surface over grid cells. */
function fitSurface(xs: number[], ys: number[], v: number[], wt: number[]): (x: number, y: number) => number {
  const basis = (x: number, y: number) => [1, x, y, x * x, x * y, y * y];
  const m = Array.from({ length: 6 }, () => new Float64Array(7));
  for (let k = 0; k < v.length; k++) {
    const b = basis(xs[k], ys[k]);
    for (let i = 0; i < 6; i++) { for (let j = 0; j < 6; j++) m[i][j] += wt[k] * b[i] * b[j]; m[i][6] += wt[k] * b[i] * v[k]; }
  }
  for (let i = 1; i < 6; i++) m[i][i] += 0.02 * (m[0][0] + 1e-9); // Prefer a flat answer when cells are few.
  for (let i = 0; i < 6; i++) {
    let q = i;
    for (let r = i + 1; r < 6; r++) if (Math.abs(m[r][i]) > Math.abs(m[q][i])) q = r;
    [m[i], m[q]] = [m[q], m[i]];
    const d = m[i][i] || 1e-9;
    for (let j = i; j < 7; j++) m[i][j] /= d;
    for (let r = 0; r < 6; r++) if (r !== i) { const f = m[r][i]; for (let j = i; j < 7; j++) m[r][j] -= f * m[i][j]; }
  }
  return (x, y) => basis(x, y).reduce((a, b, i) => a + b * m[i][6], 0);
}

/** Smooth estimate of the colour of the empty paper at every pixel. */
function paperColour(p: Planes, sheet: Uint8Array, w: number, h: number): Planes {
  const cell = Math.max(6, Math.round(Math.max(w, h) / 52));
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const g = [0, 1, 2].map(() => new Float32Array(gw * gh));
  const rough = new Float32Array(gw * gh);
  const cells: number[] = [];
  const vals: number[][] = [[], [], []];
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    vals[0].length = vals[1].length = vals[2].length = 0;
    for (let y = gy * cell; y < Math.min(h, (gy + 1) * cell); y++) for (let x = gx * cell; x < Math.min(w, (gx + 1) * cell); x++) {
      const i = y * w + x;
      if (sheet[i]) for (let c = 0; c < 3; c++) vals[c].push(p[c][i]);
    }
    if (vals[0].length < cell * cell * 0.3) continue;
    const i = gy * gw + gx;
    cells.push(i);
    for (let c = 0; c < 3; c++) {
      vals[c].sort((a, b) => a - b);
      const at = (f: number) => vals[c][Math.floor((vals[c].length - 1) * f)];
      g[c][i] = at(0.7);
      rough[i] = Math.max(rough[i], (at(0.9) - at(0.25)) / Math.max(20, at(0.7)));
    }
  }
  const sum = (i: number) => Math.max(1, g[0][i] + g[1][i] + g[2][i]);
  const tint = (i: number, c: number) => (3 * g[c][i]) / sum(i);
  const gx = (i: number) => (i % gw) / gw - 0.5;
  const gy = (i: number) => Math.floor(i / gw) / gh - 0.5;
  const light = cells.map(sum).sort((a, b) => b - a);
  const top = light[Math.floor(light.length * 0.15)] ?? 765;
  const med = (a: number[]) => a.sort((x, y) => x - y)[a.length >> 1] ?? 1;

  // Paper tint: start from bright, plain cells (those near the rim count more), then re-fit ignoring outliers.
  const pool = cells.filter((i) => sum(i) > top * 0.45 && rough[i] < 0.16);
  const src = pool.length > 12 ? pool : cells;
  const start = src.filter((i) => sum(i) > top * 0.72);
  const mid = [0, 1, 2].map((c) => med((start.length ? start : src).map((i) => tint(i, c))));
  let model = mid.map((v) => () => v) as ((x: number, y: number) => number)[];
  const off = (i: number) => Math.max(...[0, 1, 2].map((c) => Math.abs(tint(i, c) - model[c](gx(i), gy(i)))));
  for (const tol of [0.07, 0.05, 0.04]) {
    const near = src.filter((i) => off(i) < tol);
    if (near.length < 10) break;
    const xs = near.map(gx), ys = near.map(gy);
    const wt = near.map((i) => 0.3 + 2 * Math.max(Math.abs(gx(i)), Math.abs(gy(i))));
    model = [0, 1, 2].map((c) => {
      const f = fitSurface(xs, ys, near.map((i) => tint(i, c)), wt);
      return (x: number, y: number) => Math.min(mid[c] + 0.1, Math.max(mid[c] - 0.1, f(x, y)));
    });
  }
  // Paper cells have the paper tint and no texture. Shade changes brightness only, so it still qualifies.
  let known = new Uint8Array(gw * gh);
  for (const i of cells) if (off(i) < 0.045 + 0.05 * Math.max(0, 1 - sum(i) / top) && rough[i] < 0.13 && sum(i) > top * 0.33) known[i] = 1;
  if (count(known) < cells.length * 0.08) { known = new Uint8Array(gw * gh); for (const i of cells) if (sum(i) > top * 0.7) known[i] = 1; }
  // An island of plain grey inside darker strokes is a filled shape, not shade: real paper reaches the rim or is large.
  {
    const { labels, list } = components(known, gw, gh);
    const drop = new Uint8Array(list.length + 1);
    const around = (label: number) => {
      const v: number[] = [];
      for (const i of cells) if (labels[i] && labels[i] !== label) v.push(sum(i));
      return v.length ? med(v) : 0;
    };
    for (const c of list) {
      const own = cells.filter((i) => labels[i] === c.label).map(sum);
      const atRim = c.x0 <= 1 || c.y0 <= 1 || c.x1 >= gw - 2 || c.y1 >= gh - 2;
      if (!atRim && c.area < count(known) * 0.35 && med(own) < around(c.label) * 0.86) drop[c.label] = 1;
    }
    known = known.map((v, i) => (v && !drop[labels[i]] ? 1 : 0));
    if (!known.some((v) => v)) for (const i of cells) known[i] = 1;
  }

  const fill = g.map((a, c) => a.map((v, i) => (known[i] ? (sum(i) / 3) * model[c](gx(i), gy(i)) * 0.5 + v * 0.5 : 0)));
  let have = known.slice();
  for (let pass = 0; pass < gw + gh && have.some((v) => !v); pass++) {
    const nextHave = have.slice();
    for (let y0 = 0; y0 < gh; y0++) for (let x0 = 0; x0 < gw; x0++) {
      const i = y0 * gw + x0;
      if (have[i]) continue;
      let k = 0;
      const s = [0, 0, 0];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const x = x0 + dx, y = y0 + dy;
        if (x < 0 || y < 0 || x >= gw || y >= gh || !have[y * gw + x]) continue;
        k++;
        for (let c = 0; c < 3; c++) s[c] += fill[c][y * gw + x];
      }
      if (k) { nextHave[i] = 1; for (let c = 0; c < 3; c++) fill[c][i] = s[c] / k; }
    }
    have = nextHave;
  }
  return fill.map((a) => {
    let relaxed: Float32Array = a;
    for (let k = 0; k < 10; k++) {
      const b = boxBlur(relaxed, gw, gh, 1);
      for (let i = 0; i < b.length; i++) if (known[i]) b[i] = b[i] * 0.3 + a[i] * 0.7;
      relaxed = b;
    }
    const out = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const fy = Math.min(gh - 1, Math.max(0, (y + 0.5) / cell - 0.5));
      const y0 = Math.floor(fy), y1 = Math.min(gh - 1, y0 + 1), ty = fy - y0;
      for (let x = 0; x < w; x++) {
        const fx = Math.min(gw - 1, Math.max(0, (x + 0.5) / cell - 0.5));
        const x0 = Math.floor(fx), x1 = Math.min(gw - 1, x0 + 1), tx = fx - x0;
        out[y * w + x] = Math.max(1,
          (relaxed[y0 * gw + x0] * (1 - tx) + relaxed[y0 * gw + x1] * tx) * (1 - ty) +
          (relaxed[y1 * gw + x0] * (1 - tx) + relaxed[y1 * gw + x1] * tx) * ty);
      }
    }
    return out;
  }) as Planes;
}

/** Solid areas that lean on the rim of the photo: table, sleeve, fingers. */
function rimClutter(solid: Uint8Array, w: number, h: number): Uint8Array {
  const n = w * h;
  const side = Math.max(w, h);
  const r = side * 0.01;
  const empty = solid.map((v) => 1 - v);
  const d = distanceTo(empty, w, h);
  const core = solid.map((_, i) => (d[i] > r ? 1 : 0));
  const { labels, list } = components(core, w, h);
  const contact = new Float64Array(list.length + 1);
  const m = Math.ceil(r) + 2;
  for (let x = 0; x < w; x++) { contact[labels[m * w + x]]++; contact[labels[(h - 1 - m) * w + x]]++; }
  for (let y = 0; y < h; y++) { contact[labels[y * w + m]]++; contact[labels[y * w + w - 1 - m]]++; }
  const bad = new Uint8Array(n);
  let any = false;
  // A table runs along the rim; a figure whose feet merely reach it does not.
  const table = new Uint8Array(list.length + 1);
  for (const c of list) table[c.label] = contact[c.label] > Math.max(side * 0.05, 0.4 * Math.max(c.x1 - c.x0, c.y1 - c.y0)) ? 1 : 0;
  for (let i = 0; i < n; i++) if (table[labels[i]]) { bad[i] = 1; any = true; }
  if (!any) return bad;
  const grow = distanceTo(bad, w, h);
  return bad.map((_, i) => (grow[i] <= r * 2 + 2 ? 1 : 0));
}

export interface Analysis { mask: Mask; paper: Planes; found: boolean; debug: { sheet: Uint8Array; ink: Uint8Array } }

export function analyse(img: RgbaImage, opts: CutoutOptions = {}): Analysis {
  const small = downscale(img, WORK_SIZE);
  const { width: w, height: h } = small;
  const n = w * h;
  const bias = Math.max(-1, Math.min(1, opts.bias ?? 0));
  const p = planes(small);
  const sheet = findSheet(p, w, h);
  const paper = paperColour(p, sheet, w, h);

  // Darkness and colourfulness relative to the paper, both 0..1.
  const dark = new Float32Array(n);
  const colour = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = p[0][i] / paper[0][i], g = p[1][i] / paper[1][i], b = p[2][i] / paper[2][i];
    const lo = Math.min(r, g, b), hi = Math.max(r, g, b);
    dark[i] = sheet[i] ? Math.max(0, 1 - lo) : 0;
    colour[i] = sheet[i] ? (hi - lo) / Math.max(0.25, hi) : 0;
  }
  const near = boxBlur(boxBlur(dark, w, h, Math.round(Math.max(w, h) / 26)), w, h, Math.round(Math.max(w, h) / 26));
  const fine = boxBlur(dark, w, h, 1);

  // Noise level of blank paper decides how faint a pencil line may be.
  const sample: number[] = [];
  for (let i = 0; i < n; i += 7) if (sheet[i]) sample.push(Math.abs(fine[i] - near[i]));
  sample.sort((a, b) => a - b);
  const noise = sample[Math.floor(sample.length * 0.5)] ?? 0.01;
  const k = 1 - bias * 0.45;
  const lineThr = Math.min(0.14, Math.max(0.045, noise * 4)) * k;
  const darkThr = 0.3 * k;
  const colourThr = 0.13 * k;

  let ink: Uint8Array = new Uint8Array(n);
  {
    // Faint parts of a line count when they continue a clear part.
    const weak = new Uint8Array(n);
    const weakThr = Math.max(lineThr * 0.5, Math.min(lineThr, noise * 2.6));
    for (let i = 0; i < n; i++) {
      const line = fine[i] - near[i];
      ink[i] = sheet[i] && (line > lineThr || dark[i] > darkThr || colour[i] > colourThr) ? 1 : 0;
      weak[i] = ink[i] || (sheet[i] && line > weakThr) ? 1 : 0;
    }
    const { labels, list } = components(weak, w, h);
    const strong = new Float64Array(list.length + 1);
    for (let i = 0; i < n; i++) if (ink[i]) strong[labels[i]]++;
    const keep = new Uint8Array(list.length + 1);
    for (const c of list) keep[c.label] = strong[c.label] > 5 && strong[c.label] > c.area * 0.2 ? 1 : 0;
    for (let i = 0; i < n; i++) if (keep[labels[i]]) ink[i] = 1;
  }
  const side = Math.max(w, h);
  {
    const solid = new Uint8Array(n);
    for (let i = 0; i < n; i++) solid[i] = !sheet[i] || dark[i] > darkThr || colour[i] > colourThr ? 1 : 0;
    const clutter = rimClutter(solid, w, h);
    const left = ink.map((v, i) => (v && !clutter[i] ? 1 : 0));
    if (count(left) > count(ink) * 0.04) ink = left;
  }
  // Drop specks.
  {
    const { labels, list } = components(ink, w, h);
    const min = Math.max(6, side * 0.02);
    const keep = new Uint8Array(list.length + 1);
    for (const c of list) keep[c.label] = Math.max(c.x1 - c.x0, c.y1 - c.y0) >= min || c.area > min * 3 ? 1 : 0;
    ink = ink.map((_, i) => keep[labels[i]]);
  }
  if (!ink.some((v) => v)) return { mask: { data: ink, width: w, height: h }, paper, found: false, debug: { sheet, ink } };

  // Pieces of a broken outline belong together: pick the main cluster of ink and ignore the rest of the page.
  ink = mainCluster(ink, w, h);

  // Close gaps with growing reach until the filled area stops growing much.
  const dInk = distanceTo(ink, w, h);
  const solidAt = (r: number): Uint8Array => {
    const wall = new Uint8Array(n);
    for (let i = 0; i < n; i++) wall[i] = dInk[i] <= r ? 1 : 0;
    const outside = floodFromBorder(wall, w, h);
    // Give back the ring that closing added on the outer side.
    const dOut = distanceTo(outside, w, h);
    const solid = new Uint8Array(n);
    for (let i = 0; i < n; i++) solid[i] = ink[i] || dOut[i] > r + 0.5 ? 1 : 0;
    return solid;
  };
  const reach = [0.004, 0.008, 0.013, 0.02, 0.03, 0.042].map((f) => Math.max(1, f * side * (1 + bias * 0.5)));
  const tries = reach.map((r) => { const m = solidAt(r); return { r, m, area: count(m) }; });
  // On ruled paper a wide reach glues the lines into one slab from side to side; ignore those attempts.
  const slab = (m: Uint8Array) => {
    let l = 0, rr = 0, t = 0, b = 0;
    for (let y = 0; y < h; y++) { l += m[y * w + 1]; rr += m[y * w + w - 2]; }
    for (let x = 0; x < w; x++) { t += m[w + x]; b += m[(h - 2) * w + x]; }
    return Math.min(l, rr) > h * 0.12 || Math.min(t, b) > w * 0.12;
  };
  const sane = tries.filter((t) => !slab(t.m));
  const pool = sane.length ? sane : tries.slice(0, 1);
  const most = Math.max(...pool.map((t) => t.area));
  const pick = pool.find((t) => t.area >= most * 0.78) ?? pool[pool.length - 1];

  // Shave paper-white slivers that touch the outside, but only a few pixels deep so a gap cannot empty the drawing.
  const outside = new Uint8Array(n);
  for (let i = 0; i < n; i++) outside[i] = pick.m[i] ? 0 : 1;
  const depth = distanceTo(outside, w, h);
  const limit = pick.r * 1.6 + 1;
  const wall = new Uint8Array(n);
  for (let i = 0; i < n; i++) wall[i] = pick.m[i] && (ink[i] || depth[i] > limit) ? 1 : 0;
  const shaved = flood(wall, w, h, (push) => { for (let i = 0; i < n; i++) if (outside[i]) push(i); });
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) mask[i] = pick.m[i] && !shaved[i] ? 1 : 0;

  const result = dropCrumbs(mask, w, h);
  return { mask: { data: result, width: w, height: h }, paper, found: count(result) > n * 0.004, debug: { sheet, ink } };
}

/** The biggest, most central group of nearby strokes. */
function mainCluster(ink: Uint8Array, w: number, h: number): Uint8Array {
  const side = Math.max(w, h);
  const d = distanceTo(ink, w, h);
  const joined = ink.map((_, i) => (d[i] <= side * 0.016 ? 1 : 0));
  const { labels, list } = components(joined, w, h);
  if (list.length < 2) return ink;
  const amount = new Float64Array(list.length + 1);
  for (let i = 0; i < ink.length; i++) if (ink[i]) amount[labels[i]]++;
  const score = (c: Component) => {
    const cx = (c.x0 + c.x1) / 2 / w - 0.5, cy = (c.y0 + c.y1) / 2 / h - 0.5;
    const touches = (c.x0 <= 1 ? 1 : 0) + (c.y0 <= 1 ? 1 : 0) + (c.x1 >= w - 2 ? 1 : 0) + (c.y1 >= h - 2 ? 1 : 0);
    return Math.sqrt(amount[c.label] * (c.x1 - c.x0) * (c.y1 - c.y0)) * Math.exp(-4 * (cx * cx + cy * cy)) * 0.5 ** touches;
  };
  const main = list.reduce((a, b) => (score(b) > score(a) ? b : a));
  // Also take clusters lying mostly inside the main one's box: eyes, buttons, a detached ear.
  const px = (main.x1 - main.x0) * 0.04, py = (main.y1 - main.y0) * 0.04;
  const keep = new Uint8Array(list.length + 1);
  for (const c of list) {
    const ix = Math.min(c.x1, main.x1 + px) - Math.max(c.x0, main.x0 - px);
    const iy = Math.min(c.y1, main.y1 + py) - Math.max(c.y0, main.y0 - py);
    const box = Math.max(1, (c.x1 - c.x0) * (c.y1 - c.y0));
    keep[c.label] = c === main || (ix > 0 && iy > 0 && (ix * iy) / box > 0.7) ? 1 : 0;
  }
  return ink.map((v, i) => (v && keep[labels[i]] ? 1 : 0));
}

/** Drops bits too small to matter next to the largest piece. */
function dropCrumbs(mask: Uint8Array, w: number, h: number): Uint8Array {
  const { labels, list } = components(mask, w, h);
  const most = Math.max(0, ...list.map((c) => c.area));
  const keep = new Uint8Array(list.length + 1);
  for (const c of list) keep[c.label] = c.area > most * 0.004 ? 1 : 0;
  return mask.map((_, i) => keep[labels[i]]);
}

/** Soft-edged alpha for a mask, sampled at any output size. */
export function maskToAlpha(mask: Mask, outW: number, outH: number): Uint8ClampedArray {
  const { width: w, height: h } = mask;
  const soft = boxBlur(Float32Array.from(mask.data), w, h, 1);
  const out = new Uint8ClampedArray(outW * outH);
  for (let y = 0; y < outH; y++) {
    const fy = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / outH - 0.5));
    const y0 = Math.floor(fy), y1 = Math.min(h - 1, y0 + 1), ty = fy - y0;
    for (let x = 0; x < outW; x++) {
      const fx = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / outW - 0.5));
      const x0 = Math.floor(fx), x1 = Math.min(w - 1, x0 + 1), tx = fx - x0;
      const v = (soft[y0 * w + x0] * (1 - tx) + soft[y0 * w + x1] * tx) * (1 - ty) + (soft[y1 * w + x0] * (1 - tx) + soft[y1 * w + x1] * tx) * ty;
      const t = Math.max(0, Math.min(1, (v - 0.52) / 0.36));
      out[y * outW + x] = t * t * (3 - 2 * t) * 255;
    }
  }
  return out;
}

/** Cancels shadow and lamp colour so white areas inside the drawing look white. */
export function evenLight(img: RgbaImage, paper: Planes, pw: number, ph: number): RgbaImage {
  const out = new Uint8ClampedArray(img.data.length);
  // A little extra depth, because crayons photograph paler than they look.
  const deepen = Float32Array.from({ length: 512 }, (_, i) => 252 * Math.min(1, i / 255) ** 1.2);
  for (let y = 0; y < img.height; y++) {
    const py = Math.min(ph - 1, Math.floor((y * ph) / img.height));
    for (let x = 0; x < img.width; x++) {
      const j = py * pw + Math.min(pw - 1, Math.floor((x * pw) / img.width));
      const i = (y * img.width + x) * 4;
      for (let c = 0; c < 3; c++) out[i + c] = deepen[Math.min(511, Math.round((img.data[i + c] / paper[c][j]) * 255))];
      out[i + 3] = 255;
    }
  }
  return { data: out, width: img.width, height: img.height };
}
