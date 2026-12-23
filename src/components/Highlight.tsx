import { splitMatches } from '../../shared/search.ts';
import { useIndex } from '../store.ts';

/** Marks the whole words in a name that match the query. */
export function Highlight({ name, query }: { name: string; query: string }) {
  const { aliasGroups } = useIndex();
  return splitMatches(query, name, aliasGroups).map(({ text, hit }, i) =>
    hit ? <mark key={i}>{text}</mark> : text,
  );
}
