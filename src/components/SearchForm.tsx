import { type FormEvent, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

/** Keeps the period and sort order when a new search is made from the results. */
export function SearchForm({ large = false }: { large?: boolean }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const query = params.get('q') ?? '';
  const [text, setText] = useState(query);
  useEffect(() => setText(query), [query]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next = new URLSearchParams(params);
    next.set('q', text.trim());
    navigate(`/sok?${next}`);
  };

  return (
    <form className={large ? 'search search-large' : 'search'} role="search" onSubmit={submit}>
      <label className="label" htmlFor="q">Søk etter gårdsnavn</label>
      <div className="search-field">
        <input
          id="q"
          type="search"
          value={text}
          onChange={(event) => setText(event.target.value)}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
        <button type="submit">Søk</button>
      </div>
    </form>
  );
}
