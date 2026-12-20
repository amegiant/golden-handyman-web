import { getPage, pageMetadata } from "@/content/pages";
import { SiteTemplate } from "@/components/SiteTemplate";

export const metadata = pageMetadata("/");

export default function Home() {
  const page = getPage("/");
  if (!page) throw new Error("Missing home page");
  return <SiteTemplate page={page} />;
}
