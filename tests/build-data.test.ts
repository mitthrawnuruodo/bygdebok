import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { buildData } from '../scripts/build-data.ts';

const fixtures = fileURLToPath(new URL('./fixtures/valid', import.meta.url));
let root: string;
let data: string;
let out: string;

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'bygdebok-'));
  data = join(root, 'data');
  out = join(root, 'generated');
  cpSync(fixtures, data, { recursive: true });
});

afterEach(() => rmSync(root, { recursive: true, force: true }));

const readJson = (file: string) => JSON.parse(readFileSync(file, 'utf8'));

function change(file: string, changes: object) {
  const path = join(data, file);
  writeFileSync(path, JSON.stringify({ ...readJson(path), ...changes }));
}

test('writes the index and one file per book', () => {
  buildData(data, out);
  const index = readJson(join(out, 'index.json'));
  expect(index.site.siteName).toBe('Testregister');
  expect(index.aliasGroups).toHaveLength(2);
  expect(index.letters.length).toBeGreaterThan(0);
  expect(index.books.map((book: { id: string }) => book.id)).toEqual(['test-a', 'test-b']);
  expect(index.books[0]).not.toHaveProperty('about');
  expect(index.books[0]).not.toHaveProperty('farms');
  expect(index.farms).toEqual([
    {
      bookId: 'test-a',
      name: 'Nedre Hauge',
      otherNames: ['Haugjo'],
      about: 'Fiktiv gard.',
      ryghForms: [{ form: 'Haughe', year: 1500 }],
      pageNumber: 10,
      pageOffsetOverride: 5,
    },
    { bookId: 'test-a', name: 'Å' },
  ]);
  expect(readJson(join(out, 'books/test-a.json'))).toEqual(readJson(join(data, 'books/test-a.json')));
});

test('removes generated files for deleted books', () => {
  buildData(data, out);
  rmSync(join(data, 'books/test-b.json'));
  buildData(data, out);
  expect(readdirSync(join(out, 'books'))).toEqual(['test-a.json']);
});

const bookA = 'books/test-a.json';

test.each([
  ['wrong type', bookA, { farms: [{ name: 'Hauge', pageNumber: '10' }] }, 'farms[0].pageNumber: must be integer'],
  ['part without a page', bookA, { farms: [{ name: 'Hauge', parts: [{ label: 'Bnr. 1' }] }] }, 'farms[0].parts[0].pageNumber: is required'],
  ['section without a page', bookA, { sections: [{ name: 'Greina' }] }, 'sections[0].pageNumber: is required'],
  ['sections without a page offset', bookA, { farms: [], sections: [{ name: 'Greina', pageNumber: 1 }], pageOffset: undefined }, 'pageOffset: is required'],
  ['missing field', bookA, { pageOffset: undefined }, 'pageOffset: is required'],
  ['unknown field', bookA, { titel: 'x' }, 'titel: unknown field'],
  ['query string in nbUrl', bookA, { nbUrl: 'https://www.nb.no/items/A?page=1' }, 'nbUrl: '],
  ['invalid slug', bookA, { id: 'Test_A' }, 'id: must match pattern'],
  ['id differs from filename', bookA, { id: 'test-c' }, 'id: "test-c" differs from the filename'],
  ['duplicate id', 'books/test-b.json', { id: 'test-a' }, 'id: "test-a" is already used in'],
  ['reversed period', bookA, { coverageFrom: 1900, coverageTo: 1800 }, 'coverageFrom: 1900 is later than'],
  ['unsorted offset changes', bookA, { offsetChanges: [{ fromPage: 20, offset: 5 }, { fromPage: 10, offset: 3 }] }, 'offsetChanges[1].fromPage: 10 must be higher than 20'],
  ['two offset changes at one page', bookA, { offsetChanges: [{ fromPage: 20, offset: 5 }, { fromPage: 20, offset: 7 }] }, 'offsetChanges[1].fromPage: 20 must be higher than 20'],
  ['offset change without an offset', bookA, { offsetChanges: [{ fromPage: 20 }] }, 'offsetChanges[0].offset: is required'],
  ['offset changes without a page offset', bookA, { farms: [], pageOffset: undefined, offsetChanges: [{ fromPage: 20, offset: 5 }] }, 'pageOffset: must have'],
  ['alias in two groups', 'aliases.json', { groups: [['Haaland', 'Holand'], ['Håland', 'Haland']] }, 'groups[1][0]: "Håland" is already in groups[0]'],
  ['alias with two words', 'aliases.json', { groups: [['Nedre Hauge', 'Hauge']] }, 'groups[0][0]: must match pattern'],
  ['site address with a slash at the end', 'site.json', { siteUrl: 'https://example.com/' }, 'siteUrl: must match pattern'],
  ['invalid tree link', 'site.json', { treeUrl: 'example.com' }, 'treeUrl: must match pattern'],
  ['invalid e-mail address', 'site.json', { email: 'example.com' }, 'email: must match pattern'],
  ['missing e-mail address', 'site.json', { email: undefined }, 'email: is required'],
  ['unknown region', bookA, { region: 'Nordbygd' }, 'region: "Nordbygd" is not in site.json'],
  ['area in two regions', 'site.json', { regions: [{ name: 'A', areas: ['Vik'] }, { name: 'B', areas: ['Os', 'Vik'] }] }, 'regions[1].areas[1]: "Vik" is already in A'],
])('fails on %s, naming file and field', (_name, file, changes, message) => {
  change(file, changes);
  expect(() => buildData(data, out)).toThrow(`${join(data, file)}: ${message}`);
  expect(existsSync(out)).toBe(false);
});

test.each([
  ['without farms', []],
  ['where no farm has a page number', [{ name: 'Hauge' }]],
])('a book %s may lack a page offset', (_name, farms) => {
  change(bookA, { farms, pageOffset: undefined });
  expect(() => buildData(data, out)).not.toThrow();
});

test('fails on invalid JSON, naming the file', () => {
  writeFileSync(join(data, bookA), '{ "id": ');
  expect(() => buildData(data, out)).toThrow(`${join(data, bookA)}: `);
});

test('a failed build keeps the previous output', () => {
  buildData(data, out);
  change(bookA, { title: '' });
  expect(() => buildData(data, out)).toThrow('title: ');
  expect(existsSync(join(out, 'index.json'))).toBe(true);
});

test('a restricted book is marked in the index', () => {
  change('books/test-a.json', { restricted: true });
  buildData(data, out);
  expect(readJson(join(out, 'index.json')).books[0].restricted).toBe(true);
});

test('all parts of a farm are in the book, but only named places in the index', () => {
  const place = { label: 'Haugsneset', pageNumber: 14 };
  const parts = [{ label: 'Bnr. 1', pageNumber: 12 }, place];
  change(bookA, { farms: [{ name: 'Hauge', pageNumber: 10, parts }] });
  buildData(data, out);
  expect(readJson(join(out, bookA)).farms[0].parts).toEqual(parts);
  const [farm] = readJson(join(out, 'index.json')).farms;
  expect(farm).not.toHaveProperty('parts');
  expect(farm.places).toEqual([place]);
});

test('sections are in the book, but not in the index or among the farms', () => {
  const sections = [{ name: 'Greina', pageNumber: 11, parts: [{ label: 'Linja', pageNumber: 13 }] }];
  change(bookA, { farms: [], sections });
  buildData(data, out);
  expect(readJson(join(out, bookA)).sections).toEqual(sections);
  const index = readJson(join(out, 'index.json'));
  expect(index.books[0]).not.toHaveProperty('sections');
  expect(index.farms.some(({ name }: { name: string }) => name === 'Greina')).toBe(false);
});

test('the kind of a book is in the index', () => {
  change(bookA, { kind: 'history' });
  buildData(data, out);
  expect(readJson(join(out, 'index.json')).books[0].kind).toBe('history');
});
