import type { Book } from './types.ts';

type Coverage = Pick<Book, 'coverageFrom' | 'coverageTo' | 'coverageNote'>;

const SPLIT_YEAR = 1800;

/** Filter "Før 1800". An open or unknown start is included. */
export function coversBefore1800({ coverageFrom }: Coverage): boolean {
  return coverageFrom == null || coverageFrom < SPLIT_YEAR;
}

/** Filter "Etter 1800". An open or unknown end is included. */
export function coversAfter1800({ coverageTo }: Coverage): boolean {
  return coverageTo == null || coverageTo > SPLIT_YEAR;
}

function formatYears(from?: number | null, to?: number | null): string {
  if (from == null && to == null) return '';
  if (from == null) return `til ${to}`;
  if (to == null) return `fra ${from}`;
  return from === to ? `${from}` : `${from}-${to}`;
}

export function formatPeriod({ coverageFrom, coverageTo, coverageNote }: Coverage): string {
  const years = formatYears(coverageFrom, coverageTo);
  if (years && coverageNote) return `${years} (${coverageNote})`;
  return years || coverageNote || 'Periode ikke registrert';
}

/** For lists: the years alone. The note shows only when there are no years. */
export function formatShortPeriod(coverage: Coverage): string {
  return formatYears(coverage.coverageFrom, coverage.coverageTo) || formatPeriod(coverage);
}
