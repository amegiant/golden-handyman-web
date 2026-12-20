import { adminForm, owner, privateReply } from "@/server/admin/access";
import { updateReshoot } from "@/server/photos/reshoots";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!owner(request.headers, true)) return privateReply(404);
  const form = await adminForm(request, 2048);
  try {
    if (!form || !updateReshoot(form)) return privateReply(422, "Check the current reshoot list.");
    return privateReply(303, "", "/admin/#reshoots");
  } catch {
    return privateReply(503, "Check private storage.");
  }
}
