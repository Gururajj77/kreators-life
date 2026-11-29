import { useEffect } from 'react';

/**
 * Asks search engines not to list this address while `on` holds: a person's page its owner switched off, or a page or product the server
 * said is not there (404). Only a definite answer turns it on, never a failed read (a 429, or D1 past its daily limit), so a live page is
 * never dropped from results for a moment's error. The tag is added to the head and taken away again when `on` ends or the page closes.
 * Imported only by lazy screens, so it never enters the first download.
 */
export function useNoIndex(on: boolean): void {
  useEffect(() => {
    if (!on) return;
    const el = document.createElement('meta');
    el.name = 'robots';
    el.content = 'noindex';
    document.head.append(el);
    return () => el.remove();
  }, [on]);
}
