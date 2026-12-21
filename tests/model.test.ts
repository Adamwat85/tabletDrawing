import { describe, expect, it } from 'vitest';
import { NAME_MAX, addArt, cleanName, moveToPage, newBook, placeItem, restack, reviveBook, updatePage } from '../src/book/model.ts';
import { DRAWINGS } from '../src/content/drawings/index.ts';
import { mirror } from '../src/content/types.ts';

const art = (id: string) => ({ id, w: 800, h: 600 });

describe('book', () => {
  it('starts with a cover and two pages', () => { const b = newBook(' נועה ', '#2e9e6b'); expect(b.name).toBe('נועה'); expect(b.pages).toHaveLength(3); });
  it('cleans names', () => {
    expect(cleanName('\u202eנועה\u0000  לב')).toBe('נועה לב');
    expect(cleanName('א'.repeat(99))).toHaveLength(NAME_MAX);
  });
  it('puts each new drawing on its own page and adds pages as needed', () => {
    let b = newBook('א', '#2e9e6b');
    const at: number[] = [];
    for (const id of ['a', 'b', 'c', 'd']) { const r = addArt(b, art(id)); b = r.book; at.push(r.page); }
    expect(at).toEqual([1, 2, 3, 4]);
    expect(b.pages).toHaveLength(5);
    expect(b.pages[0].items).toHaveLength(0);
  });
  it('moves an item between pages without losing or doubling it', () => {
    const { book } = addArt(newBook('א', '#2e9e6b'), art('a'));
    const it0 = book.pages[1].items[0];
    const m = moveToPage(book, it0.id, book.pages[1].id, book.pages[2].id);
    expect(m.pages[1].items).toHaveLength(0);
    expect(m.pages[2].items).toEqual([it0]);
    expect(moveToPage(book, it0.id, book.pages[1].id, 'nowhere')).toBe(book);
  });
  it('restacks and keeps items on the page', () => {
    const { book } = addArt(addArt(newBook('א', '#2e9e6b'), art('a')).book, art('b'));
    const two = [book.pages[1].items[0], book.pages[2].items[0]];
    expect(restack(two, two[0].id, 1).map((t) => t.ref)).toEqual(['b', 'a']);
    expect(restack(two, two[0].id, -1)).toBe(two);
    const p = placeItem({ ...two[0], x: 9, y: -4, size: 50 });
    expect([p.x, p.y, p.size]).toEqual([0.97, 0.03, 1.4]);
    expect(updatePage(book, 'none', () => { throw new Error('no'); }).pages).toHaveLength(book.pages.length);
  });
  it('repairs damaged data from storage', () => {
    expect(reviveBook(null)).toBeNull();
    expect(reviveBook({ id: 'x' })).toBeNull();
    const b = reviveBook({ id: 'x', name: 5, colour: 'url(evil)', pages: [{ paper: 'nope', items: [{ id: 'a', ref: 'r', kind: 'art', x: NaN, size: 'big' }, { kind: 'script' }, null] }] })!;
    expect(b.colour).toMatch(/^#/);
    expect(b.pages[0].items).toHaveLength(1);
    expect(b.pages[0].items[0].x).toBe(0.5);
    expect(b.pages.length).toBeGreaterThan(1);
  });
});

describe('drawings', () => {
  it('has eight, each with a sensible number of steps', () => {
    expect(new Set(DRAWINGS.map((d) => d.id)).size).toBe(8);
    for (const d of DRAWINGS) { expect(d.steps.length).toBeGreaterThanOrEqual(8); expect(d.steps.length).toBeLessThanOrEqual(10); }
  });
  it('has vowel marks on every instruction and valid lines on every step but colouring', () => {
    for (const d of DRAWINGS) d.steps.forEach((s, i) => {
      for (const word of s.text.replace(/[,.:!]/g, '').split(' ')) expect(word, `${d.id} ${i}`).toMatch(/[\u05b0-\u05bc\u05c1\u05c2]/);
      expect(s.strokes.length > 0).toBe(i < d.steps.length - 1);
      for (const k of s.strokes) { expect(k.d).toMatch(/^M[\d\sMLCQZ.-]+$/); expect(k.d).not.toContain('NaN'); }
    });
  });
  it('mirrors paths', () => { expect(mirror('M10 20C30 40 50 60 70 80Z')).toBe('M390 20C370 40 350 60 330 80Z'); });
});
