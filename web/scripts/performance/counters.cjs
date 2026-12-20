const { ci } = require("../../lighthouserc.cjs");

module.exports = {
  ci: {
    ...ci,
    collect: {
      ...ci.collect,
      startServerCommand: "node scripts/performance/counters.ts",
      startServerReadyPattern: "Ready for local counters",
      url: ci.collect.url.map(url => url.replace(":3101/", ":3104/")),
    },
    upload: { target: "filesystem", outputDir: "./reports/lighthouse-counters" },
  },
};
