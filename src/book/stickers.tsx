import { oval } from '../content/types.ts';

type Part = [d: string, fill: string];
interface Sticker { id: string; name: string; parts: Part[] }

const star5 = (cx: number, cy: number, R: number, r: number) => 'M' + Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? r : R; return `${(cx + Math.cos(a) * k).toFixed(1)} ${(cy + Math.sin(a) * k).toFixed(1)}`; }).join('L') + 'Z';
const ring = (n: number, cx: number, cy: number, R: number, r: number, c: string): Part[] => Array.from({ length: n }, (_, i) => [oval(+(cx + Math.cos((i / n) * Math.PI * 2) * R).toFixed(1), +(cy + Math.sin((i / n) * Math.PI * 2) * R).toFixed(1), r), c]);
const HEART = 'M50 86C10 58 8 22 32 20C42 20 48 28 50 34C52 28 58 20 68 20C92 22 90 58 50 86Z';
const INK = '#23303b';

/** Original stickers on a 100 by 100 grid. */
export const STICKERS: Sticker[] = [
  { id: 'star', name: 'כוכב', parts: [[star5(50, 52, 42, 19), '#ffcf33'], [oval(42, 48, 3, 4), INK], [oval(58, 48, 3, 4), INK], ['M42 57C46 63 54 63 58 57C54 60 46 60 42 57Z', INK]] },
  { id: 'heart', name: 'לב', parts: [[HEART, '#f0466e'], ['M26 40C26 32 30 28 36 28C31 32 29 36 29 42Z', '#ffb3c8']] },
  { id: 'sun', name: 'שמש', parts: [...ring(10, 50, 50, 33, 9, '#ff9f3c'), [oval(50, 50, 28), '#ffcf33'], [oval(41, 46, 3, 4), INK], [oval(59, 46, 3, 4), INK], ['M40 56C45 64 55 64 60 56C55 60 45 60 40 56Z', INK]] },
  { id: 'cloud', name: 'ענן', parts: [['M24 74C6 74 6 50 24 50C24 30 50 24 58 40C74 32 86 46 80 54C96 58 92 74 78 74Z', '#e6f4ff'], [oval(42, 58, 3, 4), INK], [oval(58, 58, 3, 4), INK]] },
  { id: 'rainbow', name: 'קשת', parts: [['M8 78C8 6 92 6 92 78L78 78C78 26 22 26 22 78Z', '#f0466e'], ['M18 78C18 20 82 20 82 78L70 78C70 36 30 36 30 78Z', '#ffcf33'], ['M29 78C29 34 71 34 71 78L60 78C60 48 40 48 40 78Z', '#43b36b'], [oval(16, 78, 13, 9), '#e6f4ff'], [oval(84, 78, 13, 9), '#e6f4ff']] },
  { id: 'flower', name: 'פרח', parts: [['M47 50L53 50L54 94L46 94Z', '#2f9e5b'], [oval(66, 78, 13, 6, -25), '#43b36b'], ...ring(6, 50, 38, 19, 12, '#ff7fa5'), [oval(50, 38, 12), '#ffcf33']] },
  { id: 'moon', name: 'ירח', parts: [['M62 10C32 14 18 38 24 62C30 86 58 96 80 78C54 80 42 62 44 42C45 28 52 18 62 10Z', '#ffe27a'], [star5(74, 34, 11, 5), '#ffcf33']] },
  { id: 'crown', name: 'כתר', parts: [['M12 30L32 50L50 18L68 50L88 30L80 78L20 78Z', '#ffcf33'], [oval(50, 64, 7), '#f0466e'], [oval(31, 66, 5), '#3f8fd2'], [oval(69, 66, 5), '#3f8fd2'], [oval(12, 28, 6), '#f0466e'], [oval(50, 17, 6), '#f0466e'], [oval(88, 28, 6), '#f0466e']] },
  { id: 'balloon', name: 'בלון', parts: [['M49 68L51 68L54 96L51 96Z', INK], [oval(50, 38, 27, 31), '#3f8fd2'], ['M43 72L57 72L50 64Z', '#2c6fa8'], ['M34 32C35 22 41 17 47 17C41 22 38 27 38 34Z', '#c4e2fb']] },
  { id: 'rocket', name: 'חללית', parts: [['M40 76L50 98L60 76Z', '#ff9f3c'], ['M34 54L16 76L36 74ZM66 54L84 76L64 74Z', '#f0466e'], ['M50 4C72 24 70 58 64 78L36 78C30 58 28 24 50 4Z', '#e6eef7'], ['M50 4C58 11 63 20 65 30L35 30C37 20 42 11 50 4Z', '#f0466e'], [oval(50, 46, 9), '#3f8fd2']] },
  { id: 'strawberry', name: 'תות', parts: [['M50 94C18 72 12 34 34 30C42 28 46 32 50 34C54 32 58 28 66 30C88 34 82 72 50 94Z', '#ef4056'], ['M50 34L26 30L40 22L36 10L50 20L64 10L60 22L74 30Z', '#43b36b'], ...([[36, 50], [50, 48], [64, 50], [42, 64], [58, 64], [50, 78]] as const).map(([x, y]): Part => [oval(x, y, 2.4, 3.6), '#ffe27a'])] },
  { id: 'icecream', name: 'גלידה', parts: [['M28 46L50 96L72 46Z', '#e0a35f'], [oval(36, 38, 17), '#ff9ec2'], [oval(64, 38, 17), '#a8e0d1'], [oval(50, 24, 17), '#fff0b8'], [oval(50, 8, 6), '#ef4056']] },
  { id: 'ladybug', name: 'חיפושית', parts: [[oval(50, 26, 19, 15), INK], [oval(50, 56, 35, 34), '#ef4056'], ['M48.5 23L51.5 23L51.5 90L48.5 90Z', INK], [oval(33, 48, 7), INK], [oval(67, 48, 7), INK], [oval(35, 70, 6), INK], [oval(65, 70, 6), INK], [oval(43, 21, 4), '#fff'], [oval(57, 21, 4), '#fff']] },
  { id: 'mushroom', name: 'פטרייה', parts: [['M36 52L64 52C62 70 68 88 66 92L34 92C32 88 38 70 36 52Z', '#fff0d8'], ['M8 56C8 18 34 8 50 8C66 8 92 18 92 56C70 64 30 64 8 56Z', '#ef4056'], [oval(32, 34, 8), '#fff'], [oval(62, 26, 9), '#fff'], [oval(76, 46, 6), '#fff'], [oval(48, 48, 6), '#fff']] },
  { id: 'cupcake', name: 'עוגה', parts: [['M22 56L78 56L70 94L30 94Z', '#8d79c9'], ['M14 58C10 42 26 40 28 36C28 24 40 24 44 16C52 14 54 26 64 28C72 32 68 38 76 42C90 44 88 58 84 60Z', '#ff9ec2'], [oval(48, 13, 7), '#ef4056'], [oval(36, 44, 3), '#ffcf33'], [oval(54, 38, 3), '#7cd8f0'], [oval(66, 50, 3), '#ffcf33'], [oval(46, 54, 3), '#7cd8f0']] },
  { id: 'kite', name: 'עפיפון', parts: [['M50 4L50 38L22 38Z', '#ffcf33'], ['M50 4L78 38L50 38Z', '#3f8fd2'], ['M22 38L50 38L50 74Z', '#43b36b'], ['M50 38L78 38L50 74Z', '#ef4056'], ['M49 74C44 82 56 86 50 96L53 96C60 86 48 82 52 74Z', INK]] },
  { id: 'music', name: 'תו', parts: [['M36 18L84 8L84 24L36 34Z', '#8a5cd1'], ['M36 18L43 18L43 78L36 78ZM77 10L84 8L84 68L77 68Z', '#8a5cd1'], [oval(30, 78, 14, 10, -15), '#8a5cd1'], [oval(71, 68, 14, 10, -15), '#8a5cd1']] },
  { id: 'umbrella', name: 'מטרייה', parts: [['M48 10L52 10L52 82C52 96 32 96 32 82L38 82C38 88 48 88 48 82Z', '#a4703f'], ['M6 52C10 6 90 6 94 52C84 44 74 44 65 52C58 44 42 44 35 52C26 44 16 44 6 52Z', '#ff8a3c'], ['M35 52C36 34 44 20 50 17C56 20 64 34 65 52C58 44 42 44 35 52Z', '#ffcf33']] },
  { id: 'tree', name: 'עץ', parts: [['M43 60L57 60L60 96L40 96Z', '#a4703f'], [oval(30, 48, 21), '#43b36b'], [oval(70, 48, 21), '#43b36b'], [oval(50, 30, 25), '#4fc07a'], [oval(38, 34, 4), '#ef4056'], [oval(62, 26, 4), '#ef4056'], [oval(70, 52, 4), '#ef4056'], [oval(28, 54, 4), '#ef4056']] },
  { id: 'shell', name: 'צדף', parts: [['M50 88C24 88 6 56 14 40C18 30 26 34 28 26C34 14 44 22 50 14C56 22 66 14 72 26C74 34 82 30 86 40C94 56 76 88 50 88Z', '#ffb7a0'], ['M49 84L49 26L51 26L51 84ZM44 84L26 36L29 34L48 84ZM52 84L71 34L74 36L56 84Z', '#e8826a'], ['M38 84L62 84L58 95L42 95Z', '#ff9d8a']] },
  { id: 'gift', name: 'מתנה', parts: [['M16 46L84 46L84 92L16 92Z', '#3f8fd2'], ['M10 32L90 32L90 48L10 48Z', '#5aa9e6'], ['M43 32L57 32L57 92L43 92Z', '#ffcf33'], ['M50 32C36 6 14 16 24 32ZM50 32C64 6 86 16 76 32Z', '#ef4056']] },
  { id: 'bow', name: 'סרט', parts: [['M46 52L30 90L44 82L50 58ZM54 52L70 90L56 82L50 58Z', '#d43a78'], ['M48 46C30 16 6 22 8 44C8 68 30 72 48 54ZM52 46C70 16 94 22 92 44C92 68 70 72 52 54Z', '#f0568c'], [oval(50, 49, 9, 10), '#ff9ec2']] },
  { id: 'paw', name: 'כף רגל', parts: [['M50 48C68 48 80 68 76 80C72 92 58 84 50 84C42 84 28 92 24 80C20 68 32 48 50 48Z', '#a4703f'], [oval(20, 46, 9, 12, -20), '#a4703f'], [oval(38, 26, 9, 13, -5), '#a4703f'], [oval(62, 26, 9, 13, 5), '#a4703f'], [oval(80, 46, 9, 12, 20), '#a4703f']] },
  { id: 'medal', name: 'מדליה', parts: [['M26 4L44 4L58 44L42 48Z', '#3f8fd2'], ['M74 4L56 4L42 44L58 48Z', '#ef4056'], [oval(50, 66, 28), '#ffcf33'], [oval(50, 66, 21), '#ffe27a'], [star5(50, 66, 14, 6.5), '#ff9f3c']] },
];

const byId = new Map(STICKERS.map((s) => [s.id, s]));
export const stickerName = (id: string): string => byId.get(id)?.name ?? 'מדבקה';

export function StickerArt({ id }: { id: string }) {
  const s = byId.get(id);
  if (!s) return null;
  return (
    <svg class="sticker" viewBox="-6 -6 112 112" aria-hidden="true">
      <g fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round">{s.parts.map(([d], i) => <path key={i} d={d} />)}</g>
      {s.parts.map(([d, c], i) => <path key={i} d={d} fill={c} />)}
    </svg>
  );
}
