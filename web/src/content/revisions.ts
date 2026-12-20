import { createHash } from "node:crypto";
import type { Question } from "./types";
import { mentionsTimeRate } from "../lib/price-policy.ts";

export type Copy = {
  title: string;
  description: string;
  h1: string | null;
  faq: Question[];
};
export type Revision = Copy & { path: string; modified?: string };
type Changes = Partial<Omit<Copy, "faq">> & { faq?: (Question & { position: number })[] };
export type Proposal = { path: string; base: string; changes: Changes };
export type Publication = Proposal & { modified: string };

export class EditorialError extends Error {}

function requireThat(condition: unknown, message = "Invalid review file."): asserts condition {
  if (!condition) throw new EditorialError(message);
}

function object(value: unknown, keys: string[]): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.keys(value).every(key => keys.includes(key));
}

function field(value: unknown, name: string, max: number) {
  requireThat(typeof value === "string" && value.trim() && value.length <= max,
    name + " needs 1 to " + max + " characters.");
  requireThat(!mentionsTimeRate(value), "Use an approved project price.");
  requireThat(!/[<>{}\p{Cc}\p{Cf}]/u.test(value.replace(/[\n\r\t]/g, "")) &&
    !/(?:https?:\/\/|www\.|javascript:|data:|[\w.+-]+@[\w.-]+\.[a-z]{2,}|\d[\s().-]*(?:\d[\s().-]*){9})/i.test(value),
  "Use plain text without links, phone numbers, email or markup.");
  return value.replace(/\s+/gu, " ").trim();
}

// The private revision id never participates in public copy or sitemap time.
// Check all editable source fields to detect stale exports after a PR.
export function fingerprint({ path, title, description, h1, faq, modified }: Revision) {
  return createHash("sha256").update(JSON.stringify([
    path, modified, title, description, h1, faq.map(q => [q.question, q.answer]),
  ])).digest("hex");
}

export function edits(previous: Revision, next: Copy): Proposal {
  const changes: Changes = {};
  for (const key of ["title", "description", "h1"] as const) {
    if (next[key] === previous[key]) continue;
    const clean = field(next[key], key, key === "description" ? 400 : 200);
    if (clean !== previous[key]) changes[key] = clean;
  }
  requireThat(next.faq.length >= previous.faq.length && next.faq.length <= 64, "Keep existing FAQ entries in order.");
  const faq = next.faq.flatMap((pair, position) => {
    const old = previous.faq[position];
    if (old && old.question === pair.question && old.answer === pair.answer) return [];
    const question = old?.question === pair.question ? old.question : field(pair.question, "Question", 300);
    const answer = old?.answer === pair.answer ? old.answer : field(pair.answer, "Answer", 4000);
    requireThat(question.endsWith("?"), "Each question must end with a question mark.");
    if (old?.question === question && old.answer === answer) return [];
    requireThat(!next.faq.some((entry, i) => i !== position && entry.question.trim().toLowerCase() === question.toLowerCase()),
      "Each edited question must be distinct.");
    return [{ position, question, answer }];
  });
  if (faq.length) changes.faq = faq;
  requireThat(Object.keys(changes).length, "No text changed.");
  return { path: previous.path, base: fingerprint(previous), changes };
}

export function applyReview(previous: Revision, raw: unknown): Revision {
  requireThat(object(raw, ["path", "base", "changes"]) && raw.path === previous.path &&
    raw.base === fingerprint(previous), "This page has changed. Review the current version.");
  const patch = raw.changes;
  requireThat(object(patch, ["title", "description", "h1", "faq"]));
  const next = { ...previous, faq: previous.faq.slice() };
  for (const key of ["title", "description", "h1"] as const) {
    if (Object.hasOwn(patch, key)) {
      const value = patch[key];
      requireThat(typeof value === "string");
      next[key] = value;
    }
  }
  if (Object.hasOwn(patch, "faq")) {
    requireThat(Array.isArray(patch.faq) && patch.faq.length <= 64);
    let last = -1;
    for (const item of patch.faq) {
      requireThat(object(item, ["position", "question", "answer"]));
      const { position, question, answer } = item;
      requireThat(typeof position === "number" && Number.isInteger(position) && position > last &&
        position <= next.faq.length && typeof question === "string" && typeof answer === "string");
      next.faq[position] = { question, answer };
      last = position;
    }
  }
  // Only normalized values can enter the page. A review file cannot supply its own timestamp.
  const validated = edits(previous, next);
  const { faq, ...scalars } = validated.changes;
  const pairs = previous.faq.slice();
  for (const { position, question, answer } of faq ?? []) pairs[position] = { question, answer };
  return { ...previous, ...scalars, faq: pairs };
}

export function utcStamp(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

export function publish(previous: Revision, input: unknown, now: Date): Publication {
  const next = applyReview(previous, input);
  const modified = now.toISOString();
  requireThat(!previous.modified || previous.modified < modified, "Check the publication clock.");
  return { ...edits(previous, next), modified };
}

export function replay(original: Revision, records: Publication[]): Revision {
  let current = original;
  for (const record of records) {
    if (record.path !== original.path) continue;
    const { modified, ...proposal } = record;
    requireThat(utcStamp(modified) && (!current.modified || current.modified < modified));
    current = { ...applyReview(current, proposal), modified };
  }
  return current;
}
