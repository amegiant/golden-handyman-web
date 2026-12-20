import { analyticsConfig } from "@/server/analytics";
import { reply } from "@/server/leads/http";

export function GET() {
  return reply({ config: analyticsConfig() });
}
