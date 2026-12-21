// Keep the origin of known search engines for organic attribution. Never
// forward referrer paths, query strings, credentials or private hostnames.
const engines = new Set([
  "google.com", "www.google.com", "www.google.ca", "www.google.co.uk",
  "www.bing.com", "bing.com", "duckduckgo.com", "search.yahoo.com", "search.brave.com",
]);

export function searchOrigin(referrer: string) {
  if (!referrer) return "";
  try {
    const url = new URL(referrer);
    if (url.protocol === "https:" && !url.username && !url.password && !url.port && engines.has(url.hostname)) {
      return url.origin + "/";
    }
  } catch { /* Unknown or opaque referrer. */ }
  return "";
}

// This is the receipt digest returned by the site, never a contact identifier.
// Bound the list and tolerate browsers that block session storage.
const receiptKey = "gh-ga4-receipts-v1";
const seen = new Set<string>();
export function firstReceipt(id?: string) {
  if (!id || !/^[a-f0-9]{32}$/.test(id) || seen.has(id)) return false;
  try {
    const previous = JSON.parse(sessionStorage.getItem(receiptKey) || "[]");
    if (Array.isArray(previous)) {
      for (const value of previous.slice(-32)) {
        if (typeof value === "string" && /^[a-f0-9]{32}$/.test(value)) seen.add(value);
      }
    }
  } catch { /* Use document memory only. */ }
  if (seen.has(id)) return false;
  seen.add(id);
  const recent = Array.from(seen).slice(-32);
  seen.clear();
  for (const value of recent) seen.add(value);
  try { sessionStorage.setItem(receiptKey, JSON.stringify(recent)); } catch { /* Optional. */ }
  return true;
}

export function forgetReceipts() {
  seen.clear();
  try { sessionStorage.removeItem(receiptKey); } catch { /* Optional. */ }
}
