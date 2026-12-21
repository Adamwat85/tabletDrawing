import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import { sfx } from '../animation/sound.ts';
import type { Drawing } from '../content/types.ts';
import { Icon, type IconName } from './Icon.tsx';

export function Btn(p: { icon?: IconName; children?: ComponentChildren; label?: string; onClick: () => void; kind?: 'main' | 'soft' | 'bare' | 'danger'; disabled?: boolean; pressed?: boolean; iconEnd?: boolean }) {
  return (
    <button type="button" class={`btn ${p.kind ?? 'soft'} ${p.children ? '' : 'round'}`} aria-label={p.label} title={p.children ? undefined : p.label} aria-pressed={p.pressed} disabled={p.disabled} onClick={() => { sfx.tap(); p.onClick(); }}>
      {p.icon && !p.iconEnd && <Icon n={p.icon} />}
      {p.children && <span>{p.children}</span>}
      {p.icon && p.iconEnd && <Icon n={p.icon} />}
    </button>
  );
}

export function Bar({ title, back, children }: { title: string; back?: () => void; children?: ComponentChildren }) {
  return (
    <header class="bar">
      {back && <Btn icon="back" label="חזרה" onClick={back} />}
      <h1>{title}</h1>
      <div class="bar-end">{children}</div>
    </header>
  );
}

/** Question box. Uses the native dialog element for focus handling and Escape. */
export function Ask({ title, children, onClose }: { title: string; children: ComponentChildren; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} class="ask" onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div class="ask-in">
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}

/** The drawing up to a given step. New lines draw themselves in the accent colour. */
export function Sketch({ d, step, colour = false, label }: { d: Drawing; step: number; colour?: boolean; label?: string }) {
  const lines = d.steps.slice(0, step + 1).flatMap((s, i) => s.strokes.map((k) => ({ k, now: !colour && i === step })));
  const order = lines.map((l, i) => ({ ...l, i })).sort((a, b) => (a.k.z ?? 0) - (b.k.z ?? 0) || a.i - b.i);
  const first = lines.findIndex((l) => l.now);
  const each = Math.min(0.55, 2.2 / Math.max(1, lines.length - first));
  return (
    <svg class="sketch" viewBox="0 0 400 400" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'}>
      {order.map(({ k, now, i }) => (
        <path
          key={i} d={k.d} pathLength={1}
          class={now ? 'line now' : 'line'}
          fill={k.dot ? 'currentColor' : k.fill ? (colour ? k.fill : 'var(--paper)') : 'none'}
          style={now ? { animationDelay: `${(i - first) * each}s`, animationDuration: `${Math.max(0.35, each * 1.2)}s` } : undefined}
        />
      ))}
    </svg>
  );
}
