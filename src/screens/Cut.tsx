import { useEffect, useRef, useState } from 'preact/hooks';
import { type Book, addArt, newId } from '../book/model.ts';
import type { Drawing } from '../content/types.ts';
import { CutoutClient } from '../cutout/client.ts';
import type { RgbaImage } from '../cutout/cutout.ts';
import { setPhoto, takePhoto } from '../cutout/photo.ts';
import { putArtInBook } from '../storage/db.ts';
import { sfx } from '../animation/sound.ts';
import { go } from '../ui/nav.ts';
import { Bar, Btn } from '../ui/parts.tsx';

type Area = { mask: Uint8Array; w: number; h: number; found: boolean };
const SAVE_SIDE = 900;

function paint(canvas: HTMLCanvasElement, img: RgbaImage): void {
  canvas.width = img.width;
  canvas.height = img.height;
  canvas.getContext('2d')!.putImageData(new ImageData(img.data as Uint8ClampedArray<ArrayBuffer>, img.width, img.height), 0, 0);
}

async function toPng(img: RgbaImage): Promise<{ blob: Blob; w: number; h: number }> {
  const full = document.createElement('canvas');
  paint(full, img);
  const f = Math.min(1, SAVE_SIDE / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * f);
  c.height = Math.round(img.height * f);
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(full, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png'));
  if (!blob) throw new Error('png');
  return { blob, w: c.width, h: c.height };
}

export function CutScreen({ book, d, reload }: { book: Book; d: Drawing; reload: () => Promise<void> }) {
  const [photo] = useState(takePhoto);
  const client = useRef<CutoutClient | null>(null);
  const area = useRef<Area | null>(null);
  const result = useRef<RgbaImage | null>(null);
  const view = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'work' | 'good' | 'none' | 'saving' | 'failed'>('work');
  const [fix, setFix] = useState(false);
  const [bias, setBias] = useState(0);
  const [tool, setTool] = useState<'add' | 'cut'>('cut');
  const run = useRef(0);

  const again = () => { setPhoto(null); go({ s: 'snap', book: book.id, drawing: d.id }, true); };

  const cut = async () => {
    const a = area.current;
    if (!a || !client.current) return;
    const mine = ++run.current;
    const img = await client.current.cut(a.mask);
    if (mine !== run.current) return;
    result.current = img;
    if (img && view.current) paint(view.current, img);
    setState(img ? 'good' : 'none');
  };

  const find = async (b: number) => {
    if (!client.current) return;
    const mine = ++run.current;
    const r = await client.current.find(b);
    if (mine !== run.current) return;
    area.current = r;
    return r;
  };

  useEffect(() => {
    if (!photo) { again(); return; }
    setPhoto(null);
    const c = new CutoutClient();
    client.current = c;
    (async () => {
      await c.load({ data: photo.data, width: photo.width, height: photo.height });
      const r = await find(0);
      if (!r) return;
      if (!r.found) { setState('none'); return; }
      await cut();
      sfx.pop();
    })().catch(() => setState('failed'));
    return () => { run.current = -1e9; c.close(); client.current = null; };
  }, []);

  /** Correction view: the photo, with everything that will be thrown away veiled. */
  const veil = () => {
    const c = view.current, a = area.current;
    if (!c || !a || !photo) return;
    c.width = photo.width;
    c.height = photo.height;
    const g = c.getContext('2d')!;
    g.putImageData(photo, 0, 0);
    const m = document.createElement('canvas');
    m.width = a.w;
    m.height = a.h;
    const px = new ImageData(a.w, a.h);
    for (let i = 0; i < a.mask.length; i++) if (!a.mask[i]) { px.data[i * 4] = 23; px.data[i * 4 + 1] = 94; px.data[i * 4 + 2] = 99; px.data[i * 4 + 3] = 205; }
    m.getContext('2d')!.putImageData(px, 0, 0);
    g.drawImage(m, 0, 0, c.width, c.height);
  };

  useEffect(() => { if (fix) veil(); else if (result.current && view.current) paint(view.current, result.current); }, [fix]);

  const stroke = (e: PointerEvent) => {
    const a = area.current, c = view.current;
    if (!fix || !a || !c || e.buttons === 0) return;
    const box = c.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * a.w, y = ((e.clientY - box.top) / box.height) * a.h;
    const r = (22 / box.width) * a.w;
    for (let yy = Math.max(0, Math.floor(y - r)); yy <= Math.min(a.h - 1, y + r); yy++) for (let xx = Math.max(0, Math.floor(x - r)); xx <= Math.min(a.w - 1, x + r); xx++) {
      if ((xx - x) ** 2 + (yy - y) ** 2 <= r * r) a.mask[yy * a.w + xx] = tool === 'add' ? 1 : 0;
    }
    veil();
  };

  const save = async () => {
    if (!result.current) return;
    setState('saving');
    try {
      const png = await toPng(result.current);
      const art = { id: newId(), book: book.id, drawing: d.id, ...png, flip: false, created: Date.now() };
      const placed = addArt(book, art);
      await putArtInBook(art, placed.book);
      setPhoto(null);
      await reload();
      go({ s: 'play', book: book.id, art: art.id, fresh: placed.page }, true);
    } catch { setState('failed'); }
  };

  return (
    <main class="screen">
      <Bar title={fix ? 'מתקנים את הגזירה' : state === 'work' ? 'גוזרים את הציור…' : 'הציור שלך נגזר!'} back={again} />
      <div class="cutting">
        <div class={`stagebox ${state} ${fix ? 'fixing' : ''}`}>
          <canvas ref={view} role="img" aria-label="הציור הגזור"
            onPointerDown={(e) => { if (fix) { e.currentTarget.setPointerCapture(e.pointerId); stroke(e); } }} onPointerMove={stroke} />
          {state === 'work' && <p class="busy">רק רגע…</p>}
          {state === 'none' && !fix && <p class="busy">לא מצאנו ציור בתמונה. כדאי לצלם שוב במקום מואר, מקרוב.</p>}
        </div>
        <div class="tell">
          {!fix && state === 'good' && <>
            <p class="say small">כל מה שמסביב נעלם, ונשאר רק הציור. נראה טוב?</p>
            <div class="row">
              <Btn kind="main" icon="wand" onClick={() => void save()}>להפעיל קסם!</Btn>
              <Btn icon="camera" onClick={again}>לצלם שוב</Btn>
            </div>
            <button type="button" class="link" onClick={() => setFix(true)}>תיקון קטן</button>
          </>}
          {!fix && state === 'saving' && <p class="say small">שומרים בספר…</p>}
          {!fix && (state === 'none' || state === 'failed') && <>
            {state === 'failed' && <p class="oops" role="alert">משהו השתבש ולא שמרנו את הציור. כדאי לנסות שוב.</p>}
            <div class="row">
              {result.current && state === 'failed' && <Btn kind="main" icon="again" onClick={() => void save()}>לנסות שוב</Btn>}
              <Btn kind={result.current ? 'soft' : 'main'} icon="camera" onClick={again}>לצלם שוב</Btn>
            </div>
          </>}
          {fix && <>
            <p class="fine">מעבירים אצבע על התמונה. מה שמכוסה בירוק כהה יימחק.</p>
            <div class="row">
              <Btn icon="eraser" pressed={tool === 'cut'} onClick={() => setTool('cut')}>למחוק</Btn>
              <Btn icon="brush" pressed={tool === 'add'} onClick={() => setTool('add')}>להחזיר</Btn>
            </div>
            <label class="slide">לקחת פחות <input type="range" min="-1" max="1" step="0.25" value={bias} aria-label="כמה לקחת מהציור"
              onChange={async (e) => { const v = Number(e.currentTarget.value); setBias(v); if (await find(v)) veil(); }} /> יותר</label>
            <Btn kind="main" icon="check" onClick={async () => { await cut(); setFix(false); }}>סיימתי לתקן</Btn>
          </>}
        </div>
      </div>
    </main>
  );
}
