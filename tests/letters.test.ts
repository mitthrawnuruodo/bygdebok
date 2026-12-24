import { expect, test } from 'vitest';
import { filterNames, letterOf, letters, lettersInUse, listedNames, namesUnder } from '../shared/letters.ts';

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
    { name: 'Hauge', query: 'Hauge', spellings: ['Haug'], mainNames: [], bookCount: 2 },
    { name: 'Haaland', query: 'Haaland', spellings: ['Håland'], mainNames: [], bookCount: 2 },
  ]);
});

test.each([
  ['Indre Haugland', ['Indre Haugland', 'Haugland, Indre']],
  ['nedre Rød', ['nedre Rød', 'Rød, nedre']],
  ['Øvre Store Vik', ['Øvre Store Vik', 'Store Vik, Øvre']],
  ['Hatvik laksevåg', ['Hatvik laksevåg']],
  ['Vetle-Urdal', ['Vetle-Urdal', 'Urdal, Vetle']],
  ['Vesle Bårdtveit', ['Vesle Bårdtveit', 'Bårdtveit, Vesle']],
  ['Ytre', ['Ytre']],
  ['Nordstraumen', ['Nordstraumen']],
])('%s is listed as %j', (name, names) => expect(listedNames(name)).toEqual(names));

test('a name with a qualifier is found under both letters', () => {
  const farms = [{ bookId: 'a', name: 'Øvre Rød' }];
  const entry = { query: 'Øvre Rød', spellings: [], mainNames: [], bookCount: 1 };
  expect([...lettersInUse(farms, [])]).toEqual(['Ø', 'R']);
  expect(namesUnder('Ø', farms, [])).toEqual([{ name: 'Øvre Rød', ...entry }]);
  expect(namesUnder('R', farms, [])).toEqual([{ name: 'Rød, Øvre', ...entry }]);
});

test('another name is listed under its own letter and points to the main name', () => {
  const farms = [
    { bookId: 'a', name: 'Heggeland', otherNames: ['Spansteigen'] },
    { bookId: 'b', name: 'Haaland', otherNames: ['Håland'] },
  ];
  expect([...lettersInUse(farms, [])]).toEqual(['H', 'S']);
  expect(namesUnder('S', farms, [])).toEqual([
    { name: 'Spansteigen', query: 'Spansteigen', spellings: [], mainNames: ['Heggeland'], bookCount: 1 },
  ]);
  expect(namesUnder('H', farms, []).map(({ name, mainNames }) => [name, mainNames])).toEqual([
    ['Heggeland', []],
    ['Haaland', []],
  ]);
});

test('another name that is only a spelling variant gets no line of its own', () => {
  const groups = [['Tvedt', 'Tveit'], ['Gjemdal', 'Hjemdal']];
  const farms = [
    { bookId: 'a', name: 'Tvedt', otherNames: ['Tveit', 'Lien'] },
    { bookId: 'a', name: 'Indre Gjemdal', otherNames: ['Indre Hjemdal'] },
  ];
  expect([...lettersInUse(farms, groups)]).toEqual(['T', 'L', 'I', 'G']);
  expect(namesUnder('T', farms, groups).map(({ name }) => name)).toEqual(['Tvedt']);
  expect(namesUnder('L', farms, groups).map(({ mainNames }) => mainNames)).toEqual([['Tvedt']]);
  expect(namesUnder('H', farms, groups)).toEqual([]);
});

test('a dialect form of the first word gets no line of its own', () => {
  const farms = [
    { bookId: 'a', name: 'Nedre Drange', otherNames: ['Nera-Drongje'] },
    { bookId: 'a', name: 'Lille Godøy', otherNames: ['Vetle-Gøyo'] },
  ];
  const groups = [['Drange', 'Drongje']];
  expect(namesUnder('N', farms, groups).map(({ name }) => name)).toEqual(['Nedre Drange']);
  expect(namesUnder('V', farms, groups).map(({ name }) => name)).toEqual(['Vetle-Gøyo']);
});

test('paired spellings share a line, led by the first in the alias group', () => {
  const groups = [['Klyva', 'Klyve'], ['Gjemdal', 'Hjemdal']];
  const farms = [
    { bookId: 'new', name: 'Klyve' },
    { bookId: 'old', name: 'Klyva' },
    { bookId: 'old', name: 'Gjemdal' },
    { bookId: 'new', name: 'Hjemdal' },
    { bookId: 'new', name: 'Indre Klyve' },
    { bookId: 'old', name: 'Indre Klyva' },
  ];
  const lines = (letter: string) =>
    namesUnder(letter, farms, groups).map((e) => [e.name, e.spellings, e.query, e.bookCount]);
  expect(lines('K')).toEqual([
    ['Klyva', ['Klyve'], 'Klyva', 2],
    ['Klyva, Indre', ['Klyve, Indre'], 'Indre Klyva', 2],
  ]);
  expect(lines('G')).toEqual([['Gjemdal', ['Hjemdal'], 'Gjemdal', 2]]);
  expect(lines('H')).toEqual([['Hjemdal', ['Gjemdal'], 'Hjemdal', 2]]);
});

test.each([
  ['hauge', ['Hauge', 'Hauge, Nedre']],
  ['nedre', ['Hauge, Nedre']],
  ['Houge', ['Hauge', 'Hauge, Nedre']],
  ['haa', ['Håland']],
  ['Hjemdal', ['Hjemdal']],
  ['gjem', ['Hjemdal']],
  ['Haland', []],
])('filtering the names on H by "%s" gives %j', (filter, expected) => {
  const farms = ['Hauge', 'Nedre Hauge', 'Haugland', 'Håland', 'Hjemdal', 'Berg']
    .map((name) => ({ bookId: 'a', name }));
  const groups = [['Gjemdal', 'Hjemdal']];
  const names = namesUnder('H', farms, groups);
  expect(filterNames(filter, names, groups).map(({ name }) => name)).toEqual(expected);
});
