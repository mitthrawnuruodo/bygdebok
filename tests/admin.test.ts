import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { parseFarmLines, parseOffsetChanges, parseRyghForms, withFields } from '../admin/parse.ts';
import { isLocalRequest } from '../admin/security.ts';
import { readAll, saveAliases, saveBook } from '../admin/storage.ts';

const fixtures = fileURLToPath(new URL('./fixtures/valid', import.meta.url));
let data: string;
beforeEach(() => {
  data = mkdtempSync(join(tmpdir(), 'bygdebok-admin-'));
  cpSync(fixtures, data, { recursive: true });
});
afterEach(() => rmSync(data, { recursive: true, force: true }));

test.each([
  ['127.0.0.1:5180', undefined, true],
  ['localhost:5180', 'http://localhost:5180', true],
  ['localhost:5180', 'http://localhost:5173', false],
  ['localhost:5180', 'https://example.com', false],
  ['localhost:5180', 'null', false],
  ['example.com:5180', undefined, false],
  ['localhost.example.com', undefined, false],
  [undefined, undefined, false],
])('host %s with origin %s: %s', (host, origin, allowed) => {
  expect(isLocalRequest(host, origin)).toBe(allowed);
});

const storedBook = (id: string) => readAll(data).books.find((book) => book.data.id === id)!;

test('saves a book with small diffs and no leftover files', () => {
  const { data: book, version } = storedBook('test-a');
  const changed = { ...book, title: 'Ny tittel' };
  const next = saveBook(data, 'test-a', changed, version);
  expect(readFileSync(join(data, 'books/test-a.json'), 'utf8'))
    .toBe(`${JSON.stringify(changed, null, 2)}\n`);
  expect(storedBook('test-a').version).toBe(next);
  expect(readdirSync(join(data, 'books'))).toEqual(['test-a.json', 'test-b.json']);
});

test('does not overwrite a file changed elsewhere, or an existing book', () => {
  const { data: book, version } = storedBook('test-a');
  expect(() => saveBook(data, 'test-a', book, null)).toThrow('finnes allerede');
  writeFileSync(join(data, 'books/test-a.json'), JSON.stringify({ ...book, title: 'VS Code' }));
  expect(() => saveBook(data, 'test-a', book, version)).toThrow('endret et annet sted');
  expect(storedBook('test-a').data.title).toBe('VS Code');
});

test('rejects invalid data and leaves the file alone', () => {
  const { data: book, version } = storedBook('test-a');
  expect(() => saveBook(data, 'test-a', { ...book, title: '' }, version)).toThrow('title: ');
  expect(() => saveBook(data, 'test-b', book, version)).toThrow('differs from the filename');
  expect(storedBook('test-a').version).toBe(version);
});

test.each(['../site', '..', 'a/b', 'Os-3', 'os 3', ''])('rejects the id "%s"', (id) => {
  expect(() => saveBook(data, id, { id }, null)).toThrow('Ugyldig id');
  expect(existsSync(join(data, 'site.json'))).toBe(true);
});

test('saves alias groups, but not a spelling in two groups', () => {
  const { version } = readAll(data).aliases!;
  expect(() => saveAliases(data, { groups: [['A', 'B'], ['b', 'C']] }, version)).toThrow('already in');
  saveAliases(data, { groups: [['Vik', 'Viik']] }, version);
  expect(readAll(data).aliases!.data.groups).toEqual([['Vik', 'Viik']]);
});

test('reports broken files and still lists the others', () => {
  writeFileSync(join(data, 'books/test-b.json'), '{');
  const { books, errors } = readAll(data);
  expect(books.map((book) => book.data.id)).toEqual(['test-a']);
  expect(errors[0]).toContain('test-b.json');
});

test('parses farm lines', () => {
  const text = [
    'Berg, 12', '', 'Uten side', 'Hauge, Nedre, 7', 'Hauge, Nedre', 'Feil, 0', ', 5',
    'haaland, 9', 'Berg, 30', 'A\u030Ase, 4',
  ].join('\r\n');
  expect(parseFarmLines(text, [{ name: 'Håland' }])).toEqual([
    { line: 'Berg, 12', farm: { name: 'Berg', pageNumber: 12 }, duplicate: false },
    { line: 'Uten side', farm: { name: 'Uten side' }, duplicate: false },
    { line: 'Hauge, Nedre, 7', farm: { name: 'Hauge, Nedre', pageNumber: 7 }, duplicate: false },
    { line: 'Hauge, Nedre', duplicate: false },
    { line: 'Feil, 0', duplicate: false },
    { line: ', 5', duplicate: false },
    { line: 'haaland, 9', farm: { name: 'haaland', pageNumber: 9 }, duplicate: true },
    { line: 'Berg, 30', farm: { name: 'Berg', pageNumber: 30 }, duplicate: true },
    { line: 'Åse, 4', farm: { name: 'Åse', pageNumber: 4 }, duplicate: false },
  ]);
});

test('parses Rygh forms', () => {
  expect(parseRyghForms('Haughe, 1500\nHoge')).toEqual([{ form: 'Haughe', year: 1500 }, { form: 'Hoge' }]);
  expect(() => parseRyghForms('Haughe, ca. 1500')).toThrow('Ugyldig linje');
});

test('parses offset changes', () => {
  expect(parseOffsetChanges('209, 7\n\n225,0\n300, -2')).toEqual([
    { fromPage: 209, offset: 7 }, { fromPage: 225, offset: 0 }, { fromPage: 300, offset: -2 },
  ]);
  for (const line of ['209', '0, 7', '209, ', 'side 209, 7']) {
    expect(() => parseOffsetChanges(line)).toThrow('Ugyldig linje');
  }
});

test('editing fields keeps the order and an existing null', () => {
  const original: { a: number; b: number | null; c?: string; d?: string } = { a: 1, b: null, c: 'x' };
  const result = withFields(original, { b: undefined, c: undefined, d: 'new', a: 2 });
  expect(JSON.stringify(result)).toBe('{"a":2,"b":null,"d":"new"}');
});
