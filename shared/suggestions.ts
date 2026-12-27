import { fold, SEPARATORS, type FarmMatch } from './search.ts';
import { compareNames } from './sorting.ts';
import type { IndexFarm } from './types.ts';

const MAX_SUGGESTIONS = 5;

/**
 * Only for suggestions, never for search itself, where æ, ø and å are letters of their own:
 * ø, ö and oe become o, å and aa become a, and ä and ae become æ.
 */
const simplify = (word: string): string =>
  fold(word)
    .replaceAll('oe', 'o').replaceAll('ae', 'æ')
    .replace(/[øö]/g, 'o').replaceAll('ä', 'æ').replaceAll('å', 'a');

/** An æ is equal to both a and e, but a and e are not equal to each other. */
const sameLetter = (a: string, b: string): boolean =>
  a === b || (a === 'æ' && 'ae'.includes(b)) || (b === 'æ' && 'ae'.includes(a));

const startsWith = (word: string, typed: string): boolean =>
  word.length >= typed.length && [...typed].every((letter, i) => sameLetter(letter, word[i]));

const sameWord = (word: string, typed: string): boolean =>
  word.length === typed.length && startsWith(word, typed);

const split = (s: string): string[] => s.normalize('NFC').split(SEPARATORS).filter(Boolean);

interface Match {
  /** The words of the name that matched, so that Ytre Østhus gives Østhus. */
  text: string;
  /** Every word typed is a whole word in the name, not only the start of one. */
  whole: boolean;
}

function matchWords(typed: string[], name: string): Match | null {
  const parts = split(name);
  const simple = parts.map(simplify);
  const found = typed.map((word) => {
    const whole = simple.findIndex((part) => sameWord(part, word));
    // As in search, a single letter is too little to go by unless it is the whole word
    return whole >= 0 || word.length < 2 ? whole : simple.findIndex((part) => startsWith(part, word));
  });
  if (found.includes(-1)) return null;
  return {
    text: parts.filter((_, i) => found.includes(i)).join(' '),
    whole: found.every((position, i) => sameWord(simple[position], typed[i])),
  };
}

/**
 * Names to suggest for a search, given all its hits. With no hits, any name that fits will do. With
 * hits, but none that holds the words typed, only names that fit exactly, as Bø for Bo.
 */
export function suggestForSearch(
  query: string,
  matches: Pick<FarmMatch<unknown>, 'exact'>[],
  farms: Pick<IndexFarm, 'name' | 'otherNames'>[],
): string[] {
  if (matches.some(({ exact }) => exact)) return [];
  return suggestNames(query, farms, matches.length > 0);
}

/**
 * Names that fit when the letters are simplified, as Østhus for Osthus. Whole words come first, then
 * the most common names. Names that are equal in search, such as Haaland and Håland, count as one.
 */
export function suggestNames(
  query: string,
  farms: Pick<IndexFarm, 'name' | 'otherNames'>[],
  wholeOnly = false,
): string[] {
  const typed = split(query).map(simplify);
  if (typed.length === 0) return [];
  const found = new Map<string, Match & { spellings: Map<string, number>; count: number }>();
  for (const name of farms.flatMap((farm) => [farm.name, ...farm.otherNames ?? []])) {
    const match = matchWords(typed, name);
    if (!match || (wholeOnly && !match.whole)) continue;
    const key = fold(match.text);
    const entry = found.get(key) ?? { ...match, spellings: new Map(), count: 0 };
    entry.count += 1;
    entry.spellings.set(match.text, (entry.spellings.get(match.text) ?? 0) + 1);
    found.set(key, entry);
  }
  return [...found.values()]
    .map(({ spellings, ...rest }) => ({
      ...rest,
      text: [...spellings].reduce((best, next) => (next[1] > best[1] ? next : best))[0],
    }))
    .sort((a, b) =>
      Number(b.whole) - Number(a.whole) || b.count - a.count || compareNames(a.text, b.text))
    .slice(0, MAX_SUGGESTIONS)
    .map(({ text }) => text);
}
