import { promises as fs } from "node:fs";
import path from "node:path";
import { connection } from "next/server";
import { MEDIA_TYPES, mediaDir, SAFE_NAME } from "@/lib/media";

// Serves images uploaded from the content editor (lib/media.ts). Names carry a random suffix
// and are never overwritten, so they can be cached for good.
export async function GET(_request: Request, ctx: { params: Promise<{ name: string }> }) {
  await connection();
  const { name } = await ctx.params;
  if (!SAFE_NAME.test(name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(mediaDir(), name));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": MEDIA_TYPES[name.split(".").pop()!],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
