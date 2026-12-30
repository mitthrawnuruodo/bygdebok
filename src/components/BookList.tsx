import { useMemo } from 'react';
import { Link } from 'react-router';
import { regionOf } from '../../shared/areas.ts';
import type { IndexBook } from '../../shared/types.ts';
import { useIndex } from '../store.ts';
import { areaAndRegion, summariseBook } from '../text.ts';
import { AccessNote } from './AccessNote.tsx';

interface Props {
  books: IndexBook[];
  /** Leave out the area and region where headings already give them. */
  hidePlace?: boolean;
}

/** Lists the books in the order given. */
export function BookList({ books, hidePlace = false }: Props) {
  const { farms, site } = useIndex();
  const farmCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { bookId } of farms) counts.set(bookId, (counts.get(bookId) ?? 0) + 1);
    return counts;
  }, [farms]);

  return (
    <ul className="card book-list">
      {books.map((book) => (
        <li key={book.id} className={book.restricted ? 'restricted' : undefined}>
          <Link className="book-title" to={`/bok/${book.id}`}>{book.title}</Link>
          <BookMeta
            book={book}
            farmCount={farmCounts.get(book.id) ?? 0}
            place={hidePlace ? undefined : areaAndRegion(book.area, regionOf(site.regions ?? [], book))}
          />
          <AccessNote book={book} />
        </li>
      ))}
    </ul>
  );
}

/** The place is undefined where headings give it, and empty where it is unknown. */
function BookMeta({ book, farmCount, place }: { book: IndexBook; farmCount: number; place?: string }) {
  if (book.kind) {
    const text = place === '' && book.kind === 'family' ? 'Slektsbok' : place;
    return text ? <p className="meta">{text}</p> : null;
  }
  return <p className="meta">{summariseBook(book, farmCount, place)}</p>;
}
