/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Silence plotly.js server-side warning; it's a browser lib.
  webpack: (config) => {
    config.resolve.fallback = { ...config.resolve.fallback, fs: false };
    return config;
  },
};

export default nextConfig;
