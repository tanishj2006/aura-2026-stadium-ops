'use client';

/**
 * useMediaQuery — Reactive media query hook
 * @module hooks/useMediaQuery
 */

import { useEffect, useState } from 'react';

/**
 * Returns true when the CSS media query matches.
 * SSR-safe: defaults to false on the server.
 *
 * @example
 * const isDesktop = useMediaQuery('(min-width: 1024px)');
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(query);
    setMatches(mql.matches);

    const handler = (e: MediaQueryListEvent) => setMatches(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, [query]);

  return matches;
}
