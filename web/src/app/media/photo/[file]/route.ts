import { editedPhotoBytes } from "@/server/page-edits";

export const runtime = "nodejs";

// The name is the checksum of the photo, so a saved copy never goes out of date.
export async function GET(_: Request, { params }: RouteContext<"/media/photo/[file]">) {
  const { file } = await params;
  const bytes = file.endsWith(".webp") ? await editedPhotoBytes(file.slice(0, -5)) : undefined;
  if (!bytes) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(bytes), { headers: {
    "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff",
  } });
}
