/** @type {import('next').NextConfig} */
// The browser only talks to this site. Requests to /api/* are proxied to the Express API
// (docker-compose: backend:5000, ECS same task: 127.0.0.1:5000). Rewrites are fixed at build time,
// so set BACKEND_URL when building the image.
const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:5000";

module.exports = {
  output: "standalone",
  outputFileTracingRoot: __dirname,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${BACKEND_URL}/api/:path*` }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};
