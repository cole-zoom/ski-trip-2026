"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";
import { requireOwner } from "@/lib/auth/members";
import { isEmail, normalizeEmail } from "@/lib/auth/email";

export async function approveRequest(id: string) {
  await requireOwner();
  const [req] = await db.select().from(schema.accessRequests).where(eq(schema.accessRequests.id, id));
  if (!req) return;
  await db.insert(schema.members).values({ email: req.email, displayEmail: req.displayEmail, role: "member" }).onConflictDoNothing();
  await db.update(schema.accessRequests).set({ status: "approved" }).where(eq(schema.accessRequests.id, id));
  revalidatePath("/access");
}

export async function denyRequest(id: string) {
  await requireOwner();
  await db.update(schema.accessRequests).set({ status: "denied" }).where(eq(schema.accessRequests.id, id));
  revalidatePath("/access");
}

export async function addMember(display: string) {
  await requireOwner();
  if (!isEmail(display)) return { error: "Enter a valid email." };
  await db.insert(schema.members).values({ email: normalizeEmail(display), displayEmail: display.trim(), role: "member" }).onConflictDoNothing();
  revalidatePath("/access");
  return { ok: true };
}

export async function removeMember(email: string) {
  const me = await requireOwner();
  if (email === me.email) return { error: "You can't remove yourself." };
  const [target] = await db.select().from(schema.members).where(eq(schema.members.email, email));
  if (!target || target.role === "owner") return { error: "Owners can't be removed here." };
  await db.delete(schema.members).where(eq(schema.members.email, email));
  revalidatePath("/access");
  return { ok: true };
}
