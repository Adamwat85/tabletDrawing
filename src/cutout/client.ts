import type { RgbaImage } from './cutout.ts';
import type { Ask, Cut, Found } from './worker.ts';

type Body<T> = T extends unknown ? Omit<T, 'id'> : never;

/** Talks to the cut-out worker so the screen never freezes. */
export class CutoutClient {
  private worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  private next = 1;
  private waiting = new Map<number, { ok: (v: never) => void; no: (e: Error) => void }>();

  constructor() {
    this.worker.onmessage = (e) => {
      const w = this.waiting.get(e.data.id);
      if (!w) return;
      this.waiting.delete(e.data.id);
      if (e.data.error) w.no(new Error(e.data.error)); else w.ok(e.data as never);
    };
    this.worker.onerror = () => { for (const w of this.waiting.values()) w.no(new Error('worker failed')); this.waiting.clear(); };
  }

  private ask<T>(m: Body<Ask>): Promise<T> {
    const id = this.next++;
    return new Promise<T>((ok, no) => { this.waiting.set(id, { ok: ok as never, no }); this.worker.postMessage({ ...m, id }); });
  }

  load(img: RgbaImage): Promise<Cut> { return this.ask({ kind: 'load', img }); }
  find(bias: number): Promise<Found> { return this.ask({ kind: 'find', bias }); }
  async cut(mask: Uint8Array): Promise<RgbaImage | null> { return (await this.ask<Cut>({ kind: 'cut', mask })).img; }
  close(): void { this.worker.terminate(); }
}
