import { expect, it } from "vitest";
import { business } from "@/config/business";
import { cleanMarkup, expandContacts, renderMarkdown } from "./public-html";

it("preserves local pictures and accessible headings while rendering Markdown", () => {
  const html = renderMarkdown("## Projects\n\n![Assembly](/media/project.webp)\n\n**Call** {{business.phone}}");
  expect(html).toContain("<h2>Projects</h2>");
  expect(html).toContain('alt="Assembly"');
  expect(html).toContain("<strong>Call</strong> " + business.phone);
  expect(() => expandContacts("{{business.unknown}}")).toThrow();
});

it("drops scripts, active form behavior, events, remote loads and unsafe links", () => {
  const html = cleanMarkup(`<script>invalid()</script><form action="/api"><input data-raw="private"></form>
    <a href="javascript:void(0)" onclick="invalid()">Link</a>
    <img src="https://fixture.invalid/pixel.png"><img src="//fixture.invalid/y">
    <source srcset="/media/logo.png, https://fixture.invalid/file.png 2x">
    <svg onload="invalid()"><path fill="url(https://fixture.invalid/x)"></path></svg>`);
  expect(html).not.toMatch(/script|onclick|input|form|invalid|onload|srcset|private/);
  expect(html).toContain("<a>Link</a>");
});
