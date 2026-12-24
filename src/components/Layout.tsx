import { useEffect, useRef } from 'react';
import {
  Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigationType,
} from 'react-router';
import { letters, lettersInUse } from '../../shared/letters.ts';
import type { SiteIndex } from '../../shared/types.ts';
import { useStore } from '../store.ts';
import { ERROR_SUBJECT, mailLink } from '../text.ts';
import { ExternalLink } from './ExternalLink.tsx';
import { LoadError, Loading } from './Status.tsx';
import { ThemeSwitch } from './ThemeSwitch.tsx';

/** "Bla gjennom" opens the first letter that has any farms. */
function firstLetter(index?: SiteIndex): string {
  const used = lettersInUse(index?.farms ?? [], index?.aliasGroups ?? []);
  return letters.find((letter) => used.has(letter)) ?? 'A';
}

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

export function Layout() {
  const index = useStore((state) => state.index);
  const loadIndex = useStore((state) => state.loadIndex);
  const { pathname } = useLocation();
  const main = useFocusOnNavigation();
  useEffect(() => void loadIndex(), [loadIndex]);

  const data = index?.status === 'ready' ? index.data : undefined;
  const browsing = pathname.startsWith('/bokstav/');
  return (
    <>
      <a className="skip-link" href="#innhold">Hopp til innholdet</a>
      <header className="site-header">
        <div className="column">
          <Link className="site-name" to="/">{data?.site.siteName ?? 'Forside'}</Link>
          <nav aria-label="Hovedmeny">
            <NavLink to="/om">Om</NavLink>
            <Link
              to={`/bokstav/${firstLetter(data)}`}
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
        {index?.status === 'loading' && <Loading />}
        {index?.status === 'error' && <LoadError onRetry={loadIndex} />}
      </main>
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
      <ScrollRestoration />
    </>
  );
}
