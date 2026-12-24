import { NavLink } from 'react-router';
import { letters } from '../../shared/letters.ts';
import { useIndex } from '../store.ts';

export function LetterStrip() {
  const { letters: used } = useIndex();
  return (
    <nav className="letters" aria-label="Gårdsnavn etter forbokstav">
      <ul>
        {letters.map((letter) => (
          <li key={letter}>
            {used.includes(letter) ? (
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
