import { expect, test } from 'vitest';
import aliases from '../data/aliases.json';
import {
  aliasSpellings, matchesName, matchLabels, searchFarms, splitMatches,
} from '../shared/search.ts';

const { groups } = aliases;

test.each([
  ['Hauge', ['Hauge', 'Nedre Hauge', 'Øvre Haug', 'Haugen'], ['Haugland']],
  ['Tvedt', ['Tvedt', 'Tveit'], ['Tveitane']],
  ['Tved', ['Tvedt', 'Tveit'], ['Tveitane']],
  ['Sandvig', ['Sandvik', 'Sandvig', 'Ytre Sandvik'], ['Sandviken', 'Sandvin']],
  ['Sandvik', ['Sandvik', 'Sandvig', 'Sandviken'], ['Sandvin']],
  ['Lervig', ['Lervik'], ['Lerviken']],
  ['Sandnæs', ['Sandnes'], ['Sandneset', 'Sande']],
  ['Næs', ['Nes'], ['Neset', 'Nese']],
  ['Mjeltvedt', ['Mjeltveit'], ['Mjeltveitane']],
  ['Mjeltved', ['Mjeltveit', 'Mjeltvedt'], ['Mjeltveitane']],
  ['Houge', ['Hauge', 'Nedre Hauge', 'Øvre Haug'], ['Haugland']],
  ['Hougland', ['Haugland', 'Indre Haugland'], ['Hauge']],
  ['Oustad', [], ['Austad']],
  ['Hougstvedt', ['Haugstveit'], ['Haugsbø']],
  ['skje', ['Skjeie', 'Skeie'], ['Skeiene']],
  ['øvree', ['Øvreeide', 'Øvreide'], ['Øvredal']],
  ['hj', ['Hjemdal', 'Gjemdal'], ['Gjeilane']],
  ['h', ['Hjemdal'], ['Gjemdal']],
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
  const match = (query: string) => {
    const [first] = searchFarms(query, [farm], groups);
    return first && [first.kind, first.form];
  };
  expect(match('Tveit')).toEqual(['name', 'Tveit']);
  expect(match('Tvedt')).toEqual(['alias', 'Tveit']);
  expect(match('Tved')).toEqual(['other', 'Tved']);
  expect(searchFarms('Sandvig', [{ name: 'Sandvik' }], [])[0]?.kind).toBe('alias');
  expect(match('Þveit')).toEqual(['rygh', 'Þveit']);
  expect(match('Berg')).toBeUndefined();
});

test('label texts', () => {
  expect(matchLabels).toEqual({
    name: null,
    other: 'Annen navneform',
    alias: 'Lignende skrivemåte',
    rygh: 'Historisk form (Rygh)',
  });
});

test('exact matches come first, then Norwegian order', () => {
  const farms = ['Åse', 'Aarvik', 'Berg', 'Aa'].map((name) => ({ name }));
  const names = searchFarms('Å', farms, groups).map(({ farm }) => farm.name);
  expect(names).toEqual(['Aa', 'Aarvik', 'Åse']);
});

test('names that hold what was typed as whole words come before longer words and aliases', () => {
  const farms = [
    { name: 'Haug' }, { name: 'Haugen' }, { name: 'Bakke', otherNames: ['Hauge'] },
    { name: 'Nedre Hauge' }, { name: 'Hauge' },
  ];
  const found = searchFarms('hauge', farms, [['Hauge', 'Haug']]);
  expect(found.map(({ farm, exact }) => [farm.name, exact])).toEqual([
    ['Hauge', true], ['Bakke', true], ['Nedre Hauge', true], ['Haug', false], ['Haugen', false],
  ]);
});

test('farms sharing a name are kept apart', () => {
  expect(searchFarms('Hauge', [{ name: 'Hauge' }, { name: 'Hauge' }], groups)).toHaveLength(2);
});

test('highlights whole words and keeps the original spelling', () => {
  const marked = (query: string, name: string) =>
    splitMatches(query, name, groups).map(({ text, hit }) => (hit ? `[${text}]` : text)).join('');
  expect(marked('hau', 'Nedre Haugland')).toBe('Nedre [Haugland]');
  expect(marked('hauge', 'Øvre-Haug')).toBe('Øvre-[Haug]');
  expect(marked('hå', 'Haaland')).toBe('[Haaland]');
  expect(marked('', 'Haaland')).toBe('Haaland');
});

test('lists the spellings included through aliases', () => {
  // A fixed list, so that new spellings in data/aliases.json do not break the test
  const fixed = [['Hauge', 'Haug', 'Hauga'], ['Skjeie', 'Skeie']];
  expect(aliasSpellings('nedre hauge', fixed)).toEqual(['Haug', 'Hauga']);
  expect(aliasSpellings('Berg', fixed)).toEqual([]);
  expect(aliasSpellings('skje', fixed)).toEqual(['Skeie']);
  expect(aliasSpellings('hau', fixed)).toEqual([]);
  expect(aliasSpellings('Sandvig', fixed)).toEqual(['Sandvik']);
  expect(aliasSpellings('Tvedt', [['Tvedt', 'Tveit']])).toEqual(['Tveit']);
  expect(aliasSpellings('Lervig', [['Leirvik', 'Lervik']])).toEqual(['Leirvik', 'Lervik']);
});

test('a comma does not get in the way', () => {
  expect(matchesName('Haugland, Indre', 'Indre Haugland', groups)).toBe(true);
  expect(matchesName('Hauge', 'Haug, Øvre', groups)).toBe(true);
});
