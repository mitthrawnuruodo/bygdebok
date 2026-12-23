import { useSearchParams } from 'react-router';
import { groupByArea } from '../../shared/areas.ts';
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
      {groupByArea(books).map(({ area, books: inArea }) => (
        <section key={area ?? ''} className="area">
          <header>
            <h2>{area ?? 'Område ikke registrert'}</h2>
            <span className="count">{countBooks(inArea.length)}</span>
          </header>
          <BookList books={inArea} hideArea />
        </section>
      ))}
    </>
  );
}
