import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg"],
  async redirects() {
    return [
      { source: "/film", destination: "/", permanent: false },
      { source: "/film/:path*", destination: "/", permanent: false },
      { source: "/admin/film/:path*", destination: "/admin", permanent: false },
    ];
  },
};

export default nextConfig;
