import { createHmac, timingSafeEqual } from "node:crypto";

const body = JSON.stringify({ event: "lead_delivery_delayed", thresholdMinutes: 15 });
const uuid = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;

export function noticeReady(url: string | undefined, key: string | undefined) {
  // Keep access logs free of credentials. Reject query strings, userinfo,
  // extra path segments and normalized aliases of the receiver path.
  const parsed = url && URL.parse(url);
  if (!parsed || parsed.protocol !== "https:" || url !== parsed.origin + "/notice") return false;
  if (!key || !/^[A-Za-z0-9_-]{43}$/.test(key) || new Set(key).size < 12 ||
      /^(?:example|change[-_]?me|fixture|placeholder|synthetic|demo[-_])/i.test(key)) return false;
  const bytes = Buffer.from(key, "base64url");
  return bytes.length === 32 && bytes.toString("base64url") === key && new Set(bytes).size >= 12;
}

export function noticeSender(url: string, key: string, transport: typeof fetch) {
  if (!noticeReady(url, key)) throw new Error("Invalid notice configuration");
  const secret = Buffer.from(key, "base64url");
  return async (ref: string) => {
    if (!uuid.test(ref)) throw new Error("Invalid notice reference");
    const id = ref + "-delay";
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = createHmac("sha256", secret)
      .update(["v1", "POST", "/notice", timestamp, id, body].join("\n")).digest("hex");
    const response = await transport(url, {
      method: "POST", body, cache: "no-store", redirect: "error", credentials: "omit",
      headers: new Headers({
        "Content-Type": "application/json", "Idempotency-Key": id,
        "X-Notice-Timestamp": timestamp, "X-Notice-Signature": signature,
      }),
      signal: AbortSignal.timeout(6500),
    });
    await response.body?.cancel();
    // A proxy fallback page or unsigned 204 must leave the alert retryable.
    const receipt = response.headers.get("x-notice-receipt") ?? "";
    const expected = createHmac("sha256", secret).update("v1\naccepted\n" + signature).digest();
    if (response.status !== 204 || !/^[0-9a-f]{64}$/.test(receipt) ||
        !timingSafeEqual(expected, Buffer.from(receipt, "hex"))) throw new Error("Alert unavailable");
  };
}
