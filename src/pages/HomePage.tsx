import { Link } from 'react-router';
import { bookCount, groupByRegion, regionAnchor } from '../../shared/areas.ts';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { SearchForm } from '../components/SearchForm.tsx';
import { useIndex } from '../store.ts';
import { countRegionBooks } from '../text.ts';
import { usePageMeta } from '../usePageMeta.ts';

export function HomePage() {
  usePageMeta();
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
        <RegionList />
      </section>
    </>
  );
}

/** Links to the regions in the list of all books. */
function RegionList() {
  const { books, site } = useIndex();
  return (
    <ul className="card name-list">
      {groupByRegion(books, site.regions).map((group) => {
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
