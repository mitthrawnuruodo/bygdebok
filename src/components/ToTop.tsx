import { useEffect, useState } from 'react';

const isFarDown = () => window.scrollY > 2 * window.innerHeight;

function goToTop() {
  window.scrollTo(0, 0);
  // The button is about to disappear, so give the keyboard a place to continue from
  document.getElementById('innhold')?.focus({ preventScroll: true });
}

/** Shown only on long pages, after scrolling down a couple of screens. */
export function ToTop() {
  const [visible, setVisible] = useState(isFarDown);
  useEffect(() => {
    const update = () => setVisible(isFarDown());
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  return visible && <button className="to-top" type="button" onClick={goToTop}>Til toppen</button>;
}
