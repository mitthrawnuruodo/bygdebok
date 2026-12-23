import { useSearchParams } from 'react-router';
import { type AreaGroup, groupByRegion } from '../../shared/areas.ts';
import { BookList } from '../components/BookList.tsx';
import { OptionLinks } from '../components/OptionLinks.tsx';
import { inPeriod, periodOptions } from '../periodFilter.ts';
import { useIndex } from '../store.ts';
import { countBooks } from '../text.ts';
import { useTitle } from '../useTitle.ts';

export function BooksPage() {
  const [params] = useSearchParams();
  const { books: allBooks, site } = useIndex();
  const books = allBooks.filter((book) => inPeriod(book, params.get('periode')));
  useTitle('Alle bøker');
  return (
    <>
      <h1>Alle bøker</h1>
      <div className="toolbar">
        <OptionLinks label="Periode" param="periode" options={periodOptions} />
      </div>
      <p className="count" aria-live="polite">{countBooks(books.length)}</p>
      {groupByRegion(books, site.regions).map(({ name, isRegion, areas }) =>
        isRegion ? (
          <section key={`region ${name}`} className="region">
            <header>
              <h2>{name}</h2>
              <span className="count">
                {countBooks(areas.reduce((sum, { books: inArea }) => sum + inArea.length, 0))}
              </span>
            </header>
            {areas.map((group) => <Area key={group.area ?? ''} group={group} heading="h3" />)}
          </section>
        ) : (
          <Area key={name ?? ''} group={areas[0]} heading="h2" />
        ))}
    </>
  );
}

function Area({ group, heading: Heading }: { group: AreaGroup; heading: 'h2' | 'h3' }) {
  return (
    <section className="area">
      <header>
        <Heading>{group.area ?? 'Område ikke registrert'}</Heading>
        <span className="count">{countBooks(group.books.length)}</span>
      </header>
      <BookList books={group.books} hideArea />
    </section>
  );
}
