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

export interface LetterEntry {
  name: string;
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
  const byName = new Map<string, { spellings: Set<string>; books: Set<string> }>();
  for (const { name, bookId } of farms) {
    if (letterOf(name) !== letter) continue;
    const key = fold(name);
    const entry = byName.get(key) ?? { spellings: new Set(), books: new Set() };
    entry.spellings.add(name);
    entry.books.add(bookId);
    byName.set(key, entry);
  }
  return [...byName]
    .map(([key, entry]) => {
      const [name = '', ...variants] = entry.spellings;
      const group = groups.find((g) => g.some((alias) => fold(alias) === key)) ?? [];
      const aliases = group.filter((alias) => fold(alias) !== key);
      return { name, spellings: [...variants, ...aliases], bookCount: entry.books.size };
    })
    .sort((a, b) => compareNames(a.name, b.name));
}
