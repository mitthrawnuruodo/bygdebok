import { expect, test } from 'vitest';
import { exactFirst, searchBooks } from '../shared/results.ts';
import { compareTitles } from '../shared/sorting.ts';

test('groups hits by book without merging farms', () => {
  const book = { nbUrl: 'https://www.nb.no/items/TEST', pageOffset: 0 };
  const index = {
    site: { siteName: 'Test', siteUrl: 'https://example.com', treeUrl: null, email: 'test@example.com' },
    aliasGroups: [],
    letters: [],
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

test('books with an exact match come first, and each part keeps the sort order', () => {
  const book = { nbUrl: 'https://www.nb.no/items/TEST', pageOffset: 0 };
  const names = { a: 'Vikanes', b: 'Indre Vik', c: 'Vike', d: 'Vik' };
  const results = searchBooks('vik', {
    site: { siteName: 'Test', siteUrl: 'https://example.com', treeUrl: null, email: 'test@example.com' },
    aliasGroups: [],
    letters: [],
    books: Object.keys(names).map((id) => ({ ...book, id, title: id })),
    farms: Object.entries(names).map(([bookId, name]) => ({ bookId, name })),
  });
  expect(results.sort(exactFirst(compareTitles)).map(({ book: { id } }) => id))
    .toEqual(['b', 'd', 'a', 'c']);
});
