import { compareTitles } from '../../shared/sorting.ts';
import { BookList } from '../components/BookList.tsx';
import { LetterStrip } from '../components/LetterStrip.tsx';
import { SearchForm } from '../components/SearchForm.tsx';
import { useIndex } from '../store.ts';
import { useTitle } from '../useTitle.ts';

export function HomePage() {
  const { books } = useIndex();
  useTitle();
  return (
    <>
      <h1>Finn gårder i bygdebøker</h1>
      <SearchForm large />
      <section aria-labelledby="bokstaver">
        <h2 id="bokstaver" className="label">Bla gjennom gårdsnavn</h2>
        <LetterStrip />
      </section>
      <section aria-labelledby="boker">
        <h2 id="boker" className="label">Bøker</h2>
        <BookList books={[...books].sort(compareTitles)} />
      </section>
    </>
  );
}
