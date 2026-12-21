import { type Art, type Book, reviveArt, reviveBook } from '../book/model.ts';

/** Everything lives in this browser's IndexedDB. Nothing is ever sent anywhere. */
let opening: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((ok, no) => {
    const r = indexedDB.open('drawing-book', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('books', { keyPath: 'id' });
      r.result.createObjectStore('art', { keyPath: 'id' }).createIndex('book', 'book');
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close();
      r.result.onclose = () => { opening = null; };
      ok(r.result);
    };
    r.onerror = () => { opening = null; no(r.error); };
  });
  return opening;
}

async function run<T>(stores: string[], mode: IDBTransactionMode, work: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T> {
  const db = await open();
  return new Promise((ok, no) => {
    const t = db.transaction(stores, mode);
    const r = work(t);
    t.oncomplete = () => ok((r ? r.result : undefined) as T);
    t.onerror = () => no(t.error);
    t.onabort = () => no(t.error ?? new Error('aborted'));
  });
}

export async function listBooks(): Promise<Book[]> {
  const all = await run<unknown[]>(['books'], 'readonly', (t) => t.objectStore('books').getAll());
  return all.map(reviveBook).filter((b): b is Book => !!b).sort((a, b) => a.created - b.created);
}

export const getBook = async (id: string): Promise<Book | null> => reviveBook(await run<unknown>(['books'], 'readonly', (t) => t.objectStore('books').get(id)));
export const putBook = (b: Book): Promise<unknown> => run(['books'], 'readwrite', (t) => t.objectStore('books').put(b));
export const getArt = async (id: string): Promise<Art | null> => reviveArt(await run<unknown>(['art'], 'readonly', (t) => t.objectStore('art').get(id)));
export const putArt = (a: Art): Promise<unknown> => run(['art'], 'readwrite', (t) => t.objectStore('art').put(a));

/** Saves a drawing together with the page it sits on, so neither can exist without the other. */
export const putArtInBook = (a: Art, b: Book): Promise<unknown> =>
  run(['art', 'books'], 'readwrite', (t) => { t.objectStore('art').put(a); t.objectStore('books').put(b); });

export const deleteArtFromBook = (artId: string, b: Book): Promise<unknown> =>
  run(['art', 'books'], 'readwrite', (t) => { t.objectStore('art').delete(artId); t.objectStore('books').put(b); });

export const deleteBook = (id: string): Promise<unknown> =>
  run(['art', 'books'], 'readwrite', (t) => {
    t.objectStore('books').delete(id);
    const cursor = t.objectStore('art').index('book').openCursor(IDBKeyRange.only(id));
    cursor.onsuccess = () => { const c = cursor.result; if (c) { c.delete(); c.continue(); } };
  });

/** Asks the browser not to clear the books when space runs low. */
export async function keepStorage(): Promise<void> {
  try { await navigator.storage?.persist?.(); } catch { /* best effort */ }
}
