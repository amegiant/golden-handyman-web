import budget from "./budget.json" with { type: "json" };
import { rolldown } from "rolldown";
import sharp from "sharp";
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { resolve } from "node:path";
import { projectOriginals } from "../../src/content/portfolio.ts";
import { gridCrop } from "./thumbnail.ts";

async function publishImage(output: Buffer) {
  const name = "/enhance/image-" + createHash("sha256").update(output).digest("hex").slice(0, 20) + ".webp";
  await writeFile("public" + name, output);
  return name;
}

const bundle = await rolldown({
  input: "src/browser/public.tsx",
  onLog(level, log, handler) {
    // These modules are intentionally bundled for the browser, not RSC.
    if (log.code === "MODULE_LEVEL_DIRECTIVE" && log.message.includes("use client")) return;
    handler(level, log);
  },
  platform: "browser",
  transform: { jsx: "react-jsx", define: { "process.env.NODE_ENV": JSON.stringify("production") } },
  resolve: {
    alias: {
      "next/navigation": resolve("src/browser/navigation.ts"),
      "react-dom/client": "preact/compat/client",
      "react-dom": "preact/compat",
      "react/jsx-runtime": "preact/jsx-runtime",
      "react": "preact/compat",
      "@": resolve("src"),
    },
  },
});
try {
  const { output } = await bundle.write({
    dir: "public/enhance",
    format: "es",
    minify: true,
    entryFileNames: "public-[hash].js",
    chunkFileNames: "module-[hash].js",
  });
  const entry = output.find(item => item.type === "chunk" && item.isEntry);
  if (!entry) throw new Error("Missing browser entry");
  const bytes = output.reduce((sum, item) => sum + (item.type === "chunk" ? gzipSync(item.code).length : 0), 0);
  console.log("Local public scripts including optional chunks, gzip bytes", bytes);
  if (bytes > budget.scriptGzipBytes) throw new Error("Public script budget exceeded");
  await mkdir(".enhance", { recursive: true });
  const mobile: Record<string, string> = {};
  for (const file of await readdir("public/media")) {
    const source = "public/media/" + file;
    if (!file.endsWith(".webp") || (await stat(source)).size < 40_000) continue;
    const data = await readFile(source);
    const image = sharp(data);
    if ((await image.metadata()).width <= 512) continue;
    const output = await image.resize({ width: 512 }).webp({ quality: 78 }).toBuffer();
    if (output.length >= data.length) continue;
    mobile["/media/" + file] = await publishImage(output);
  }
  const grid: Record<string, string> = {};
  for (const { src, position } of projectOriginals) {
    if (!/^\/media\/[\w.-]+\.webp$/.test(src)) throw new Error("Expected a public portfolio image");
    const image = sharp("public" + src);
    const { width, height } = await image.metadata();
    const crop = gridCrop(width, height, position);
    const sources = [];
    for (const size of [384, 512, 640]) {
      if (size > crop.width) continue;
      const output = await image.clone().extract(crop).resize(size).webp({ quality: size === 640 ? 77 : 82 }).toBuffer();
      sources.push(await publishImage(output) + " " + size + "w");
    }
    if (sources.length) grid[src] = sources.join(", ");
  }
  await writeFile(".enhance/assets.json", JSON.stringify({ entry: "/enhance/" + entry.fileName, mobile, grid }));
} finally {
  await bundle.close();
}
