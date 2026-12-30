import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
  },
  async redirects() {
    return [
      {
        source: "/products/aerolight-transit-bottle-16oz",
        destination: "/products/duneshield-transit-bottle-16oz",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
