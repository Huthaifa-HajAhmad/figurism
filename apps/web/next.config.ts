import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // The composer is now a part of each paper. Old bookmarks lead to the list of papers.
  redirects: async () => [{ source: '/composer', destination: '/dashboard', permanent: false }],
};

export default nextConfig;
