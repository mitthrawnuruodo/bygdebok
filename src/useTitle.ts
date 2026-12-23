import { useEffect } from 'react';
import { useIndex } from './store.ts';

export function useTitle(title?: string) {
  const { siteName } = useIndex().site;
  useEffect(() => {
    document.title = title ? `${title} - ${siteName}` : siteName;
  }, [title, siteName]);
}
