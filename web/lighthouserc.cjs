const base = "http://127.0.0.1:3101";

module.exports = {
  ci: {
    collect: {
      url: [base + "/", base + "/services/plumbing-fixtures/garbage-disposal-installation/"],
      startServerCommand: "pnpm start --port 3101",
      startServerReadyPattern: "Ready in",
      numberOfRuns: 1,
      settings: {
        onlyCategories: ["performance", "accessibility", "seo"],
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
      },
    },
    upload: { target: "filesystem", outputDir: "./reports/lighthouse" },
  },
};
