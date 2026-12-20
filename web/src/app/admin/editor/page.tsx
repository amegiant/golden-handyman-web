import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { editorSource } from "@/content/editor-source";
import { editorialPaths } from "@/content/publications";
import { applyReview, fingerprint } from "@/content/revisions";
import { owner } from "@/server/admin/access";
import { editingAvailable, latestDraft } from "@/server/admin/editor";
import { privateDirectory } from "@/server/admin/storage";
import "../admin.css";

export const metadata = { title: "Page drafts", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function EditorPage({ searchParams }: PageProps<"/admin/editor">) {
  if (!owner(await headers()) || !editingAvailable()) notFound();
  const query = await searchParams;
  const path = query.path ?? "/";
  if (typeof path !== "string" || !editorialPaths.includes(path)) notFound();
  const source = editorSource(path);
  const base = fingerprint(source);
  let draft: ReturnType<typeof latestDraft>;
  let copy = source;
  let available = !!privateDirectory(process.env.SITE_DATA_DIR);
  try {
    if (available) draft = latestDraft(path);
    if (draft && draft.proposal.base === base && query.start !== "published") copy = applyReview(source, draft.proposal);
  } catch {
    available = false;
  }
  const pageQuery = "?path=" + encodeURIComponent(path);
  const current = draft?.proposal.base === base;
  return (
    <div className="shell owner">
      <Link href="/admin/" prefetch={false}>Back to website desk</Link>
      <h1>Page drafts</h1>
      <p>Saving keeps a private version. Public copy and sitemap dates only change after a reviewed pull request and rebuild.</p>
      <section>
        <form method="get" action="/admin/editor/">
          <label>Public page
            <select name="path" defaultValue={path}>
              {editorialPaths.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
          <button type="submit">Open page</button>
        </form>
      </section>
      <section id="draft">
        <h2>{path}</h2>
        <a href={path}>View current page</a>
        {source.modified && <p>Last published change <time dateTime={source.modified}>{source.modified}</time></p>}
        {draft && <p>Last saved draft <time dateTime={draft.saved}>{draft.saved}</time></p>}
        {draft && !current && <p role="status">The page changed since the last draft. Start again from the published version.</p>}
        {available && draft && current && <p>
          <a href={"/admin/editor/" + pageQuery}>Use last draft</a>{" · "}
          <a href={"/admin/editor/" + pageQuery + "&start=published"}>Start from current page</a>{" · "}
          <a download href={"/api/admin/editor" + pageQuery + "&version=" + draft.version}>Download saved changes for review</a>
        </p>}
        {!available && <p>Private storage unavailable. Saving is disabled.</p>}
        <p>Use English and plain text. Keep link labels in order. Leave contact details in the business settings.
          Check claims against the source and only mention pricing that is approved and visible.</p>
        <form action="/api/admin/editor" method="post" key={path + (draft?.version ?? 0) + String(copy === source)}>
          <fieldset disabled={!available}>
            <input type="hidden" name="path" value={path} />
            <input type="hidden" name="version" value={draft?.version ?? 0} />
            <input type="hidden" name="base" value={base} />
            <label>Page title<input name="title" defaultValue={copy.title} maxLength={200} required /></label>
            <label>Meta description<textarea name="description" rows={3} defaultValue={copy.description} maxLength={400} required /></label>
            <label>H1<input name="h1" defaultValue={copy.h1 ?? ""} maxLength={200} required={source.h1 !== null} /></label>
            <h3>Frequently asked questions</h3>
            <p>Keep the existing order. To add a question, fill the empty pair and save. Leave both fields empty to skip.</p>
            {[...copy.faq, ...(copy.faq.length < 64 ? [{ question: "", answer: "" }] : [])].map((item, index) => (
              <details key={index} open={!!item.question && item.question !== source.faq[index]?.question}>
                <summary>{item.question || "Add a question"}</summary>
                <label>Question {index + 1}
                  <input name="question" defaultValue={item.question} maxLength={300} required={index < source.faq.length} />
                </label>
                <label>Answer {index + 1}
                  <textarea name="answer" defaultValue={item.answer} maxLength={4000} rows={4} required={index < source.faq.length} />
                </label>
              </details>
            ))}
            <button className="button" type="submit">Save private draft</button>
          </fieldset>
        </form>
      </section>
    </div>
  );
}
