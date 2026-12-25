import type { Book, Farm } from './types.ts';

type LinkBook = Pick<Book, 'nbUrl' | 'pageOffset' | 'offsetChanges' | 'available'>;
type LinkFarm = Pick<Farm, 'pageNumber' | 'pageOffsetOverride'>;

/** Link to the scanned book, or null if it cannot be read online. */
export function bookLink(book: LinkBook): string | null {
  return book.available === false ? null : book.nbUrl;
}

/** The book's offset at a printed page: the last change at or before it, or else `pageOffset`. */
export function offsetAt(book: Pick<Book, 'pageOffset' | 'offsetChanges'>, pageNumber: number): number {
  const change = book.offsetChanges?.findLast(({ fromPage }) => fromPage <= pageNumber);
  return change?.offset ?? book.pageOffset ?? 0;
}

/** Link to a printed page. Without a page number, links to the book itself. */
export function pageLink(
  book: LinkBook,
  pageNumber?: number,
  offsetOverride?: number,
): string | null {
  const link = bookLink(book);
  if (link === null || pageNumber === undefined) return link;
  return `${link}?page=${pageNumber + (offsetOverride ?? offsetAt(book, pageNumber))}`;
}

/** Link to the book's farm index, or null if its page is not known. */
export function indexLink(
  book: LinkBook & Pick<Book, 'indexPage' | 'indexPageOffsetOverride'>,
): string | null {
  if (book.indexPage === undefined) return null;
  return pageLink(book, book.indexPage, book.indexPageOffsetOverride);
}

export function farmLink(book: LinkBook, farm: LinkFarm): string | null {
  return pageLink(book, farm.pageNumber, farm.pageOffsetOverride);
}
