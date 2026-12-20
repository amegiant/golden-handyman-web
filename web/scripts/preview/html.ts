import { load } from "cheerio";
import { business } from "../../src/config/business.ts";
import { samplePath } from "./forms.ts";

const noIndex = '<meta name="robots" content="noindex, nofollow, noarchive">';

export function loginPage(next: string, status = 401) {
  // Pass only plain catalogue paths through the login form. Never echo a
  // query, cookie, password or arbitrary URL from the request into the HTML.
  const path = returnPath(next);
  const message = status === 429 ? "Слишком много попыток. Подождите минуту." :
    status === 403 ? "Пароль не подошёл. Попробуйте ещё раз." : "";
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${noIndex}<title>Закрытый просмотр · Tim Golden Hands</title>
<link rel="icon" href="data:,">
<style>
*{box-sizing:border-box}
body{margin:0;background:#f4f5f1;color:#19201e;font:16px/1.5 Arial,sans-serif}
main{min-height:100svh;display:grid;place-items:center;padding:24px 16px}
section{width:min(100%,440px);background:#fff;border:1px solid #dce0d9;border-radius:22px;padding:clamp(24px,6vw,42px);box-shadow:0 14px 48px #19201e0b}
header{display:flex;gap:12px;align-items:center;font-weight:800;letter-spacing:-.03em;font-size:19px}
svg{background:#ffd129;border-radius:11px;padding:9px}
h1{font-size:clamp(26px,6vw,33px);line-height:1.12;letter-spacing:-.045em;margin:30px 0 10px}
p{margin:0;color:#56605b}label{display:block;font-size:15px;font-weight:bold;margin-top:25px}
input,button{display:block;width:100%;border:1px solid #939a96;border-radius:10px;font:inherit;padding:13px 14px;margin-top:6px}
button{cursor:pointer;border-color:#ffd129;background:#ffd129;font-weight:700;color:#19201e;margin-top:18px}
button:hover{background:#ffdc5b}input:focus-visible,button:focus-visible{outline:3px solid #806b12;outline-offset:3px}
[role=alert]{margin-top:12px;color:#972622;font-size:15px}
</style></head>
<body><main><section>
<header><svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v4"/></svg>Tim Golden Hands</header>
<h1>Закрытый просмотр</h1>
<p>В тестовых формах используйте только вымышленные данные. Заявки никуда не отправляются.</p>
<form action="/preview/login" method="post">
<input type="hidden" name="next" value="${path}">
<label for="password">Пароль для просмотра</label>
<input type="password" id="password" name="password" required maxlength="128" autocomplete="current-password">
${message ? '<p role="alert">' + message + '</p>' : ""}
<button type="submit">Открыть сайт</button>
</form></section></main></body></html>`;
}

export function returnPath(path: string) {
  return /^\/(?:[a-z0-9-]+\/)*$/.test(path) ? path : "/";
}

export function reviewHtml(source: string, path: string) {
  const $ = load(source);
  $('meta[name="googlebot" i],meta[name="bingbot" i]').remove();
  // Keep the native noindex element on hydrated search and confirmation
  // pages so React can reuse it without inserting a second robots directive.
  const robots = $('meta[name="robots" i]');
  const native = robots.filter((_, node) => /^noindex(?:,\s*(?:follow|nofollow))?$/i.test($(node).attr("content") ?? "")).first();
  robots.not(native).remove();
  if (!native.length) $("head").append(noIndex);
  // Keep navigation inside the authenticated view even for absolute WP links.
  $("a[href]").each((_, node) => {
    const href = $(node).attr("href")!;
    if (href.startsWith(business.origin + "/") && !href.startsWith(business.origin + "//")) {
      $(node).attr("href", href.slice(business.origin.length));
    }
  });
  if (path === "/book-online/" || path === samplePath) {
    const link = path === samplePath ? "" : ' <a href="' + samplePath + '">Try a sample booking →</a>';
    $("#main").prepend('<aside data-preview style="background:#fff5ce;color:#19201e;padding:12px 5%;text-align:center">' +
      '<strong>Test booking</strong> · Sample price and times only. No appointment will be made.' + link + '</aside>');
  }
  return $.html();
}
