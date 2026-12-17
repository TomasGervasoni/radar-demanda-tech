import { defineConfig } from "vitest/config";

// La API compila a dist/ con `npm run build`. Los tests compilados quedan viejos y
// fallan con firmas anteriores: se corre siempre contra el TypeScript de src/.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    exclude: ["**/node_modules/**", "dist/**"],
  },
});
