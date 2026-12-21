import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { afterEach, expect, it, vi } from "vitest";
import { noticeReady, noticeSender } from "./notice";
import { mode } from "./runtime";

const url = "https://alerts.example.invalid/notice";
const key = randomBytes(32);
const encoded = key.toString("base64url");
const ref = randomUUID();

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("enables the server only with a separate signing key and a fixed HTTPS path", () => {
  const env = {
    LEAD_MODE: "enabled", LEAD_DATA_DIR: "/tmp/unused", LEAD_TRUST_PROXY: "enabled",
    LEAD_PUBLIC_ORIGIN: "https://example.invalid", CRM_SITE_TOKEN: "offline-only",
    CRM_BASE_URL: "https://crm.golden-handyman.com", LEAD_ALERT_URL: url,
  };
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  for (const invalid of [undefined, "", "short", "x".repeat(43), encoded + "=", encoded.slice(0, 42) + "z",
    "fixture" + encoded.slice(7), Buffer.alloc(32, 9).toString("base64url")]) {
    vi.stubEnv("LEAD_ALERT_SIGNING_KEY", invalid);
    expect(mode()).toBe("off");
  }
  vi.stubEnv("LEAD_ALERT_SIGNING_KEY", encoded);
  expect(mode()).toBe("ready");
  for (const name of ["CRM_SITE_TOKEN", "SITE_REFRESH_SECRET"]) {
    const before = process.env[name];
    vi.stubEnv(name, encoded);
    expect(mode()).toBe("off");
    vi.stubEnv(name, before);
  }
  for (const invalid of [undefined, "", "invalid", url.replace("https", "http"), url + "/old", url + "?token=old",
    url + "#fragment", url.replace("//", "//user:pass@"), url.replace("/notice", "/old/../notice")]) {
    vi.stubEnv("LEAD_ALERT_URL", invalid);
    expect(mode()).toBe("off");
    expect(noticeReady(invalid, encoded)).toBe(false);
  }
});

it("authenticates the exact body, reference, path and time and checks the matching receipt", async () => {
  vi.spyOn(Date, "now").mockReturnValue(2_000_000_001_999);
  const send = noticeSender(url, encoded, async (endpoint, options) => {
    const request = new Request(endpoint, options);
    expect(request.url).toBe(url);
    expect(request.credentials).toBe("omit");
    expect(request.redirect).toBe("error");
    expect(request.cache).toBe("no-store");
    const text = await request.text();
    expect(JSON.parse(text)).toEqual({ event: "lead_delivery_delayed", thresholdMinutes: 15 });
    const id = ref + "-delay";
    const expected = createHmac("sha256", key)
      .update("v1\nPOST\n/notice\n2000000001\n" + id + "\n").update(text).digest("hex");
    expect(Object.fromEntries(request.headers)).toEqual({
      "content-type": "application/json", "idempotency-key": id,
      "x-notice-timestamp": "2000000001", "x-notice-signature": expected,
    });
    expect(JSON.stringify([request.url, [...request.headers], text]).includes(encoded)).toBe(false);
    const receipt = createHmac("sha256", key).update("v1\naccepted\n" + expected).digest("hex");
    return new Response(null, { status: 204, headers: { "X-Notice-Receipt": receipt } });
  });
  await send(ref);
});

it("rejects a fallback page, unsigned, malformed, stale and wrongly acknowledged responses", async () => {
  let previous = "";
  const send = noticeSender(url, encoded, async (_endpoint, options) => {
    const signature = new Headers(options?.headers).get("x-notice-signature");
    const receipt = previous;
    previous = createHmac("sha256", key).update("v1\naccepted\n" + signature).digest("hex");
    return new Response(null, { status: 204, headers: { "X-Notice-Receipt": receipt } });
  });
  await expect(send(ref)).rejects.toThrow(/unavailable/);
  await expect(send(randomUUID())).rejects.toThrow(/unavailable/);
  for (const response of [new Response("OK"), new Response(null, { status: 204 }),
    new Response(null, { status: 204, headers: { "X-Notice-Receipt": "invalid" } }),
    new Response(null, { status: 503 }), new Response(null, { status: 429 })]) {
    await expect(noticeSender(url, encoded, async () => response)(ref)).rejects.toThrow(/unavailable/);
  }
});

it("refuses credentials in the URL and non-UUID references before transport", async () => {
  const transport = vi.fn();
  expect(() => noticeSender(url + "/old", encoded, transport)).toThrow(/configuration/);
  expect(() => noticeSender(url, "", transport)).toThrow(/configuration/);
  await expect(noticeSender(url, encoded, transport)("name@example.invalid")).rejects.toThrow(/reference/);
  expect(transport).not.toHaveBeenCalled();
});
