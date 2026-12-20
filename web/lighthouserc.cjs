const paths = require("./scripts/performance/pages.json");
const base = "http://127.0.0.1:3101";
const budget = require("./scripts/performance/budget.json");

module.exports = {
  ci: {
    collect: {
      url: paths.map(path => base + path),
      startServerCommand: "pnpm start --port 3101",
      startServerReadyPattern: "Ready in",
      numberOfRuns: 3,
      settings: {
        onlyCategories: ["performance", "accessibility", "seo"],
        formFactor: "mobile",
        throttlingMethod: "simulate",
        chromeFlags: [
          "--disable-dev-shm-usage",
          "--disable-background-networking",
          // Only the isolated local runner lacks a working Chromium sandbox helper.
          ...(process.env.LIGHTHOUSE_LOCAL_CONTAINER === "1" ? ["--no-sandbox"] : []),
        ].join(" "),
      },
    },
    assert: {
      assertions: {
        "http-status-code": "error",
        "document-title": "error",
        "html-has-lang": "error",
        "color-contrast": "error",
        "viewport-insight": "error",
        "largest-contentful-paint": ["error", { maxNumericValue: budget.lcpMs, aggregationMethod: "median" }],
        "cumulative-layout-shift": ["error", { maxNumericValue: budget.cls, aggregationMethod: "median" }],
      },
    },
    upload: { target: "filesystem", outputDir: "./reports/lighthouse" },
  },
};
