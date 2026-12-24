import { formatShortPeriod } from '../shared/periods.ts';
import type { IndexBook } from '../shared/types.ts';

/** For search engines and link previews, on pages that have no description of their own. */
export const DESCRIPTION =
  'Søk etter gårdsnavn i bygdebøker fra Vestlandet, og gå rett til siden i den skannede boka hos Nasjonalbiblioteket.';

export const ISSUES_URL = 'https://github.com/mitthrawnuruodo/bygdebok/issues/new';
export const ACCESS_URL = 'https://www.nb.no/tilgang/forskning-og-dokumentasjon/';

export const ERROR_SUBJECT = 'Feil i registeret';
export const BOOK_SUBJECT = 'Forslag til bok';

export const mailLink = (email: string, subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;

export const countHits = (n: number) => `${n} treff`;
export const countBooks = (n: number) => `${n} ${n === 1 ? 'bok' : 'bøker'}`;

/** A region may be listed before it has any books. */
export const countRegionBooks = (n: number) => (n === 0 ? 'Kommer' : countBooks(n));
export const countFarms = (n: number) => `${n} ${n === 1 ? 'gård' : 'gårder'}`;
export const countNames = (n: number) => `${n} navn`;

export const searchPath = (query: string) => `/sok?${new URLSearchParams({ q: query })}`;

/** "Bygdebok A. Område: Os. Periode: 1700-1900. 86 gårder.", leaving out what is missing. */
export function describeBook(book: IndexBook, farmCount: number): string {
  const hasPeriod = book.coverageFrom != null || book.coverageTo != null || book.coverageNote;
  return [
    book.title,
    book.area && `Område: ${book.area}`,
    hasPeriod && `Periode: ${formatShortPeriod(book)}`,
    farmCount > 0 && countFarms(farmCount),
  ].filter(Boolean).map((part) => `${part}.`).join(' ');
}

/** "Os, 1700-1900", leaving out an unknown area. */
export const areaAndPeriod = (book: IndexBook) =>
  [book.area, formatShortPeriod(book)].filter(Boolean).join(', ');
