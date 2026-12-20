import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const baseURL = "http://127.0.0.1:3100";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  workers: 2,
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    launchOptions: { executablePath },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  },
  projects: [
    { name: "390", use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "1440", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: "pnpm start --port 3100",
    env: { LEAD_MODE: "demo", CRM_PUBLIC_READS: "off" },
    url: baseURL,
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
