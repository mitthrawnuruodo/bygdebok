import { fold } from './search.ts';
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

/** The letters that have at least one farm. */
export function lettersInUse(farms: Pick<IndexFarm, 'name'>[]): Set<string | undefined> {
  return new Set(farms.flatMap(({ name }) => listedNames(name).map(letterOf)));
}

export interface LetterEntry {
  name: string;
  /** What to search for: the name as written in the book. */
  query: string;
  /** Other ways to write the same name: "Håland" for "Haaland", and aliases. */
  spellings: string[];
  bookCount: number;
}

/** Each farm name under a letter once, in Norwegian order. */
export function namesUnder(
  letter: string,
  farms: IndexFarm[],
  groups: AliasGroups,
): LetterEntry[] {
  const byName = new Map<string, { query: string; spellings: Set<string>; books: Set<string> }>();
  for (const { name, bookId } of farms) {
    for (const listed of listedNames(name)) {
      if (letterOf(listed) !== letter) continue;
      const key = fold(listed);
      const entry = byName.get(key) ?? { query: name, spellings: new Set(), books: new Set() };
      entry.spellings.add(listed);
      entry.books.add(bookId);
      byName.set(key, entry);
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
        bookCount: entry.books.size,
      };
    })
    .sort((a, b) => compareNames(a.name, b.name));
}
