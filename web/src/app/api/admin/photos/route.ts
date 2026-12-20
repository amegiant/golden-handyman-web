import { revalidatePath } from "next/cache";
import { adminForm, owner, privateReply } from "@/server/admin/access";
import { uploadLimit } from "@/server/photos/image";
import { saveSlot } from "@/server/photos/slots";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!owner(request.headers, true)) return privateReply(404);
  const form = await adminForm(request, uploadLimit + 16_384, true);
  try {
    const paths = form && await saveSlot(form);
    if (!paths) return privateReply(422, "Check the image, review confirmations and current slot version.");
    for (const path of paths) revalidatePath(path);
    return privateReply(303, "", "/admin/#reviewed");
  } catch {
    return privateReply(503, "Check private storage and refresh the photo list.");
  }
}
