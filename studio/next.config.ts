import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['sharp', 'tailwindcss', 'postcss', 'sanitize-html'],
  outputFileTracingIncludes: {
    '/api/tailwind/compile': ['./node_modules/tailwindcss/**/*'],
  },
};

export default nextConfig;
