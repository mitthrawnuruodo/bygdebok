import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { letters, namesUnder } from '../../shared/letters.ts';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { useIndex } from '../store.ts';
import { countBooks, searchPath } from '../text.ts';
import { useTitle } from '../useTitle.ts';
import { NotFoundPage } from './NotFoundPage.tsx';

export function LetterPage() {
  const letter = useParams().letter?.normalize('NFC').toLocaleUpperCase('nb') ?? '';
  return letters.includes(letter) ? <LetterNames letter={letter} /> : <NotFoundPage />;
}

function LetterNames({ letter }: { letter: string }) {
  const { farms, aliasGroups } = useIndex();
  const names = useMemo(
    () => namesUnder(letter, farms, aliasGroups),
    [letter, farms, aliasGroups],
  );
  useTitle(`Gårdsnavn på ${letter}`);
  return (
    <>
      <h1>Gårdsnavn på {letter}</h1>
      <LetterStrip />
      {names.length === 0 ? (
        <p className="status">Ingen gårdsnavn på {letter}.</p>
      ) : (
        <ul className="card name-list">
          {names.map(({ name, query, spellings, mainNames, bookCount }) => (
            <li key={name}>
              <div>
                <Link className="farm-name" to={searchPath(query)}>{name}</Link>
                <Spellings spellings={spellings} mainNames={mainNames} />
              </div>
              <span className="meta">{countBooks(bookCount)}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Spellings({ spellings, mainNames }: { spellings: string[]; mainNames: string[] }) {
  const parts = [spellings.join(', '), mainNames.length > 0 && `se ${mainNames.join(', ')}`].filter(Boolean);
  return parts.length > 0 && <i className="spellings">{parts.join(' - ')}</i>;
}
