import { readPicture } from "@/server/photos/feed";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const bytes = await readPicture(new URL(request.url).searchParams);
  const headers = {
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    "Cross-Origin-Resource-Policy": "same-origin", "X-Robots-Tag": "noindex",
  };
  if (!bytes) return new Response(null, { status: 404, headers });
  return new Response(new Uint8Array(bytes), { headers: { ...headers, "Content-Type": "image/webp" } });
}
