import { adminForm, owner, privateReply } from "@/server/admin/access";
import { editingAvailable, reviewFile, saveDraft } from "@/server/admin/editor";
import { EditorialError } from "@/content/revisions";

export const runtime = "nodejs";

export function GET(request: Request) {
  if (!owner(request.headers) || !editingAvailable()) return privateReply(404);
  const query = new URL(request.url).searchParams;
  try {
    const file = reviewFile(query.get("path") ?? "", query.get("version") ?? "");
    if (!file) return privateReply(404);
    const response = privateReply(200, JSON.stringify(file, null, 2) + "\n");
    response.headers.set("Content-Type", "application/json; charset=utf-8");
    response.headers.set("Content-Disposition", 'attachment; filename="page-review.json"');
    return response;
  } catch {
    return privateReply(409, "Review the current page first.");
  }
}

export async function POST(request: Request) {
  if (!owner(request.headers, true) || !editingAvailable()) return privateReply(404);
  const form = await adminForm(request, 512 * 1024);
  if (!form) return privateReply(422, "Invalid draft form.");
  try {
    const path = saveDraft(form);
    return privateReply(303, "", "/admin/editor/?path=" + encodeURIComponent(path) + "#draft");
  } catch (error) {
    if (error instanceof EditorialError) return privateReply(422, error.message);
    return privateReply(503, "Check private storage. The draft could not be confirmed.");
  }
}
