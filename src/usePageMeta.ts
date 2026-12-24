import { useEffect } from 'react';
import { useIndex } from './store.ts';
import { DESCRIPTION } from './text.ts';

/** Sets the title and the description of the page. */
export function usePageMeta(title?: string, description = DESCRIPTION) {
  const { siteName } = useIndex().site;
  useEffect(() => {
    document.title = title ? `${title} - ${siteName}` : siteName;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [title, description, siteName]);
}
