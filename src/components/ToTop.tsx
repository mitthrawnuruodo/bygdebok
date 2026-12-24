import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

const isFarDown = () => window.scrollY > 2 * window.innerHeight;

/** Shown only on long pages, after scrolling down a couple of screens. */
export function ToTop() {
  const [visible, setVisible] = useState(isFarDown);
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const update = () => setVisible(isFarDown());
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  const goToTop = () => {
    window.scrollTo(0, 0);
    // The button is about to disappear, so give the keyboard a place to continue from
    document.getElementById('innhold')?.focus({ preventScroll: true });
    // The address should no longer lead to a heading further down
    if (hash) void navigate({ pathname, search }, { replace: true });
  };
  return visible && <button className="to-top" type="button" onClick={goToTop}>Til toppen</button>;
}
