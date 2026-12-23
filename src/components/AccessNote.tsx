import { Link } from 'react-router';
import type { IndexBook } from '../../shared/types.ts';

/** Marks a book that readers must apply to nb.no to open. Shows nothing for other books. */
export function AccessNote({ book }: { book: IndexBook }) {
  if (!book.restricted || book.available === false) return null;
  return (
    <p className="meta">
      <Link className="action-link" to="/om#tilgang">Krever tilgang hos nb.no</Link>
    </p>
  );
}
