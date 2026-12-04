/** @type {import('next').NextConfig} */

const nextConfig = {
  output: "export",

  // GitHub Pages repository URL
  basePath: "/TRUSTNEXT",

  // Generate folder-based routes
  trailingSlash: true,

  // GitHub Pages cannot run Next.js image optimization
  images: {
    unoptimized: true,
  },

  poweredByHeader: false,
};

export default nextConfig;
