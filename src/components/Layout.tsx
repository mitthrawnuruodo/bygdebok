import { useEffect, useRef, useState } from 'react';
import {
  Link, type Location, NavLink, Outlet, ScrollRestoration, useLocation, useMatch, useNavigationType,
} from 'react-router';
import { siteName } from '../../data/site.json';
import { useStore } from '../store.ts';
import { ERROR_SUBJECT, mailLink } from '../text.ts';
import { ExternalLink } from './ExternalLink.tsx';
import { LoadError, Loading } from './Status.tsx';
import { ThemeSwitch } from './ThemeSwitch.tsx';
import { ToTop } from './ToTop.tsx';

/** After following a link, continue from the new page's content. */
function useFocusOnNavigation() {
  const main = useRef<HTMLElement>(null);
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    // A page may already have moved the focus to the heading in the address
    if (hash && document.activeElement?.id === hash.slice(1)) return;
    if (navigationType === 'PUSH') main.current?.focus({ preventScroll: true });
  }, [pathname, hash, navigationType]);
  return main;
}

/** Every page opened directly in a tab has the key "default". Without the address, one such page
 * would open at the place where the reader left another. */
const scrollKey = ({ key, pathname, search, hash }: Location) =>
  key === 'default' ? pathname + search + hash : key;

/** Whether the first page has all its content, including the farms of a book. It is too short to
 * scroll back in until then. Later pages do not change the answer. */
function useFirstPageReady() {
  const id = useMatch('/bok/:id')?.params.id ?? '';
  const waiting = useStore(({ index, books }) => {
    if (index?.status !== 'ready') return true;
    const isKnown = index.data.books.some((book) => book.id === id);
    return isKnown && (!books[id] || books[id].status === 'loading');
  });
  const [ready, setReady] = useState(false);
  if (!waiting && !ready) setReady(true);
  return ready;
}

export function Layout() {
  const index = useStore((state) => state.index);
  const loadIndex = useStore((state) => state.loadIndex);
  const { pathname } = useLocation();
  const main = useFocusOnNavigation();
  const firstPageReady = useFirstPageReady();
  useEffect(() => void loadIndex(), [loadIndex]);

  const data = index?.status === 'ready' ? index.data : undefined;
  const browsing = pathname.startsWith('/bokstav/');
  return (
    <>
      <a className="skip-link" href="#innhold">Hopp til innholdet</a>
      <header className="site-header">
        <div className="column">
          {/* Known from the start, since a name that arrives later would move the page */}
          <Link className="site-name" to="/">{siteName}</Link>
          <nav aria-label="Hovedmeny">
            <NavLink to="/om">Om</NavLink>
            <Link
              to={`/bokstav/${data?.letters[0] ?? 'A'}`}
              aria-current={browsing ? 'true' : undefined}
            >
              Bla gjennom
            </Link>
            <NavLink to="/boker">Alle bøker</NavLink>
          </nav>
        </div>
      </header>
      <main id="innhold" className="column" ref={main} tabIndex={-1}>
        {data && <Outlet />}
        {(!index || index.status === 'loading') && <Loading />}
        {index?.status === 'error' && <LoadError onRetry={loadIndex} />}
      </main>
      <ToTop />
      <footer className="site-footer">
        <div className="column">
          <p>Lenker går til skannede sider hos Nasjonalbiblioteket.</p>
          {data?.site.treeUrl && <ExternalLink href={data.site.treeUrl}>Slektstre</ExternalLink>}
          {data && (
            <a className="action-link" href={mailLink(data.site.email, ERROR_SUBJECT)}>
              Meld fra om feil
            </a>
          )}
          <ThemeSwitch />
        </div>
      </footer>
      {firstPageReady && <ScrollRestoration getKey={scrollKey} />}
    </>
  );
}
