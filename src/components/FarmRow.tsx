import type { ReactNode } from 'react';
import { farmLink } from '../../shared/links.ts';
import { type MatchKind, matchLabels } from '../../shared/search.ts';
import type { Farm, IndexBook } from '../../shared/types.ts';
import { ExternalLink } from './ExternalLink.tsx';
import { Highlight } from './Highlight.tsx';

interface Props {
  book: IndexBook;
  farm: Pick<Farm, 'name' | 'about' | 'pageNumber' | 'pageOffsetOverride'>;
  query?: string;
  match?: { kind: MatchKind; form: string };
  children?: ReactNode;
}

export function FarmRow({ book, farm, query = '', match, children }: Props) {
  const label = match && matchLabels[match.kind];
  const link = farmLink(book, farm);
  return (
    <li className="farm">
      <div className="farm-text">
        <div className="farm-heading">
          <p className="farm-name"><Highlight name={farm.name} query={query} /></p>
          {farm.about && <p className="farm-about">{farm.about}</p>}
        </div>
        {label && (
          <p className="farm-match">
            <span className="label">{label}</span>
            {match.form !== farm.name && (
              <i><Highlight name={match.form} query={query} /></i>
            )}
          </p>
        )}
        {children}
      </div>
      <p className="farm-page">
        {farm.pageNumber !== undefined && <span>s. {farm.pageNumber}</span>}
        {link && (
          <ExternalLink href={link} context={`${farm.name}, ${book.title}`}>
            Åpne på nb.no
          </ExternalLink>
        )}
      </p>
    </li>
  );
}
