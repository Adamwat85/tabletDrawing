import { useState } from 'preact/hooks';
import { DRAWINGS } from '../content/drawings/index.ts';
import type { Drawing } from '../content/types.ts';
import { go } from '../ui/nav.ts';
import { Bar, Btn, Sketch } from '../ui/parts.tsx';

export function Pick({ book }: { book: string }) {
  return (
    <main class="screen">
      <Bar title="מה מציירים?" back={() => history.back()} />
      <div class="cards">
        {DRAWINGS.map((d) => (
          <button type="button" class="card" key={d.id} style={{ '--tint': d.tint }} onClick={() => go({ s: 'steps', book, drawing: d.id })}>
            <Sketch d={d} step={d.steps.length - 1} colour />
            <b>{d.name}</b>
          </button>
        ))}
      </div>
    </main>
  );
}

/** The step is kept in the history, so coming back from the camera or reloading continues from the same place. */
export function Steps({ book, d, start = 0 }: { book: string; d: Drawing; start?: number }) {
  const i = Math.max(0, Math.min(d.steps.length - 1, Math.trunc(Number(start)) || 0));
  const setI = (step: number) => go({ s: 'steps', book, drawing: d.id, step }, true);
  const [round, setRound] = useState(0);
  const last = d.steps.length - 1;
  return (
    <main class="screen">
      <Bar title={`מציירים ${d.name}`} back={() => history.back()}>
        <span class="count" aria-label={`שלב ${i + 1} מתוך ${last + 1}`}>{i + 1} / {last + 1}</span>
      </Bar>
      <div class="lesson">
        <div class="sheet"><Sketch key={`${i}-${round}`} d={d} step={i} colour={i === last} label={d.steps[i].text} /></div>
        <div class="tell">
          <p class="say" aria-live="polite">{d.steps[i].text}</p>
          <ol class="dots" aria-hidden="true">{d.steps.map((_, k) => <li key={k} class={k < i ? 'done' : k === i ? 'here' : ''} />)}</ol>
          <div class="row">
            <Btn icon="back" label="השלב הקודם" disabled={i === 0} onClick={() => setI(i - 1)} />
            {i < last && <Btn icon="again" label="להראות שוב" onClick={() => setRound(round + 1)} />}
            {i < last
              ? <Btn kind="main" icon="next" iconEnd onClick={() => setI(i + 1)}>ציירתי, הלאה</Btn>
              : <Btn kind="main" icon="camera" onClick={() => go({ s: 'snap', book, drawing: d.id })}>סיימתי, מצלמים!</Btn>}
          </div>
          {i === 0 && <p class="fine">כדאי לצייר על דף לבן וחלק, בגודל של כמעט כל הדף.</p>}
          {i < last && i > 0 && <button type="button" class="link" onClick={() => go({ s: 'snap', book, drawing: d.id })}>הציור שלי כבר מוכן</button>}
        </div>
      </div>
    </main>
  );
}
