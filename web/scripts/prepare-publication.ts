import { lstatSync, realpathSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { isAbsolute, resolve } from "node:path";
import { features } from "../src/config/features.ts";
import { editorialPaths, publications } from "../src/content/publications.ts";
import { checkReview } from "../src/content/editor-source.ts";
import { EditorialError, type Proposal } from "../src/content/revisions.ts";

// Prepares a change in the current checkout only. Review, PR, merge and
// deployment are separate human-controlled steps.
export function prepareRecord(input: Proposal, now: Date) {
  if (!input || !editorialPaths.includes(input.path)) throw new EditorialError("Unknown page.");
  return checkReview(input.path, input, now);
}

function prepare() {
  if (!features.editor) throw new EditorialError("Disabled until a separate post-launch decision.");
  const [mode, path, extra] = process.argv.slice(2);
  if (mode !== "--reviewed" || !path || extra || !isAbsolute(path) ||
      !lstatSync(path).isFile() || lstatSync(path).size > 512 * 1024 ||
      realpathSync(path).startsWith(realpathSync(process.cwd()) + "/")) {
    throw new EditorialError("Supply --reviewed followed by the absolute path of a private review file.");
  }
  const next = prepareRecord(JSON.parse(readFileSync(path, "utf8")), new Date());
  const file = resolve("content/publications.json");
  if (!lstatSync(file).isFile()) throw new EditorialError("Check the publication ledger.");
  const staging = file + ".pending";
  writeFileSync(staging, JSON.stringify([...publications, next], null, 2) + "\n", { mode: 0o600, flag: "wx" });
  if (JSON.stringify(JSON.parse(readFileSync(file, "utf8"))) !== JSON.stringify(publications)) {
    throw new EditorialError("The ledger changed. Review the pending file.");
  }
  renameSync(staging, file);
  console.log("Prepared the local publication record for PR review. No network action taken.");
}

if (import.meta.main) {
  try {
    prepare();
  } catch (error) {
    console.error(error instanceof EditorialError ? error.message : "Cannot prepare the reviewed publication.");
    process.exitCode = 1;
  }
}
