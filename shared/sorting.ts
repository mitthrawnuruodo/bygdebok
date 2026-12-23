import type { Book, Farm } from './types.ts';

const collator = new Intl.Collator('nb', { numeric: true });

/** Norwegian order: Z, Æ, Ø, Å, with "Aa" sorted as "Å". Volume 2 comes before 10. */
export function compareNames(a: string, b: string): number {
  return collator.compare(a, b);
}

/** Printed page order. Farms without a page number come last. */
export function comparePages(a: Farm, b: Farm): number {
  const page = (farm: Farm) => farm.pageNumber ?? Number.MAX_SAFE_INTEGER;
  return page(a) - page(b) || compareNames(a.name, b.name);
}

export function compareTitles(a: Pick<Book, 'title'>, b: Pick<Book, 'title'>): number {
  return compareNames(a.title, b.title);
}

type PeriodBook = Pick<Book, 'title' | 'coverageFrom' | 'coverageTo'>;

/** Earliest start first, then earliest end. Unknown periods come last. */
export function comparePeriods(a: PeriodBook, b: PeriodBook): number {
  const start = (book: PeriodBook) =>
    book.coverageFrom ?? (book.coverageTo == null ? Number.MAX_SAFE_INTEGER : 0);
  const end = (book: PeriodBook) => book.coverageTo ?? Number.MAX_SAFE_INTEGER;
  return start(a) - start(b) || end(a) - end(b) || compareTitles(a, b);
}
