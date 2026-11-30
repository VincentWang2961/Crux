import { isAdmin } from "@/lib/admin-auth";
import { imageInfo, MAX_UPLOAD_BYTES, mediaName, saveMedia } from "@/lib/media";

// Admin only. multipart/form-data with one `file` (JPEG, PNG or WebP, ≤ 15 MB).
// → 200 { src: "/media/<name>", width, height } | 400 { error } | 401 | 413.
export async function POST(request: Request) {
  if (!(await isAdmin())) return Response.json({ error: "unauthorised" }, { status: 401 });
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Choose a file to upload." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "Images can be at most 15 MB." }, { status: 413 });
  const bytes = Buffer.from(await file.arrayBuffer());
  const info = imageInfo(bytes);
  if (!info) return Response.json({ error: "Only JPEG, PNG and WebP images can be uploaded." }, { status: 400 });
  const name = mediaName(file.name, info.ext);
  await saveMedia(name, bytes);
  return Response.json({ src: `/media/${name}`, width: info.width, height: info.height });
}
