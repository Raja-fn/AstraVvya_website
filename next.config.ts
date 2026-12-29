import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : "rkxbbxhqsgnjbbavgrwb.supabase.co";

/** The copy of the site that the browser tests use. */
const e2e = process.env.NEXT_DIST_DIR === ".next-e2e";

const nextConfig: NextConfig = {
  // The browser tests build a second copy that talks to e2e/backend.mts.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  // Types are checked by npm run check and by the real build.
  typescript: { ignoreBuildErrors: e2e },
  // Tests must not join real video channels.
  ...(e2e && {
    turbopack: { resolveAlias: { "agora-rtc-sdk-ng": "./e2e/agora-stub.ts" } },
  }),
  images: {
    // The tests' backend runs on this computer.
    ...(e2e && { dangerouslyAllowLocalIP: true }),
    remotePatterns: [
      ...(e2e
        ? [{ protocol: "http" as const, hostname: "localhost", port: "54399" }]
        : []),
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
