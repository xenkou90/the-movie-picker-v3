import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  prettier,
  {
    files: ["src/core/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "react",
                "react/*",
                "react-dom",
                "react-dom/*",
                "next",
                "next/*",
              ],
              message:
                "src/core is plain TypeScript: no React or Next.js, so it can run in the browser, on the server and in a future phone app.",
            },
            {
              group: ["node:*", "fs", "path"],
              message:
                "src/core must not use Node.js built-ins: it also runs in the browser.",
            },
            {
              group: ["@/app/*", "@/components/*", "@/server/*"],
              message:
                "src/core must not depend on app code. Dependencies point inward: app code imports core, never the other way.",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
