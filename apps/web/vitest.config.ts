import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./test/setup.ts'],
    // More than the 5 seconds that a test may wait for one change on the page.
    testTimeout: 15000,
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
});
