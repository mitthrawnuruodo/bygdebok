import { useEffect } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router';
import { type AreaGroup, groupByRegion, regionAnchor } from '../../shared/areas.ts';
import { BookList } from '../components/BookList.tsx';
import { OptionLinks } from '../components/OptionLinks.tsx';
import { inPeriod, periodOptions } from '../periodFilter.ts';
import { useIndex } from '../store.ts';
import { countBooks } from '../text.ts';
import { useTitle } from '../useTitle.ts';

/** Moves the keyboard to the heading in the address, and scrolls there when the page is opened
 * directly, since the headings are not there until the data has loaded. */
function useHeadingInAddress() {
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    const heading = document.getElementById(hash.slice(1));
    if (!heading) return;
    if (navigationType !== 'POP') heading.focus({ preventScroll: true });
    else if (window.scrollY === 0) heading.scrollIntoView();
  }, [hash, key, navigationType]);
}

export function BooksPage() {
  const [params] = useSearchParams();
  const { books: allBooks, site } = useIndex();
  const books = allBooks.filter((book) => inPeriod(book, params.get('periode')));
  const groups = groupByRegion(books, site.regions);
  const names = groups.flatMap(({ name }) => name ?? []);
  useTitle('Alle bøker');
  useHeadingInAddress();
  return (
    <>
      <h1>Alle bøker</h1>
      <div className="toolbar">
        <OptionLinks label="Periode" param="periode" options={periodOptions} />
      </div>
      {names.length > 1 && (
        <nav className="options" aria-label="Regioner">
          <span className="label" aria-hidden="true">Gå til</span>
          {names.map((name) => (
            <Link key={name} to={{ search: params.toString(), hash: regionAnchor(name) }}>{name}</Link>
          ))}
        </nav>
      )}
      <p className="count" aria-live="polite">{countBooks(books.length)}</p>
      {groups.map(({ name, isRegion, areas }) =>
        isRegion ? (
          <section key={`region ${name}`} className="region">
            <header>
              <h2 id={regionAnchor(name ?? '')} tabIndex={-1}>{name}</h2>
              <span className="count">
                {countBooks(areas.reduce((sum, { books: inArea }) => sum + inArea.length, 0))}
              </span>
            </header>
            {areas.map((group) => <Area key={group.area ?? ''} group={group} heading="h3" />)}
          </section>
        ) : (
          <Area key={name ?? ''} group={areas[0]} heading="h2" id={name && regionAnchor(name)} />
        ))}
    </>
  );
}

interface AreaProps {
  group: AreaGroup;
  heading: 'h2' | 'h3';
  /** Only where the links at the top lead here. */
  id?: string;
}

function Area({ group, heading: Heading, id }: AreaProps) {
  return (
    <section className="area">
      <header>
        <Heading id={id} tabIndex={id ? -1 : undefined}>{group.area ?? 'Område ikke registrert'}</Heading>
        <span className="count">{countBooks(group.books.length)}</span>
      </header>
      <BookList books={group.books} hideArea />
    </section>
  );
}
