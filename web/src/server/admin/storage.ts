import { chmodSync, existsSync, lstatSync, realpathSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

export function privateDirectory(path: string | undefined) {
  if (!path || !isAbsolute(path) || !existsSync(path)) return;
  const root = resolve(path);
  const app = realpathSync(process.cwd());
  const checkout = existsSync(resolve(app, "../.git")) ? resolve(app, "..") : app;
  const info = lstatSync(root);
  if (root === "/" || root === checkout || root.startsWith(checkout + "/") ||
      !info.isDirectory() || (info.mode & 0o077) || realpathSync(root) !== root) return;
  return root;
}

export function withStore<T>(write: boolean, action: (db: DatabaseSync) => T) {
  const root = privateDirectory(process.env.SITE_DATA_DIR);
  if (!root || root === privateDirectory(process.env.LEAD_DATA_DIR)) throw new Error("Private website storage required");
  const file = join(root, "site.sqlite");
  const stat = lstatSync(file, { throwIfNoEntry: false });
  if (stat) {
    if (!stat.isFile() || stat.nlink !== 1 || (stat.mode & 0o077)) throw new Error("Invalid website storage");
  } else if (!write) return;
  const db = new DatabaseSync(file, { timeout: 2500, readOnly: !write });
  try {
    if (write) {
      chmodSync(file, 0o600);
      db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL");
    }
    return action(db);
  } finally {
    db.close();
  }
}

// A separate, read-only connection only returns aggregates. No payload,
// image, phone number, path, reference or customer record crosses the page.
export function deliveryOverview() {
  try {
    const directory = privateDirectory(process.env.LEAD_DATA_DIR);
    if (process.env.LEAD_MODE !== "enabled" || !directory) return;
    const file = join(directory, "leads.sqlite");
    if (!lstatSync(file).isFile()) return;
    const db = new DatabaseSync(file, { readOnly: true, timeout: 1000 });
    try {
      const row = db.prepare("SELECT COUNT(*) AS total, COUNT(delivered) AS sent, MIN(CASE WHEN delivered IS NULL THEN created END) AS oldest, MAX(delivered) AS latest FROM leads WHERE ref NOT IN (SELECT ref FROM booking_conflicts)").get()!;
      return {
        sent: Number(row.sent), pending: Number(row.total) - Number(row.sent),
        minutes: row.oldest === null ? 0 : Math.max(0, Math.floor((Date.now() - Number(row.oldest)) / 60000)),
        latest: row.latest === null ? undefined : new Date(Number(row.latest)).toISOString(),
      };
    } finally {
      db.close();
    }
  } catch {
    return;
  }
}
