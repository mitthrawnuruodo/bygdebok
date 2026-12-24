import { fold, nameTest, words } from './search.ts';
import { compareNames } from './sorting.ts';
import type { AliasGroups, IndexFarm } from './types.ts';

export const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZÆØÅ'];

const base = new Intl.Collator('nb', { sensitivity: 'base' });

/** The letter a name is listed under. "Aa" belongs under Å. */
export function letterOf(name: string): string | undefined {
  const [first] = fold(name);
  return first && letters.find((letter) => base.compare(letter, first) === 0);
}

/**
 * First words that tell farms with the same name apart. "Indre Haugland" is also
 * listed as "Haugland, Indre". Add more here when a book needs them.
 */
const QUALIFIERS = [
  'Indre', 'Inste', 'Inst', 'Ytre', 'Ytste', 'Ytst', 'Øvre', 'Øvste', 'Nedre', 'Nedste', 'Midtre', 'Midt',
  'Nord', 'Nordre', 'Nore', 'Nora', 'Norda', 'Sør', 'Søre', 'Søra', 'Søndre', 'Aust', 'Austre', 'Øst', 'Østre', 'Vest', 'Vestre',
  'Stor', 'Store', 'Vetle', 'Vesle', 'Litle', 'Lille', 'Flat', 'Bratt', 'Fram',
].map(fold);

/** Dialect forms of the same first words, as in "Nera-Helland" for Nedre Helland. */
const DIALECT_QUALIFIERS: AliasGroups = [
  ['Øvre', 'Øvra'], ['Nedre', 'Nera'], ['Midtre', 'Midt'], ['Ytre', 'Ytra'], ['Indre', 'Indra'],
  ['Nordre', 'Nore', 'Nora', 'Norda'], ['Søndre', 'Søre', 'Søra'],
  ['Store', 'Stora'], ['Lille', 'Litle', 'Vetle', 'Vesle'],
];

/** The ways a name is listed: as written, and with the main name first. */
export function listedNames(name: string): string[] {
  const [, first, rest] = /^([^\s-]+)[\s-]+(.+)$/.exec(name) ?? [];
  if (!first || !rest || !QUALIFIERS.includes(fold(first))) return [name];
  return [name, `${rest}, ${first}`];
}

type NamedFarm = Pick<IndexFarm, 'name' | 'otherNames'>;

/** Whether two names differ only in spelling, such as Tvedt and Tveit in the alias groups. */
function isSpellingVariant(a: string, b: string, groups: AliasGroups): boolean {
  const other = words(b);
  const sameWord = (x: string, y?: string) =>
    x === y || groups.some((g) => [x, y].every((w) => g.some((alias) => fold(alias) === w)));
  return words(a).length === other.length && words(a).every((w, i) => sameWord(w, other[i]));
}

/**
 * A farm's own name and its distinct other names, so that a former name can be browsed too.
 * Plain spelling variants are left out, since they would only repeat the farm.
 */
const browsableNames = ({ name, otherNames = [] }: NamedFarm, groups: AliasGroups): string[] => [
  name,
  ...otherNames.filter((other) => !isSpellingVariant(name, other, [...groups, ...DIALECT_QUALIFIERS])),
];

/** The letters that have at least one farm. */
export function lettersInUse(farms: NamedFarm[], groups: AliasGroups): string[] {
  const names = farms.flatMap((farm) => browsableNames(farm, groups));
  const used = new Set(names.flatMap(listedNames).map(letterOf));
  return letters.filter((letter) => used.has(letter));
}

export interface LetterEntry {
  name: string;
  /** What to search for: the name without the main name moved first. */
  query: string;
  /** Other ways to write the same name: "Håland" for "Haaland", and aliases. */
  spellings: string[];
  /** Main names of the farms that have this as another name: Heggeland for Spansteigen. */
  mainNames: string[];
  bookCount: number;
}

interface NameGroup {
  /** Each way the name is listed, with what to search for. */
  listed: Map<string, string>;
  mainNames: Set<string>;
  books: Set<string>;
}

/** Alias groups by folded spelling. Kept between calls, since every farm name is looked up. */
const groupIndexes = new WeakMap<AliasGroups, Map<string, string[]>>();

function aliasGroupOf(word: string, groups: AliasGroups): string[] | undefined {
  let index = groupIndexes.get(groups);
  if (!index) {
    index = new Map(groups.flatMap((group) => group.map((alias) => [fold(alias), group] as const)));
    groupIndexes.set(groups, index);
  }
  return index.get(word);
}

/** The same for all spellings of a name, so that Klyva and Klyve share one line. */
const keyOf = (name: string, groups: AliasGroups): string =>
  words(name).map((word) => fold(aliasGroupOf(word, groups)?.[0] ?? word)).join(' ');

/** Lowest for the spelling that comes first in its alias group. */
const rankOf = (name: string, groups: AliasGroups): number =>
  words(name)
    .map((word) => aliasGroupOf(word, groups)?.findIndex((alias) => fold(alias) === word) ?? 0)
    .reduce((sum, rank) => sum + rank, 0);

function groupNames(farms: IndexFarm[], groups: AliasGroups): NameGroup[] {
  const byKey = new Map<string, NameGroup>();
  for (const farm of farms) {
    for (const name of browsableNames(farm, groups)) {
      for (const listed of listedNames(name)) {
        const key = keyOf(listed, groups);
        const group = byKey.get(key) ?? { listed: new Map(), mainNames: new Set(), books: new Set() };
        group.listed.set(listed, name);
        if (name !== farm.name) group.mainNames.add(farm.name);
        group.books.add(farm.bookId);
        byKey.set(key, group);
      }
    }
  }
  return [...byKey.values()];
}

/**
 * Each farm name under a letter once, in Norwegian order. Spellings of the same name share a
 * line, led by the one that comes first in data/aliases.json.
 */
export function namesUnder(
  letter: string,
  farms: IndexFarm[],
  groups: AliasGroups,
): LetterEntry[] {
  return groupNames(farms, groups)
    .flatMap(({ listed, mainNames, books }) => {
      const byRank = [...listed.keys()].sort((a, b) => rankOf(a, groups) - rankOf(b, groups));
      const name = byRank.find((spelling) => letterOf(spelling) === letter);
      if (!name) return [];
      const known = new Set(byRank.map(fold));
      const aliases = aliasGroupOf(fold(name), groups) ?? [];
      return {
        name,
        query: listed.get(name) ?? name,
        spellings: [
          ...byRank.filter((spelling) => spelling !== name),
          ...aliases.filter((alias) => !known.has(fold(alias))),
        ],
        mainNames: [...mainNames].sort(compareNames),
        bookCount: books.size,
      };
    })
    .sort((a, b) => compareNames(a.name, b.name));
}

/** The lines where the name or another spelling matches, as in search. Keeps the order. */
export function filterNames<T extends Pick<LetterEntry, 'name' | 'spellings'>>(
  filter: string,
  entries: T[],
  groups: AliasGroups,
): T[] {
  const matches = nameTest(filter, groups);
  return entries.filter(({ name, spellings }) => [name, ...spellings].some(matches));
}
