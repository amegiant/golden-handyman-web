import { afterEach, expect, test, vi } from "vitest";
import { firstReceipt, forgetReceipts, searchOrigin } from "./google-analytics";

afterEach(() => {
  forgetReceipts();
  vi.unstubAllGlobals();
});

test("passes only the search origin without URL or visitor parameters", () => {
  expect(searchOrigin("https://www.google.com/search?q=drop#fragment")).toBe("https://www.google.com/");
  expect(searchOrigin("https://www.bing.com/search?id=123")).toBe("https://www.bing.com/");
  for (const url of ["", "file:///a", "https://private.example/", "https://www.google.com.example/",
    "https://visitor@www.google.com/", "https://www.google.com:1234/", "malformed"]) {
    expect(searchOrigin(url)).toBe("");
  }
});

test("receipts are deduplicated within a tab, bounded and cleared when consent is withdrawn", () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key),
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  expect(firstReceipt()).toBe(false);
  expect(firstReceipt("not-a-receipt")).toBe(false);
  for (let n = 0; n < 40; n++) {
    const id = n.toString(16).padStart(32, "0");
    expect(firstReceipt(id)).toBe(true);
    expect(firstReceipt(id)).toBe(false);
  }
  expect(JSON.parse(storage.get("gh-ga4-receipts-v1")!)).toHaveLength(32);
  forgetReceipts();
  expect(storage.size).toBe(0);
});

test("unavailable storage does not duplicate accepted receipts in this document", () => {
  vi.stubGlobal("sessionStorage", {
    getItem() { throw new Error("disabled"); }, setItem() { throw new Error("disabled"); },
  });
  const digest = "1".repeat(32);
  expect(firstReceipt(digest)).toBe(true);
  expect(firstReceipt(digest)).toBe(false);
});
