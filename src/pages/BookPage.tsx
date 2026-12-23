import { type ReactNode, useEffect, useRef } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { regionOf } from '../../shared/areas.ts';
import { bookLink, indexLink } from '../../shared/links.ts';
import { formatPeriod } from '../../shared/periods.ts';
import { type FarmMatch, searchFarms } from '../../shared/search.ts';
import { compareNames, comparePages } from '../../shared/sorting.ts';
import type { Farm, IndexBook } from '../../shared/types.ts';
import { AccessNote } from '../components/AccessNote.tsx';
import { ExternalLink } from '../components/ExternalLink.tsx';
import { FarmParts } from '../components/FarmParts.tsx';
import { FarmRow } from '../components/FarmRow.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { useIndex, useStore } from '../store.ts';
import { countFarms } from '../text.ts';
import { useTitle } from '../useTitle.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

const sortOptions: Option[] = [
  { value: '', label: 'Navn' },
  { value: 'side', label: 'Side' },
];

export function BookPage() {
  const { id } = useParams();
  const book = useIndex().books.find((candidate) => candidate.id === id);
  return book ? <BookDetails key={book.id} book={book} /> : <NotFoundPage title="Fant ikke boka" />;
}

function BookDetails({ book }: { book: IndexBook }) {
  const full = useStore((state) => state.books[book.id]);
  const loadBook = useStore((state) => state.loadBook);
  useEffect(() => void loadBook(book.id), [loadBook, book.id]);
  useTitle(book.title);
  const region = regionOf(useIndex().site.regions ?? [], book);
  const hidePeriod = book.kind && book.coverageFrom == null && book.coverageTo == null && !book.coverageNote;

  return (
    <>
      <h1>{book.title}</h1>
      <dl className="book-facts">
        <Fact term="Område">{[book.area, region].filter(Boolean).join(', ') || undefined}</Fact>
        <Fact term="Periode">{hidePeriod ? undefined : formatPeriod(book)}</Fact>
        <Fact term="Forfatter">{book.author}</Fact>
        <Fact term="Utgitt">{book.yearReleased}</Fact>
      </dl>
      <BookLinks book={book} />
      <AccessNote book={book} />
      {full?.status === 'loading' && <Loading />}
      {full?.status === 'error' && <LoadError onRetry={() => loadBook(book.id)} />}
      {full?.status === 'ready' && (
        <>
          {full.data.about && <p className="about">{full.data.about}</p>}
          {(!book.kind || full.data.farms.length > 0) && <Farms book={book} farms={full.data.farms} />}
        </>
      )}
    </>
  );
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  if (children === undefined) return null;
  return (
    <div>
      <dt className="label">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function BookLinks({ book }: { book: IndexBook }) {
  const link = bookLink(book);
  const indexHref = indexLink(book);
  if (!link) return <p className="book-links">Ikke tilgjengelig på nett</p>;
  return (
    <p className="book-links">
      <ExternalLink href={link}>Åpne boka på nb.no</ExternalLink>
      {indexHref && (
        <ExternalLink href={indexHref}>
          Åpne {book.kind === 'family' ? 'personregisteret' : 'gårdsregisteret'}, s. {book.indexPage}
        </ExternalLink>
      )}
    </p>
  );
}

function Farms({ book, farms }: { book: IndexBook; farms: Farm[] }) {
  const { aliasGroups } = useIndex();
  const [params] = useSearchParams();
  const filter = params.get('filter')?.trim() ?? '';
  const searchable = farms.map((farm) => ({ ...farm, ryghForms: farm.rygh?.forms }));

  const matches: Omit<FarmMatch<Farm>, 'exact'>[] = filter
    ? searchFarms(filter, searchable, aliasGroups)
    : searchable
        .map((farm) => ({ farm, kind: 'name' as const, form: farm.name }))
        .sort((a, b) => compareNames(a.farm.name, b.farm.name));
  if (params.get('sorter') === 'side') matches.sort((a, b) => comparePages(a.farm, b.farm));

  const count = filter
    ? `${matches.length} av ${countFarms(farms.length)}`
    : countFarms(farms.length);
  return (
    <section className="farms" aria-label="Gårder">
      <div className="toolbar">
        <FarmFilter />
        <OptionLinks label="Sorter" param="sorter" options={sortOptions} />
      </div>
      <p className="count" aria-live="polite">{count}</p>
      {matches.length > 0 && (
        <ul className="card">
          {matches.map(({ farm, kind, form }, i) => (
            <FarmRow key={i} book={book} farm={farm} query={filter} match={{ kind, form }}>
              {farm.otherNames && farm.otherNames.length > 0 && (
                <p className="other-names">Også skrevet <i>{farm.otherNames.join(', ')}</i></p>
              )}
              <FarmParts book={book} farm={farm} />
            </FarmRow>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Uncontrolled, so that updating the URL never disturbs what is being typed. */
function FarmFilter() {
  const [params, setParams] = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const filter = params.get('filter') ?? '';

  useEffect(() => {
    const field = input.current;
    if (field && field !== document.activeElement) field.value = filter;
  }, [filter]);

  const update = (value: string) => {
    const next = new URLSearchParams(params);
    if (value.trim()) next.set('filter', value);
    else next.delete('filter');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="filter">
      <label className="label" htmlFor="filter">Finn gård i boka</label>
      <input
        id="filter"
        ref={input}
        type="search"
        defaultValue={filter}
        onChange={(event) => update(event.target.value)}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
    </div>
  );
}
