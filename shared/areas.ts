import { nameTest } from './search.ts';
import { compareNames, comparePeriods } from './sorting.ts';
import type { IndexBook, Region } from './types.ts';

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

export interface RegionGroup {
  /** The region, or the area itself when it belongs to no region. */
  name: string | undefined;
  isRegion: boolean;
  areas: AreaGroup[];
}

export const bookCount = ({ areas }: RegionGroup): number =>
  areas.reduce((sum, { books }) => sum + books.length, 0);

/** The book's own region if it has one, otherwise the region its area is listed under. */
export const regionOf = (regions: Region[], book: Pick<IndexBook, 'area' | 'region'>) =>
  book.region ?? regions.find(({ areas }) => book.area !== undefined && areas.includes(book.area))?.name;

/** The id of a region's heading: "Indre Sogn" becomes "indre-sogn". */
export const regionAnchor = (name: string) =>
  name.normalize('NFC').toLocaleLowerCase('nb')
    .replaceAll('æ', 'ae').replaceAll('ø', 'o').replaceAll('å', 'a')
    .replace(/[^a-z0-9]+/g, '-');

/** The id of an area's heading. The region is included, since an area can be under two regions, or share its region's name. */
export const areaAnchor = (region: string, area: string) => `${regionAnchor(region)}-${regionAnchor(area)}`;

export const FAMILY_BOOKS = 'Slektsbøker';

/** Regions, also those without books, and areas outside any region, together in Norwegian order. Then family books without
 * an area, and unknown areas last. */
export function groupByRegion(books: IndexBook[], regions: Region[] = []): RegionGroup[] {
  const byRegion = new Map<string, IndexBook[]>(regions.map(({ name }) => [name, []]));
  const others: IndexBook[] = [];
  const families: IndexBook[] = [];
  for (const book of books) {
    const region = regionOf(regions, book);
    if (book.kind === 'family' && !book.area && !region) families.push(book);
    else if (region === undefined) others.push(book);
    else byRegion.set(region, [...(byRegion.get(region) ?? []), book]);
  }
  families.sort((a, b) => compareNames(a.title, b.title));
  const familyGroup = { name: FAMILY_BOOKS, isRegion: false, areas: [{ area: FAMILY_BOOKS, books: families }] };
  const groups = [
    ...[...byRegion].map(([name, inRegion]) => ({ name, isRegion: true, areas: groupByArea(inRegion) })),
    ...groupByArea(others).map((group) => ({ name: group.area, isRegion: false, areas: [group] })),
  ].sort((a, b) =>
    Number(!a.name) - Number(!b.name) || compareNames(a.name ?? '', b.name ?? ''));
  if (families.length > 0) {
    const unknown = groups.findIndex(({ name }) => !name);
    groups.splice(unknown < 0 ? groups.length : unknown, 0, familyGroup);
  }
  return groups;
}

/** Books where every word typed starts a word in the title, the area or the region. Family books are also found as "Slektsbøker". */
export function filterBooks(query: string, books: IndexBook[], regions: Region[] = []): IndexBook[] {
  const matches = nameTest(query, []);
  return books.filter((book) =>
    matches([book.title, book.area, regionOf(regions, book), book.kind === 'family' && FAMILY_BOOKS].filter(Boolean).join(' ')));
}
