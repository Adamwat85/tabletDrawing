import type { ComponentChildren } from 'preact';
import { drawingById } from '../content/drawings/index.ts';
import { useArt } from '../ui/useArt.ts';
import type { Book, Item, Page } from './model.ts';
import { StickerArt, stickerName } from './stickers.tsx';

function ArtPicture({ id }: { id: string }) {
  const v = useArt(id);
  if (!v) return <span class="art-wait" />;
  if (!v.art) return <span class="art-gone">?</span>;
  return <img src={v.url} width={v.art.w} height={v.art.h} alt={`ציור של ${drawingById(v.art.drawing).name}`} draggable={false} />;
}

export function ItemView({ it, onTap, selected, children }: { it: Item; onTap?: () => void; selected?: boolean; children?: ComponentChildren }) {
  const style = { left: `${it.x * 100}%`, top: `${it.y * 100}%`, width: `${it.size * 100}%`, transform: `translate(-50%,-50%) rotate(${it.rot}rad)` };
  const inner = <span class="flipper" style={it.flip ? { transform: 'scaleX(-1)' } : undefined}>{it.kind === 'art' ? <ArtPicture id={it.ref} /> : <StickerArt id={it.ref} />}</span>;
  if (onTap) return <button type="button" class="item tappable" style={style} aria-label="להפעיל את ההנפשה של הציור" onClick={onTap}>{inner}</button>;
  return <div class={`item ${selected ? 'chosen' : ''}`} data-item={it.id} style={style} aria-label={it.kind === 'art' ? 'ציור' : stickerName(it.ref)}>{inner}{children}</div>;
}

export function PageFrame({ book, page, cover, children }: { book: Book; page: Page; cover: boolean; children: ComponentChildren }) {
  return (
    <div class={`page ${cover ? 'cover' : `paper-${page.paper}`}`} style={cover ? { '--cover': book.colour } : undefined}>
      {cover && <div class="cover-label"><small>הציורים של</small><b>{book.name}</b></div>}
      {children}
    </div>
  );
}
