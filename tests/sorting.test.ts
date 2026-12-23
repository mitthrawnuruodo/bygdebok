import { expect, test } from 'vitest';
import { compareNames } from '../shared/sorting.ts';

test('sorts Z, Æ, Ø, Å, with Aa as Å', () => {
  const names = ['Aarvik', 'Østby', 'Ås', 'Zahl', 'Ærland', 'Arvik', 'Berg'];
  expect(names.sort(compareNames)).toEqual([
    'Arvik', 'Berg', 'Zahl', 'Ærland', 'Østby', 'Aarvik', 'Ås',
  ]);
});
