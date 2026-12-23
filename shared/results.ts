import { type FarmMatch, searchFarms } from './search.ts';
import type { IndexBook, IndexFarm, SiteIndex } from './types.ts';

export interface BookResult {
  book: IndexBook;
  matches: FarmMatch<IndexFarm>[];
}

/** Puts books with an exact match before the others, and sorts each part as asked. */
export const exactFirst = (compare: (a: IndexBook, b: IndexBook) => number) =>
  (a: BookResult, b: BookResult): number => {
    const inexact = ({ matches }: BookResult) => Number(!matches.some(({ exact }) => exact));
    return inexact(a) - inexact(b) || compare(a.book, b.book);
  };

/** Search hits grouped by book. Farms are never merged across books. */
export function searchBooks(query: string, index: SiteIndex): BookResult[] {
  const byBook = new Map<string, FarmMatch<IndexFarm>[]>();
  for (const match of searchFarms(query, index.farms, index.aliasGroups)) {
    const matches = byBook.get(match.farm.bookId);
    if (matches) matches.push(match);
    else byBook.set(match.farm.bookId, [match]);
  }
  return index.books.flatMap((book) => {
    const matches = byBook.get(book.id);
    return matches ? [{ book, matches }] : [];
  });
}
