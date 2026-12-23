import { useState } from 'react';

/** An empty value follows the system. index.html applies a saved choice before the first paint. */
const themes = [
  { value: '', label: 'Auto' },
  { value: 'light', label: 'Lys' },
  { value: 'dark', label: 'Mørk' },
];

function applyTheme(theme: string) {
  if (theme) document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
  try {
    if (theme) localStorage.setItem('theme', theme);
    else localStorage.removeItem('theme');
  } catch {
    // Storage may be blocked. The choice then lasts until the page is reloaded.
  }
}

export function ThemeSwitch() {
  const [current, setCurrent] = useState(document.documentElement.dataset.theme ?? '');
  return (
    <div className="options" role="group" aria-label="Fargevalg">
      <span className="label" aria-hidden="true">Farger</span>
      {themes.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === current}
          onClick={() => {
            applyTheme(value);
            setCurrent(value);
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
