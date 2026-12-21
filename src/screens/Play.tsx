import { useEffect, useRef, useState } from 'preact/hooks';
import { SCENES } from '../animation/scenes/index.ts';
import type { Stage } from '../animation/kit.ts';
import { Puppet } from '../animation/puppet.ts';
import { hush, isMuted, setMuted } from '../animation/sound.ts';
import type { Book } from '../book/model.ts';
import { drawingById } from '../content/drawings/index.ts';
import { putArt } from '../storage/db.ts';
import { go } from '../ui/nav.ts';
import { Bar, Btn } from '../ui/parts.tsx';
import { rememberArt, useArt } from '../ui/useArt.ts';

export function Play({ book, artId, fresh }: { book: Book; artId: string; fresh?: number }) {
  const got = useArt(artId);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pup = useRef<Puppet | null>(null);
  const [flip, setFlip] = useState(false);
  const [mute, setMute] = useState(isMuted);
  const [bad, setBad] = useState(false);
  const art = got?.art ?? null;

  useEffect(() => {
    if (!got) return;
    if (!art) { setBad(true); return; }
    let live = true;
    let raf = 0;
    let cleanup = () => {};
    const img = new Image();
    img.src = got.url;
    img.decode().then(() => {
      const c = canvas.current;
      if (!live || !c) return;
      const p = new Puppet(img, art.w, art.h);
      p.flip = art.flip;
      setFlip(art.flip);
      pup.current = p;
      const scene = SCENES[art.drawing].make();
      const g = c.getContext('2d')!;
      const back = document.createElement('canvas');
      let stage: Stage = { W: 1, H: 1 }, k = 1;
      // Stage units: at least 1000 by 760 always fits, whatever the shape of the screen.
      const fit = () => {
        const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
        if (!w || !h) return;
        c.width = back.width = Math.round(w * dpr);
        c.height = back.height = Math.round(h * dpr);
        k = Math.min(c.width / 1000, c.height / 760);
        stage = { W: c.width / k, H: c.height / k };
        const b = back.getContext('2d')!;
        b.setTransform(k, 0, 0, k, 0, 0);
        scene.backdrop(b, stage);
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(c);
      let last = performance.now(), t = 0;
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += dt;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(back, 0, 0);
        g.setTransform(k, 0, 0, k, 0, 0);
        scene.frame({ g, ...stage, t, dt, pup: p });
      };
      raf = requestAnimationFrame(loop);
      const tap = (e: PointerEvent) => { const r = c.getBoundingClientRect(); scene.tap(((e.clientX - r.left) / r.width) * stage.W, ((e.clientY - r.top) / r.height) * stage.H, stage); };
      c.addEventListener('pointerdown', tap);
      cleanup = () => { ro.disconnect(); c.removeEventListener('pointerdown', tap); p.close(); pup.current = null; };
    }).catch(() => { if (live) setBad(true); });
    const quiet = () => { if (document.hidden) hush(); };
    document.addEventListener('visibilitychange', quiet);
    return () => { live = false; cancelAnimationFrame(raf); cleanup(); document.removeEventListener('visibilitychange', quiet); };
  }, [got]);

  const turn = () => {
    if (!art || !pup.current) return;
    const f = !flip;
    pup.current.flip = f;
    setFlip(f);
    const next = { ...art, flip: f };
    rememberArt(next);
    void putArt(next).catch(() => {});
  };

  return (
    <main class="screen play">
      <Bar title={art ? `${drawingById(art.drawing).name} של ${book.name}` : 'הציור שלי'} back={fresh === undefined ? () => history.back() : undefined}>
        <Btn icon="flip" label="הציור פונה לצד השני" onClick={turn} />
        <Btn icon={mute ? 'mute' : 'sound'} label={mute ? 'להפעיל צלילים' : 'להשתיק'} pressed={mute} onClick={() => { setMuted(!mute); setMute(!mute); }} />
        <Btn kind="main" icon="book" onClick={() => (fresh === undefined ? history.back() : go({ s: 'book', book: book.id, page: fresh }, true))}>לספר שלי</Btn>
      </Bar>
      <div class="theatre">
        {bad ? <p class="busy">הציור הזה לא נמצא בטאבלט.</p> : <canvas ref={canvas} role="img" aria-label="הציור שלי בתנועה" />}
        {art && !bad && <p class="hint">{SCENES[art.drawing].hint}</p>}
      </div>
    </main>
  );
}
