import { useSearchParams } from 'react-router';
import { BookList } from '../components/BookList.tsx';
import { OptionLinks } from '../components/OptionLinks.tsx';
import { inPeriod, periodOptions } from '../periodFilter.ts';
import { useIndex } from '../store.ts';
import { countBooks } from '../text.ts';
import { useTitle } from '../useTitle.ts';

export function BooksPage() {
  const [params] = useSearchParams();
  const books = useIndex().books.filter((book) => inPeriod(book, params.get('periode')));
  useTitle('Alle bøker');
  return (
    <>
      <h1>Alle bøker</h1>
      <div className="toolbar">
        <OptionLinks label="Periode" param="periode" options={periodOptions} />
      </div>
      <p className="count" aria-live="polite">{countBooks(books.length)}</p>
      {books.length > 0 && <BookList books={books} />}
    </>
  );
}
