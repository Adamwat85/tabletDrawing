import { useEffect, useState } from 'preact/hooks';
import type { Art } from '../book/model.ts';
import { getArt } from '../storage/db.ts';

export interface Shown { art: Art | null; url: string }

/** Opened drawings are remembered, so turning a page does not make them blink. */
const opened = new Map<string, Shown>();

export function rememberArt(art: Art): void {
  const had = opened.get(art.id);
  opened.set(art.id, { art, url: had?.url || URL.createObjectURL(art.blob) });
}

export function forgetArt(id?: string): void {
  for (const [k, v] of opened) if (!id || k === id) { if (v.url) URL.revokeObjectURL(v.url); opened.delete(k); }
}

export function useArt(id: string): Shown | null {
  const [v, set] = useState<Shown | null>(opened.get(id) ?? null);
  useEffect(() => {
    let live = true;
    const had = opened.get(id);
    if (had) { set(had); return; }
    getArt(id).then(
      (art) => { if (art) rememberArt(art); if (live) set(opened.get(id) ?? { art: null, url: '' }); },
      () => { if (live) set({ art: null, url: '' }); },
    );
    return () => { live = false; };
  }, [id]);
  return v;
}
