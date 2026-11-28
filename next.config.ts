import type { NextConfig } from "next";
import os from "os";
import path from "path";

// This machine's current LAN IPv4 addresses, so a phone on the same Wi-Fi
// (Expo Go or a mobile browser) may load dev assets and hot reload. Read at
// startup, so it follows the Mac to another network after a restart.
const lanAddresses = Object.values(os.networkInterfaces())
  .flat()
  .filter((a) => a && a.family === "IPv4" && !a.internal)
  .map((a) => a!.address);

const nextConfig: NextConfig = {
  // + Cloudflare quick tunnels, for phones that can't reach the LAN address.
  allowedDevOrigins: [...lanAddresses, "*.trycloudflare.com"],
  serverExternalPackages: ["tesseract.js", "pdf-parse", "jimp", "@napi-rs/canvas"],
  turbopack: {
    // Absolute path of this project folder (where next.config.ts lives).
    // Stops Turbopack from guessing a parent folder such as C:\Users\momch.
    root: path.resolve(__dirname),
  },
};

export default nextConfig;
