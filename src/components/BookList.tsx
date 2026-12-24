import { useMemo } from 'react';
import { Link } from 'react-router';
import { formatShortPeriod } from '../../shared/periods.ts';
import type { IndexBook } from '../../shared/types.ts';
import { useIndex } from '../store.ts';
import { areaAndPeriod, countFarms } from '../text.ts';
import { AccessNote } from './AccessNote.tsx';

interface Props {
  books: IndexBook[];
  /** Leave out the area where a heading already gives it. */
  hideArea?: boolean;
}

/** Lists the books in the order given. */
export function BookList({ books, hideArea = false }: Props) {
  const { farms } = useIndex();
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
          <BookMeta book={book} farmCount={farmCounts.get(book.id) ?? 0} hideArea={hideArea} />
          <AccessNote book={book} />
        </li>
      ))}
    </ul>
  );
}

function BookMeta({ book, farmCount, hideArea }: { book: IndexBook; farmCount: number; hideArea: boolean }) {
  if (book.kind) {
    const text = book.area ?? (book.kind === 'family' ? 'Slektsbok' : undefined);
    return hideArea || !text ? null : <p className="meta">{text}</p>;
  }
  return (
    <p className="meta">
      {hideArea ? formatShortPeriod(book) : areaAndPeriod(book)} - {countFarms(farmCount)}
    </p>
  );
}
