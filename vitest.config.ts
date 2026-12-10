import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      // Next.js reads the "@/*" alias from tsconfig.json; Vitest doesn't,
      // so it is repeated here.
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
});
