// next.config.mjs
// In development the browser talks only to Next.js (port 3000). Any request to
// /api/... is forwarded ("rewritten") to FastAPI on port 8000, so the frontend
// and the API look like one website and no CORS setup is needed.
// In production Nginx does the same job, so these rewrites are only a fallback.

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Build a self-contained server (.next/standalone) with only the files it needs,
  // so the Docker image doesn't have to carry all of node_modules.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },

  experimental: {
    // Training several models can take more than the default 30 seconds.
    proxyTimeout: 300_000,
    // Uploads can be up to 20 MB (the default limit is 10 MB).
    proxyClientMaxBodySize: "25mb",
  },
};

export default nextConfig;
