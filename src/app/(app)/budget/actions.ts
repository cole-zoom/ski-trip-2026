"use server";

import { eq, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "@/db";
import { requireMember } from "@/lib/auth/members";
import { TRIP_TAG } from "@/lib/data";
import { cadRate } from "@/lib/fx";
import { CURRENCIES, GROUP_SIZE, type Currency } from "@/lib/trip";

export async function setPlanned(lineId: number, amountPerPerson: number) {
  await requireMember();
  if (!Number.isFinite(amountPerPerson) || amountPerPerson < 0) return { error: "Enter a positive amount." };
  await db.update(schema.budgetLines).set({ amount: Math.round(amountPerPerson * 100) / 100 }).where(eq(schema.budgetLines.id, lineId));
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function addExpense(input: { lineId: number; label: string; amount: number; currency: Currency; people: number }) {
  await requireMember();
  const label = input.label.trim().slice(0, 120);
  if (!label) return { error: "Add a description." };
  if (!Number.isFinite(input.amount) || input.amount <= 0) return { error: "Enter an amount." };
  if (!CURRENCIES.includes(input.currency)) return { error: "Unsupported currency." };
  const people = Number.isInteger(input.people) ? Math.min(GROUP_SIZE, Math.max(1, input.people)) : GROUP_SIZE;
  let rate: number;
  try {
    rate = await cadRate(input.currency);
  } catch {
    return { error: "Couldn't get today's exchange rate. Try again." };
  }
  await db.insert(schema.expenses).values({ budgetLineId: input.lineId, label, amount: input.amount, currency: input.currency, cadRate: rate, people });
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function deleteExpense(id: string) {
  await requireMember();
  await db.delete(schema.expenses).where(eq(schema.expenses.id, id));
  updateTag(TRIP_TAG);
}

export async function addBudgetLine(item: string, amountPerPerson: number) {
  await requireMember();
  const name = item.trim().slice(0, 80);
  if (!name) return { error: "Name the category." };
  if (!Number.isFinite(amountPerPerson) || amountPerPerson < 0) return { error: "Enter a positive amount." };
  const [{ last }] = await db.select({ last: max(schema.budgetLines.sort) }).from(schema.budgetLines);
  await db.insert(schema.budgetLines).values({ item: name, amount: Math.round(amountPerPerson * 100) / 100, sort: (last ?? 0) + 1 });
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function renameBudgetLine(lineId: number, item: string) {
  await requireMember();
  const name = item.trim().slice(0, 80);
  if (!name) return { error: "Name the category." };
  await db.update(schema.budgetLines).set({ item: name }).where(eq(schema.budgetLines.id, lineId));
  updateTag(TRIP_TAG);
  return { ok: true };
}

/** Deletes a category and its expenses. */
export async function deleteBudgetLine(lineId: number) {
  await requireMember();
  await db.transaction(async (tx) => {
    await tx.delete(schema.expenses).where(eq(schema.expenses.budgetLineId, lineId));
    await tx.delete(schema.budgetLines).where(eq(schema.budgetLines.id, lineId));
  });
  updateTag(TRIP_TAG);
}

/** Edit an expense. The exchange rate is re-fetched only if the currency changes. */
export async function updateExpense(id: string, input: { label: string; amount: number; currency: Currency; people: number }) {
  await requireMember();
  const label = input.label.trim().slice(0, 120);
  if (!label) return { error: "Add a description." };
  if (!Number.isFinite(input.amount) || input.amount <= 0) return { error: "Enter an amount." };
  if (!CURRENCIES.includes(input.currency)) return { error: "Unsupported currency." };
  const people = Number.isInteger(input.people) ? Math.min(GROUP_SIZE, Math.max(1, input.people)) : GROUP_SIZE;
  const [old] = await db.select({ currency: schema.expenses.currency, cadRate: schema.expenses.cadRate }).from(schema.expenses).where(eq(schema.expenses.id, id));
  if (!old) return { error: "That expense no longer exists." };
  let rate = old.cadRate;
  if (old.currency !== input.currency) {
    try {
      rate = await cadRate(input.currency);
    } catch {
      return { error: "Couldn't get today's exchange rate. Try again." };
    }
  }
  await db.update(schema.expenses).set({ label, amount: input.amount, currency: input.currency, cadRate: rate, people }).where(eq(schema.expenses.id, id));
  updateTag(TRIP_TAG);
  return { ok: true };
}
