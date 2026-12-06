import "server-only";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { auth } from "./server";
import { normalizeEmail } from "./email";

export type Member = typeof schema.members.$inferSelect;

export async function findMember(email: string): Promise<Member | null> {
  const [m] = await db.select().from(schema.members).where(eq(schema.members.email, normalizeEmail(email)));
  return m ?? null;
}

/** Signed-in user + their membership (null member = signed in but not approved). */
export async function currentUser() {
  const { data } = await auth.getSession();
  const user = data?.user;
  if (!user?.email) return null;
  return { user, member: await findMember(user.email) };
}

export class AccessError extends Error {}

/** Every server action / route handler that touches trip data calls this first. */
export async function requireMember(): Promise<Member> {
  const cu = await currentUser();
  if (!cu?.member) throw new AccessError("Not allowed");
  return cu.member;
}

export async function requireOwner(): Promise<Member> {
  const m = await requireMember();
  if (m.role !== "owner") throw new AccessError("Owners only");
  return m;
}
