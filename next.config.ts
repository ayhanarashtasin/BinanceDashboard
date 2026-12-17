import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Optional: build to a separate folder (e.g. NEXT_DIST_DIR=.next-verify) without touching a running server's .next
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
