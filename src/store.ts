import { create } from 'zustand';
import type { Book, SiteIndex } from '../shared/types.ts';

export type Loadable<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };

interface Store {
  index?: Loadable<SiteIndex>;
  books: Record<string, Loadable<Book>>;
  loadIndex: () => Promise<void>;
  loadBook: (id: string) => Promise<void>;
}

/** The SPA fallback can answer a missing file with index.html and status 200. */
async function fetchJson<T>(url: string): Promise<Loadable<T>> {
  try {
    const response = await fetch(url);
    const type = response.headers.get('content-type') ?? '';
    if (!response.ok || !type.includes('json')) return { status: 'error' };
    return { status: 'ready', data: await response.json() };
  } catch {
    return { status: 'error' };
  }
}

const isPending = (item?: Loadable<unknown>) =>
  item?.status === 'loading' || item?.status === 'ready';

export const useStore = create<Store>()((set, get) => {
  const setBook = (id: string, book: Loadable<Book>) =>
    set(({ books }) => ({ books: { ...books, [id]: book } }));

  return {
    books: {},
    loadIndex: async () => {
      if (isPending(get().index)) return;
      set({ index: { status: 'loading' } });
      set({ index: await fetchJson('/generated/index.json') });
    },
    loadBook: async (id) => {
      if (isPending(get().books[id])) return;
      setBook(id, { status: 'loading' });
      setBook(id, await fetchJson(`/generated/books/${id}.json`));
    },
  };
});

/** For pages, which Layout only renders once the index has loaded. */
export function useIndex(): SiteIndex {
  const index = useStore((state) => state.index);
  if (index?.status !== 'ready') throw new Error('The index has not been loaded');
  return index.data;
}
