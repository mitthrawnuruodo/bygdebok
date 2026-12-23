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

/** The book's own region if it has one, otherwise the region its area is listed under. */
export const regionOf = (regions: Region[], book: Pick<IndexBook, 'area' | 'region'>) =>
  book.region ?? regions.find(({ areas }) => book.area !== undefined && areas.includes(book.area))?.name;

/** Regions and areas outside any region, together in Norwegian order. Unknown areas last. */
export function groupByRegion(books: IndexBook[], regions: Region[] = []): RegionGroup[] {
  const byRegion = new Map<string, IndexBook[]>();
  const others: IndexBook[] = [];
  for (const book of books) {
    const region = regionOf(regions, book);
    if (region === undefined) others.push(book);
    else byRegion.set(region, [...(byRegion.get(region) ?? []), book]);
  }
  return [
    ...[...byRegion].map(([name, inRegion]) => ({ name, isRegion: true, areas: groupByArea(inRegion) })),
    ...groupByArea(others).map((group) => ({ name: group.area, isRegion: false, areas: [group] })),
  ].sort((a, b) =>
    Number(!a.name) - Number(!b.name) || compareNames(a.name ?? '', b.name ?? ''));
}
