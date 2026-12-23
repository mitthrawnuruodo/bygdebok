import { farmLink } from '../../shared/links.ts';
import type { Farm, IndexBook } from '../../shared/types.ts';
import { ExternalLink } from './ExternalLink.tsx';

/** Links into a long chapter, folded away until asked for. */
export function FarmParts({ book, farm }: { book: IndexBook; farm: Farm }) {
  if (!farm.parts) return null;
  return (
    <details className="farm-parts">
      <summary>Bruk og deler ({farm.parts.length})</summary>
      <ul>
        {farm.parts.map((part, i) => {
          const link = farmLink(book, part);
          return (
            <li key={i}>
              {link
                ? <ExternalLink href={link} context={farm.name}>{part.label}</ExternalLink>
                : part.label}
              <span className="meta">s. {part.pageNumber}</span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
