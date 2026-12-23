import { Link } from 'react-router';
import { useTitle } from '../useTitle.ts';

export function NotFoundPage({ title = 'Fant ikke siden' }: { title?: string }) {
  useTitle(title);
  return (
    <>
      <h1>{title}</h1>
      <p><Link className="action-link" to="/">Til forsiden</Link></p>
    </>
  );
}
