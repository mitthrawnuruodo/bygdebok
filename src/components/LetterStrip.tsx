import { useMemo } from 'react';
import { NavLink } from 'react-router';
import { letterOf, letters } from '../../shared/letters.ts';
import { useIndex } from '../store.ts';

export function LetterStrip() {
  const { farms } = useIndex();
  const used = useMemo(() => new Set(farms.map((farm) => letterOf(farm.name))), [farms]);
  return (
    <nav className="letters" aria-label="Gårdsnavn etter forbokstav">
      <ul>
        {letters.map((letter) => (
          <li key={letter}>
            {used.has(letter) ? (
              <NavLink to={`/bokstav/${letter}`}>{letter}</NavLink>
            ) : (
              <span aria-disabled="true">{letter}</span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
