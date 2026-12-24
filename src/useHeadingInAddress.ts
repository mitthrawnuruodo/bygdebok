import { useEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/** Moves the keyboard to the heading in the address, and scrolls there when the page is opened
 * directly, since the headings are not there until the data has loaded. The heading needs
 * tabIndex={-1} to take the focus. */
export function useHeadingInAddress() {
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    const heading = document.getElementById(hash.slice(1));
    if (!heading) return;
    if (navigationType !== 'POP') heading.focus({ preventScroll: true });
    else if (window.scrollY === 0) heading.scrollIntoView();
  }, [hash, key, navigationType]);
}
