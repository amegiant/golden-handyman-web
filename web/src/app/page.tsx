import type { Metadata } from "next";
import { pageMetadata } from "@/content/pages";
import { livePage } from "@/server/page-edits";
import { SiteTemplate } from "@/components/SiteTemplate";

export const revalidate = 300;

const verification = process.env.SITE_ENV === "production" && process.env.GOOGLE_SITE_VERIFICATION;
export async function generateMetadata(): Promise<Metadata> {
  return {
    ...pageMetadata(await livePage("/")),
    ...(verification && /^[A-Za-z0-9_-]{10,150}$/.test(verification) ? { verification: { google: verification } } : {}),
  };
}

export default async function Home() {
  const page = await livePage("/");
  if (!page) throw new Error("Missing home page");
  return <SiteTemplate page={page} />;
}
