import { Link } from 'react-router';
import type { IndexBook } from '../../shared/types.ts';

const needsAccess = (book: IndexBook) => book.restricted && book.available !== false;

/** Marks a book in lists that readers must apply to nb.no to open. Shows nothing for other books. */
export function AccessNote({ book }: { book: IndexBook }) {
  if (!needsAccess(book)) return null;
  return (
    <p className="meta">
      <Link className="action-link" to="/om#tilgang">Krever tilgang hos nb.no</Link>
    </p>
  );
}

/** The same mark on the book's own page, as a box that says what to do. */
export function AccessBox({ book }: { book: IndexBook }) {
  if (!needsAccess(book)) return null;
  return (
    <p className="access-box">
      <strong>Krever tilgang hos nb.no.</strong> Du må logge inn og søke om tilgang for å lese boka
      der. <Link className="in-text" to="/om#tilgang">Les mer om tilgang</Link>
    </p>
  );
}
