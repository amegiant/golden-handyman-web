import { readFileSync } from "node:fs";

const expected = readFileSync(".next/site-environment", "utf8");
const production = expected === "production";
const mode = process.argv[2];
if ((!production && expected !== "staging") || expected !== process.env.SITE_ENV) {
  throw new Error("Build and runtime site environments must match");
}
if (!production && [process.env.LEAD_MODE, process.env.CRM_PUBLIC_READS, process.env.ANALYTICS_MODE,
  process.env.SITE_ADMIN_MODE, process.env.SITE_PHOTOS].includes("enabled")) {
  throw new Error("External integrations are disabled in the staging container");
}

if (mode === "web") {
  await import("./start.ts");
} else if (mode === "health") {
  const port = Number(process.env.PORT || 3000);
  const response = await fetch("http://127.0.0.1:" + port + "/", {
    redirect: "error", signal: AbortSignal.timeout(6_000),
  });
  if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("text/html") ||
      response.headers.get("x-robots-tag") !== (production ? null : "noindex") ||
      !(await response.text()).includes('id="main"')) process.exitCode = 1;
} else {
  throw new Error("Unknown container command");
}
