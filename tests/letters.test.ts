import { expect, test } from 'vitest';
import { letterOf, letters, lettersInUse, listedNames, namesUnder } from '../shared/letters.ts';

test('there are 29 letters', () => expect(letters).toHaveLength(29));

test.each([
  ['Aarvik', 'Å'], ['Åse', 'Å'], ['åse', 'Å'], ['A\u030Ase', 'Å'], ['Arvik', 'A'],
  ['Østby', 'Ø'], ['Ærland', 'Æ'], ['Wiik', 'W'], ['Vik', 'V'], ['1', undefined],
])('%s is listed under %s', (name, letter) => expect(letterOf(name)).toBe(letter));

test('each name appears once, with spellings and number of books', () => {
  const farms = [
    { bookId: 'a', name: 'Hauge' },
    { bookId: 'a', name: 'Hauge' },
    { bookId: 'b', name: 'Hauge' },
    { bookId: 'b', name: 'Haaland' },
    { bookId: 'c', name: 'Håland' },
    { bookId: 'c', name: 'Berg' },
  ];
  expect(namesUnder('H', farms, [['Hauge', 'Haug']])).toEqual([
    { name: 'Hauge', query: 'Hauge', spellings: ['Haug'], bookCount: 2 },
    { name: 'Haaland', query: 'Haaland', spellings: ['Håland'], bookCount: 2 },
  ]);
});

test.each([
  ['Indre Haugland', ['Indre Haugland', 'Haugland, Indre']],
  ['nedre Rød', ['nedre Rød', 'Rød, nedre']],
  ['Øvre Store Vik', ['Øvre Store Vik', 'Store Vik, Øvre']],
  ['Hatvik laksevåg', ['Hatvik laksevåg']],
  ['Ytre', ['Ytre']],
  ['Nordstraumen', ['Nordstraumen']],
])('%s is listed as %j', (name, names) => expect(listedNames(name)).toEqual(names));

test('a name with a qualifier is found under both letters', () => {
  const farms = [{ bookId: 'a', name: 'Øvre Rød' }];
  const entry = { query: 'Øvre Rød', spellings: [], bookCount: 1 };
  expect([...lettersInUse(farms)]).toEqual(['Ø', 'R']);
  expect(namesUnder('Ø', farms, [])).toEqual([{ name: 'Øvre Rød', ...entry }]);
  expect(namesUnder('R', farms, [])).toEqual([{ name: 'Rød, Øvre', ...entry }]);
});
