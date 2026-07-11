import path from 'path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    /**
     * API route tests run in Node (no DOM needed for server handlers).
     * Component tests run in jsdom for full DOM simulation.
     */
    environmentMatchGlobs: [
      ['__tests__/api/**', 'node'],
      ['__tests__/components/**', 'jsdom'],
    ],
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: [
        'app/**/*.ts',
        'app/**/*.tsx',
        'components/**/*.tsx',
        'lib/**/*.ts',
        'hooks/**/*.ts',
      ],
      exclude: ['**/*.d.ts', '**/*.config.*', '**/node_modules/**', '**/__tests__/**'],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
});
