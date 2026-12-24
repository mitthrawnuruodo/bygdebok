import type { ReactNode } from 'react';
import { farmLink } from '../../shared/links.ts';
import { type MatchKind, matchLabels } from '../../shared/search.ts';
import type { Farm, FarmPart, IndexBook } from '../../shared/types.ts';
import { ExternalLink } from './ExternalLink.tsx';
import { Highlight } from './Highlight.tsx';

interface Props {
  book: IndexBook;
  farm: Pick<Farm, 'name' | 'about' | 'pageNumber' | 'pageOffsetOverride'>;
  query?: string;
  match?: { kind: MatchKind; form: string; places?: FarmPart[] };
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
            {!match.places && match.form !== farm.name && (
              <i><Highlight name={match.form} query={query} /></i>
            )}
          </p>
        )}
        {match?.places && (
          <ul className="farm-places">
            {match.places.map((place, i) => (
              <li key={i}>
                <PlaceName book={book} farmName={farm.name} place={place} query={query} />
                <span className="meta">s. {place.pageNumber}</span>
              </li>
            ))}
          </ul>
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

interface PlaceProps {
  book: IndexBook;
  farmName: string;
  place: FarmPart;
  query: string;
}

/** Links straight to the page of the place, not to where the farm begins. */
function PlaceName({ book, farmName, place, query }: PlaceProps) {
  const link = farmLink(book, place);
  const name = <span><Highlight name={place.label} query={query} /></span>;
  return link ? <ExternalLink href={link} context={farmName}>{name}</ExternalLink> : name;
}
