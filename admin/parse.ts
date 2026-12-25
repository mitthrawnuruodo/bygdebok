import { fold } from '../shared/search.ts';
import type { Farm, OffsetChange, RyghForm } from '../shared/types.ts';

/** Trims, and joins letters pasted as two code points, such as a + ring. */
export const clean = (text: string): string => text.normalize('NFC').trim();

export const lines = (text: string): string[] => text.split('\n').map(clean).filter(Boolean);

/** "Name, 12" split on the last comma. Null if what follows it is not a whole number above 0. */
function splitNumber(line: string): { text: string; number?: number } | null {
  const comma = line.lastIndexOf(',');
  if (comma === -1) return { text: line };
  const text = clean(line.slice(0, comma));
  const digits = clean(line.slice(comma + 1));
  return text && /^[1-9]\d*$/.test(digits) ? { text, number: Number(digits) } : null;
}

export interface FarmLine {
  line: string;
  /** Missing when the line is invalid. */
  farm?: Farm;
  /** The name is already in the book, or earlier in the list. */
  duplicate: boolean;
}

/** One "Name, page" per line. The page is optional. */
export function parseFarmLines(text: string, existing: Farm[]): FarmLine[] {
  const seen = new Set(existing.map((farm) => fold(farm.name)));
  return lines(text).map((line) => {
    const parts = splitNumber(line);
    if (!parts) return { line, duplicate: false };
    const key = fold(parts.text);
    const duplicate = seen.has(key);
    seen.add(key);
    const farm: Farm = { name: parts.text };
    if (parts.number !== undefined) farm.pageNumber = parts.number;
    return { line, farm, duplicate };
  });
}

/** One "Form, year" per line. The year is optional. */
export function parseRyghForms(text: string): RyghForm[] {
  return lines(text).map((line) => {
    const parts = splitNumber(line);
    if (!parts) throw new Error(`Ugyldig linje i Rygh-formene: "${line}"`);
    return parts.number === undefined
      ? { form: parts.text }
      : { form: parts.text, year: parts.number };
  });
}

/** One "page, offset" per line. The offset may be 0 or negative. */
export function parseOffsetChanges(text: string): OffsetChange[] {
  return lines(text).map((line) => {
    const [, fromPage, offset] = /^([1-9]\d*)\s*,\s*(-?\d+)$/.exec(line) ?? [];
    if (!fromPage || !offset) throw new Error(`Ugyldig linje i endringene av forskyvning: "${line}"`);
    return { fromPage: Number(fromPage), offset: Number(offset) };
  });
}

/**
 * Sets the given fields and removes those that are undefined, keeping the order
 * of the rest. A null already in the file means the same as empty, so it stays.
 */
export function withFields<T extends object>(
  original: T,
  fields: { [K in keyof T]?: T[K] | undefined },
): T {
  const result = { ...original } as Record<string, unknown>;
  for (const [key, value] of Object.entries(fields)) {
    if (value !== undefined) result[key] = value;
    else if (result[key] !== null) delete result[key];
  }
  return result as T;
}
