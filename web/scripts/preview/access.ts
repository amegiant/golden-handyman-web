import { randomBytes, timingSafeEqual } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import { isAbsolute, resolve, sep } from "node:path";
import { returnPath } from "./html.ts";

export function readPassword(path: string | undefined) {
  if (!path || !isAbsolute(path) || realpathSync(path) !== path || path.startsWith(resolve("..") + sep)) {
    throw new Error("Use an absolute PREVIEW_PASSWORD_FILE outside the repository");
  }
  const stat = lstatSync(path);
  if (!stat.isFile() || (stat.mode & 0o077) || stat.size > 130 || stat.uid !== process.getuid?.()) {
    throw new Error("Use a private, owner-only password file");
  }
  const password = readFileSync(path, "utf8").trim();
  if (!/^[\x21-\x7e]{16,128}$/.test(password)) throw new Error("Use a random 16–128 character preview password");
  return Buffer.from(password);
}

const lifetime = 12 * 60 * 60;

export function access(password: Buffer, secure: boolean) {
  const name = secure ? "__Host-review" : "local-review";
  const sessions = new Map<string, number>();
  let windowStart = 0;
  let attempts = 0;
  function authorized(cookie = "") {
    const match = cookie.split(";").map(part => part.trim()).find(part => part.startsWith(name + "="));
    const id = match?.slice(name.length + 1);
    return !!id && (sessions.get(id) ?? 0) > Date.now();
  }

  async function login(req: IncomingMessage) {
    if (Date.now() - windowStart >= 60_000) {
      windowStart = Date.now();
      attempts = 0;
    }
    if (++attempts > 10) return { status: 429 } as const;
    if (Number(req.headers["content-length"]) > 1024 ||
        req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded") {
      return { status: 403 } as const;
    }
    let body = "";
    for await (const chunk of req.iterator({ destroyOnReturn: false })) {
      body += chunk.toString("utf8");
      if (body.length > 1024) return { status: 403 } as const;
    }
    const fields = new URLSearchParams(body);
    const supplied = Buffer.from(fields.get("password") ?? "");
    const next = returnPath(fields.get("next") ?? "/");
    if (supplied.length !== password.length || !timingSafeEqual(supplied, password)) {
      return { status: 403, next } as const;
    }
    const id = randomBytes(32).toString("base64url");
    if (sessions.size >= 16) sessions.delete(sessions.keys().next().value!);
    sessions.set(id, Date.now() + lifetime * 1000);
    const cookie = name + "=" + id + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + lifetime + (secure ? "; Secure" : "");
    return { status: 303, cookie, next } as const;
  }
  return { authorized, login };
}
