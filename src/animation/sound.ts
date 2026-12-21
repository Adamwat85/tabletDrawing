/** All sounds are made on the spot from oscillators and noise, so there are no audio files. */
let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
try { muted = localStorage.getItem('muted') === '1'; } catch { /* storage may be blocked */ }

function ctx(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ac) { ac = new AudioContext(); master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination); }
    if (ac.state !== 'running') void ac.resume().catch(() => {});
    return ac;
  } catch { return null; }
}

export const isMuted = (): boolean => muted;
export function setMuted(m: boolean): void {
  muted = m;
  try { localStorage.setItem('muted', m ? '1' : '0'); } catch { /* not remembered */ }
  if (m) void ac?.suspend().catch(() => {}); else ctx();
}
export function hush(): void { if (ac?.state === 'running') void ac.suspend().catch(() => {}); }

function tone(f0: number, f1: number, len: number, vol: number, type: OscillatorType = 'sine', delay = 0): void {
  const a = ctx();
  if (!a || !master) return;
  const t = a.currentTime + delay, o = a.createOscillator(), v = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.02, len / 4));
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(v).connect(master);
  o.start(t);
  o.stop(t + len + 0.05);
}

let noiseBuf: AudioBuffer | null = null;
function noise(freq: number, q: number, len: number, vol: number, delay = 0, to = freq): void {
  const a = ctx();
  if (!a || !master) return;
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), v = a.createGain();
  s.buffer = noiseBuf;
  s.loop = true;
  f.type = 'bandpass';
  f.frequency.setValueAtTime(freq, t);
  f.frequency.exponentialRampToValueAtTime(to, t + len);
  f.Q.value = q;
  v.gain.setValueAtTime(0.0001, t);
  v.gain.linearRampToValueAtTime(vol, t + len * 0.3);
  v.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(v).connect(master);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.05);
}

export const sfx = {
  tap: () => tone(520, 700, 0.07, 0.12),
  pop: () => { tone(300, 900, 0.12, 0.3); tone(700, 1400, 0.16, 0.15, 'sine', 0.08); },
  snap: () => { noise(3000, 1, 0.05, 0.5); noise(1800, 1, 0.07, 0.4, 0.09); },
  page: () => noise(900, 0.7, 0.28, 0.35, 0, 2600),
  bubble: () => { for (let i = 0; i < 5; i++) tone(320 + Math.random() * 300, 900 + Math.random() * 500, 0.09, 0.16, 'sine', i * 0.07); },
  purr: () => { for (let i = 0; i < 40; i++) { const breath = 0.5 + 0.5 * Math.sin((i / 40) * Math.PI * 2 - 1.5); tone(62, 48, 0.045, 0.32 * (0.35 + breath), 'sawtooth', i * 0.043); noise(240, 1.4, 0.04, 0.22 * (0.3 + breath), i * 0.043); } },
  meow: () => { tone(520, 860, 0.18, 0.16, 'triangle'); tone(860, 430, 0.42, 0.16, 'triangle', 0.17); },
  bark: () => { for (const d of [0, 0.24]) { tone(460, 170, 0.13, 0.35, 'sawtooth', d); noise(900, 1.2, 0.1, 0.4, d, 400); } },
  hoof: () => { noise(420, 3, 0.05, 0.4); tone(170, 90, 0.05, 0.25); },
  neigh: () => { for (let i = 0; i < 9; i++) tone(980 - i * 60 + (i % 2) * 120, 900 - i * 62, 0.075, 0.13, 'sawtooth', i * 0.065); },
  flutter: () => { for (let i = 0; i < 4; i++) noise(1500, 1, 0.06, 0.2, i * 0.09, 700); },
  shell: () => { tone(240, 110, 0.12, 0.3, 'triangle'); tone(420, 640, 0.16, 0.18, 'sine', 0.95); },
  sparkle: () => [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, f, 0.3, 0.1, 'sine', i * 0.07)),
  whoosh: () => noise(500, 0.8, 0.5, 0.35, 0, 1900),
  note: (f: number) => { tone(f, f, 0.42, 0.13, 'triangle'); tone(f * 2, f * 2, 0.25, 0.035); },
};
