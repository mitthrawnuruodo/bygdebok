import { expect, test } from 'vitest';
import { coversAfter1800, coversBefore1800, formatPeriod, formatShortPeriod } from '../shared/periods.ts';

test.each([
  ['spanning 1800', { coverageFrom: 1700, coverageTo: 1900 }, true, true],
  ['only before', { coverageFrom: 1600, coverageTo: 1750 }, true, false],
  ['only after', { coverageFrom: 1850, coverageTo: 1950 }, false, true],
  ['ending in 1800', { coverageTo: 1800 }, true, false],
  ['starting in 1800', { coverageFrom: 1800 }, false, true],
  ['null start', { coverageFrom: null, coverageTo: 1900 }, true, true],
  ['unknown', {}, true, true],
])('filters: %s', (_name, coverage, before, after) => {
  expect(coversBefore1800(coverage)).toBe(before);
  expect(coversAfter1800(coverage)).toBe(after);
});

test.each([
  [{ coverageFrom: 1700, coverageTo: 1900 }, '1700-1900'],
  [{ coverageTo: 1800 }, 'til 1800'],
  [{ coverageFrom: 1800, coverageTo: null }, 'fra 1800'],
  [{ coverageFrom: 1801, coverageTo: 1801 }, '1801'],
  [{ coverageFrom: null, coverageTo: null }, 'Periode ikke registrert'],
  [{ coverageNote: 'mest 1800-1900' }, 'mest 1800-1900'],
  [{ coverageFrom: 1700, coverageNote: 'mest 1800-1900' }, 'fra 1700 (mest 1800-1900)'],
])('text: %o is "%s"', (coverage, text) => {
  expect(formatPeriod(coverage)).toBe(text);
});

test.each([
  [{ coverageFrom: 1600, coverageTo: 1900, coverageNote: 'omtrentlig' }, '1600-1900'],
  [{ coverageTo: 1800, coverageNote: 'omtrentlig' }, 'til 1800'],
  [{ coverageNote: 'mest 1800-1900' }, 'mest 1800-1900'],
  [{}, 'Periode ikke registrert'],
])('lists show %o as "%s"', (coverage, text) => {
  expect(formatShortPeriod(coverage)).toBe(text);
});
