import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

// Each project makes four real loopback POSTs. Separate in-memory demo
// queues let both viewports exercise the same six-per-minute limit.
const demo = (port: number) => ({
  command: "pnpm start --port " + port,
  env: { LEAD_MODE: "demo", CRM_PUBLIC_READS: "off", LISTEN_HOST: "127.0.0.1" },
  url: "http://127.0.0.1:" + port,
  reuseExistingServer: false,
  timeout: 60_000,
});
const mobile = demo(3100);
const desktop = demo(3106);
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
  || (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  workers: 2,
  reporter: "list",
  use: {
    browserName: "chromium",
    launchOptions: { executablePath },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  },
  projects: [
    { name: "390", use: { baseURL: mobile.url, viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: "1440", use: { baseURL: desktop.url, viewport: { width: 1440, height: 900 } } },
  ],
  webServer: [mobile, desktop],
});
