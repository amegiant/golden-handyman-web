import { getPage, pageMetadata } from "@/content/pages";
import { SiteTemplate } from "@/components/SiteTemplate";

export const revalidate = 300;

const verification = process.env.SITE_ENV === "production" && process.env.GOOGLE_SITE_VERIFICATION;
export const metadata = {
  ...pageMetadata("/"),
  ...(verification && /^[A-Za-z0-9_-]{10,150}$/.test(verification) ? { verification: { google: verification } } : {}),
};

export default function Home() {
  const page = getPage("/");
  if (!page) throw new Error("Missing home page");
  return <SiteTemplate page={page} />;
}
