import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Capture Netlify's primary domain at build time for both static files and server-rendered pages.
  env: {
    NETLIFY_PRIMARY_URL: process.env.NETLIFY === "true" ? process.env.URL ?? "" : "",
    SITE_PREVIEW: String(["deploy-preview", "branch-deploy", "dev"].includes(process.env.CONTEXT ?? "")),
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
  },
};

export default nextConfig;
