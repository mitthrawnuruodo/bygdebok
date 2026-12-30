import { Link, Navigate, useLocation, useSearchParams } from 'react-router';
import {
  areaAnchor, type AreaGroup, bookCount, filterBooks, groupByRegion, regionAnchor, type RegionGroup,
} from '../../shared/areas.ts';
import { compareTitles } from '../../shared/sorting.ts';
import { BookList } from '../components/BookList.tsx';
import { FilterField } from '../components/FilterField.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { useIndex } from '../store.ts';
import { countBooks, countRegionBooks } from '../text.ts';
import { useHeadingInAddress } from '../useHeadingInAddress.ts';
import { usePageMeta } from '../usePageMeta.ts';

const viewOptions: Option[] = [
  { value: '', label: 'Alfabetisk' },
  { value: 'region', label: 'Etter region' },
];

export function BooksPage() {
  const [params] = useSearchParams();
  const { books, site } = useIndex();
  const { hash } = useLocation();
  const byRegion = params.get('visning') === 'region';
  const filter = params.get('filter')?.trim() ?? '';
  const shown = filter ? filterBooks(filter, books, site.regions) : books;
  const allGroups = groupByRegion(shown, site.regions);
  const groups = filter ? allGroups.filter((group) => bookCount(group) > 0) : allGroups;
  usePageMeta('Alle bøker', `Alle ${countBooks(books.length)} i registeret, alfabetisk eller etter region, med område, periode og antall gårder.`);
  useHeadingInAddress();
  // Older links to a region or area have no view, from when this was the default.
  if (!byRegion && isAnchor(allGroups, hash.slice(1))) {
    return <Navigate replace to={{ search: '?visning=region', hash }} />;
  }
  return (
    <>
      <h1>Alle bøker</h1>
      <div className="toolbar">
        <FilterField label="Finn bok, område eller region" />
        <OptionLinks label="Vis" param="visning" options={viewOptions} />
      </div>
      {byRegion && <RegionLinks names={groups.flatMap(({ name }) => name ?? [])} />}
      <p className="count" aria-live="polite">
        {filter ? `${shown.length} av ${countBooks(books.length)}` : countBooks(books.length)}
      </p>
      {!byRegion && shown.length > 0 && <BookList books={[...shown].sort(compareTitles)} />}
      {byRegion && groups.map((group) => <Region key={`${group.isRegion} ${group.name}`} group={group} />)}
    </>
  );
}

/** Whether an address leads to the heading of a region or an area. */
const isAnchor = (groups: RegionGroup[], id: string): boolean =>
  groups.some(({ name, areas }) => name && (regionAnchor(name) === id
    || areas.some(({ area }) => area && areaAnchor(name, area) === id)));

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
        <span className="count">{countRegionBooks(bookCount(group))}</span>
      </header>
      {areas.map((group) => (
        <Area
          key={group.area ?? ''}
          group={group}
          heading="h3"
          id={name && group.area && areaAnchor(name, group.area)}
        />
      ))}
    </section>
  );
}

interface AreaProps {
  group: AreaGroup;
  heading: 'h2' | 'h3';
  /** Only where links lead here, from the top of the page or from the front page. */
  id?: string;
}

function Area({ group, heading: Heading, id }: AreaProps) {
  return (
    <section className="area">
      <header>
        <Heading id={id} tabIndex={id ? -1 : undefined}>{group.area ?? 'Område ikke registrert'}</Heading>
        <span className="count">{countBooks(group.books.length)}</span>
      </header>
      <BookList books={group.books} hidePlace />
    </section>
  );
}
