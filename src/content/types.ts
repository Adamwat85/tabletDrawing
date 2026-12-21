export type DrawingId = 'fish' | 'cat' | 'dog' | 'butterfly' | 'turtle' | 'horse' | 'dancer' | 'astronaut';

/** One pencil line. Shapes with a `fill` are closed and hide whatever lies behind them. */
export interface Stroke {
  d: string;
  /** Colour in the finished example. */
  fill?: string;
  /** Stacking: negative goes behind earlier shapes. Default 0. */
  z?: number;
  /** Filled with ink, like a pupil. */
  dot?: boolean;
}

export interface Step { text: string; strokes: Stroke[] }

export interface Drawing {
  id: DrawingId;
  name: string;
  /** Backdrop colour of the picture card. */
  tint: string;
  steps: Step[];
}

/** Mirrors a path made of absolute M L C Q commands around the middle of the 400 wide sheet. */
export function mirror(d: string): string {
  let isX = true;
  return d.replace(/[A-Za-z]|-?\d+(?:\.\d+)?/g, (t) => {
    if (/[A-Za-z]/.test(t)) { isX = true; return t; }
    const v = isX ? String(+(400 - Number(t)).toFixed(1)) : t;
    isX = !isX;
    return v;
  });
}

/** Ellipse as a path, optionally tilted (degrees). */
export function oval(cx: number, cy: number, rx: number, ry = rx, tilt = 0): string {
  const k = 0.5523;
  const c = Math.cos((tilt * Math.PI) / 180), s = Math.sin((tilt * Math.PI) / 180);
  const p = (x: number, y: number) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`;
  return `M${p(-rx, 0)}C${p(-rx, -ry * k)} ${p(-rx * k, -ry)} ${p(0, -ry)}C${p(rx * k, -ry)} ${p(rx, -ry * k)} ${p(rx, 0)}C${p(rx, ry * k)} ${p(rx * k, ry)} ${p(0, ry)}C${p(-rx * k, ry)} ${p(-rx, ry * k)} ${p(-rx, 0)}Z`;
}
