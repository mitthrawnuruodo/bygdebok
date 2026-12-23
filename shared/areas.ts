import { compareNames, comparePeriods } from './sorting.ts';
import type { IndexBook } from './types.ts';

export interface AreaGroup {
  /** Undefined for books without an area. */
  area: string | undefined;
  books: IndexBook[];
}

/** Books by area in Norwegian order, unknown areas last. Each area runs from oldest period. */
export function groupByArea(books: IndexBook[]): AreaGroup[] {
  const byArea = new Map<string | undefined, IndexBook[]>();
  for (const book of books) byArea.set(book.area, [...(byArea.get(book.area) ?? []), book]);
  return [...byArea]
    .map(([area, inArea]) => ({ area, books: inArea.sort(comparePeriods) }))
    .sort((a, b) =>
      Number(!a.area) - Number(!b.area) || compareNames(a.area ?? '', b.area ?? ''));
}
