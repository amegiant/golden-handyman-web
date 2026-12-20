export const attributionKeys = {
  utm_source: "utmSource", utm_medium: "utmMedium", utm_campaign: "utmCampaign",
  utm_content: "utmContent", utm_term: "utmTerm", gclid: "gclid", fbclid: "fbclid", ref: "partnerCode",
} as const;

export type Attribution = Partial<Record<(typeof attributionKeys)[keyof typeof attributionKeys] |
  "landingPage" | "submitPage" | "referrer", string>>;

export function pagePath(input: string) {
  return input.length <= 300 && /^\/(?:[a-z0-9-]+\/)*$/.test(input) ? input : undefined;
}

export function safeReferrer(input: string) {
  let url: URL;
  try { url = new URL(input); } catch { return; }
  // Keep a referring origin only. Drop paths, credentials, fragments and
  // query strings, which may include account or form data.
  if (!url || url.username || url.password || !["https:", "http:"].includes(url.protocol)) return;
  return url.origin;
}

export function safeCampaign(key: string, input: string) {
  const value = input.trim();
  if (key === "partnerCode") return /^[\w-]{1,64}$/.test(value) ? value : undefined;
  if (key === "gclid" || key === "fbclid") return /^[\w.-]{1,250}$/.test(value) ? value : undefined;
  return /^[\p{L}\p{N} ._+~-]{1,150}$/u.test(value) ? value : undefined;
}

export function landing(url: URL, referrer: string): Attribution {
  const fields: Attribution = {
    landingPage: pagePath(url.pathname), referrer: safeReferrer(referrer),
  };
  for (const [param, key] of Object.entries(attributionKeys)) {
    const value = safeCampaign(key, url.searchParams.get(param) ?? "");
    if (value) fields[key] = value;
  }
  return fields;
}

let visit: Attribution | undefined;
const storageKey = "gh-visit-v1";

export function firstVisit() {
  if (visit) return visit;
  const current = landing(new URL(location.href), document.referrer);
  try {
    const previous = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") as Attribution | null;
    visit = previous && typeof previous.landingPage === "string" ? previous : current;
    if (current.partnerCode) visit.partnerCode = current.partnerCode;
    sessionStorage.setItem(storageKey, JSON.stringify(visit));
  } catch {
    visit = current;
  }
  return visit;
}
