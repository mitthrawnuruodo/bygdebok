import { coversAfter1800, coversBefore1800 } from '../shared/periods.ts';
import type { IndexBook } from '../shared/types.ts';
import type { Option } from './components/OptionLinks.tsx';

export const periodOptions: Option[] = [
  { value: '', label: 'Alle' },
  { value: 'for-1800', label: 'Før 1800' },
  { value: 'etter-1800', label: 'Etter 1800' },
];

export function inPeriod(book: IndexBook, period: string | null): boolean {
  if (period === 'for-1800') return coversBefore1800(book);
  if (period === 'etter-1800') return coversAfter1800(book);
  return true;
}
