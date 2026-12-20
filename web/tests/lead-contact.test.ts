import { afterEach, expect, it, vi } from "vitest";
import { leadPhone, validLeadEmail } from "../src/lib/lead-contact.ts";
import { choose, listen, submitted } from "../src/lib/measurement.ts";

it.each(["sample@example.invalid", "Test+refer@sample.example.invalid", "first.last@example.invalid"])(
  "accepts a single complete mailbox %s", value => expect(validLeadEmail(value)).toBe(true),
);
it.each(["", "test@x", "test@x.b", "a,b@x.net", "sample@bad-.invalid", "a..b@example.invalid",
  "a@a.invalid\nb@b.invalid", "abc@@example.invalid", "x".repeat(250) + "@example.invalid"])(
  "rejects malformed or multiple email addresses %#", value => expect(validLeadEmail(value)).toBe(false),
);
it("recognizes US reply numbers and rejects invalid or empty phone fields", () => {
  expect(leadPhone("(303) 555-0101")).toBe("+13035550101");
  expect(leadPhone("+1 303 555 0101")).toBe("+13035550101");
  for (const value of ["", "+44 20 0000 0000", "303-555", "303-555-0101 ext 1"]) {
    expect(leadPhone(value)).toBeUndefined();
  }
});

afterEach(() => { listen(); choose("declined"); vi.unstubAllGlobals(); });
it.each(["Email", "Call", "SMS"])("uses only the %s reply field for a separately consented match", async reply => {
  const sink = vi.fn();
  const form = new FormData();
  form.set("email", "sample@example.invalid");
  form.set("phone", "303-555-0101");
  form.set("reply", reply);
  const event = { name: "partner_apply" } as const;
  vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => {} });
  listen(sink, true);
  choose("declined");
  await submitted(event, form);
  expect(sink).not.toHaveBeenCalled();
  choose("allowed");
  await submitted(event, form);
  expect(sink).toHaveBeenLastCalledWith(event, undefined);
  choose("enhanced");
  await submitted(event, form);
  expect(sink).toHaveBeenLastCalledWith(event, {
    [reply === "Email" ? "sha256_email_address" : "sha256_phone_number"]: expect.stringMatching(/^[0-9a-f]{64}$/),
  });
  expect(JSON.stringify(sink.mock.calls)).not.toMatch(/sample@example|303-555|1303555/);
});
