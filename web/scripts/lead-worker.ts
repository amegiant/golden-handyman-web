import { setTimeout as pause } from "node:timers/promises";
import { processDue } from "../src/server/leads/delivery.ts";
import { runtimeFor } from "../src/server/leads/runtime.ts";

async function run() {
  const runtime = runtimeFor();
  if (!runtime || runtime.demo) throw new Error();
  const watch = process.argv.includes("--watch");
  const controller = new AbortController();
  const stop = () => controller.abort();
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  try {
    do {
      await processDue(runtime.queue, runtime.delivery);
      if (!watch || controller.signal.aborted) break;
      await pause(15_000, undefined, { signal: controller.signal }).catch(() => {});
    } while (!controller.signal.aborted);
  } finally {
    runtime.queue.close();
  }
}

if (import.meta.main) {
  try {
    await run();
  } catch {
    console.error("Delivery worker unavailable. Check private configuration and queue storage.");
    process.exitCode = 1;
  }
}
