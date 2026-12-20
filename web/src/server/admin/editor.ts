import { features } from "@/config/features";
import { checkReview, editorSource } from "@/content/editor-source";
import { editorialPaths } from "@/content/publications";
import { applyReview, edits, EditorialError, fingerprint, type Proposal } from "@/content/revisions";
import { localAdmin } from "./access";
import { withStore } from "./storage";

// A runtime setting cannot turn on production editing or publication.
// The isolated development harness can exercise private draft storage.
export function editingAvailable() {
  return features.editor || (localAdmin() && process.env.SITE_EDITOR_MODE === "fixture");
}

type Draft = { version: number; saved: string; proposal: Proposal };

export function latestDraft(path: string): Draft | undefined {
  if (!editingAvailable() || !editorialPaths.includes(path)) return;
  return withStore(false, db => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='editor_drafts'").get()) return;
    const row = db.prepare("SELECT * FROM editor_drafts WHERE path=? ORDER BY id DESC LIMIT 1").get(path);
    if (!row || typeof row.proposal !== "string") return;
    return { version: Number(row.id), saved: String(row.saved), proposal: JSON.parse(row.proposal) };
  });
}

export function reviewFile(path: string, version: string) {
  const draft = latestDraft(path);
  if (!draft || String(draft.version) !== version) return;
  const source = editorSource(path);
  // Export only the changed public fields, never a database record, browser
  // metadata, an author, a save time or a proposed publication date.
  return edits(source, applyReview(source, draft.proposal));
}

export function saveDraft(form: FormData, now = new Date()) {
  if (!editingAvailable()) throw new EditorialError("Editor unavailable.");
  const read = (key: string) => {
    const value = form.get(key);
    if (form.getAll(key).length !== 1 || typeof value !== "string") throw new EditorialError("Invalid fields.");
    return value;
  };
  const path = read("path");
  if (!editorialPaths.includes(path)) throw new EditorialError("Choose a public page.");
  const current = editorSource(path);
  if (read("base") !== fingerprint(current)) throw new EditorialError("The page changed. Reopen the current version.");
  const version = read("version");
  if (!/^(0|[1-9]\d*)$/.test(version) || !Number.isSafeInteger(Number(version))) throw new EditorialError("Invalid draft.");
  const prompts = form.getAll("question");
  const answers = form.getAll("answer");
  if (prompts.length !== answers.length || prompts.length > 64 ||
      Array.from(form.keys()).some(key => !["base", "version", "path", "title", "description", "h1", "question", "answer"].includes(key)))
    throw new EditorialError("Invalid draft fields.");
  const faq = prompts.flatMap((question, i) => {
    const answer = answers[i];
    if (typeof question !== "string" || typeof answer !== "string") throw new EditorialError("Check each FAQ entry.");
    if (!question.trim() && !answer.trim() && i >= current.faq.length) return [];
    return [{ question, answer }];
  });
  const h1 = read("h1");
  const proposal = edits(current, {
    title: read("title"), description: read("description"),
    h1: current.h1 === null && !h1.trim() ? null : h1, faq,
  });
  checkReview(path, proposal, now);
  const saved = withStore(true, db => {
    db.exec(`CREATE TABLE IF NOT EXISTS editor_drafts (
      id INTEGER PRIMARY KEY, path TEXT NOT NULL, saved TEXT NOT NULL, proposal TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS by_page ON editor_drafts(path,id)`);
    // Compare and append in one SQLite statement. Two tabs cannot overwrite
    // one another. Published data never comes from this private database.
    return db.prepare(`INSERT INTO editor_drafts(path,saved,proposal)
      SELECT ?,?,? WHERE COALESCE((SELECT MAX(id) FROM editor_drafts WHERE path=?),0)=?`)
      .run(path, now.toISOString(), JSON.stringify(proposal), path, Number(version)).changes;
  });
  if (!saved) throw new EditorialError("A newer draft exists. Reload before saving.");
  return path;
}
