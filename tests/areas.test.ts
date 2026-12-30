import { expect, test } from 'vitest';
import { areaAnchor, filterBooks, groupByArea, groupByRegion, regionOf, regionAnchor } from '../shared/areas.ts';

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

const regions = [{ name: 'Nordbygd', areas: ['Vik', 'Eide', 'Tom'] }];

test('gathers areas under their region, among the areas that have none', () => {
  const books = [book('unknown'), book('vik', 'Vik'), book('os', 'Os'), book('eide', 'Eide'), book('fana', 'Fana')];
  expect(groupByRegion(books, regions).map(({ name, isRegion, areas }) =>
    [name, isRegion, areas.map(({ area }) => area)])).toEqual([
    ['Fana', false, ['Fana']],
    ['Nordbygd', true, ['Eide', 'Vik']],
    ['Os', false, ['Os']],
    [undefined, false, [undefined]],
  ]);
});

test('an area with the same name as a region keeps its own heading', () => {
  const books = [book('a', 'Nordbygd'), book('b', 'Vik')];
  expect(groupByRegion(books, regions).map(({ isRegion }) => isRegion).sort()).toEqual([false, true]);
});

test('finds the region of an area', () => {
  expect(regionOf(regions, { area: 'Vik' })).toBe('Nordbygd');
  expect(regionOf(regions, { area: 'Os' })).toBeUndefined();
  expect(regionOf(regions, {})).toBeUndefined();
});

test('a book can name another region than its area has, so an area can be under two', () => {
  const books = [book('a', 'Vik'), { ...book('b', 'Vik'), region: 'Sørbygd' }];
  expect(groupByRegion(books, regions).map(({ name, areas }) =>
    [name, areas.map(({ area, books: b }) => [area, b.map(({ id }) => id)])])).toEqual([
    ['Nordbygd', [['Vik', ['a']]]],
    ['Sørbygd', [['Vik', ['b']]]],
  ]);
});

test('family books without an area come after the regions, before unknown areas', () => {
  const family = (id: string, area?: string) => ({ ...book(id, area), kind: 'family' as const });
  const books = [book('unknown'), family('b'), family('a'), family('c', 'Vik'), book('os', 'Os')];
  expect(groupByRegion(books, regions).map(({ name, areas }) =>
    [name, areas.flatMap(({ books: b }) => b.map(({ id }) => id))])).toEqual([
    ['Nordbygd', ['c']],
    ['Os', ['os']],
    ['Slektsbøker', ['a', 'b']],
    [undefined, ['unknown']],
  ]);
});

test('regionAnchor makes a plain id that is safe in an address', () => {
  expect(regionAnchor('Indre Sogn')).toBe('indre-sogn');
  expect(regionAnchor('Slektsbøker')).toBe('slektsboker');
});

test('areaAnchor tells the same area in two regions apart, and an area from its region', () => {
  expect(areaAnchor('Hardanger', 'Strandebarm og Varaldsøy')).toBe('hardanger-strandebarm-og-varaldsoy');
  expect(areaAnchor('Nordhordland', 'Haus')).not.toBe(areaAnchor('Midhordland', 'Haus'));
  expect(areaAnchor('Voss', 'Voss')).not.toBe(regionAnchor('Voss'));
});

test('a region without books is listed, but not its empty areas', () => {
  const groups = groupByRegion([book('os', 'Os')], [
    { name: 'Midhordland', areas: ['Os', 'Sund'] }, { name: 'Nordfjord', areas: ['Stryn'] },
  ]);
  expect(groups.map(({ name, areas }) => [name, areas.map(({ area }) => area)]))
    .toEqual([['Midhordland', ['Os']], ['Nordfjord', []]]);
});

test('filters books by title, area and region, on the start of words', () => {
  const books = [
    { ...book('a', 'Vik'), title: 'Gard og ætt 1' }, { ...book('b', 'Haaland'), title: 'Bygdebok 1' },
    { ...book('c'), title: 'Ei slekt', kind: 'family' as const },
  ];
  const found = (query: string) => filterBooks(query, books, regions).map(({ id }) => id);
  expect(found('ætt')).toEqual(['a']);
  expect(found('vik')).toEqual(['a']);
  expect(found('nordb')).toEqual(['a']);
  expect(found('nordbygd gard')).toEqual(['a']);
  expect(found('hål')).toEqual(['b']);
  expect(found('1')).toEqual(['a', 'b']);
  expect(found('bygd')).toEqual(['b']);
  expect(found('slektsb')).toEqual(['c']);
  expect(found('nordbygd bygdebok')).toEqual([]);
});
