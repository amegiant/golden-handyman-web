import { createHash, randomUUID } from "node:crypto";
import { chmodSync, existsSync, lstatSync, mkdirSync, realpathSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { InputError, type Lead, type Submission } from "./input.ts";

const minute = 60_000;
const hash = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");

function location(directory: string) {
  if (directory === ":memory:") return directory;
  if (!isAbsolute(directory)) throw new Error("A private absolute data directory is required");
  const webRoot = realpathSync(process.cwd());
  const file = resolve(directory, "leads.sqlite");
  if (file.startsWith(webRoot + "/") || directory === "/") throw new Error("Keep queue files outside the checkout");
  mkdirSync(directory, { mode: 0o700, recursive: true });
  if (realpathSync(directory) !== resolve(directory) || (lstatSync(directory).mode & 0o077) !== 0 ||
      (existsSync(file) && !lstatSync(file).isFile())) throw new Error("The queue directory must be private");
  return join(directory, "leads.sqlite");
}

export type Pending = Submission & { jobId?: string; lease: string; attempts: number };

export class Outbox {
  private readonly db: DatabaseSync;

  constructor(directory: string) {
    const file = location(directory);
    this.db = new DatabaseSync(file, { timeout: 5000 });
    if (file !== ":memory:") chmodSync(file, 0o600);
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS leads (
        ref TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, payload TEXT NOT NULL,
        created INTEGER NOT NULL, due INTEGER NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
        lease TEXT, leased_until INTEGER NOT NULL DEFAULT 0, job_id TEXT, delivered INTEGER,
        alert_due INTEGER NOT NULL, alerted INTEGER
      );
      CREATE INDEX IF NOT EXISTS delivery_queue ON leads(delivered, due);
      CREATE INDEX IF NOT EXISTS alert_queue ON leads(delivered, alerted, alert_due);
      CREATE TABLE IF NOT EXISTS photos (
        ref TEXT NOT NULL REFERENCES leads(ref), position INTEGER NOT NULL, image BLOB NOT NULL,
        PRIMARY KEY(ref, position)
      );
      CREATE TABLE IF NOT EXISTS booking_conflicts (ref TEXT PRIMARY KEY REFERENCES leads(ref));
      CREATE TABLE IF NOT EXISTS limits (bucket TEXT PRIMARY KEY, start INTEGER NOT NULL, count INTEGER NOT NULL);
    `);
  }

  allow(ip: string, now: number) {
    const row = this.db.prepare(`
      INSERT INTO limits(bucket,start,count) VALUES (?, ?, 1)
      ON CONFLICT(bucket) DO UPDATE SET
        start=CASE WHEN excluded.start-start >= 60000 THEN excluded.start ELSE start END,
        count=CASE WHEN excluded.start-start >= 60000 THEN 1 ELSE count+1 END
      RETURNING count
    `).get(hash(ip), now);
    return Number(row?.count) <= 6;
  }

  enqueue({ lead, photos }: Submission, now: number) {
    const ref = lead.externalRef;
    const fingerprint = hash(JSON.stringify([{ ...lead, receivedAt: undefined }, photos.map(hash)]));
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const result = this.db.prepare(`
        INSERT INTO leads(ref, fingerprint, payload, created, due, alert_due)
        VALUES(?, ?, ?, ?, ?, ?) ON CONFLICT(ref) DO NOTHING
      `).run(ref, fingerprint, JSON.stringify(lead), now, now, now + 15 * minute);
      if (result.changes) {
        const insert = this.db.prepare("INSERT INTO photos(ref, position, image) VALUES (?, ?, ?)");
        photos.forEach((image, i) => insert.run(ref, i, image));
      } else {
        const row = this.db.prepare("SELECT fingerprint FROM leads WHERE ref=?").get(ref);
        if (row?.fingerprint !== fingerprint) throw new InputError("This request was already saved with different details.", 409);
      }
      this.db.exec("COMMIT");
      return !!result.changes;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  status(ref: string) {
    const row = this.db.prepare("SELECT delivered, alerted, attempts FROM leads WHERE ref=?").get(ref);
    return row && { delivered: row.delivered !== null, alerted: row.alerted !== null, attempts: Number(row.attempts) };
  }

  // Preserve a rejected submission for idempotent replies. It must never be
  // retried as an active lead after a customer is asked to choose again.
  rejectWindow(ref: string, lease: string) {
    this.db.prepare(`
      INSERT OR IGNORE INTO booking_conflicts(ref)
      SELECT ref FROM leads WHERE ref=? AND lease=? AND job_id IS NULL
    `).run(ref, lease);
  }

  rejected(ref: string) {
    return !!this.db.prepare("SELECT ref FROM booking_conflicts WHERE ref=?").get(ref);
  }

  due(now: number, alerts = false) {
    const where = alerts ? "alerted IS NULL AND alert_due <= ?" : "due <= ? AND leased_until <= ?";
    const rows = this.db.prepare(`SELECT ref FROM leads WHERE delivered IS NULL AND ref NOT IN (SELECT ref FROM booking_conflicts) AND ${where} ORDER BY created LIMIT 20`)
      .all(...(alerts ? [now] : [now, now]));
    return rows.map(row => String(row.ref));
  }

  claim(ref: string, now: number): Pending | undefined {
    // One atomic conditional update coordinates API instances and workers.
    // A crash releases the lease automatically on expiry.
    const lease = randomUUID();
    const item = this.db.prepare(`
      UPDATE leads SET lease=?, leased_until=?, attempts=attempts+1
      WHERE ref=? AND ref NOT IN (SELECT ref FROM booking_conflicts) AND delivered IS NULL AND due<=? AND leased_until<=?
      RETURNING payload, job_id, attempts
    `).get(lease, now + minute, ref, now, now);
    if (!item) return;
    const photos = this.db.prepare("SELECT image FROM photos WHERE ref=? ORDER BY position")
      .all(ref).map(row => row.image as Uint8Array);
    return {
      lead: JSON.parse(String(item.payload)) as Lead, photos,
      jobId: item.job_id ? String(item.job_id) : undefined,
      lease, attempts: Number(item.attempts),
    };
  }

  acknowledge(ref: string, lease: string, id: string) {
    return !!this.db.prepare("UPDATE leads SET job_id=? WHERE ref=? AND lease=?").run(id, ref, lease).changes;
  }

  finish(item: Pending, now: number, delivered: boolean) {
    const next = now + Math.min(15 * minute, 15_000 * 2 ** Math.min(item.attempts - 1, 6));
    this.db.prepare(`
      UPDATE leads SET due=?, lease=NULL, leased_until=0, delivered=?
      WHERE ref=? AND lease=?
    `).run(next, delivered ? now : null, item.lead.externalRef, item.lease);
  }

  claimAlert(ref: string, now: number) {
    return !!this.db.prepare(`
      UPDATE leads SET alert_due=? WHERE ref=? AND ref NOT IN (SELECT ref FROM booking_conflicts) AND delivered IS NULL AND alerted IS NULL AND alert_due<=?
    `).run(now + minute, ref, now).changes;
  }

  markAlerted(ref: string, now: number) {
    this.db.prepare("UPDATE leads SET alerted=? WHERE ref=?").run(now, ref);
  }

  close() { this.db.close(); }
}
