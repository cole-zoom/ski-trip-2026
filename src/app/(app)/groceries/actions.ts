"use server";

import { eq, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth/members";
import { TRIP_TAG } from "@/lib/data";
import { MEALS, type GroceryMeal } from "@/lib/trip";

const isMeal = (m: string): m is GroceryMeal => MEALS.some((x) => x.meal === m);

export async function addGrocery(input: { name: string; meal: GroceryMeal; qty?: string }) {
  await requireMember();
  const name = input.name?.trim().slice(0, 120);
  if (!name) return { error: "What do we need?" };
  if (!isMeal(input.meal)) return { error: "Pick a meal" };
  const [{ last }] = await db.select({ last: max(schema.groceries.sort) }).from(schema.groceries).where(eq(schema.groceries.meal, input.meal));
  await db.insert(schema.groceries).values({ name, meal: input.meal, qty: input.qty?.trim().slice(0, 40) || null, sort: (last ?? 0) + 1 });
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function setGroceryChecked(id: string, checked: boolean) {
  await requireMember();
  await db.update(schema.groceries).set({ checked: Boolean(checked) }).where(eq(schema.groceries.id, id));
  updateTag(TRIP_TAG);
}

export async function deleteGrocery(id: string) {
  await requireMember();
  await db.delete(schema.groceries).where(eq(schema.groceries.id, id));
  updateTag(TRIP_TAG);
}

export async function updateGrocery(id: string, input: { name: string; meal: GroceryMeal; qty?: string }) {
  await requireMember();
  const name = input.name?.trim().slice(0, 120);
  if (!name) return { error: "Name can't be empty" };
  if (!isMeal(input.meal)) return { error: "Pick a meal" };
  await db.update(schema.groceries).set({ name, meal: input.meal, qty: input.qty?.trim().slice(0, 40) || null }).where(eq(schema.groceries.id, id));
  updateTag(TRIP_TAG);
  return { ok: true };
}
