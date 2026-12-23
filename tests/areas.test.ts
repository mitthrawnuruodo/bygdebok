import { expect, test } from 'vitest';
import { groupByArea } from '../shared/areas.ts';

const book = (id: string, area?: string, coverageFrom?: number) => ({
  id, title: id, nbUrl: 'https://www.nb.no/items/x', pageOffset: 0, area, coverageFrom,
});

test('groups books by area, in Norwegian order and by period, with unknown areas last', () => {
  const books = [
    book('unknown'),
    book('aarvik', 'Aarvik'),
    book('os-new', 'Os', 1900),
    book('os-old', 'Os', 1600),
    book('hosanger', 'Hosanger'),
  ];
  expect(groupByArea(books).map(({ area, books: b }) => [area, b.map(({ id }) => id)])).toEqual([
    ['Hosanger', ['hosanger']],
    ['Os', ['os-old', 'os-new']],
    ['Aarvik', ['aarvik']],
    [undefined, ['unknown']],
  ]);
});

test('no books gives no groups', () => expect(groupByArea([])).toEqual([]));
