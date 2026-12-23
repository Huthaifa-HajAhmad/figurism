import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FlatCompat } from '@eslint/eslintrc';

// The rules of Next.js still use the old ESLint format. FlatCompat translates them.
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const config = [
  { ignores: ['.next/**', 'next-env.d.ts'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
  {
    rules: {
      // Chart data comes from files of the users and has no fixed type.
      '@typescript-eslint/no-explicit-any': 'off',
    },
  },
];

export default config;
