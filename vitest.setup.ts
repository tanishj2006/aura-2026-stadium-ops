/**
 * Vitest global setup — runs once before all test suites.
 * Guards DOM-specific polyfills to avoid errors in the Node test environment.
 */
import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Only apply browser polyfills in jsdom environments
if (typeof window !== 'undefined') {
  // Polyfill scrollIntoView — not implemented in jsdom
  window.HTMLElement.prototype.scrollIntoView = () => {};

  // Polyfill requestAnimationFrame — execute callback synchronously in tests
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
    cb(performance.now());
    return 0;
  });
}
