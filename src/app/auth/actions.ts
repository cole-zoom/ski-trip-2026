"use server";

import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { isEmail, normalizeEmail } from "@/lib/auth/email";

/** Public: anyone can ask for access. One pending request per (normalized) email. */
export async function requestAccess(input: { email: string; name?: string; note?: string }) {
  const display = input.email.trim();
  if (!isEmail(display)) return { error: "Enter a valid email." };
  const email = normalizeEmail(display);
  const name = input.name?.trim().slice(0, 80) || null;
  const note = input.note?.trim().slice(0, 500) || null;

  const [member] = await db.select({ email: schema.members.email }).from(schema.members).where(eq(schema.members.email, email));
  if (member) return { ok: true, alreadyMember: true };

  const [existing] = await db
    .select({ id: schema.accessRequests.id })
    .from(schema.accessRequests)
    .where(and(eq(schema.accessRequests.email, email), eq(schema.accessRequests.status, "pending")));
  if (existing) {
    await db.update(schema.accessRequests).set({ name, note, displayEmail: display }).where(eq(schema.accessRequests.id, existing.id));
  } else {
    await db.insert(schema.accessRequests).values({ email, displayEmail: display, name, note });
  }
  return { ok: true };
}
