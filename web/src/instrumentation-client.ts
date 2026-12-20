import { firstVisit } from "@/lib/attribution";

// Capture the original landing path before React hydration. A fast visit
// to the next page must not replace the campaign on the first page.
firstVisit();
