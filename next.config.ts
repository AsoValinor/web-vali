import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Permite cargar los avatares de Discord en los componentes <Image>
    remotePatterns: [
      { protocol: "https", hostname: "cdn.discordapp.com" },
      { protocol: "https", hostname: "media.discordapp.net" },
    ],
  },
};

export default nextConfig;
