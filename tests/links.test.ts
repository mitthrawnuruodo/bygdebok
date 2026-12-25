import { expect, test } from 'vitest';
import os3 from '../data/books/os-3.json';
import { bookLink, farmLink, indexLink, pageLink } from '../shared/links.ts';

test('Heggland in Os 3 opens web page 690', () => {
  const heggland = os3.farms.find((farm) => farm.name === 'Heggland')!;
  expect(farmLink(os3, heggland)).toBe(`${os3.nbUrl}?page=690`);
});

const book = { nbUrl: 'https://www.nb.no/items/TEST', pageOffset: 3 };

test('a farm override replaces the book offset, also when it is 0', () => {
  expect(farmLink(book, { pageNumber: 10, pageOffsetOverride: 0 })).toBe(`${book.nbUrl}?page=10`);
  expect(farmLink(book, { pageNumber: 10, pageOffsetOverride: -4 })).toBe(`${book.nbUrl}?page=6`);
});

test('the book offset may be negative', () => {
  expect(pageLink({ ...book, pageOffset: -2 }, 10)).toBe(`${book.nbUrl}?page=8`);
});

test('no page number links to the book itself', () => {
  expect(farmLink(book, {})).toBe(book.nbUrl);
});

test('an unavailable book has no links', () => {
  const unavailable = { ...book, available: false };
  expect(bookLink(unavailable)).toBeNull();
  expect(farmLink(unavailable, { pageNumber: 10 })).toBeNull();
});

test('the farm index may have its own offset', () => {
  expect(indexLink(book)).toBeNull();
  expect(indexLink({ ...book, indexPage: 12 })).toBe(`${book.nbUrl}?page=15`);
  expect(indexLink({ ...book, indexPage: 12, indexPageOffsetOverride: 1 })).toBe(`${book.nbUrl}?page=13`);
});

const shifting = {
  ...book,
  offsetChanges: [{ fromPage: 209, offset: 7 }, { fromPage: 225, offset: 11 }],
};

test.each([
  [1, 4], [208, 211], [209, 216], [210, 217], [224, 231], [225, 236], [226, 237], [400, 411],
])('with offset changes, printed page %i opens web page %i', (pageNumber, webPage) => {
  expect(farmLink(shifting, { pageNumber })).toBe(`${book.nbUrl}?page=${webPage}`);
  expect(indexLink({ ...shifting, indexPage: pageNumber })).toBe(`${book.nbUrl}?page=${webPage}`);
});

test('an override goes before the offset changes, also when it is 0', () => {
  expect(farmLink(shifting, { pageNumber: 230, pageOffsetOverride: 0 })).toBe(`${book.nbUrl}?page=230`);
  expect(indexLink({ ...shifting, indexPage: 230, indexPageOffsetOverride: 1 })).toBe(`${book.nbUrl}?page=231`);
});
