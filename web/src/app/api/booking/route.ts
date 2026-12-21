import { offers } from "@/server/booking";
import { reply } from "@/server/leads/http";

export async function GET(request: Request) {
  const path = new URL(request.url).searchParams.get("path") ?? "";
  if (!path || path === "/book-online/") return reply({ offer: null });
  const [offer] = await offers(path, "picker");
  return reply({ offer: offer ?? null });
}
