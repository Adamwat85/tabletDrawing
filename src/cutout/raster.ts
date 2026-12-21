/** Small raster helpers. Every mask is a Uint8Array holding 0 or 1. */

export function boxBlur(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    let n = 0;
    for (let x = 0; x <= Math.min(r, w - 1); x++) { sum += src[row + x]; n++; }
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / n;
      if (x + r + 1 < w) { sum += src[row + x + r + 1]; n++; }
      if (x - r >= 0) { sum -= src[row + x - r]; n--; }
    }
  }
  for (let x = 0; x < w; x++) {
    let sum = 0;
    let n = 0;
    for (let y = 0; y <= Math.min(r, h - 1); y++) { sum += tmp[y * w + x]; n++; }
    for (let y = 0; y < h; y++) {
      out[y * w + x] = sum / n;
      if (y + r + 1 < h) { sum += tmp[(y + r + 1) * w + x]; n++; }
      if (y - r >= 0) { sum -= tmp[(y - r) * w + x]; n--; }
    }
  }
  return out;
}

/** Distance (chamfer, about Euclidean) from every pixel to the nearest set pixel. */
export function distanceTo(mask: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e6;
  const D = Math.SQRT2;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 0 : INF;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let v = d[i];
      if (x > 0) v = Math.min(v, d[i - 1] + 1);
      if (y > 0) {
        v = Math.min(v, d[i - w] + 1);
        if (x > 0) v = Math.min(v, d[i - w - 1] + D);
        if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
      }
      d[i] = v;
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      let v = d[i];
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) {
        v = Math.min(v, d[i + w] + 1);
        if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
        if (x > 0) v = Math.min(v, d[i + w - 1] + D);
      }
      d[i] = v;
    }
  }
  return d;
}

export interface Component { label: number; area: number; x0: number; y0: number; x1: number; y1: number; cx: number; cy: number }

export function components(mask: Uint8Array, w: number, h: number): { labels: Int32Array; list: Component[] } {
  const labels = new Int32Array(w * h);
  const list: Component[] = [];
  const stack = new Int32Array(w * h);
  let next = 1;
  for (let s = 0; s < mask.length; s++) {
    if (!mask[s] || labels[s]) continue;
    let sp = 0;
    stack[sp++] = s;
    labels[s] = next;
    const c: Component = { label: next, area: 0, x0: w, y0: h, x1: 0, y1: 0, cx: 0, cy: 0 };
    while (sp) {
      const i = stack[--sp];
      const x = i % w;
      const y = (i / w) | 0;
      c.area++;
      c.cx += x;
      c.cy += y;
      if (x < c.x0) c.x0 = x;
      if (x > c.x1) c.x1 = x;
      if (y < c.y0) c.y0 = y;
      if (y > c.y1) c.y1 = y;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const j = ny * w + nx;
          if (mask[j] && !labels[j]) { labels[j] = next; stack[sp++] = j; }
        }
      }
    }
    c.cx /= c.area;
    c.cy /= c.area;
    list.push(c);
    next++;
  }
  return { labels, list };
}

/** Marks everything that can be reached from `seeds` without crossing `wall` (4-connected). */
export function flood(wall: Uint8Array, w: number, h: number, seeds: (push: (i: number) => void) => void): Uint8Array {
  const seen = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  const push = (i: number) => { if (!wall[i] && !seen[i]) { seen[i] = 1; stack[sp++] = i; } };
  seeds(push);
  while (sp) {
    const i = stack[--sp];
    const x = i % w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  return seen;
}

export function floodFromBorder(wall: Uint8Array, w: number, h: number): Uint8Array {
  return flood(wall, w, h, (push) => {
    for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  });
}

/** Fills the convex hull of a mask, as a new mask. */
export function convexHullMask(mask: Uint8Array, w: number, h: number): Uint8Array {
  const pts: [number, number][] = [];
  for (let y = 0; y < h; y++) {
    let a = -1;
    let b = -1;
    for (let x = 0; x < w; x++) if (mask[y * w + x]) { if (a < 0) a = x; b = x; }
    if (a >= 0) { pts.push([a, y]); if (b !== a) pts.push([b, y]); }
  }
  const out = new Uint8Array(w * h);
  if (pts.length < 3) return out;
  pts.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const cross = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: [number, number][]) => {
    const r: [number, number][] = [];
    for (const p of list) {
      while (r.length >= 2 && cross(r[r.length - 2], r[r.length - 1], p) <= 0) r.pop();
      r.push(p);
    }
    r.pop();
    return r;
  };
  const hull = [...half(pts), ...half([...pts].reverse())];
  for (let y = 0; y < h; y++) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < hull.length; i++) {
      const [x1, y1] = hull[i];
      const [x2, y2] = hull[(i + 1) % hull.length];
      if ((y < y1 && y < y2) || (y > y1 && y > y2)) continue;
      if (y1 === y2) { lo = Math.min(lo, x1, x2); hi = Math.max(hi, x1, x2); continue; }
      const x = x1 + ((y - y1) * (x2 - x1)) / (y2 - y1);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    for (let x = Math.max(0, Math.ceil(lo)); x <= Math.min(w - 1, Math.floor(hi)); x++) out[y * w + x] = 1;
  }
  return out;
}

export const count = (m: Uint8Array): number => { let n = 0; for (let i = 0; i < m.length; i++) n += m[i]; return n; };
