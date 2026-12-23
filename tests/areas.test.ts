import { expect, test } from 'vitest';
import { groupByArea, groupByRegion, regionOf } from '../shared/areas.ts';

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
