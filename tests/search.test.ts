import { expect, test } from 'vitest';
import aliases from '../data/aliases.json';
import { matchesName, matchFarm, matchLabels, searchFarms } from '../shared/search.ts';

const { groups } = aliases;

test.each([
  ['Hauge', ['Hauge', 'Nedre Hauge', 'Øvre Haug', 'Haugen'], ['Haugland']],
  ['Tvedt', ['Tvedt', 'Tveit'], ['Tveitane']],
  ['Haaland', ['Haaland', 'Håland'], []],
  ['Å', ['Å', 'Aa', 'Åse'], ['Arvik']],
  ['A\u030A', ['Å', 'Aa', 'Åse'], ['Arvik']],
  ['Ostby', [], ['Østby']],
  ['', [], ['Hauge']],
  ['   ', [], ['Hauge']],
])('query "%s"', (query, found, notFound) => {
  const names = [...found, ...notFound];
  expect(names.filter((name) => matchesName(query, name, groups))).toEqual(found);
});

test('a farm is labelled by the first name that matched', () => {
  const farm = { name: 'Tveit', otherNames: ['Tved'], ryghForms: [{ form: 'Þveit' }, { form: 'Tved' }] };
  expect(matchFarm('Tveit', farm, groups)).toBe('name');
  expect(matchFarm('Tvedt', farm, groups)).toBe('other');
  expect(matchFarm('Tved', farm, groups)).toBe('other');
  expect(matchFarm('Þveit', farm, groups)).toBe('rygh');
  expect(matchFarm('Berg', farm, groups)).toBeNull();
});

test('label texts', () => {
  expect(matchLabels).toEqual({
    name: null,
    other: 'Annen navneform',
    rygh: 'Historisk form (Rygh)',
  });
});

test('exact matches come first, then Norwegian order', () => {
  const farms = ['Åse', 'Aarvik', 'Berg', 'Aa'].map((name) => ({ name }));
  const names = searchFarms('Å', farms, groups).map(({ farm }) => farm.name);
  expect(names).toEqual(['Aa', 'Aarvik', 'Åse']);
});

test('farms sharing a name are kept apart', () => {
  expect(searchFarms('Hauge', [{ name: 'Hauge' }, { name: 'Hauge' }], groups)).toHaveLength(2);
});
