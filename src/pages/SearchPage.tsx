import { Fragment, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { type BookResult, exactFirst, searchBooks } from '../../shared/results.ts';
import { aliasSpellings } from '../../shared/search.ts';
import { comparePeriods, compareTitles } from '../../shared/sorting.ts';
import { suggestForSearch } from '../../shared/suggestions.ts';
import { AccessNote } from '../components/AccessNote.tsx';
import { FarmRow } from '../components/FarmRow.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { SearchForm } from '../components/SearchForm.tsx';
import { inPeriod, periodOptions } from '../periodFilter.ts';
import { useIndex } from '../store.ts';
import { areaAndPeriod, countBooks, countHits, searchPath } from '../text.ts';
import { usePageMeta } from '../usePageMeta.ts';

const PAGE_SIZE = 10;

const sortOptions: Option[] = [
  { value: '', label: 'Tittel' },
  { value: 'periode', label: 'Periode' },
];

export function SearchPage() {
  const index = useIndex();
  const [params] = useSearchParams();
  const query = params.get('q')?.trim() ?? '';
  const period = params.get('periode');
  const compare = params.get('sorter') === 'periode' ? comparePeriods : compareTitles;

  const allResults = useMemo(() => searchBooks(query, index), [query, index]);
  const results = allResults
    .filter(({ book }) => inPeriod(book, period))
    .sort(exactFirst(compare));
  const hits = results.reduce((sum, { matches }) => sum + matches.length, 0);
  // From all the hits, so that the period filter makes no difference
  const suggestions = useMemo(
    () => suggestForSearch(query, allResults.flatMap(({ matches }) => matches), index.farms),
    [allResults, query, index],
  );
  const spellings = aliasSpellings(query, index.aliasGroups);
  usePageMeta(
    query ? `Søk: ${query}` : 'Søk',
    query ? `Gårder som heter ${query} i bygdebøker fra Vestlandet, med lenker til de skannede sidene.` : undefined,
  );

  return (
    <>
      <h1>{query ? `Søk etter "${query}"` : 'Søk'}</h1>
      <SearchForm />
      {query && (
        <div className="toolbar">
          <OptionLinks label="Periode" param="periode" options={periodOptions} />
          <OptionLinks label="Sorter" param="sorter" options={sortOptions} />
        </div>
      )}
      <div className="count" aria-live="polite">
        {!query && <p>Skriv inn et gårdsnavn for å søke.</p>}
        {query && hits === 0 && <p>Ingen treff.</p>}
        {hits > 0 && <p>{countHits(hits)} i {countBooks(results.length)}</p>}
        {suggestions.length > 0 && <Suggestions names={suggestions} />}
        {query && spellings.length > 0 && <p>Søket tar også med {spellings.join(', ')}.</p>}
      </div>
      {hits === 0 && allResults.length > 0 && (
        <p><Link className="action-link" to={searchPath(query)}>Vis treff fra alle perioder</Link></p>
      )}
      <ResultGroups results={results} query={query} />
    </>
  );
}

/** "Mente du Østhus, Østhusneset eller Østhusvik?", each name linking to its own search. */
function Suggestions({ names }: { names: string[] }) {
  return (
    <p>
      Mente du{' '}
      {names.map((name, i) => (
        <Fragment key={name}>
          {i > 0 && (i === names.length - 1 ? ' eller ' : ', ')}
          <Link className="action-link in-sentence" to={searchPath(name)}>{name}</Link>
        </Fragment>
      ))}?
    </p>
  );
}

/** The number shown is kept in the history entry, so the back button restores it. */
function ResultGroups({ results, query }: { results: BookResult[]; query: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const shown: number = location.state?.shown ?? PAGE_SIZE;
  const groups = useRef<HTMLDivElement>(null);
  const focusFrom = useRef<number>(null);

  useEffect(() => {
    if (focusFrom.current === null) return;
    groups.current?.children[focusFrom.current]?.querySelector('a')?.focus();
    focusFrom.current = null;
  }, [shown]);

  const showMore = () => {
    focusFrom.current = shown;
    navigate(location, {
      replace: true,
      preventScrollReset: true,
      state: { shown: shown + PAGE_SIZE },
    });
  };

  return (
    <>
      <div ref={groups}>
        {results.slice(0, shown).map((result) => (
          <ResultGroup key={result.book.id} {...result} query={query} />
        ))}
      </div>
      {results.length > shown && (
        <button type="button" onClick={showMore}>Vis flere bøker</button>
      )}
    </>
  );
}

function ResultGroup({ book, matches, query }: BookResult & { query: string }) {
  return (
    <section className={book.restricted ? 'card result restricted' : 'card result'}>
      <header>
        <div>
          <h2><Link className="book-title" to={`/bok/${book.id}`}>{book.title}</Link></h2>
          <p className="meta">{areaAndPeriod(book)}</p>
          {book.available === false && <p className="meta">Ikke tilgjengelig på nett</p>}
          <AccessNote book={book} />
        </div>
        <span className="meta">{countHits(matches.length)}</span>
      </header>
      <ul>
        {matches.map(({ farm, kind, form, places }, i) => (
          <FarmRow key={i} book={book} farm={farm} query={query} match={{ kind, form, places }} />
        ))}
      </ul>
    </section>
  );
}
