/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // pdfjs-dist worker 파일 처리
    config.resolve.alias.canvas = false;
    return config;
  },
};

export default nextConfig;
