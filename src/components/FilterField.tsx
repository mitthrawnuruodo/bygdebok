import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

/**
 * Keeps what is typed in the URL, as "filter". Uncontrolled, so that updating the URL never
 * disturbs what is being typed.
 */
export function FilterField({ label }: { label: string }) {
  const [params, setParams] = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const filter = params.get('filter') ?? '';

  useEffect(() => {
    const field = input.current;
    if (field && field !== document.activeElement) field.value = filter;
  }, [filter]);

  const update = (value: string) => {
    const next = new URLSearchParams(params);
    if (value.trim()) next.set('filter', value);
    else next.delete('filter');
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="filter">
      <label className="label" htmlFor="filter">{label}</label>
      <input
        id="filter"
        ref={input}
        type="search"
        defaultValue={filter}
        onChange={(event) => update(event.target.value)}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
    </div>
  );
}
