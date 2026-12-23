import { useMemo } from 'react';
import { Link } from 'react-router';
import { compareTitles } from '../../shared/sorting.ts';
import type { IndexBook } from '../../shared/types.ts';
import { useIndex } from '../store.ts';
import { areaAndPeriod, countFarms } from '../text.ts';

export function BookList({ books }: { books: IndexBook[] }) {
  const { farms } = useIndex();
  const farmCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const { bookId } of farms) counts.set(bookId, (counts.get(bookId) ?? 0) + 1);
    return counts;
  }, [farms]);

  return (
    <ul className="card book-list">
      {[...books].sort(compareTitles).map((book) => (
        <li key={book.id}>
          <Link className="book-title" to={`/bok/${book.id}`}>{book.title}</Link>
          <p className="meta">
            {areaAndPeriod(book)} - {countFarms(farmCounts.get(book.id) ?? 0)}
          </p>
        </li>
      ))}
    </ul>
  );
}
