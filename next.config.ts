import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  serverExternalPackages: ["tesseract.js", "pdf-parse", "jimp", "@napi-rs/canvas"],
  turbopack: {
    // Absolute path of this project folder (where next.config.ts lives).
    // Stops Turbopack from guessing a parent folder such as C:\Users\momch.
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
