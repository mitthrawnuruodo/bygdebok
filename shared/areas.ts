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

export const regionOf = (regions: Region[], area: string | undefined) =>
  regions.find(({ areas }) => area !== undefined && areas.includes(area))?.name;

/** Regions and areas outside any region, together in Norwegian order. Unknown areas last. */
export function groupByRegion(books: IndexBook[], regions: Region[] = []): RegionGroup[] {
  const groups: RegionGroup[] = [];
  for (const group of groupByArea(books)) {
    const region = regionOf(regions, group.area);
    const existing = region && groups.find(({ name, isRegion }) => isRegion && name === region);
    if (existing) existing.areas.push(group);
    else groups.push({ name: region ?? group.area, isRegion: region !== undefined, areas: [group] });
  }
  return groups.sort((a, b) =>
    Number(!a.name) - Number(!b.name) || compareNames(a.name ?? '', b.name ?? ''));
}
