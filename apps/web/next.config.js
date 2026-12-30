/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@finance/shared-types'],
};

module.exports = nextConfig;
