/** Measures the cut-out against the marked drawings in test-data/meta. Usage: node scripts/eval-meta.ts [worst] */
import { readFileSync, writeFileSync } from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import sharp from 'sharp';
import { analyse } from '../src/cutout/cutout.ts';
import { distanceTo } from '../src/cutout/raster.ts';

type Ann = { bbox: number[]; seg: string | number[][] };
const root = new URL('../test-data/meta/', import.meta.url);

async function one(file: string, a: Ann) {
  const src = sharp(readFileSync(new URL(`img/${file}`, root))).rotate().removeAlpha();
  const meta = await src.metadata();
  const W = meta.width!, H = meta.height!;
  const [bx, by, bw, bh] = a.bbox;
  // The app shows a frame to aim at, so evaluate around the figure rather than on the whole page.
  const pad = 0.22 * Math.max(bw, bh);
  const left = Math.max(0, Math.floor(bx - pad)), top = Math.max(0, Math.floor(by - pad));
  const width = Math.min(W - left, Math.ceil(bw + 2 * pad)), height = Math.min(H - top, Math.ceil(bh + 2 * pad));
  const { data, info } = await src.extract({ left, top, width, height }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const t0 = performance.now();
  const r = analyse({ data: new Uint8ClampedArray(data), width: info.width, height: info.height });
  const ms = performance.now() - t0;
  const seg: number[][] = typeof a.seg === 'string' ? JSON.parse(a.seg) : a.seg;
  const polys = seg.map((s) => `<polygon points="${s.map((v, i) => (i % 2 ? v - top : v - left)).join(' ')}" fill="#fff"/>`).join('');
  const m = r.mask;
  const gt = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#000"/>${polys}</svg>`))
    .resize(m.width, m.height, { fit: 'fill' }).greyscale().raw().toBuffer();
  let inter = 0, uni = 0, mine = 0, truth = 0;
  for (let i = 0; i < m.data.length; i++) {
    const g = gt[i] > 127 ? 1 : 0, q = m.data[i];
    inter += g & q; uni += g | q; mine += q; truth += g;
  }
  // Forgiving score: the marked outlines are drawn a few pixels outside the ink, so near misses do not count.
  const gm = Uint8Array.from(gt, (v) => (v > 127 ? 1 : 0));
  const dg = distanceTo(gm, m.width, m.height), dm = distanceTo(m.data, m.width, m.height);
  let err = 0;
  for (let i = 0; i < gm.length; i++) if ((m.data[i] && dg[i] > 6) || (gm[i] && dm[i] > 6)) err++;
  return { file, tol: 1 - err / Math.max(1, uni), iou: inter / Math.max(1, uni), mine, truth, ms, left, top, width, height };
}

if (!isMainThread) {
  const out = [];
  for (const [f, a] of workerData as [string, Ann][]) out.push(await one(f, a));
  parentPort!.postMessage(out);
} else {
  const sub = JSON.parse(readFileSync(new URL('sub.json', root), 'utf8')) as Record<string, Ann[]>;
  const jobs = Object.entries(sub).filter(([, a]) => a.length === 1).map(([f, a]) => [f, a[0]] as const);
  const N = 8;
  type Row = Awaited<ReturnType<typeof one>>;
  const rows = (await Promise.all(Array.from({ length: N }, (_, k) => new Promise<Row[]>((ok, no) => {
    const w = new Worker(new URL(import.meta.url), { workerData: jobs.filter((_, i) => i % N === k) });
    w.on('message', ok); w.on('error', no);
  })))).flat().sort((a, b) => a.tol - b.tol);
  const pct = (t: number) => ((100 * rows.filter((r) => r.tol >= t).length) / rows.length).toFixed(1) + '%';
  console.log(`strict median ${rows.map((r) => r.iou).sort((a, b) => a - b)[rows.length >> 1].toFixed(3)}  images ${rows.length}  median ${rows[rows.length >> 1].tol.toFixed(3)}  >=0.9 ${pct(0.9)}  >=0.8 ${pct(0.8)}  >=0.7 ${pct(0.7)}  <0.5 ${rows.filter((r) => r.tol < 0.5).length}  ms ${(rows.reduce((s, r) => s + r.ms, 0) / rows.length).toFixed(0)}`);
  writeFileSync(new URL('../eval.json', root), JSON.stringify(rows));
}
