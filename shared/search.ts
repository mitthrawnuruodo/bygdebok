import { compareNames } from './sorting.ts';
import type { AliasGroups, Farm, FarmPart, IndexFarm } from './types.ts';

/** For comparison only. Always display the original spelling. */
export const fold = (s: string): string =>
  s.normalize('NFC').trim().toLocaleLowerCase('nb').replaceAll('aa', 'å');

/**
 * What stands between words. The comma lets "Haugland, Indre" find Indre Haugland, and the brackets
 * and slash let Notaplassen find "Notsete (Notaplassen)".
 */
export const SEPARATORS = /[\s,()/-]+/;

export const words = (s: string): string[] => fold(s).split(SEPARATORS).filter(Boolean);

/** "Upp" is an old form of "opp". They are equal while typing too, so that Uppheim finds Oppheimsvangen. */
const modernStart = (word: string): string => word.replace(/^upp/, 'opp');

/**
 * A folded word with regular old spellings made modern, so that Sandvig and Sandvik are equal,
 * and Houge and Hauge. Spellings that are not regular belong in data/aliases.json.
 */
const modernise = (word: string): string =>
  modernStart(word).replaceAll('houg', 'haug')
    .replace(/vig$/, 'vik').replace(/næs$/, 'nes').replace(/tvedt?$/, 'tveit');

/**
 * Aliases for a typed word: every group with a spelling that starts with it, so that "skje"
 * finds Skeie while typing. A single letter must be the whole spelling.
 */
const findAliases = (typed: string, groups: AliasGroups): string[] =>
  groups
    .filter((group) => group.map(fold).some((alias) =>
      modernise(alias) === modernise(typed) || (typed.length > 1 && alias.startsWith(typed))))
    .flat();

/**
 * One test per word in the query, working on folded words. Typed text matches
 * the start of a word; aliases and old spellings match whole words only, apart from "upp".
 */
function wordTests(query: string, groups: AliasGroups): ((word: string) => boolean)[] {
  return words(query).map((typed) => {
    const aliases = findAliases(typed, groups).map(fold);
    const modern = modernise(typed);
    return (word) =>
      modernStart(word).startsWith(modernStart(typed))
      || aliases.includes(word) || modernise(word) === modern;
  });
}

/** What was typed and nothing else: no aliases and no old spellings. */
const directTests = (query: string): ((word: string) => boolean)[] =>
  words(query).map((typed) => (word) => word.startsWith(typed));

/** Takes tests prepared once for the query, so that they can be used on many names. */
function nameMatcher(tests: ((word: string) => boolean)[]): (name: string) => boolean {
  return (name) => {
    const n = words(name);
    return tests.length > 0 && tests.every((matches) => n.some(matches));
  };
}

/** The same test as matchesName, prepared once for the query, for use on many names. */
export const nameTest = (query: string, groups: AliasGroups): ((name: string) => boolean) =>
  nameMatcher(wordTests(query, groups));

export const matchesName = (query: string, name: string, groups: AliasGroups): boolean =>
  nameTest(query, groups)(name);

export interface NamePart {
  text: string;
  hit: boolean;
}

/** Splits a name for highlighting. Whole words are marked, never parts of one. */
export function splitMatches(query: string, name: string, groups: AliasGroups): NamePart[] {
  const tests = wordTests(query, groups);
  return name
    .split(new RegExp(`(${SEPARATORS.source})`))
    .filter(Boolean)
    .map((text) => ({ text, hit: tests.some((matches) => matches(fold(text))) }));
}

const capitalise = (word: string): string => word.charAt(0).toLocaleUpperCase('nb') + word.slice(1);

/** Spellings a query finds only through aliases or old spellings, not by what was typed. */
export function aliasSpellings(query: string, groups: AliasGroups): string[] {
  const typed = words(query);
  const spellings = typed.flatMap((word) =>
    [...findAliases(word, groups), capitalise(modernise(word))]);
  return [...new Set(spellings)].filter((spelling) =>
    !typed.some((word) => fold(spelling).startsWith(word)));
}

/** Labels that say what a part is about, and are not names of places. */
const GENERIC_LABEL =
  /^(alfabetisk system|andre husmenn|bnr\.|bruk|brukere|bustader|bustadfelt|bustadtomt|bureisings(?:bruka|feltet)|byggefeltet|byborgarar|gastgjevarar|handelsmenn|øyrafolket|eiere|folket på garden|gammalt bruk|garden|grendahuset|husmenn|hustomter|internatskulen|(?:husmanns)?plass(?:ane|ar|er)|klokkarar|leiglendingar|lnr|oppsitjarar|også omtalt|paktarar|personlege kapellanar|plassfolka|prestar|skulehuset|småbruka?|sokneprestar|støler|tilsette|tufter og småbruk|utan kjend bustad)(?=\s|$)/i;

/** The parts of a farm that search can find: named places, but not "Husmenn" or "Bnr. 1". */
export function placesOf({ parts }: Pick<Farm, 'parts'>): FarmPart[] | undefined {
  const places = parts?.filter(({ label }) => !GENERIC_LABEL.test(label));
  return places?.length ? places : undefined;
}

export type MatchKind = 'name' | 'other' | 'alias' | 'rygh' | 'place';

export const matchLabels: Record<MatchKind, string | null> = {
  name: null,
  other: 'Annen navneform',
  alias: 'Lignende skrivemåte',
  rygh: 'Historisk form (Rygh)',
  place: 'Sted under gården',
};

type SearchableFarm = Pick<IndexFarm, 'name' | 'otherNames' | 'ryghForms' | 'places'>;

export interface FarmMatch<T> {
  farm: T;
  kind: MatchKind;
  /** The spelling that matched, which may differ from the farm's name. */
  form: string;
  /** All the places that matched, only where nothing about the farm itself did. */
  places?: FarmPart[];
  /** The words typed are whole words in one of the names, as Hauge is in Nedre Hauge. */
  exact: boolean;
}

/**
 * Tests the name, then other names, Rygh forms and places. The first match counts, but a name that
 * holds what was typed goes before one found through an alias. An alias is a spelling shared by
 * all books, and says nothing about how this farm was written, so it has a label of its own.
 */
function matchFarm<T extends SearchableFarm>(
  farm: T,
  matchesDirectly: (name: string) => boolean,
  matches: (name: string) => boolean,
): Omit<FarmMatch<T>, 'exact'> | null {
  if (matchesDirectly(farm.name)) return { farm, kind: 'name', form: farm.name };
  const others = farm.otherNames ?? [];
  const other = others.find(matchesDirectly);
  if (other !== undefined) return { farm, kind: 'other', form: other };
  const alias = [farm.name, ...others].find(matches);
  if (alias !== undefined) return { farm, kind: 'alias', form: alias };
  const rygh = farm.ryghForms?.find(({ form }) => matches(form));
  if (rygh) return { farm, kind: 'rygh', form: rygh.form };
  const places = farm.places?.filter(({ label }) => matches(label)) ?? [];
  return places.length > 0 ? { farm, kind: 'place', form: places[0].label, places } : null;
}

/**
 * Matching farms, each listed once: first the names that are just what was typed, then those that
 * hold it as whole words, then the rest. Each part is sorted by name, with farms found only by a
 * place last.
 */
export function searchFarms<T extends SearchableFarm>(
  query: string,
  farms: T[],
  groups: AliasGroups,
): FarmMatch<T>[] {
  const matchesDirectly = nameMatcher(directTests(query));
  const matches = nameMatcher(wordTests(query, groups));
  const typed = words(query);
  const holdsWords = nameMatcher(typed.map((wanted) => (word) => word === wanted));
  const different = (farm: T) => Number(words(farm.name).join(' ') !== typed.join(' '));
  return farms
    .flatMap((farm) => {
      const match = matchFarm(farm, matchesDirectly, matches);
      if (!match) return [];
      const places = match.places?.map(({ label }) => label) ?? [];
      return [{ ...match, exact: [farm.name, ...farm.otherNames ?? [], ...places].some(holdsWords) }];
    })
    .sort((a, b) =>
      different(a.farm) - different(b.farm)
      || Number(b.exact) - Number(a.exact)
      || Number(a.kind === 'place') - Number(b.kind === 'place')
      || compareNames(a.farm.name, b.farm.name));
}
