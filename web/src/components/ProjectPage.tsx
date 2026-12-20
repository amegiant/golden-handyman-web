import type { ReactNode } from "react";
import type { SitePage } from "@/content/types";
import { isService } from "@/content/types";
import { BookingPanel } from "./RequestPaths";
import { EstimateForm } from "./EstimateForm";
import { optionsFor } from "@/lib/request-options";

export function ProjectPage({ page, children }: { page: SitePage; children: ReactNode }) {
  return (
    <>
      {children}
      {!page.body.includes('class="slot-estimate"') && <>
        {isService(page.kind) && <div className="enhance" data-window-root><BookingPanel /></div>}
        <EstimateForm options={optionsFor(page)} />
      </>}
    </>
  );
}
