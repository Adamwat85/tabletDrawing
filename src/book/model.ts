import type { DrawingId } from '../content/types.ts';
import { isDrawingId } from '../content/drawings/index.ts';

export const NAME_MAX = 20;
export const COVERS = ['#e4572e', '#f2a900', '#2e9e6b', '#2f7fd1', '#8a5cd1', '#e0559a'] as const;
export const PAPERS = ['white', 'dots', 'sky', 'grass', 'pink', 'night'] as const;
export type Paper = (typeof PAPERS)[number];

/** Something placed on a page. x and y are the centre, as a share of page width and height; size is a share of page width. */
export interface Item {
  id: string;
  kind: 'art' | 'sticker';
  ref: string;
  x: number;
  y: number;
  size: number;
  rot: number;
  flip: boolean;
}

export interface Page { id: string; paper: Paper; items: Item[] }

/** pages[0] is the cover. */
export interface Book { id: string; name: string; colour: string; created: number; pages: Page[] }

export interface Art { id: string; book: string; drawing: DrawingId; blob: Blob; w: number; h: number; flip: boolean; created: number }

/** Works without a secure context too, unlike crypto.randomUUID. */
export function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function cleanName(raw: string): string {
  // Control, zero-width and direction-override characters can garble or spoof the cover.
  return raw.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX);
}

export const newPage = (): Page => ({ id: newId(), paper: 'white', items: [] });

export function newBook(name: string, colour: string): Book {
  return { id: newId(), name: cleanName(name), colour, created: Date.now(), pages: [newPage(), newPage(), newPage()] };
}

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function placeItem(it: Item): Item {
  return { ...it, x: clamp(it.x, 0.03, 0.97), y: clamp(it.y, 0.03, 0.97), size: clamp(it.size, 0.08, 1.4) };
}

export function updatePage(book: Book, pageId: string, fn: (p: Page) => Page): Book {
  return { ...book, pages: book.pages.map((p) => (p.id === pageId ? fn(p) : p)) };
}

/** Puts a new drawing on the first page without a drawing, adding a page when all are taken. */
export function addArt(book: Book, art: Pick<Art, 'id' | 'w' | 'h'>): { book: Book; page: number } {
  const size = clamp(art.w >= art.h ? 0.8 : (0.8 * art.w) / art.h, 0.3, 0.8);
  const item: Item = { id: newId(), kind: 'art', ref: art.id, x: 0.5, y: 0.5, size, rot: 0, flip: false };
  let page = book.pages.findIndex((p, i) => i > 0 && !p.items.some((t) => t.kind === 'art'));
  const pages = [...book.pages];
  if (page < 0) { pages.push(newPage()); page = pages.length - 1; }
  pages[page] = { ...pages[page], items: [...pages[page].items, item] };
  return { book: { ...book, pages }, page };
}

export function moveToPage(book: Book, itemId: string, from: string, to: string): Book {
  const item = book.pages.find((p) => p.id === from)?.items.find((t) => t.id === itemId);
  if (!item || from === to || !book.pages.some((p) => p.id === to)) return book;
  return { ...book, pages: book.pages.map((p) => (p.id === from ? { ...p, items: p.items.filter((t) => t.id !== itemId) } : p.id === to ? { ...p, items: [...p.items, item] } : p)) };
}

export function restack(items: Item[], id: string, dir: 1 | -1): Item[] {
  const i = items.findIndex((t) => t.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= items.length) return items;
  const out = [...items];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Accepts whatever is in storage and returns a well-formed book, or null. */
export function reviveBook(raw: unknown): Book | null {
  const b = raw as Partial<Book> | null;
  if (!b || !str(b.id) || !Array.isArray(b.pages)) return null;
  const pages = b.pages.map((p): Page => ({
    id: str(p?.id) || newId(),
    paper: PAPERS.includes(p?.paper) ? p.paper : 'white',
    items: (Array.isArray(p?.items) ? p.items : [])
      .filter((t) => t && str(t.id) && str(t.ref) && (t.kind === 'art' || t.kind === 'sticker'))
      .map((t) => placeItem({ id: t.id, kind: t.kind, ref: t.ref, x: num(t.x, 0.5), y: num(t.y, 0.5), size: num(t.size, 0.3), rot: num(t.rot, 0), flip: t.flip === true })),
  }));
  while (pages.length < 2) pages.push(newPage());
  return { id: b.id!, name: cleanName(str(b.name)), colour: (COVERS as readonly string[]).includes(str(b.colour)) ? b.colour! : COVERS[0], created: num(b.created, 0), pages };
}

export function reviveArt(raw: unknown): Art | null {
  const a = raw as Partial<Art> | null;
  if (!a || !str(a.id) || !(a.blob instanceof Blob) || !isDrawingId(a.drawing)) return null;
  return { id: a.id!, book: str(a.book), drawing: a.drawing, blob: a.blob, w: num(a.w, 1), h: num(a.h, 1), flip: a.flip === true, created: num(a.created, 0) };
}
