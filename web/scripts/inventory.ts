import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { crawl, type Inventory } from "./inventory/crawl.ts";
import { renderReport, summarize } from "./inventory/report.ts";

export async function saveInventory(data: Inventory, directory: string) {
  const report = renderReport(data);
  const count = summarize(data).successful;
  if (count < 181) {
    throw new Error(`Expected at least 181 sitemap pages serving HTML, received ${count}.\n${report}`);
  }
  await mkdir(directory, { recursive: true });
  const files = [
    { name: "live.json", body: JSON.stringify(data, null, 2) + "\n" },
    { name: "report.md", body: report },
  ];
  // Preserve the earlier run if the public site changes between checks.
  const pending = [];
  for (const { name, body } of files) {
    const file = resolve(directory, name);
    try {
      if (await readFile(file, "utf8") !== body) throw new Error(`${name} differs from the previous run`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      pending.push({ file, body });
    }
  }
  for (const { file, body } of pending) await writeFile(file, body, { flag: "wx", mode: 0o600 });
  return report;
}

if (import.meta.main) {
  if (process.argv.length !== 3 || process.argv[2] !== "--live") {
    console.error("Run pnpm inventory --live to read the public sitemaps and pages.");
    process.exitCode = 2;
  } else {
    const inventory = await crawl();
    console.log(await saveInventory(inventory, "inventory"));
  }
}
