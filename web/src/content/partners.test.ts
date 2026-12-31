import { expect, it } from "vitest";
import { publicPartners } from "./partners";
import { referral } from "../lib/attribution";

const entry = {
  name: "Test fixture", description: "Sample listing", url: "https://example.invalid/",
  approved: true, logo: "/media/partners/sample.webp", logoApproved: true,
};

it("supports an empty directory and requires independent listing and logo approvals", () => {
  expect(publicPartners([])).toEqual([]);
  expect(publicPartners(null)).toEqual([]);
  for (const row of [{ ...entry, approved: false }, { ...entry, url: "javascript:void(0)" },
    { ...entry, url: "https://example.invalid/?private=value" }, { ...entry, name: " " }]) {
    expect(publicPartners([row])).toEqual([]);
  }
  for (const row of [{ ...entry, logoApproved: false }, { ...entry, logo: "/media/partners/../../sample.png" },
    { ...entry, logo: "https://example.invalid/logo.png" }]) {
    expect(publicPartners([row], () => true)[0]?.logo).toBeUndefined();
  }
  expect(publicPartners([entry], () => false)[0]?.logo).toBeUndefined();
  expect(publicPartners([entry, entry], () => true)).toEqual([
    { name: entry.name, description: entry.description, href: entry.url, logo: entry.logo },
  ]);
});

it("renders the approved GlassPro quote and qualifies reciprocal links without using a logo", () => {
  expect(publicPartners()).toEqual([{
    name: "GlassPro",
    description: "Window & gutter cleaning. A family-owned company serving the Denver area and southern suburbs. Request a quote for window or gutter cleaning online.",
    href: "https://glassprocleaning.com/", logo: undefined, quoteLink: true, reciprocal: true,
  }]);
  expect(publicPartners([{ ...entry, quoteLink: "true", reciprocal: "true" }], () => false)[0]).not.toHaveProperty("reciprocal");
});

it("keeps only a valid referral for 30 days without extending on ordinary visits", () => {
  const now = 1000;
  const expiry = now + 30 * 86_400_000;
  const initial = referral(null, "fixture-01", now);
  expect(initial).toEqual({ code: "fixture-01", expires: expiry });
  expect(referral(initial, undefined, expiry - 1)).toEqual(initial);
  expect(referral(initial, undefined, expiry)).toBeUndefined();
  expect(referral(initial, "new_sample", now + 5)).toEqual({ code: "new_sample", expires: expiry + 5 });
  expect(referral(initial, "unsafe/value", now)).toEqual(initial);
  expect(referral({ code: "fixture", expires: expiry + 86400 }, undefined, now)).toBeUndefined();
  expect(referral(null, "name@example.invalid", now)).toBeUndefined();
});
