import { useEffect } from 'react';
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router';
import {
  type AreaGroup, bookCount, groupByRegion, regionAnchor, type RegionGroup,
} from '../../shared/areas.ts';
import { compareTitles } from '../../shared/sorting.ts';
import { BookList } from '../components/BookList.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { inPeriod, periodOptions } from '../periodFilter.ts';
import { useIndex } from '../store.ts';
import { countBooks } from '../text.ts';
import { useTitle } from '../useTitle.ts';

const viewOptions: Option[] = [
  { value: '', label: 'Etter region' },
  { value: 'alfabetisk', label: 'Alfabetisk' },
];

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
  const alphabetical = params.get('visning') === 'alfabetisk';
  const groups = alphabetical ? [] : groupByRegion(books, site.regions);
  useTitle('Alle bøker');
  useHeadingInAddress();
  return (
    <>
      <h1>Alle bøker</h1>
      <div className="toolbar">
        <OptionLinks label="Vis" param="visning" options={viewOptions} />
        <OptionLinks label="Periode" param="periode" options={periodOptions} />
      </div>
      <RegionLinks names={groups.flatMap(({ name }) => name ?? [])} />
      <p className="count" aria-live="polite">{countBooks(books.length)}</p>
      {alphabetical && books.length > 0 && <BookList books={books.sort(compareTitles)} />}
      {groups.map((group) => <Region key={`${group.isRegion} ${group.name}`} group={group} />)}
    </>
  );
}

function RegionLinks({ names }: { names: string[] }) {
  const { search } = useLocation();
  if (names.length < 2) return null;
  return (
    <nav className="options" aria-label="Regioner">
      <span className="label" aria-hidden="true">Gå til</span>
      {names.map((name) => (
        <Link key={name} to={{ search, hash: regionAnchor(name) }}>{name}</Link>
      ))}
    </nav>
  );
}

/** A region with its areas, or an area that belongs to no region. */
function Region({ group }: { group: RegionGroup }) {
  const { name, isRegion, areas } = group;
  const id = name && regionAnchor(name);
  if (!isRegion) return <Area group={areas[0]} heading="h2" id={id} />;
  return (
    <section className="region">
      <header>
        <h2 id={id} tabIndex={-1}>{name}</h2>
        <span className="count">{countBooks(bookCount(group))}</span>
      </header>
      {areas.map((area) => <Area key={area.area ?? ''} group={area} heading="h3" />)}
    </section>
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
