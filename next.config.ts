import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      // The homepage film's posters and fallback MP4s. A day in the browser,
      // served stale for a week while revalidating. Not immutable: these keep
      // their names when re-encoded.
      {
        source: "/video/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      // The HLS streams. Every encode lives in its own version folder
      // (/video/hls/v1/...) that never changes, so these are cached for a year
      // and a returning visitor replays the film without downloading it again.
      // Listed after the rule above so its Cache-Control wins.
      {
        source: "/video/hls/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      // HLS segments: the registered type for fragmented-MP4 media segments
      // (the default is application/octet-stream).
      {
        source: "/video/hls/:path*.m4s",
        headers: [{ key: "Content-Type", value: "video/iso.segment" }],
      },
    ];
  },
  async rewrites() {
    return [
      // Founder's contact page: static HTML in public/haja_najmudeen.
      { source: "/haja_najmudeen", destination: "/haja_najmudeen/index.html" },
      { source: "/haja_najmudeen/", destination: "/haja_najmudeen/index.html" },
    ];
  },
};

export default nextConfig;
