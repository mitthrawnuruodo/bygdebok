import { type ReactNode, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { regionOf } from '../../shared/areas.ts';
import { bookLink, indexLink } from '../../shared/links.ts';
import { formatPeriod } from '../../shared/periods.ts';
import { type FarmMatch, placesOf, searchFarms } from '../../shared/search.ts';
import { compareNames, comparePages } from '../../shared/sorting.ts';
import type { Book, Farm, IndexBook, Section } from '../../shared/types.ts';
import { AccessNote } from '../components/AccessNote.tsx';
import { ExternalLink } from '../components/ExternalLink.tsx';
import { FarmParts } from '../components/FarmParts.tsx';
import { FarmRow } from '../components/FarmRow.tsx';
import { FilterField } from '../components/FilterField.tsx';
import { type Option, OptionLinks } from '../components/OptionLinks.tsx';
import { LoadError, Loading } from '../components/Status.tsx';
import { useIndex, useStore } from '../store.ts';
import { countFarms, describeBook } from '../text.ts';
import { usePageMeta } from '../usePageMeta.ts';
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
  const { site, farms } = useIndex();
  usePageMeta(book.title, describeBook(book, farms.filter(({ bookId }) => bookId === book.id).length));
  const region = regionOf(site.regions ?? [], book);
  const hidePeriod = book.kind && book.coverageFrom == null && book.coverageTo == null && !book.coverageNote;

  return (
    <>
      <h1>{book.title}</h1>
      <dl className="book-facts">
        <Fact term="Område">{[...new Set([book.area, region])].filter(Boolean).join(', ') || undefined}</Fact>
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
          <About book={full.data} />
          {full.data.sections && <Sections book={book} sections={full.data.sections} />}
          {full.data.farms.length > 0 && <Farms book={book} farms={full.data.farms} />}
        </>
      )}
    </>
  );
}

function About({ book: { about, otherCopy } }: { book: Book }) {
  if (!about && !otherCopy) return null;
  return (
    <p className="about">
      {about}
      {otherCopy && (
        <>
          {about && ' '}
          Kan også leses på <ExternalLink href={otherCopy.url} inText>{otherCopy.name}</ExternalLink>.
        </>
      )}
    </p>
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
          Åpne {book.kind === 'family' ? 'registeret' : 'gårdsregisteret'}, s. {book.indexPage}
        </ExternalLink>
      )}
    </p>
  );
}

function Sections({ book, sections }: { book: IndexBook; sections: Section[] }) {
  const isFamily = book.kind === 'family';
  return (
    <section className="farms" aria-label={isFamily ? 'Slektsgreiner' : 'Deler av boka'}>
      <ul className="card">
        {sections.map((section, i) => (
          <FarmRow key={i} book={book} farm={section}>
            <FarmParts book={book} farm={section} label={isFamily ? 'Linjer' : 'Deler'} open />
          </FarmRow>
        ))}
      </ul>
    </section>
  );
}

function Farms({ book, farms }: { book: IndexBook; farms: Farm[] }) {
  const { aliasGroups } = useIndex();
  const [params] = useSearchParams();
  const filter = params.get('filter')?.trim() ?? '';
  const searchable = farms.map((farm) => ({ ...farm, ryghForms: farm.rygh?.forms, places: placesOf(farm) }));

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
        <FilterField label="Finn gård i boka" />
        <OptionLinks label="Sorter" param="sorter" options={sortOptions} />
      </div>
      <p className="count" aria-live="polite">{count}</p>
      {matches.length > 0 && (
        <ul className="card">
          {matches.map(({ farm, kind, form, places }, i) => (
            <FarmRow key={i} book={book} farm={farm} query={filter} match={{ kind, form, places }}>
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
