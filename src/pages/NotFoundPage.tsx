import { Link } from 'react-router';
import { usePageMeta } from '../usePageMeta.ts';

export function NotFoundPage({ title = 'Fant ikke siden' }: { title?: string }) {
  usePageMeta(title);
  return (
    <>
      <h1>{title}</h1>
      <p><Link className="action-link" to="/">Til forsiden</Link></p>
    </>
  );
}
