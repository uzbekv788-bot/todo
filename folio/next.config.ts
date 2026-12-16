import type { NextConfig } from 'next';

const chromiumBin = ['./node_modules/@sparticuz/chromium/bin/**'];

const nextConfig: NextConfig = {
  serverExternalPackages: ['playwright-core', '@sparticuz/chromium', 'mammoth', 'unpdf', 'undici'],
  // бинарник Chromium для PDF должен попасть в serverless-функции Vercel
  outputFileTracingIncludes: {
    '/api/export/pdf': chromiumBin,
    '/api/p/[slug]/pdf': chromiumBin,
  },
};

export default nextConfig;
