import type { ReactNode } from 'react';

interface Props {
  href: string;
  /** Read by screen readers only, to tell similar links apart. */
  context?: string;
  /** For a link inside a sentence. */
  inText?: boolean;
  children: ReactNode;
}

export function ExternalLink({ href, context, inText, children }: Props) {
  return (
    <a className={inText ? 'in-text' : 'external'} href={href} target="_blank" rel="noopener">
      {children}
      <span className="visually-hidden">{context && `: ${context}`} (åpnes i ny fane)</span>
    </a>
  );
}
