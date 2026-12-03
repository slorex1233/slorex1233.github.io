/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Export a self-contained static PWA for PWABuilder / Trusted Web Activity.
  // All workspace modules run client-side; no Next.js server routes are used.
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
