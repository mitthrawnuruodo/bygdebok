import { expect, test } from 'vitest';
import { letterOf, letters, namesUnder } from '../shared/letters.ts';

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
    { name: 'Hauge', spellings: ['Haug'], bookCount: 2 },
    { name: 'Haaland', spellings: ['Håland'], bookCount: 2 },
  ]);
});
