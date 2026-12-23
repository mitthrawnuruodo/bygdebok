import type { Book, Farm } from './types.ts';

type LinkBook = Pick<Book, 'nbUrl' | 'pageOffset' | 'available'>;
type LinkFarm = Pick<Farm, 'pageNumber' | 'pageOffsetOverride'>;

/** Link to the scanned book, or null if it cannot be read online. */
export function bookLink(book: LinkBook): string | null {
  return book.available === false ? null : book.nbUrl;
}

/** Link to a printed page. Without a page number, links to the book itself. */
export function pageLink(
  book: LinkBook,
  pageNumber?: number,
  pageOffset = book.pageOffset,
): string | null {
  const link = bookLink(book);
  if (link === null || pageNumber === undefined) return link;
  return `${link}?page=${pageNumber + pageOffset}`;
}

export function farmLink(book: LinkBook, farm: LinkFarm): string | null {
  return pageLink(book, farm.pageNumber, farm.pageOffsetOverride);
}
