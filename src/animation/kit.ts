import type { Puppet } from './puppet.ts';

export type G = CanvasRenderingContext2D;
export interface Stage { W: number; H: number }
export interface Frame extends Stage { g: G; t: number; dt: number; pup: Puppet }

export interface Scene {
  /** Still backdrop, painted once per screen size. */
  backdrop(g: G, s: Stage): void;
  frame(f: Frame): void;
  /** A finger on the stage. */
  tap(x: number, y: number, s: Stage): void;
}

export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
export const ease = (v: number): number => { const t = clamp01(v); return t * t * (3 - 2 * t); };
/** Moves a towards b, the same at any frame rate. */
export const follow = (a: number, b: number, rate: number, dt: number): number => b + (a - b) * Math.exp(-rate * dt);
export const rand = (a: number, b: number): number => a + Math.random() * (b - a);
export const pick = <T>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];

export function disc(g: G, x: number, y: number, r: number, c: string, ry = r): void {
  g.fillStyle = c;
  g.beginPath();
  g.ellipse(x, y, r, ry, 0, 0, TAU);
  g.fill();
}

/** A sheet of cut paper lying on the ones below it. */
export function sheet(g: G, c: string, shape: () => void, lift = 14): void {
  g.save();
  g.shadowColor = 'rgba(10,30,45,.28)';
  g.shadowBlur = lift;
  g.shadowOffsetY = -lift * 0.35;
  g.fillStyle = c;
  g.beginPath();
  shape();
  g.fill();
  g.restore();
}

/** Rolling ground from side to side, down to the bottom of the stage. */
export function hills(g: G, s: Stage, c: string, y: number, amp: number, waves: number, phase = 0): void {
  sheet(g, c, () => {
    g.moveTo(-40, s.H + 40);
    for (let x = -40; x <= s.W + 40; x += 20) g.lineTo(x, y + Math.sin((x / s.W) * TAU * waves + phase) * amp + Math.sin((x / s.W) * TAU * waves * 2.3 + phase * 2) * amp * 0.3);
    g.lineTo(s.W + 40, s.H + 40);
  });
}

export function cloud(g: G, x: number, y: number, r: number, c = '#fff'): void {
  sheet(g, c, () => {
    for (const [dx, dy, k] of [[-1.1, 0.15, 0.6], [-0.35, -0.3, 0.85], [0.5, -0.12, 0.72], [1.15, 0.2, 0.5], [0, 0.25, 0.8]]) { g.moveTo(x + dx * r + k * r, y + dy * r); g.arc(x + dx * r, y + dy * r, k * r, 0, TAU); }
  }, 8);
}

export function flower(g: G, x: number, y: number, r: number, petal: string, heart = '#ffd23f', stem = 0): void {
  if (stem) {
    g.strokeStyle = '#2f8f5b';
    g.lineWidth = r * 0.28;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + r * 0.5, y + stem * 0.5, x, y + stem);
    g.stroke();
    g.fillStyle = '#3aa76b';
    g.beginPath();
    g.ellipse(x + r * 0.75, y + stem * 0.6, r * 0.7, r * 0.28, -0.6, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 6; i++) disc(g, x + Math.cos((i / 6) * TAU) * r * 0.72, y + Math.sin((i / 6) * TAU) * r * 0.72, r * 0.5, petal);
  disc(g, x, y, r * 0.46, heart);
}

export function star(g: G, x: number, y: number, r: number, c: string, rot = 0): void {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + (i / 10) * TAU - Math.PI / 2, k = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  g.fill();
}

export function heart(g: G, x: number, y: number, r: number, c: string): void {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(x, y + r);
  g.bezierCurveTo(x - r * 1.6, y - r * 0.1, x - r * 0.8, y - r * 1.2, x, y - r * 0.4);
  g.bezierCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.6, y - r * 0.1, x, y + r);
  g.fill();
}

export function note(g: G, x: number, y: number, r: number, c: string): void {
  g.strokeStyle = c;
  g.lineWidth = r * 0.25;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x + r * 0.45, y);
  g.lineTo(x + r * 0.45, y - r * 1.9);
  g.quadraticCurveTo(x + r * 1.3, y - r * 1.6, x + r * 1.1, y - r * 0.8);
  g.stroke();
  disc(g, x, y, r * 0.55, c, r * 0.42);
}

/** Soft shade under a figure. */
export function shade(g: G, x: number, y: number, r: number, a = 0.18): void { disc(g, x, y, r, `rgba(10,30,45,${a})`, r * 0.16); }

export interface Bit { x: number; y: number; vx: number; vy: number; g?: number; life: number; age?: number; r: number; paint: (g: G, x: number, y: number, r: number, k: number) => void }

/** Short-lived things: bubbles, hearts, confetti. */
export class Bits {
  private list: Bit[] = [];
  add(b: Bit): void { if (this.list.length < 160) this.list.push({ ...b, age: 0 }); }
  frame(g: G, dt: number): void {
    this.list = this.list.filter((b) => {
      b.age = b.age! + dt;
      if (b.age > b.life) return false;
      b.vy += (b.g ?? 0) * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const k = b.age / b.life;
      g.save();
      g.globalAlpha = clamp01((1 - k) * 3);
      b.paint(g, b.x, b.y, b.r * ease(b.age * 6), k);
      g.restore();
      return true;
    });
  }
}
