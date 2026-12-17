/** @type {import('next').NextConfig} */
const { i18n } = require('./next-i18next.config')
const { version } = require('./package.json');
const nextConfig = {
  i18n,
  reactStrictMode: true,
  output: 'standalone',
  experimental: {
    forceSwcTransforms: true,

  },  eslint: {
    dirs: ['pages', 'utils'], // Only run ESLint on the 'pages' and 'utils' directories during production builds (next build)
  },
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
  },
}

module.exports = nextConfig
