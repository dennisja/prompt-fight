import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    exclude: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.agents/**",
      "**/.claude/**",
      "**/._plans/**",
    ],
    setupFiles: ["./vitest.setup.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: [
        "node_modules/",
        ".next/",
        ".agents/",
        ".claude/",
        "._plans/",
        "vitest.setup.ts",
        "**/*.config.{js,ts,mjs,cjs}",
        "**/types/**",
        "**/__tests__/**",
        "next.config.*",
        "tailwind.config.*",
        "postcss.config.*",
        "eslint.config.*",
        "tsconfig.json",
        "package.json",
        "pnpm-lock.yaml",
      ],
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(rootDir, "./src"),
    },
  },
});
