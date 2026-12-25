import { assistantGuide } from "@/content/assistant-guide";
import { publicPrices } from "@/server/service-prices";
import { publicFeed } from "@/server/site-api";

// The amounts come from the CRM, as on the service pages.
export const revalidate = 300;

export async function GET() {
  const prices = publicPrices(await publicFeed("service-prices"));
  return new Response(assistantGuide(prices), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
