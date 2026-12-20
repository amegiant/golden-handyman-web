import { paths } from "@/content/pages";
import { withStore } from "../admin/storage";

const current = `FROM reshoots WHERE id IN (SELECT MAX(id) FROM reshoots GROUP BY path) AND needed=1`;

export function reshootList() {
  return withStore(false, db => {
    if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='reshoots'").get()) return [];
    return db.prepare("SELECT path,id " + current + " ORDER BY id DESC").all()
      .map(item => ({ path: String(item.path), version: Number(item.id) })).filter(item => paths.includes(item.path));
  }) ?? [];
}

export function updateReshoot(form: FormData) {
  const path = form.get("path");
  const action = form.get("action");
  const version = Number(form.get("version"));
  if (typeof path !== "string" || !paths.includes(path) || form.getAll("path").length !== 1 ||
      (action !== "flag" && (action !== "resolve" || !Number.isSafeInteger(version) || version <= 0))) return false;
  return !!withStore(true, db => {
    db.exec(`CREATE TABLE IF NOT EXISTS reshoots (
      id INTEGER PRIMARY KEY, path TEXT NOT NULL, needed INTEGER NOT NULL, changed_at INTEGER NOT NULL
    )`);
    if (action === "flag") {
      return db.prepare(`INSERT INTO reshoots(path,needed,changed_at)
        SELECT ?,1,? WHERE NOT EXISTS (SELECT 1 ${current} AND path=?)`).run(path, Date.now(), path).changes;
    }
    return db.prepare(`INSERT INTO reshoots(path,needed,changed_at)
      SELECT path,0,? ${current} AND path=? AND id=?`).run(Date.now(), path, version).changes;
  });
}
