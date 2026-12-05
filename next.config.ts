import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

// Gives `next dev` the same Cloudflare bindings as production (the ops D1 binding,
// Workers AI) through a local miniflare proxy. Dev-only: running it during a
// production build makes `next build` spawn a wrangler remote proxy, which
// fails on accounts without a workers.dev subdomain.
if (process.env.NODE_ENV === "development") {
  try {
    initOpenNextCloudflareForDev();
  } catch (e) {
    console.warn("[next.config] Cloudflare dev bindings unavailable:", (e as Error).message);
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default nextConfig;
