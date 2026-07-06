'use client';

/**
 * useLocalStorage — Persistent state backed by localStorage
 * @module hooks/useLocalStorage
 */

import { useCallback, useEffect, useState } from 'react';

/**
 * Like useState but persists the value in localStorage.
 * SSR-safe: reads localStorage only after mount.
 *
 * @example
 * const [theme, setTheme] = useLocalStorage('theme', 'dark');
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T) => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        setStoredValue(JSON.parse(item) as T);
      }
    } catch (err) {
      console.warn(`useLocalStorage: failed to read key "${key}"`, err);
    }
  }, [key]);

  const setValue = useCallback(
    (value: T) => {
      try {
        setStoredValue(value);
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (err) {
        console.warn(`useLocalStorage: failed to write key "${key}"`, err);
      }
    },
    [key],
  );

  return [storedValue, setValue];
}
