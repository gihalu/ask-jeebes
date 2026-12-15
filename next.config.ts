import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The chat route reads public-resume.md from disk at runtime. Listing it
  // here makes sure the file ships with the serverless function on Vercel.
  outputFileTracingIncludes: {
    "/api/chat": ["./src/data/public-resume.md"],
  },
};

export default nextConfig;
