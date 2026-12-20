// Only public documents on this origin. Never follow account actions, forms,
// tracking parameters, or arbitrary redirect targets from a downloaded page.
export function internalUrl(value: string, base: string, origin: string): string | null {
  if (!value.trim() || value.trim().startsWith("#")) return null;
  const url = URL.parse(value, base);
  if (!url || url.origin !== origin || url.username || url.password) return null;

  let path: string;
  try {
    path = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }
  if (!/^\/[\p{L}\p{N}._~\- /]*$/u.test(path) || path.includes("..")) return null;
  if (/(^|\/)(wp-(?:admin|includes|content|json)|login|logout|admin|checkout|cart|my-account|feed)(\/|$)/i.test(path)) return null;
  if (/\.[^/]+\/?$/.test(path) && !/\.(?:html?|xml)$/i.test(path)) return null;
  if (url.search && !/^\?(p|page_id)=\d+$/.test(url.search)) {
    if (![...url.searchParams.keys()].every(k => /^(?:utm_\w+|gclid|fbclid)$/i.test(k))) return null;
    url.search = "";
  }
  url.hash = "";
  return url.href;
}
