import { farmLink } from '../../shared/links.ts';
import type { Farm, IndexBook } from '../../shared/types.ts';
import { ExternalLink } from './ExternalLink.tsx';

interface Props {
  book: IndexBook;
  farm: Pick<Farm, 'name' | 'parts'>;
  label?: string;
  open?: boolean;
}

/** Links into a long chapter, folded away until asked for unless `open` is set. */
export function FarmParts({ book, farm, label = 'Bruk og deler', open }: Props) {
  if (!farm.parts) return null;
  return (
    <details className="farm-parts" open={open}>
      <summary>{label} ({farm.parts.length})</summary>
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
