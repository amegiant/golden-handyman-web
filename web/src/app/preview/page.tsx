import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteTemplate } from "@/components/SiteTemplate";
import { draftPage } from "@/server/page-edits";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

// The CRM shows this inside its own page before the owner publishes.
export default async function Preview({ searchParams }: PageProps<"/preview">) {
  const { path, key } = await searchParams;
  const page = typeof path === "string" && typeof key === "string" ? await draftPage(path, key) : undefined;
  if (!page) notFound();
  return <SiteTemplate page={page} />;
}
