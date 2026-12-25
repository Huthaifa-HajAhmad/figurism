import type { NextConfig } from 'next';
import { IS_CHECKED_BY_LAWYER } from './lib/legal/site-details';

const nextConfig: NextConfig = {
  // The composer is now a part of each paper. Old bookmarks lead to the list of papers.
  redirects: async () => [{ source: '/composer', destination: '/dashboard', permanent: false }],
  // Search engines leave the website out while its legal pages are drafts.
  headers: async () => (IS_CHECKED_BY_LAWYER ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]),
};

export default nextConfig;
