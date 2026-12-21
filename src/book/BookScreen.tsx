import { useEffect, useRef, useState } from 'preact/hooks';
import { sfx } from '../animation/sound.ts';
import { go } from '../ui/nav.ts';
import { Bar, Btn } from '../ui/parts.tsx';
import { Editor } from './Editor.tsx';
import { ItemView, PageFrame } from './PageView.tsx';
import { type Book, clamp, newPage } from './model.ts';

/**
 * A Hebrew book: the spine is on the right of the closed cover and pages turn from left to right.
 * Sides are numbered 0 cover, 1 inside of the cover, 2 first page, and so on.
 * Opening k shows side 2k-1 on the right and side 2k on the left.
 */
const openingOf = (page: number) => (page <= 0 ? 0 : Math.floor((page + 2) / 2));

export function BookScreen({ book, start, change }: { book: Book; start?: number; change: (b: Book) => void }) {
  const sides = book.pages.length + 1;
  const last = Math.floor(sides / 2);
  const [k, setK] = useState(() => clamp(openingOf(start ?? 0), 0, last));
  const [turn, setTurn] = useState<{ b: number; p: number } | null>(null);
  const [edit, setEdit] = useState<number | null>(null);
  const spread = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const drag = useRef<{ id: number; x: number; t: number; moved: boolean } | null>(null);
  const live = useRef(turn);
  live.current = turn;

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const settle = (b: number, from: number, to: 0 | 1) => {
    cancelAnimationFrame(raf.current);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ms = calm ? 1 : 620 * Math.max(0.25, Math.abs(to - from));
    const t0 = performance.now();
    const tick = (now: number) => {
      const q = clamp((now - t0) / ms, 0, 1), e = 1 - (1 - q) ** 3;
      if (q < 1) { setTurn({ b, p: from + (to - from) * e }); raf.current = requestAnimationFrame(tick); } else { setTurn(null); setK(b + to); }
    };
    raf.current = requestAnimationFrame(tick);
  };
  const flip = (dir: 1 | -1) => {
    if (turn || k + dir < 0 || k + dir > last) return;
    sfx.page();
    if (dir > 0) settle(k, 0, 1); else settle(k - 1, 1, 0);
  };

  const down = (e: PointerEvent) => { if (!turn && e.isPrimary) drag.current = { id: e.pointerId, x: e.clientX, t: performance.now(), moved: false }; };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved) { if (Math.abs(dx) < 12) return; d.moved = true; spread.current?.setPointerCapture(e.pointerId); sfx.page(); }
    const f = clamp(Math.abs(dx) / (spread.current!.clientWidth * 0.8), 0, 1);
    if (dx > 0 && k < last) setTurn({ b: k, p: f }); else if (dx < 0 && k > 0) setTurn({ b: k - 1, p: 1 - f }); else setTurn(null);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    const now = live.current;
    if (!d?.moved || !now) return;
    const quick = performance.now() - d.t < 320, forward = now.b === k;
    const done = forward ? now.p > (quick ? 0.06 : 0.35) : now.p < (quick ? 0.94 : 0.65);
    settle(now.b, now.p, (forward ? done : !done) ? 1 : 0);
    e.preventDefault();
  };

  const face = (n: number) => {
    if (n < 0) return null;
    const i = n === 0 ? 0 : n - 1;
    if (n === 1 || !book.pages[i]) return n === 1 || n <= sides ? <div class="page lining" style={{ '--cover': book.colour }} /> : null;
    const p = book.pages[i];
    return (
      <PageFrame book={book} page={p} cover={i === 0}>
        {p.items.map((it) => <ItemView key={it.id} it={it} onTap={it.kind === 'art' ? () => { if (!live.current) go({ s: 'play', book: book.id, art: it.ref }); } : undefined} />)}
        {i > 0 && <span class="folio" aria-hidden="true">{i}</span>}
      </PageFrame>
    );
  };

  if (edit !== null && book.pages[edit]) return <Editor book={book} index={edit} change={change} done={() => { setK(openingOf(edit)); setEdit(null); }} />;

  const right = turn ? turn.b * 2 - 1 : k * 2 - 1;
  const left = turn ? turn.b * 2 + 2 : k * 2;
  const shut = turn ? (turn.b === 0 ? 1 - turn.p : 0) : k === 0 ? 1 : 0;
  const pageAt = (side: number) => (side === 0 ? 0 : side > 1 && book.pages[side - 1] ? side - 1 : null);
  const editable = [pageAt(k * 2 - 1), pageAt(k * 2)];
  const pencil = (i: number | null | undefined) => (i == null ? <span /> : <Btn icon="star" onClick={() => setEdit(i)}>{i === 0 ? 'לקשט את הכריכה' : `לקשט את עמוד ${i}`}</Btn>);

  return (
    <main class="screen">
      <Bar title={`הציורים של ${book.name}`} back={() => go({ s: 'who' })}>
        <Btn kind="main" icon="pencil" onClick={() => go({ s: 'pick', book: book.id })}>ציור חדש</Btn>
      </Bar>
      <div class="desk">
        <Btn icon="back" label="לדפדף אחורה" disabled={k === 0} onClick={() => flip(-1)} />
        <div class="book-wrap">
          <div ref={spread} class="spread" style={{ transform: `translateX(${shut * 25}%)` }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
            onClickCapture={(e) => { if (live.current) { e.stopPropagation(); e.preventDefault(); } }}>
            <div class="half right">{face(right)}</div>
            <div class="half left">{face(left)}</div>
            {turn && (
              <div class="leaf" style={{ transform: `rotateY(${turn.p * 180}deg)` }}>
                <div class="side front">{face(turn.b * 2)}</div>
                <div class="side rear">{face(turn.b * 2 + 1)}</div>
              </div>
            )}
          </div>
        </div>
        <Btn icon="next" label="לדפדף קדימה" disabled={k === last} onClick={() => flip(1)} />
      </div>
      <div class="desk-foot">
        {k === 0 ? pencil(0) : <>{pencil(editable[0])}{pencil(editable[1])}</>}
        {k === last && k > 0 && <Btn icon="plus" onClick={() => change({ ...book, pages: [...book.pages, newPage()] })}>עוד עמוד</Btn>}
      </div>
    </main>
  );
}
