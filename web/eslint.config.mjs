import { defineConfig, globalIgnores } from "eslint/config";
import next from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

export default defineConfig([
  ...next,
  ...typescript,
  // LHCI loads these two configuration files through CommonJS.
  {
    files: ["lighthouserc.cjs", "scripts/performance/replay.cjs", "scripts/performance/counters.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  globalIgnores([
    ".next/**", "public/enhance/**", ".enhance/**", "next-env.d.ts", "dist/**", "coverage/**", "inventory/**",
    "reports/**", ".lighthouseci/**", "test-results/**", "playwright-report/**",
  ]),
]);
