/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,

  async headers() {
    return [
      {
        /*
         * The widget is embedded into client websites we do not control, so a
         * stale cached copy is a support nightmare: you fix a bug, deploy, and
         * the client keeps serving the old broken file for weeks.
         *
         * These headers make the browser re-check on every page load. The file
         * is small, and the alternative is far more expensive.
         */
        source: '/widget.js',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' },
          { key: 'Pragma', value: 'no-cache' },
        ],
      },
      {
        /*
         * Health checks must never be cached or an uptime monitor will read a
         * stale 200 after the app has died.
         */
        source: '/api/health',
        headers: [{ key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate' }],
      },
      {
        /*
         * The console holds client leads and transcripts. Keep it out of search
         * results and out of any shared caches.
         */
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
    ];
  },
};

export default nextConfig;
