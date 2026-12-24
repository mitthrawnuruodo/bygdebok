import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { filterNames, letters, namesUnder } from '../../shared/letters.ts';
import { FilterField } from '../components/FilterField.tsx';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { useIndex } from '../store.ts';
import { countBooks, countNames, searchPath } from '../text.ts';
import { usePageMeta } from '../usePageMeta.ts';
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
  const filter = useSearchParams()[0].get('filter')?.trim() ?? '';
  const shown = filter ? filterNames(filter, names, aliasGroups) : names;
  usePageMeta(
    `Gårdsnavn på ${letter}`,
    `${countNames(names.length)} på ${letter} i bygdebøker fra Vestlandet, med andre skrivemåter og antall bøker.`,
  );
  return (
    <>
      <h1>Gårdsnavn på {letter}</h1>
      <LetterStrip />
      {names.length === 0 ? (
        <p className="status">Ingen gårdsnavn på {letter}.</p>
      ) : (
        <section className="farms" aria-label="Gårdsnavn">
          <div className="toolbar">
            <FilterField key={letter} label={`Finn navn på ${letter}`} />
          </div>
          <p className="count" aria-live="polite">
            {filter ? `${shown.length} av ${countNames(names.length)}` : countNames(names.length)}
          </p>
          {shown.length > 0 && (
            <ul className="card name-list">
              {shown.map(({ name, query, spellings, mainNames, bookCount }) => (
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
        </section>
      )}
    </>
  );
}

function Spellings({ spellings, mainNames }: { spellings: string[]; mainNames: string[] }) {
  const parts = [spellings.join(', '), mainNames.length > 0 && `se ${mainNames.join(', ')}`].filter(Boolean);
  return parts.length > 0 && <i className="spellings">{parts.join(' - ')}</i>;
}
