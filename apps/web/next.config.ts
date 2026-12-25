import type { NextConfig } from 'next';
import { IS_CHECKED_BY_LAWYER } from './lib/legal/site-details';

const nextConfig: NextConfig = {
  // The composer is now a part of each paper. Old bookmarks lead to the list of papers.
  // "/papers" alone is the finished page behind all papers, and it names no paper.
  redirects: async () => ['/composer', '/papers'].map((source) => ({ source, destination: '/dashboard', permanent: false })),
  // Figures and papers are in the browser, so the server needs no page for each of them. The browser reads the address.
  rewrites: async () => [
    { source: '/editor/:figureId', destination: '/editor' },
    { source: '/papers/:paperId/:figureId', destination: '/papers' },
  ],
  // Search engines leave the website out while its legal pages are drafts.
  headers: async () => (IS_CHECKED_BY_LAWYER ? [] : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] }]),
};

export default nextConfig;
