import { Link } from 'react-router';
import { bookCount, FAMILY_BOOKS, groupByRegion, regionAnchor, type RegionGroup } from '../../shared/areas.ts';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { SearchForm } from '../components/SearchForm.tsx';
import { useIndex } from '../store.ts';
import { countRegionBooks } from '../text.ts';
import { usePageMeta } from '../usePageMeta.ts';

export function HomePage() {
  usePageMeta();
  const { books, site } = useIndex();
  const groups = groupByRegion(books, site.regions);
  const isOther = ({ name }: RegionGroup) => !name || name === FAMILY_BOOKS;
  const others = groups.filter(isOther);
  return (
    <>
      <h1>Finn gårder i bygdebøker</h1>
      <SearchForm large />
      <section aria-labelledby="bokstaver">
        <h2 id="bokstaver" className="label">Bla gjennom gårdsnavn</h2>
        <LetterStrip />
      </section>
      <section aria-labelledby="regioner">
        <h2 id="regioner" className="label">Bøker etter region</h2>
        <GroupList groups={groups.filter((group) => !isOther(group))} />
      </section>
      {others.length > 0 && (
        <section aria-labelledby="andre">
          <h2 id="andre" className="label">Andre bøker</h2>
          <GroupList groups={others} />
        </section>
      )}
    </>
  );
}

/** Links to the groups in the list of all books. */
function GroupList({ groups }: { groups: RegionGroup[] }) {
  return (
    <ul className="card name-list">
      {groups.map((group) => {
        const { name } = group;
        return (
          <li key={`${group.isRegion} ${name}`}>
            <Link className="book-title" to={name ? `/boker#${regionAnchor(name)}` : '/boker'}>
              {name ?? 'Område ikke registrert'}
            </Link>
            <span className="meta">{countRegionBooks(bookCount(group))}</span>
          </li>
        );
      })}
    </ul>
  );
}
