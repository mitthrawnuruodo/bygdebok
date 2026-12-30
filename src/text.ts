import { formatShortPeriod } from '../shared/periods.ts';
import type { IndexBook } from '../shared/types.ts';

/** For search engines and link previews, on pages that have no description of their own. */
export const DESCRIPTION =
  'Søk etter gårdsnavn i bygdebøker fra Vestlandet, og gå rett til siden i den skannede boka hos Nasjonalbiblioteket.';

export const REPO_URL = 'https://github.com/mitthrawnuruodo/bygdebok';
export const ISSUES_URL = `${REPO_URL}/issues/new`;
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

const hasPeriod = ({ coverageFrom, coverageTo, coverageNote }: IndexBook): boolean =>
  coverageFrom != null || coverageTo != null || Boolean(coverageNote);

/** "Bygdebok A. Område: Os. Periode: 1700-1900. 86 gårder.", leaving out what is missing. */
export function describeBook(book: IndexBook, farmCount: number): string {
  return [
    book.title,
    book.area && `Område: ${book.area}`,
    hasPeriod(book) && `Periode: ${formatShortPeriod(book)}`,
    farmCount > 0 && countFarms(farmCount),
  ].filter(Boolean).map((part) => `${part}.`).join(' ');
}

/** "Os, 1700-1900", leaving out an unknown area. */
export const areaAndPeriod = (book: IndexBook) =>
  [book.area, formatShortPeriod(book)].filter(Boolean).join(', ');

/** "Os, Midhordland", leaving out what is unknown, and a region with the same name as the area. */
export const areaAndRegion = (area?: string, region?: string): string =>
  [...new Set([area, region])].filter(Boolean).join(', ');

/** The line under a title in the book lists, with the place unless a heading gives it. An unknown period is left out while there are no farms. */
export function summariseBook(book: IndexBook, farmCount: number, place = ''): string {
  const showPeriod = farmCount > 0 || hasPeriod(book);
  const facts = [place, showPeriod && formatShortPeriod(book)].filter(Boolean).join(', ');
  const farms = farmCount > 0 ? countFarms(farmCount) : 'Gårdene er ikke registrert ennå';
  return [facts, farms].filter(Boolean).join(' - ');
}
