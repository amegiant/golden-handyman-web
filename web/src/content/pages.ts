import type { Metadata } from "next";
import { fixtures } from "./fixtures";

const pages = new Map(fixtures.map(page => [page.path, page]));

export const paths = Array.from(pages.keys());

export function getPage(path: string) {
  return pages.get(path);
}

export function pageMetadata(path: string): Metadata {
  const page = getPage(path);
  if (!page) return {};
  return {
    title: page.title,
    description: page.description,
    alternates: { canonical: page.path },
  };
}
