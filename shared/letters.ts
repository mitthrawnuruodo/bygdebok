import { fold, words } from './search.ts';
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
  'Indre', 'Inste', 'Ytre', 'Ytste', 'Øvre', 'Øvste', 'Nedre', 'Nedste', 'Midtre',
  'Nord', 'Nordre', 'Sør', 'Søre', 'Søndre', 'Aust', 'Austre', 'Øst', 'Østre', 'Vest', 'Vestre',
].map(fold);

/** The ways a name is listed: as written, and with the main name first. */
export function listedNames(name: string): string[] {
  const [, first, rest] = /^(\S+)\s+(.+)$/.exec(name) ?? [];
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
  ...otherNames.filter((other) => !isSpellingVariant(name, other, groups)),
];

/** The letters that have at least one farm. */
export function lettersInUse(farms: NamedFarm[], groups: AliasGroups): Set<string | undefined> {
  const names = farms.flatMap((farm) => browsableNames(farm, groups));
  return new Set(names.flatMap(listedNames).map(letterOf));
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

/** Each farm name under a letter once, in Norwegian order. */
export function namesUnder(
  letter: string,
  farms: IndexFarm[],
  groups: AliasGroups,
): LetterEntry[] {
  const byName = new Map<
    string,
    { query: string; spellings: Set<string>; mainNames: Set<string>; books: Set<string> }
  >();
  for (const farm of farms) {
    for (const name of browsableNames(farm, groups)) {
      for (const listed of listedNames(name)) {
        if (letterOf(listed) !== letter) continue;
        const key = fold(listed);
        const entry = byName.get(key) ?? {
          query: name,
          spellings: new Set(),
          mainNames: new Set(),
          books: new Set(),
        };
        entry.spellings.add(listed);
        if (name !== farm.name) entry.mainNames.add(farm.name);
        entry.books.add(farm.bookId);
        byName.set(key, entry);
      }
    }
  }
  return [...byName]
    .map(([key, entry]) => {
      const [name = '', ...variants] = entry.spellings;
      const group = groups.find((g) => g.some((alias) => fold(alias) === key)) ?? [];
      const aliases = group.filter((alias) => fold(alias) !== key);
      return {
        name,
        query: entry.query,
        spellings: [...variants, ...aliases],
        mainNames: [...entry.mainNames].sort(compareNames),
        bookCount: entry.books.size,
      };
    })
    .sort((a, b) => compareNames(a.name, b.name));
}
