import type { ReactNode } from "react";
import type { SitePage } from "@/content/types";
import { EstimateForm } from "./EstimateForm";
import { RelatedLinks } from "./RelatedLinks";
import { requestOptions } from "@/lib/request-options";

export function ProjectPage({ page, children }: { page: SitePage; children: ReactNode }) {
  return (
    <>
      {children}
      <RelatedLinks />
      {!page.body.includes('class="slot-estimate"') && <EstimateForm {...requestOptions(page)} />}
    </>
  );
}
