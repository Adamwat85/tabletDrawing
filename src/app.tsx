import { Component, type ComponentChildren, render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { BookScreen } from './book/BookScreen.tsx';
import type { Book } from './book/model.ts';
import { drawingById } from './content/drawings/index.ts';
import { CutScreen } from './screens/Cut.tsx';
import { Pick, Steps } from './screens/Pick.tsx';
import { Play } from './screens/Play.tsx';
import { Snap } from './screens/Snap.tsx';
import { Name, Who } from './screens/Who.tsx';
import { listBooks, putBook } from './storage/db.ts';
import { go, useScreen } from './ui/nav.ts';
import { Btn } from './ui/parts.tsx';
import './style.css';

function App() {
  const screen = useScreen();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [problem, setProblem] = useState<'open' | 'save' | null>(null);
  const reload = async () => { setBooks(await listBooks()); };

  useEffect(() => { reload().catch(() => setProblem('open')); }, []);
  useEffect(() => { if (books && !screen) go(books.length ? { s: 'who' } : { s: 'name' }, true); }, [books, screen]);

  if (problem === 'open') return <main class="screen"><p class="busy">לא הצלחנו לפתוח את הספרים. אם זה חלון גלישה פרטית, כדאי לפתוח את האפליקציה בחלון רגיל.</p></main>;
  if (!books || !screen) return <main class="screen" aria-busy="true" />;

  const change = (b: Book) => {
    setBooks((all) => all!.map((x) => (x.id === b.id ? b : x)));
    putBook(b).then(() => setProblem(null), () => setProblem('save'));
  };

  const view = () => {
    if (screen.s === 'name' || !books.length) return <Name key={'book' in screen ? screen.book : ''} book={'book' in screen ? books.find((b) => b.id === screen.book) : undefined} first={!books.length} reload={reload} />;
    const book = 'book' in screen ? books.find((b) => b.id === screen.book) : undefined;
    if (screen.s === 'who' || !book) return <Who books={books} reload={reload} />;
    switch (screen.s) {
      case 'book': return <BookScreen key={book.id} book={book} start={screen.page} change={change} />;
      case 'pick': return <Pick book={book.id} />;
      case 'steps': return <Steps key={screen.drawing} book={book.id} d={drawingById(screen.drawing)} start={screen.step} />;
      case 'snap': return <Snap book={book.id} d={drawingById(screen.drawing)} />;
      case 'cut': return <CutScreen book={book} d={drawingById(screen.drawing)} reload={reload} />;
      case 'play': return <Play key={screen.art} book={book} artId={screen.art} fresh={screen.fresh} />;
    }
  };
  return <>{view()}{problem === 'save' && <p class="toast" role="alert">השינוי האחרון לא נשמר. כדאי לבדוק שיש מקום פנוי בטאבלט.</p>}</>;
}

/** If a screen crashes, the child gets a way back instead of a blank page. The books are safe in storage. */
class Safety extends Component<{ children: ComponentChildren }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() {
    if (!this.state.bad) return this.props.children;
    return <main class="screen"><div class="busy"><p>משהו השתבש. הציורים ששמרת נמצאים במקום.</p><Btn kind="main" onClick={() => { history.replaceState(null, ''); location.reload(); }}>להתחיל מחדש</Btn></div></main>;
  }
}

render(<Safety><App /></Safety>, document.getElementById('app')!);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {}); });
}
