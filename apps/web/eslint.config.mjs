import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

// The rules of Next.js still use the old ESLint format. FlatCompat translates them.
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: ['.next/**', '.open-next/**', 'dist-cloudflare/**', '.wrangler/**', 'next-env.d.ts'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      // Chart data comes from files of the users and has no fixed type.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
  {
    // The rules of the app do not need a page. This way, a test or a server can use them without React.
    files: ['lib/**', 'stores/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{ group: ['@/components/**', '@/app/**', '**/components/**'], message: 'Code in "lib" and "stores" does not use pages or components. Move the shared part into "lib".' }],
      }],
    },
  },
];

export default config;
