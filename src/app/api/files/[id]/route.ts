import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { storage } from "@/lib/storage";
import { currentUser } from "@/lib/auth/members";

// Private bucket: look up the key, then redirect to a short-lived presigned URL.
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[id]">) {
  const cu = await currentUser();
  if (!cu?.member) return new Response("Not allowed", { status: 403 });
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db.select({ key: schema.attachments.key }).from(schema.attachments).where(eq(schema.attachments.id, id));
  if (!row) return new Response("Not found", { status: 404 });
  const url = await storage().url(row.key, { expiresIn: 300 });
  return Response.redirect(url, 302);
}
