'use client';

/**
 * useDebounce — Debounces a rapidly changing value
 * @module hooks/useDebounce
 */

import { useEffect, useState } from 'react';

/**
 * Returns a debounced version of the value that only updates
 * after the specified delay has elapsed since the last change.
 *
 * @example
 * const debouncedSearch = useDebounce(searchQuery, 300);
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
