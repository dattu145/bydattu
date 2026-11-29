import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // dev and production builds get separate folders so they never overwrite each other
  distDir: process.env.NODE_ENV === 'production' ? '.next' : '.next-dev',
  transpilePackages: ['three'],
  webpack: (config) => {
    config.resolve.alias['@'] = path.join(root, 'src');
    return config;
  },
};
