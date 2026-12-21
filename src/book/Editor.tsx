import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../animation/sound.ts';
import { deleteArtFromBook } from '../storage/db.ts';
import { Ask, Bar, Btn } from '../ui/parts.tsx';
import { forgetArt } from '../ui/useArt.ts';
import { ItemView, PageFrame } from './PageView.tsx';
import { type Book, type Item, PAPERS, type Page, moveToPage, newId, placeItem, restack, updatePage } from './model.ts';
import { STICKERS, StickerArt } from './stickers.tsx';

const PAPER_NAMES = { white: 'לבן', dots: 'נקודות', sky: 'שמיים', grass: 'דשא', pink: 'ורוד', night: 'לילה' } as const;
type Grab = { item: Item; mode: 'move' | 'handle'; at: Map<number, { x: number; y: number }> };

export function Editor({ book, index, change, done }: { book: Book; index: number; change: (b: Book) => void; done: () => void }) {
  const page = book.pages[index];
  const [sel, setSel] = useState<string | null>(null);
  const [moving, setMoving] = useState<Item | null>(null);
  const [past, setPast] = useState<Page[]>([]);
  const [ask, setAsk] = useState<'drop' | 'send' | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab | null>(null);
  const fingers = useRef(new Map<number, { x: number; y: number }>());
  const latest = useRef<Item | null>(null);

  const items = page.items.map((t) => (moving && t.id === moving.id ? moving : t));
  const chosen = items.find((t) => t.id === sel) ?? null;

  const commit = (fn: (p: Page) => Page) => { setPast((h) => [...h.slice(-19), page]); change(updatePage(book, page.id, fn)); };
  const patch = (id: string, fn: (t: Item) => Item) => commit((p) => ({ ...p, items: p.items.map((t) => (t.id === id ? placeItem(fn(t)) : t)) }));

  const regrab = (mode: Grab['mode'], item: Item) => { grab.current = { item, mode, at: new Map(fingers.current) }; };

  const down = (e: PointerEvent) => {
    const el = e.target as Element;
    const handle = el.closest('[data-handle]');
    const id = handle ? sel : el.closest('[data-item]')?.getAttribute('data-item') ?? null;
    if (!fingers.current.size && !id) { setSel(null); return; }
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    board.current?.setPointerCapture(e.pointerId);
    e.preventDefault();
    const cur = grab.current ? latest.current ?? grab.current.item : items.find((t) => t.id === id);
    if (!cur) return;
    setSel(cur.id);
    latest.current = cur;
    regrab(handle ? 'handle' : grab.current?.mode ?? 'move', cur);
  };

  const move = (e: PointerEvent) => {
    const g = grab.current;
    if (!g || !fingers.current.has(e.pointerId) || !board.current) return;
    fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const box = board.current.getBoundingClientRect();
    const ids = [...g.at.keys()].slice(0, 2);
    const was = ids.map((i) => g.at.get(i)!), now = ids.map((i) => fingers.current.get(i) ?? g.at.get(i)!);
    let next = g.item;
    if (ids.length > 1) {
      const v0 = { x: was[1].x - was[0].x, y: was[1].y - was[0].y }, v1 = { x: now[1].x - now[0].x, y: now[1].y - now[0].y };
      const mid = (p: { x: number; y: number }[]) => ({ x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 });
      const a = mid(was), b = mid(now);
      next = { ...g.item, x: g.item.x + (b.x - a.x) / box.width, y: g.item.y + (b.y - a.y) / box.height, size: (g.item.size * Math.hypot(v1.x, v1.y)) / Math.max(20, Math.hypot(v0.x, v0.y)), rot: g.item.rot + Math.atan2(v1.y, v1.x) - Math.atan2(v0.y, v0.x) };
    } else if (g.mode === 'handle') {
      const cx = box.left + g.item.x * box.width, cy = box.top + g.item.y * box.height;
      const p = { x: was[0].x - cx, y: was[0].y - cy }, q = { x: now[0].x - cx, y: now[0].y - cy };
      next = { ...g.item, size: (g.item.size * Math.hypot(q.x, q.y)) / Math.max(10, Math.hypot(p.x, p.y)), rot: g.item.rot + Math.atan2(q.y, q.x) - Math.atan2(p.y, p.x) };
    } else next = { ...g.item, x: g.item.x + (now[0].x - was[0].x) / box.width, y: g.item.y + (now[0].y - was[0].y) / box.height };
    latest.current = placeItem(next);
    setMoving(latest.current);
  };

  const up = (e: PointerEvent) => {
    if (!fingers.current.delete(e.pointerId) || !grab.current) return;
    if (fingers.current.size) { regrab('move', latest.current ?? grab.current.item); return; }
    const end = latest.current;
    grab.current = null;
    latest.current = null;
    setMoving(null);
    const before = end && page.items.find((t) => t.id === end.id);
    if (end && before && (before.x !== end.x || before.y !== end.y || before.size !== end.size || before.rot !== end.rot)) patch(end.id, () => end);
  };

  const remove = () => {
    if (!chosen) return;
    if (chosen.kind === 'art') { setAsk('drop'); return; }
    commit((p) => ({ ...p, items: p.items.filter((t) => t.id !== chosen.id) }));
    setSel(null);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!chosen || ask) return;
      const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
      if (step) { e.preventDefault(); patch(chosen.id, (t) => ({ ...t, x: t.x + step[0], y: t.y + step[1] })); } else if (e.key === 'Delete') remove();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  });

  const add = (ref: string) => {
    const it: Item = { id: newId(), kind: 'sticker', ref, x: 0.3 + Math.random() * 0.4, y: 0.25 + Math.random() * 0.5, size: 0.2, rot: (Math.random() - 0.5) * 0.4, flip: false };
    sfx.pop();
    commit((p) => ({ ...p, items: [...p.items, it] }));
    setSel(it.id);
  };

  const cover = index === 0;
  return (
    <main class="screen">
      <Bar title={cover ? 'מקשטים את הכריכה' : `מקשטים את עמוד ${index}`}>
        <Btn icon="undo" label="לבטל את השינוי האחרון" disabled={!past.length} onClick={() => { const p = past[past.length - 1]; setPast(past.slice(0, -1)); change(updatePage(book, page.id, () => p)); }} />
        <Btn kind="main" icon="check" onClick={done}>סיימתי</Btn>
      </Bar>
      <div class="studio">
        <div class="board-wrap">
          <div ref={board} class="board" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
            <PageFrame book={book} page={page} cover={cover}>
              {items.map((it) => <ItemView key={it.id} it={it} selected={it.id === sel}>{it.id === sel && <span class="handle" data-handle style={{ transform: `rotate(${-it.rot}rad)` }} />}</ItemView>)}
            </PageFrame>
          </div>
        </div>
        <div class="tray">
          <div class="tools" role="toolbar" aria-label="כלים">
            <Btn icon="up" label="להעביר קדימה" disabled={!chosen} onClick={() => chosen && commit((p) => ({ ...p, items: restack(p.items, chosen.id, 1) }))} />
            <Btn icon="down" label="להעביר אחורה" disabled={!chosen} onClick={() => chosen && commit((p) => ({ ...p, items: restack(p.items, chosen.id, -1) }))} />
            <Btn icon="flip" label="להפוך" disabled={!chosen} onClick={() => chosen && patch(chosen.id, (t) => ({ ...t, flip: !t.flip }))} />
            <Btn icon="move" label="להעביר לעמוד אחר" disabled={!chosen} onClick={() => setAsk('send')} />
            <Btn icon="trash" kind="danger" label="למחוק" disabled={!chosen} onClick={remove} />
          </div>
          <h2>מדבקות</h2>
          <div class="stickers">{STICKERS.map((s) => <button key={s.id} type="button" aria-label={`להוסיף ${s.name}`} onClick={() => add(s.id)}><StickerArt id={s.id} /></button>)}</div>
          {!cover && <>
            <h2>הדף</h2>
            <div class="papers">{PAPERS.map((p) => <button key={p} type="button" class={`paper-${p}`} aria-pressed={page.paper === p} aria-label={`דף ${PAPER_NAMES[p]}`} onClick={() => commit((q) => ({ ...q, paper: p }))} />)}</div>
          </>}
        </div>
      </div>
      {ask === 'drop' && chosen && (
        <Ask title="למחוק את הציור?" onClose={() => setAsk(null)}>
          <p>הציור וההנפשה שלו יימחקו, ואי אפשר להחזיר אותם.</p>
          <div class="row">
            <Btn kind="main" onClick={() => setAsk(null)}>לא, להשאיר</Btn>
            <Btn kind="danger" icon="trash" onClick={async () => {
              const next = updatePage(book, page.id, (p) => ({ ...p, items: p.items.filter((t) => t.id !== chosen.id) }));
              await deleteArtFromBook(chosen.ref, next);
              forgetArt(chosen.ref);
              setPast([]);
              setSel(null);
              setAsk(null);
              change(next);
            }}>למחוק</Btn>
          </div>
        </Ask>
      )}
      {ask === 'send' && chosen && (
        <Ask title="לאיזה עמוד להעביר?" onClose={() => setAsk(null)}>
          <div class="numbers">{book.pages.map((p, i) => i !== index && <Btn key={p.id} onClick={() => { change(moveToPage(book, chosen.id, page.id, p.id)); setPast([]); setSel(null); setAsk(null); }}>{i === 0 ? 'הכריכה' : String(i)}</Btn>)}</div>
        </Ask>
      )}
    </main>
  );
}
