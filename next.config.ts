import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "rkxbbxhqsgnjbbavgrwb.supabase.co";

const nextConfig: NextConfig = {
  // The browser tests build a second copy that talks to e2e/backend.mts.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Types are checked by npm run check and by the real build.
  typescript: { ignoreBuildErrors: process.env.NEXT_DIST_DIR === ".next-e2e" },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: supabaseHost,
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
        ],
      },
    ];
  },
};

export default createNextIntlPlugin("./i18n/request.ts")(nextConfig);
