/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: '13.53.218.203',
      },
    ],
  },
};

module.exports = nextConfig;
