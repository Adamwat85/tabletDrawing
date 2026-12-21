import { useState } from 'preact/hooks';
import { COVERS, type Book, NAME_MAX, cleanName, newBook } from '../book/model.ts';
import { deleteBook, keepStorage, putBook } from '../storage/db.ts';
import { go } from '../ui/nav.ts';
import { Ask, Bar, Btn } from '../ui/parts.tsx';
import { forgetArt } from '../ui/useArt.ts';

export function MiniCover({ name, colour }: { name: string; colour: string }) {
  return (
    <span class="mini" style={{ '--cover': colour }}>
      <span class="mini-label"><small>הציורים של</small><b>{name || '…'}</b></span>
    </span>
  );
}

export function Who({ books, reload }: { books: Book[]; reload: () => Promise<void> }) {
  const [drop, setDrop] = useState<Book | null>(null);
  const [manage, setManage] = useState(false);
  return (
    <main class="screen">
      <Bar title="מי מצייר היום?">
        <Btn icon={manage ? 'check' : 'pencil'} pressed={manage} onClick={() => setManage(!manage)}>{manage ? 'סיום' : 'עריכה'}</Btn>
      </Bar>
      <div class="shelf">
        {books.map((b) => (
          <div class="shelf-one" key={b.id}>
            <button type="button" class="shelf-book" onClick={() => go(manage ? { s: 'name', book: b.id } : { s: 'book', book: b.id })} aria-label={manage ? `שינוי השם או הצבע של ${b.name}` : `הספר של ${b.name}`}>
              <MiniCover name={b.name} colour={b.colour} />
            </button>
            {manage && <div class="row"><Btn icon="pencil" label={`שינוי השם של ${b.name}`} onClick={() => go({ s: 'name', book: b.id })} /><Btn icon="trash" kind="danger" label={`מחיקת הספר של ${b.name}`} onClick={() => setDrop(b)} /></div>}
          </div>
        ))}
        <button type="button" class="shelf-book add" onClick={() => go({ s: 'name' })}>
          <span class="add-in"><span class="plus" aria-hidden="true">+</span>ילד או ילדה נוספים</span>
        </button>
      </div>
      {drop && (
        <Ask title={`למחוק את הספר של ${drop.name}?`} onClose={() => setDrop(null)}>
          <p>כל הציורים שבספר יימחקו מהטאבלט, ואי אפשר להחזיר אותם.</p>
          <div class="row">
            <Btn kind="main" onClick={() => setDrop(null)}>לא, להשאיר</Btn>
            <Btn kind="danger" icon="trash" onClick={async () => { await deleteBook(drop.id); forgetArt(); setDrop(null); await reload(); }}>למחוק</Btn>
          </div>
        </Ask>
      )}
    </main>
  );
}

export function Name({ book, first, reload }: { book?: Book; first: boolean; reload: () => Promise<void> }) {
  const [name, setName] = useState(book?.name ?? '');
  const [colour, setColour] = useState<string>(book?.colour ?? COVERS[Math.floor(Math.random() * COVERS.length)]);
  const [failed, setFailed] = useState(false);
  const ok = cleanName(name).length > 0;
  const save = async () => {
    if (!ok) return;
    try {
      const b = book ? { ...book, name: cleanName(name), colour } : newBook(name, colour);
      await putBook(b);
      void keepStorage();
      await reload();
      go({ s: 'book', book: b.id }, true);
    } catch { setFailed(true); }
  };
  return (
    <main class="screen">
      <Bar title={book ? 'השם שעל הספר' : 'איך קוראים לך?'} back={first ? undefined : () => history.back()} />
      <form class="naming" onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <MiniCover name={cleanName(name)} colour={colour} />
        <div class="naming-form">
          <label for="child">השם שלי</label>
          <input id="child" type="text" value={name} maxLength={NAME_MAX} autocomplete="off" autocapitalize="off" spellcheck={false} enterkeyhint="done" onInput={(e) => setName(e.currentTarget.value)} />
          <fieldset>
            <legend>צבע הכריכה</legend>
            <div class="swatches">
              {COVERS.map((c, i) => <button key={c} type="button" class="swatch" style={{ background: c }} aria-pressed={c === colour} aria-label={`צבע ${['אדום', 'צהוב', 'ירוק', 'כחול', 'סגול', 'ורוד'][i]}`} onClick={() => setColour(c)} />)}
            </div>
          </fieldset>
          {failed && <p class="oops" role="alert">השמירה לא הצליחה. כדאי לבדוק שיש מקום פנוי בטאבלט ולנסות שוב.</p>}
          <Btn kind="main" icon="check" disabled={!ok} onClick={() => void save()}>{book ? 'שמירה' : 'זה הספר שלי!'}</Btn>
          {first && <p class="fine">השם והציורים נשמרים רק בטאבלט הזה.</p>}
        </div>
      </form>
    </main>
  );
}
