import { expect, test } from 'vitest';
import { searchBooks } from '../shared/results.ts';

test('groups hits by book without merging farms', () => {
  const book = { nbUrl: 'https://www.nb.no/items/TEST', pageOffset: 0 };
  const index = {
    site: { siteName: 'Test', treeUrl: null },
    aliasGroups: [],
    books: ['a', 'b', 'c'].map((id) => ({ ...book, id, title: id })),
    farms: [
      { bookId: 'a', name: 'Haugen' },
      { bookId: 'a', name: 'Hauge' },
      { bookId: 'b', name: 'Berg' },
      { bookId: 'c', name: 'Hauge' },
    ],
  };
  const results = searchBooks('Hauge', index);
  expect(results.map(({ book, matches }) => [book.id, matches.map(({ farm }) => farm.name)]))
    .toEqual([['a', ['Hauge', 'Haugen']], ['c', ['Hauge']]]);
});
