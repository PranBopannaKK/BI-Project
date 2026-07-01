/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  experimental: {
    optimizePackageImports: ["react-icons", "recharts", "jspdf-autotable"],
  },
};

export default nextConfig;
