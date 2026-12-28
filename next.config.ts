import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-DNS-Prefetch-Control",  value: "on" },
  { key: "X-Frame-Options",         value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options",  value: "nosniff" },
  { key: "Referrer-Policy",         value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy",      value: "camera=(), microphone=(), geolocation=(self)" },
];

const nextConfig: NextConfig = {
  images: {
    localPatterns: [
      { pathname: "/**", search: "" },
      // These photos carry a ?v= version (lib/marketing/public-images.ts) so a replaced file is never served from cache.
      { pathname: "/images/marketing/home/slideshow/**" },
      { pathname: "/images/marketing/industries/**" },
    ],
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async redirects() {
    // The service was renamed from carpet steam cleaning; keep old links and search results working.
    return [
      { source: "/services/carpet-steam-cleaning", destination: "/services/carpet-vacuum-cleaning", permanent: true },
      // Hospital-grade disinfecting is now offered as part of deep cleaning.
      { source: "/services/hospital-grade-disinfecting", destination: "/services/deep-cleaning", permanent: true },
    ];
  },
};

export default nextConfig;
