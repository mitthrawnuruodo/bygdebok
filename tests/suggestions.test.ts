import { expect, test } from 'vitest';
import { searchFarms } from '../shared/search.ts';
import { suggestForSearch, suggestNames } from '../shared/suggestions.ts';

const farms = [
  'Østhusneset', 'Ytre Østhus', 'Østhus', 'Austhus', 'Haaland', 'Håland', 'Indre Håland',
  'Hålandsdal', 'Halland', 'Sæbø', 'Åse', 'Å', 'Berg',
].map((name) => ({ name }));

test.each([
  ['Osthus', ['Østhus', 'Østhusneset']],
  ['Östhus', ['Østhus', 'Østhusneset']],
  ['Oesthus', ['Østhus', 'Østhusneset']],
  ['Haland', ['Håland', 'Hålandsdal']],
  ['Saebo', ['Sæbø']],
  ['Säbö', ['Sæbø']],
  ['Sebo', ['Sæbø']],
  ['Sabo', ['Sæbø']],
  ['Barg', []],
  ['Heland', []],
  ['ytre osthus', ['Ytre Østhus']],
  ['A', ['Å']],
  ['O', []],
  ['Finnesikke', []],
  ['  ', []],
])('"%s" suggests %j', (query, expected) => expect(suggestNames(query, farms)).toEqual(expected));

test('a suggestion always gives hits in an ordinary search', () => {
  for (const query of ['Osthus', 'Östhus', 'Oesthus', 'Haland', 'Saebo', 'Sebo', 'ytre osthus']) {
    expect(searchFarms(query, farms, [])).toEqual([]);
    for (const name of suggestNames(query, farms)) {
      expect(searchFarms(name, farms, []).length).toBeGreaterThan(0);
    }
  }
});

test('ordinary searches still tell the letters apart', () => {
  const names = (query: string) => searchFarms(query, farms, []).map(({ farm }) => farm.name);
  expect(names('Østhus')).toEqual(['Østhus', 'Ytre Østhus', 'Østhusneset']);
  expect(names('Håland')).toEqual(['Håland', 'Haaland', 'Indre Håland', 'Hålandsdal']);
});

test('suggests other names too, the most common first, and at most five', () => {
  const many = ['Øya', 'Øyb', 'Øyc', 'Øyd', 'Øye', 'Øyf', 'Øyf'].map((name) => ({ name }));
  expect(suggestNames('oy', many)).toEqual(['Øyf', 'Øya', 'Øyb', 'Øyc', 'Øyd']);
  expect(suggestNames('ostby', [{ name: 'Berg', otherNames: ['Østby'] }])).toEqual(['Østby']);
});

const common = [
  'Bø', 'Øvre Bø', 'Bøen', 'Bolstad', 'Borge', 'Ås', 'Åsen', 'Askeland', 'Hauge', 'Haugland',
  'Håuge', 'Tveit', 'Tveitane', 'Aga', 'Ågå', 'Sandvik',
].map((name) => ({ name }));
const groups = [['Tvedt', 'Tveit']];

test.each([
  ['Bo', ['Bø']],
  ['As', ['Ås']],
  ['Hauge', []],
  ['Tveit', []],
  ['Aga', []],
  // Hits through an old spelling, or while typing, where nothing fits exactly
  ['Tvedt', []],
  ['Sandvig', []],
  ['Hau', []],
])('"%s" has hits, and suggests %j', (query, expected) => {
  const matches = searchFarms(query, common, groups);
  expect(matches.length).toBeGreaterThan(0);
  expect(suggestForSearch(query, matches, common)).toEqual(expected);
});

test('without hits, names that only start with what was typed are suggested too', () => {
  expect(suggestForSearch('Osthus', [], farms)).toEqual(['Østhus', 'Østhusneset']);
});
