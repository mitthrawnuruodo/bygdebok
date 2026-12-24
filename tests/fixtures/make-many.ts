// Writes 100 made-up books with 100 farms each, for trying the site at full size:
// node tests/fixtures/make-many.ts <folder>
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Book, Farm } from '../../shared/types.ts';

const root = process.argv[2];
if (!root) throw new Error('Give the folder to write to');

const first = [
  'Aar', 'Berg', 'Dal', 'Eide', 'Foss', 'Gran', 'Hegg', 'Indre', 'Jord', 'Kvam', 'Lund', 'Myr',
  'Nes', 'Opp', 'Rød', 'Sand', 'Tveit', 'Ulv', 'Vik', 'Ytre', 'Ærl', 'Øst', 'Ås',
];
const last = ['land', 'stad', 'vik', 'heim', 'set', 'bø', 'nes', 'haug'];
const common = ['Hauge', 'Nedre Hauge', 'Øvre Haug', 'Haugen', 'Haugland', 'Haaland', 'Håland', 'Å'];

function makeFarm(book: number, i: number): Farm {
  const name = common[i] ?? `${first[(i * 7 + book) % first.length]}${last[(i + book) % last.length]}`;
  return {
    name,
    ...(i % 9 !== 8 && { pageNumber: 20 + ((i * 37) % 100) * 4 }),
    ...(i === 10 && { otherNames: ['Haugjo', 'Hougen'], about: 'Fiktiv gard med egen omtale.' }),
    ...(i === 11 && { rygh: { ref: 'Test 11', forms: [{ form: 'Haughe', year: 1500 }] } }),
  };
}

const periods = [
  {}, { coverageTo: 1800 }, { coverageFrom: 1800 }, { coverageFrom: 1650, coverageTo: 1900 },
  { coverageFrom: 1700, coverageNote: 'mest 1800-1900' },
];

function makeBook(n: number): Book {
  const id = `test-${String(n).padStart(3, '0')}`;
  return {
    id,
    title: n === 3 ? 'Testbok 3 med en svært lang tittel om garder og ætter i bygda' : `Testbok ${n}`,
    nbUrl: `https://www.nb.no/items/${id}`,
    ...(n % 4 !== 0 && { area: `Testbygd ${n % 12}` }),
    ...(n % 3 === 0 && { author: 'Test Testesen', yearReleased: 1950 + (n % 50) }),
    ...(n === 3 && { about: 'Fiktiv bok for testing.', indexPage: 412 }),
    ...periods[n % periods.length],
    pageOffset: n % 7,
    ...(n % 10 === 2 && { available: false }),
    ...(n % 10 === 3 && { restricted: true }),
    farms: Array.from({ length: 100 }, (_, i) => makeFarm(n, i)),
  };
}

mkdirSync(join(root, 'books'), { recursive: true });
const write = (file: string, data: unknown) =>
  writeFileSync(join(root, file), `${JSON.stringify(data, null, 2)}\n`);
write('site.json', { siteName: 'Testregister', siteUrl: 'https://example.com', treeUrl: 'http://example.com/', email: 'test@example.com' });
write('aliases.json', { groups: [['Tvedt', 'Tveit'], ['Hauge', 'Haug', 'Hauga']] });
for (let n = 1; n <= 100; n++) {
  const book = makeBook(n);
  write(`books/${book.id}.json`, book);
}
