import { isAdmin } from "@/lib/admin-auth";
import { resetSection, saveSection } from "@/lib/content";
import { SECTION_IDS, type SectionId } from "@/lib/content-schema";

// Admin only (session cookie from /api/admin/login). See "Content editing" in AGENTS.md.
// PUT  body { value }: validate, clean and store one section → 200 { value } | 400 { errors }.
// DELETE: drop the saved copy, so the section shows its default again → 204.

type Ctx = { params: Promise<{ section: string }> };

async function sectionOf(ctx: Ctx): Promise<SectionId | null> {
  const { section } = await ctx.params;
  return (SECTION_IDS as readonly string[]).includes(section) ? (section as SectionId) : null;
}

export async function PUT(request: Request, ctx: Ctx) {
  if (!(await isAdmin())) return Response.json({ error: "unauthorised" }, { status: 401 });
  const id = await sectionOf(ctx);
  if (!id) return Response.json({ error: "unknown section" }, { status: 404 });
  const body = await request.json().catch(() => null);
  if (!body || !("value" in body)) return Response.json({ errors: { _: "Body must be { value }." } }, { status: 400 });
  const result = await saveSection(id, body.value);
  if ("errors" in result) return Response.json(result, { status: 400 });
  return Response.json(result);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  if (!(await isAdmin())) return Response.json({ error: "unauthorised" }, { status: 401 });
  const id = await sectionOf(ctx);
  if (!id) return Response.json({ error: "unknown section" }, { status: 404 });
  await resetSection(id);
  return new Response(null, { status: 204 });
}
