import { expect, test } from 'vitest';
import { countRegionBooks, describeBook } from '../src/text.ts';

const book = { id: 'a', title: 'Testbok A', nbUrl: 'https://www.nb.no/items/TEST-A' };

test('describes a book by title, area, period and number of farms', () => {
  expect(describeBook({ ...book, area: 'Testbygd', coverageTo: 1800 }, 2))
    .toBe('Testbok A. Område: Testbygd. Periode: til 1800. 2 gårder.');
  expect(describeBook({ ...book, coverageNote: 'mest 1800-1900' }, 1))
    .toBe('Testbok A. Periode: mest 1800-1900. 1 gård.');
});

test('leaves out what is missing', () => {
  expect(describeBook(book, 0)).toBe('Testbok A.');
});

test('a region without books says that they are coming', () => {
  expect([0, 1, 2].map(countRegionBooks)).toEqual(['Kommer', '1 bok', '2 bøker']);
});
