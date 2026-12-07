import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // El paquete compartido se publica como TypeScript: Next lo compila junto con la web.
  transpilePackages: ["@radar/shared"],
  // /api/* se reenvía a la API: el navegador habla con un solo origen (cookies httpOnly, sin CORS).
  rewrites: async () => [{ source: "/api/:path*", destination: `${process.env["API_URL"] ?? "http://localhost:3000"}/:path*` }],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
