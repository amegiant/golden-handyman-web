import type { ReactNode } from "react";
import type { SitePage } from "@/content/types";
import { EstimateForm } from "./EstimateForm";
import { optionsFor } from "@/lib/request-options";

export function ProjectPage({ page, children }: { page: SitePage; children: ReactNode }) {
  return (
    <>
      {children}
      {!page.body.includes('class="slot-estimate"') && <EstimateForm options={optionsFor(page)} />}
    </>
  );
}
