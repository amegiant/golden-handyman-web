const { ci } = require("../../lighthouserc.cjs");

// Keep the simulated mobile profile identical. Only collect reference data.
// The legacy page is not subject to the new site's release gates.
module.exports = {
  ci: {
    collect: {
      ...ci.collect,
      startServerCommand: "node scripts/performance/replay.ts",
      startServerReadyPattern: "Ready for local snapshot replay",
      url: ci.collect.url.map(url => url.replace(":3101/", ":3102/")),
    },
    upload: { target: "filesystem", outputDir: "./reports/legacy" },
  },
};
