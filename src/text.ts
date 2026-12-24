import { formatShortPeriod } from '../shared/periods.ts';
import type { IndexBook } from '../shared/types.ts';

export const ISSUES_URL = 'https://github.com/mitthrawnuruodo/bygdebok/issues/new';
export const ACCESS_URL = 'https://www.nb.no/tilgang/forskning-og-dokumentasjon/';

export const ERROR_SUBJECT = 'Feil i registeret';
export const BOOK_SUBJECT = 'Forslag til bok';

export const mailLink = (email: string, subject: string) =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;

export const countHits = (n: number) => `${n} treff`;
export const countBooks = (n: number) => `${n} ${n === 1 ? 'bok' : 'bøker'}`;
export const countFarms = (n: number) => `${n} ${n === 1 ? 'gård' : 'gårder'}`;
export const countNames = (n: number) => `${n} navn`;

export const searchPath = (query: string) => `/sok?${new URLSearchParams({ q: query })}`;

/** "Os, 1700-1900", leaving out an unknown area. */
export const areaAndPeriod = (book: IndexBook) =>
  [book.area, formatShortPeriod(book)].filter(Boolean).join(', ');
