import { useEffect, useRef, useState } from 'preact/hooks';
import type { Drawing } from '../content/types.ts';
import { PhotoError, photoFromFile, photoFromVideo, setPhoto } from '../cutout/photo.ts';
import { sfx } from '../animation/sound.ts';
import { go } from '../ui/nav.ts';
import { Bar, Btn } from '../ui/parts.tsx';

export function Snap({ book, d }: { book: string; d: Drawing }) {
  const video = useRef<HTMLVideoElement>(null);
  const pick = useRef<HTMLInputElement>(null);
  const shoot = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState<'wait' | 'on' | 'off'>('wait');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    let stream: MediaStream | null = null;
    let live = true;
    let asking = false;
    let resumed = false;
    const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
    const start = async () => {
      if (stream || asking || !live) return;
      if (!navigator.mediaDevices?.getUserMedia) { setCam('off'); return; }
      asking = true;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } } });
        // The child may have left, or switched to another app, while the permission question was open.
        if (!live || document.hidden) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s;
        const v = video.current!;
        v.srcObject = s;
        await v.play();
        if (live) setCam('on');
      } catch { stop(); if (live) setCam('off'); } finally {
        asking = false;
        if (live && !stream && !document.hidden && resumed) { resumed = false; void start(); }
      }
    };
    const seen = () => { if (document.hidden) stop(); else { resumed = asking; void start(); } };
    void start();
    document.addEventListener('visibilitychange', seen);
    return () => { live = false; stop(); document.removeEventListener('visibilitychange', seen); };
  }, []);

  const use = (p: ImageData) => { setPhoto(p); go({ s: 'cut', book, drawing: d.id }, true); };
  const fromFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    setMsg('');
    try { use(await photoFromFile(f)); } catch (err) {
      const why = err instanceof PhotoError ? err.message : '';
      setMsg(why === 'type' ? 'זה לא קובץ של תמונה. כדאי לבחור תמונה אחרת.' : why === 'size' ? 'התמונה גדולה מדי. כדאי לצלם שוב.' : 'לא הצלחנו לפתוח את התמונה. כדאי לצלם שוב.');
    }
  };

  return (
    <main class="screen">
      <Bar title="מצלמים את הציור" back={() => history.back()} />
      <div class="snap">
        <div class={`finder ${cam}`}>
          <video ref={video} playsInline muted aria-label="מה שהמצלמה רואה" />
          {cam === 'on' && <i class="corners" aria-hidden="true" />}
          {cam === 'wait' && <p>פותחים את המצלמה…</p>}
          {cam === 'off' && <div class="nocam"><p>המצלמה שבתוך האפליקציה לא זמינה כאן.</p><Btn kind="main" icon="camera" onClick={() => shoot.current?.click()}>לפתוח את מצלמת הטאבלט</Btn></div>}
        </div>
        <div class="tell">
          <ul class="tips">
            <li>מניחים את הדף במקום מואר, בלי צל.</li>
            <li>מחזיקים את הטאבלט ישר מעל הדף.</li>
            <li>כל הציור נכנס בתוך המסגרת.</li>
          </ul>
          {msg && <p class="oops" role="alert">{msg}</p>}
          <div class="row">
            {cam === 'on' && <Btn kind="main" icon="camera" onClick={() => { if (video.current?.videoWidth) { sfx.snap(); use(photoFromVideo(video.current)); } }}>לצלם!</Btn>}
            <Btn icon="picture" onClick={() => pick.current?.click()}>תמונה מהגלריה</Btn>
          </div>
        </div>
      </div>
      <input ref={pick} type="file" accept="image/*" hidden onChange={fromFile} data-testid="gallery" />
      <input ref={shoot} type="file" accept="image/*" capture="environment" hidden onChange={fromFile} />
    </main>
  );
}
