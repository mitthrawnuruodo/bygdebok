import { expect, test } from 'vitest';
import { compareNames, comparePages, comparePeriods } from '../shared/sorting.ts';

test('sorts Z, Æ, Ø, Å, with Aa as Å', () => {
  const names = ['Aarvik', 'Østby', 'Ås', 'Zahl', 'Ærland', 'Arvik', 'Berg'];
  expect(names.sort(compareNames)).toEqual([
    'Arvik', 'Berg', 'Zahl', 'Ærland', 'Østby', 'Aarvik', 'Ås',
  ]);
});

test('sorts by page, with unknown pages last', () => {
  const farms = [{ name: 'A' }, { name: 'B', pageNumber: 20 }, { name: 'C', pageNumber: 3 }];
  expect(farms.sort(comparePages).map(({ name }) => name)).toEqual(['C', 'B', 'A']);
});

test('sorts by period, with unknown periods last', () => {
  const books = [
    { title: 'unknown' },
    { title: 'from 1700', coverageFrom: 1700 },
    { title: '1700-1800', coverageFrom: 1700, coverageTo: 1800 },
    { title: 'to 1900', coverageTo: 1900 },
  ];
  expect(books.sort(comparePeriods).map(({ title }) => title)).toEqual([
    'to 1900', '1700-1800', 'from 1700', 'unknown',
  ]);
});
