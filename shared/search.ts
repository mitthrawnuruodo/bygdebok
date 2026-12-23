import { compareNames } from './sorting.ts';
import type { AliasGroups, IndexFarm } from './types.ts';

/** For comparison only. Always display the original spelling. */
export const fold = (s: string): string =>
  s.normalize('NFC').trim().toLocaleLowerCase('nb').replaceAll('aa', 'å');

// The comma lets "Haugland, Indre" find Indre Haugland
export const words = (s: string): string[] => fold(s).split(/[\s,-]+/).filter(Boolean);

/**
 * Aliases for a typed word: every group with a spelling that starts with it, so that "skje"
 * finds Skeie while typing. A single letter must be the whole spelling.
 */
const findAliases = (typed: string, groups: AliasGroups): string[] =>
  groups
    .filter((group) => group.map(fold).some((alias) =>
      alias === typed || (typed.length > 1 && alias.startsWith(typed))))
    .flat();

/**
 * One test per word in the query, working on folded words. Typed text matches
 * the start of a word; aliases match whole words only.
 */
function wordTests(query: string, groups: AliasGroups): ((word: string) => boolean)[] {
  return words(query).map((typed) => {
    const aliases = findAliases(typed, groups).map(fold);
    return (word) => word.startsWith(typed) || aliases.includes(word);
  });
}

/** Prepares the query once, so that it can be tested against many names. */
function nameMatcher(query: string, groups: AliasGroups): (name: string) => boolean {
  const tests = wordTests(query, groups);
  return (name) => {
    const n = words(name);
    return tests.length > 0 && tests.every((matches) => n.some(matches));
  };
}

export function matchesName(query: string, name: string, groups: AliasGroups): boolean {
  return nameMatcher(query, groups)(name);
}

export interface NamePart {
  text: string;
  hit: boolean;
}

/** Splits a name for highlighting. Whole words are marked, never parts of one. */
export function splitMatches(query: string, name: string, groups: AliasGroups): NamePart[] {
  const tests = wordTests(query, groups);
  return name
    .split(/([\s,-]+)/)
    .filter(Boolean)
    .map((text) => ({ text, hit: tests.some((matches) => matches(fold(text))) }));
}

/** Spellings a query finds only through aliases, not by what was typed. */
export function aliasSpellings(query: string, groups: AliasGroups): string[] {
  const typed = words(query);
  const spellings = typed.flatMap((word) => findAliases(word, groups));
  return [...new Set(spellings)].filter((spelling) =>
    !typed.some((word) => fold(spelling).startsWith(word)));
}

export type MatchKind = 'name' | 'other' | 'alias' | 'rygh';

export const matchLabels: Record<MatchKind, string | null> = {
  name: null,
  other: 'Annen navneform',
  alias: 'Lignende skrivemåte',
  rygh: 'Historisk form (Rygh)',
};

type SearchableFarm = Pick<IndexFarm, 'name' | 'otherNames' | 'ryghForms'>;

export interface FarmMatch<T> {
  farm: T;
  kind: MatchKind;
  /** The spelling that matched, which may differ from the farm's name. */
  form: string;
}

/**
 * Tests the name, then other names, then Rygh forms. The first match counts, but a name that
 * holds what was typed goes before one found through an alias. An alias is a spelling shared by
 * all books, and says nothing about how this farm was written, so it has a label of its own.
 */
function matchFarm<T extends SearchableFarm>(
  farm: T,
  matchesDirectly: (name: string) => boolean,
  matches: (name: string) => boolean,
): FarmMatch<T> | null {
  if (matchesDirectly(farm.name)) return { farm, kind: 'name', form: farm.name };
  const others = farm.otherNames ?? [];
  const other = others.find(matchesDirectly);
  if (other !== undefined) return { farm, kind: 'other', form: other };
  const alias = [farm.name, ...others].find(matches);
  if (alias !== undefined) return { farm, kind: 'alias', form: alias };
  const rygh = farm.ryghForms?.find(({ form }) => matches(form));
  return rygh ? { farm, kind: 'rygh', form: rygh.form } : null;
}

/** Matching farms, each listed once: exact name matches first, then by name. */
export function searchFarms<T extends SearchableFarm>(
  query: string,
  farms: T[],
  groups: AliasGroups,
): FarmMatch<T>[] {
  const matchesDirectly = nameMatcher(query, []);
  const matches = nameMatcher(query, groups);
  const wanted = words(query).join(' ');
  const inexact = (farm: T) => Number(words(farm.name).join(' ') !== wanted);
  return farms
    .flatMap((farm) => matchFarm(farm, matchesDirectly, matches) ?? [])
    .sort((a, b) => inexact(a.farm) - inexact(b.farm) || compareNames(a.farm.name, b.farm.name));
}
