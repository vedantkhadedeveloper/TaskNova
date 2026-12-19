import { useEffect } from 'react';

/** Sets the document title while a component is mounted. */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} · TaskNova`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
