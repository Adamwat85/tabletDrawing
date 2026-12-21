import { useEffect, useState } from 'preact/hooks';
import { isDrawingId } from '../content/drawings/index.ts';
import type { DrawingId } from '../content/types.ts';

export type Screen =
  | { s: 'who' }
  | { s: 'name'; book?: string }
  | { s: 'book'; book: string; page?: number }
  | { s: 'pick'; book: string }
  | { s: 'steps'; book: string; drawing: DrawingId; step?: number }
  | { s: 'snap' | 'cut'; book: string; drawing: DrawingId }
  | { s: 'play'; book: string; art: string; fresh?: number };

function valid(v: unknown): v is Screen {
  const x = v as Record<string, unknown> | null;
  if (!x || typeof x.s !== 'string') return false;
  if (x.s === 'who' || x.s === 'name') return true;
  if (typeof x.book !== 'string') return false;
  if (x.s === 'book' || x.s === 'pick') return true;
  if (x.s === 'steps' || x.s === 'snap' || x.s === 'cut') return isDrawingId(x.drawing);
  return x.s === 'play' && typeof x.art === 'string';
}

let notify: (s: Screen) => void = () => {};

export function go(s: Screen, replace = false): void {
  if (replace) history.replaceState(s, ''); else history.pushState(s, '');
  notify(s);
}

export function useScreen(): Screen | null {
  const [screen, set] = useState<Screen | null>(valid(history.state) ? history.state : null);
  useEffect(() => {
    notify = set;
    const pop = (e: PopStateEvent) => set(valid(e.state) ? e.state : { s: 'who' });
    addEventListener('popstate', pop);
    return () => removeEventListener('popstate', pop);
  }, []);
  return screen;
}
