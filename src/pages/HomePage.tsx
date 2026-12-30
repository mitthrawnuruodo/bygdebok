import { useState } from 'react';
import { Link } from 'react-router';
import {
  areaAnchor, bookCount, FAMILY_BOOKS, groupByRegion, regionAnchor, type RegionGroup,
} from '../../shared/areas.ts';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { SearchForm } from '../components/SearchForm.tsx';
import { useIndex } from '../store.ts';
import { countBooks, countRegionBooks } from '../text.ts';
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
    <ul className="card name-list region-list">
      {groups.map((group) => <GroupItem key={`${group.isRegion} ${group.name}`} group={group} />)}
    </ul>
  );
}

/** A region has links to its areas, folded away until asked for. This is a button, not <details>,
 * so that it can share a line with the name while the areas open below them both. */
function GroupItem({ group }: { group: RegionGroup }) {
  const [open, setOpen] = useState(false);
  const { name, isRegion, areas } = group;
  const known = isRegion ? areas.flatMap(({ area, books }) => (area ? [{ area, books }] : [])) : [];
  return (
    <li>
      <Link className="book-title" to={name ? `/boker?visning=region#${regionAnchor(name)}` : '/boker?visning=region'}>
        {name ?? 'Område ikke registrert'}
      </Link>
      {known.length > 0 && (
        <button type="button" className="fold" aria-expanded={open} onClick={() => setOpen(!open)}>
          Områder<span className="visually-hidden"> i {name}</span>
        </button>
      )}
      <span className="meta">{countRegionBooks(bookCount(group))}</span>
      {open && (
        <div className="farm-parts">
          <ul>
            {known.map(({ area, books }) => (
              <li key={area}>
                <Link className="action-link" to={`/boker?visning=region#${areaAnchor(name ?? '', area)}`}>{area}</Link>
                <span className="meta">{countBooks(books.length)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  );
}
