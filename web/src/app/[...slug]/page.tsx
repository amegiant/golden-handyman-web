import { getPage, pageMetadata, paths } from "@/content/pages";
import { SiteTemplate } from "@/components/SiteTemplate";
import { notFound } from "next/navigation";

export const dynamicParams = false;
export const revalidate = 300;

export function generateStaticParams() {
  return paths.filter(path => path !== "/").map(path => ({
    slug: path.slice(1, -1).split("/"),
  }));
}

async function requestPath(params: PageProps<"/[...slug]">["params"]) {
  return "/" + (await params).slug.join("/") + "/";
}

export async function generateMetadata({ params }: PageProps<"/[...slug]">) {
  return pageMetadata(await requestPath(params));
}

export default async function ContentPage({ params }: PageProps<"/[...slug]">) {
  const page = getPage(await requestPath(params));
  if (!page) notFound();
  return <SiteTemplate page={page} />;
}
