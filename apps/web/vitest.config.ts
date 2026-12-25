import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    // More than the 20 seconds that a test may wait for one change on the page (test/setup.ts).
    // A hook is the preparation before a test, and it waits for the page too.
    testTimeout: 60000,
    hookTimeout: 60000,
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
