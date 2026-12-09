import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  cacheLife: { "half-day": { stale: 43200, revalidate: 43200, expire: 86400 } },
  partialPrefetching: true,
  // El paquete compartido se publica como TypeScript: Next lo compila junto con la web.
  transpilePackages: ["@radar/shared"],
  // /api/* se reenvía a la API: el navegador habla con un solo origen (cookies httpOnly, sin CORS).
  rewrites: async () => [{ source: "/api/:path*", destination: `${process.env["API_URL"] ?? "http://localhost:3000"}/:path*` }],
  // Cabeceras de seguridad básicas (HTTPS lo fuerza Vercel).
  headers: async () => [{
    source: "/:path*",
    headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    ],
  }],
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
