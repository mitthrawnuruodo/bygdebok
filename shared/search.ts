import { compareNames } from './sorting.ts';
import type { AliasGroups, IndexFarm } from './types.ts';

/** For comparison only. Always display the original spelling. */
export const fold = (s: string): string =>
  s.normalize('NFC').trim().toLocaleLowerCase('nb').replaceAll('aa', 'å');

const words = (s: string): string[] => fold(s).split(/[\s-]+/).filter(Boolean);

/** Typed text matches the start of a word; aliases match whole words only. */
export function matchesName(query: string, name: string, groups: AliasGroups): boolean {
  const q = words(query);
  const n = words(name);
  return q.length > 0 && q.every((t) => {
    const aliases = groups.find((g) => g.some((a) => fold(a) === t))?.map(fold) ?? [];
    return n.some((w) => w.startsWith(t) || aliases.includes(w));
  });
}

export type MatchKind = 'name' | 'other' | 'rygh';

export const matchLabels: Record<MatchKind, string | null> = {
  name: null,
  other: 'Annen navneform',
  rygh: 'Historisk form (Rygh)',
};

type SearchableFarm = Pick<IndexFarm, 'name' | 'otherNames' | 'ryghForms'>;

/** How a farm matches the query, or null if it does not. */
export function matchFarm(
  query: string,
  farm: SearchableFarm,
  groups: AliasGroups,
): MatchKind | null {
  const matches = (name: string) => matchesName(query, name, groups);
  if (matchesName(query, farm.name, [])) return 'name';
  if (matches(farm.name) || farm.otherNames?.some(matches)) return 'other';
  if (farm.ryghForms?.some(({ form }) => matches(form))) return 'rygh';
  return null;
}

export interface FarmMatch<T> {
  farm: T;
  kind: MatchKind;
}

/** Matching farms, each listed once: exact name matches first, then by name. */
export function searchFarms<T extends SearchableFarm>(
  query: string,
  farms: T[],
  groups: AliasGroups,
): FarmMatch<T>[] {
  const wanted = words(query).join(' ');
  const inexact = (farm: T) => Number(words(farm.name).join(' ') !== wanted);
  return farms
    .flatMap((farm) => {
      const kind = matchFarm(query, farm, groups);
      return kind ? [{ farm, kind }] : [];
    })
    .sort((a, b) => inexact(a.farm) - inexact(b.farm) || compareNames(a.farm.name, b.farm.name));
}
