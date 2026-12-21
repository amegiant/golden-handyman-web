import { after } from "next/server";
import { sendMeta } from "@/server/analytics";
import { offers } from "@/server/booking";
import { receive, reply } from "@/server/leads/http";
import { mode, runtimeFor } from "@/server/leads/runtime";

export const runtime = "nodejs";

export function GET(request: Request) {
  return reply({ mode: mode(request.url), startedAt: Date.now() });
}

export async function POST(request: Request) {
  try {
    const runtime = runtimeFor(request.url);
    if (runtime) return await receive(request, {
      ...runtime, offer: async path => (await offers(path, "submit"))[0],
      conversion: event => {
        const cookies = request.headers.get("cookie") ?? "";
        after(async () => { await sendMeta(event, cookies); });
      },
    });
  } catch {
    // A configuration failure cannot be acknowledged as a saved request.
  }
  return reply({ error: "Online requests are unavailable. Please call us." }, 503);
}
