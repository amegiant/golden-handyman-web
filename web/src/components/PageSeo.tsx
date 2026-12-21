import Link from "next/link";
import type { Question, SitePage } from "@/content/types";
import { usesServiceLayout } from "@/content/types";
import { auxiliaryGraph, serializeGraph } from "@/content/schema";

export function AuxiliaryNavigation({ path, title, description, faq, modified }: {
  path: string; title: string; description?: string; faq?: Question[]; modified?: string;
}) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: serializeGraph(auxiliaryGraph(path, title, description, faq, modified)),
      }} />
      <nav className="shell page-crumbs" aria-label="Breadcrumb">
        <ol>
          <li><Link href="/" prefetch={false}>Home</Link></li>
          <li><span aria-current="page">{title}</span></li>
        </ol>
      </nav>
    </>
  );
}

// React hoists these tags into <head>. Keep the exact properties, repetitions
// and omissions from the source, including Yoast's Twitter label/data pairs.
export function SocialTags({ page }: { page: SitePage }) {
  const { openGraph, twitter, schema } = page;
  // Yoast exposes modification dates on individual documents only.
  const modified = schema.find(node => node["@type"] === "WebPage")?.dateModified;
  const published = schema.find(node => node["@type"] === "Article")?.datePublished;
  return <>
    {Object.entries(openGraph).flatMap(([property, values]) =>
      values.map((content, i) => <meta key={property + i} property={property} content={content} />))}
    {typeof published === "string" && <meta property="article:published_time" content={published} />}
    {typeof modified === "string" && <meta property="article:modified_time" content={modified} />}
    {Object.entries(twitter).flatMap(([name, values]) =>
      values.map((content, i) => <meta key={name + i} name={name} content={content} />))}
  </>;
}

export function Breadcrumbs({ page }: { page: SitePage }) {
  if (page.path === "/" || (!usesServiceLayout(page.kind) && page.body.includes("gh-breadcrumb"))) return null;
  return (
    <nav className="shell page-crumbs" aria-label="Breadcrumb">
      <ol>
        {page.crumbs.map(({ href, label }) => (
          <li key={href}>
            {href === page.path ? <span aria-current="page">{label}</span> : <a href={href}>{label}</a>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
