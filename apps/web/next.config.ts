import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/analysis/:path*',
        destination: `${process.env.FASTAPI_URL || 'http://localhost:8000'}/api/analysis/:path*`,
      },
    ];
  },
};

export default nextConfig;
