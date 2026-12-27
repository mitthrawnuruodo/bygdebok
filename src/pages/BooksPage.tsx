import { Link, useSearchParams } from 'react-router';
import {
  areaAnchor, type AreaGroup, bookCount, groupByRegion, regionAnchor, type RegionGroup,
} from '../../shared/areas.ts';
import { compareTitles } from '../../shared/sorting.ts';
import { BookList } from '../components/BookList.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { useIndex } from '../store.ts';
import { countBooks, countRegionBooks } from '../text.ts';
import { useHeadingInAddress } from '../useHeadingInAddress.ts';
import { usePageMeta } from '../usePageMeta.ts';

const viewOptions: Option[] = [
  { value: '', label: 'Etter region' },
  { value: 'alfabetisk', label: 'Alfabetisk' },
];

export function BooksPage() {
  const [params] = useSearchParams();
  const { books, site } = useIndex();
  const alphabetical = params.get('visning') === 'alfabetisk';
  const groups = alphabetical ? [] : groupByRegion(books, site.regions);
  usePageMeta('Alle bøker', `Alle ${countBooks(books.length)} i registeret, etter region eller alfabetisk, med område, periode og antall gårder.`);
  useHeadingInAddress();
  return (
    <>
      <h1>Alle bøker</h1>
      <OptionLinks label="Vis" param="visning" options={viewOptions} />
      <RegionLinks names={groups.flatMap(({ name }) => name ?? [])} />
      <p className="count">{countBooks(books.length)}</p>
      {alphabetical && <BookList books={[...books].sort(compareTitles)} />}
      {groups.map((group) => <Region key={`${group.isRegion} ${group.name}`} group={group} />)}
    </>
  );
}

function RegionLinks({ names }: { names: string[] }) {
  if (names.length < 2) return null;
  return (
    <nav className="options" aria-label="Regioner">
      <span className="label" aria-hidden="true">Gå til</span>
      {names.map((name) => (
        <Link key={name} to={`#${regionAnchor(name)}`}>{name}</Link>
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
      <BookList books={group.books} hideArea />
    </section>
  );
}
