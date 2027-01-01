import type { NextConfig } from "next";

const isTestSite = process.env.NEXT_PUBLIC_SITE_ENV === "test";
const isDev = process.env.NODE_ENV === "development";

// Inline scripts do not carry a per-request nonce; that is why script-src needs 'unsafe-inline'.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} https://*.googletagmanager.com https://analytics.ahrefs.com https://www.google.com/recaptcha/ https://www.gstatic.com/recaptcha/`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.google-analytics.com https://*.googletagmanager.com",
  "font-src 'self' data:",
  "media-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""} https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://analytics.ahrefs.com https://www.google.com`,
  "frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  /* Self-contained server build, used by the Dockerfile */
  output: "standalone",
  outputFileTracingRoot: process.cwd(),
  // The first start copies the articles into the database, so ship them with the server,
  // and so are the pictures that the first import measures.
  outputFileTracingIncludes: { "/**": ["./articles/**/*", "./app/fonts/pdf/*"] },
  // The database and uploads are data, not code
  outputFileTracingExcludes: { "/**": ["./data/**/*", "./public/**/*"] },
  // Reads its own files from disk, so it stays outside the bundle
  serverExternalPackages: ["pdfkit", "fontkit"],
  experimental: { serverActions: { bodySizeLimit: "3mb" } },

  /* SEO optimizations */
  compress: true,
  poweredByHeader: false,
  
  /* Image optimization */
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
  },
  
  /* The stickers on our things have a link of only capitals, which makes their QR code easier to scan */
  async rewrites() {
    return [{ source: "/A/:code", destination: "/a/:code" }];
  },

  /* Redirects for www/non-www consistency */
  async redirects() {
    return [
      { source: "/contact", destination: "/contact-us", permanent: true },
      // The office was at /admin first
      { source: "/admin/:path*", destination: "/office/:path*", permanent: true },
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "griffitystudios.com",
          },
        ],
        destination: "https://www.griffitystudios.com/:path*",
        permanent: true,
      },
    ];
  },
  
  /* Headers for better SEO and performance */
  async headers() {
    return [
      {
        // Uploads and company files set their own, stricter rules
        source: "/((?!media/|share/|office/files/|office/project-file/|office/inbox-file/|portal/file/).*)",
        headers: [
          ...(isTestSite ? [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] : []),
          {
            key: "X-DNS-Prefetch-Control",
            value: "on",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy,
          },
        ],
      },
      {
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800",
          },
        ],
      },
      {
        source: "/video/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
