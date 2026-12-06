import "server-only";
import { asc } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db, schema } from "@/db";
import type { Trip } from "./trip";

export const TRIP_TAG = "trip";

/** Whole trip in one cached read (it's tiny). Server actions call updateTag(TRIP_TAG) after writes. */
export async function getTrip(): Promise<Trip> {
  "use cache";
  cacheTag(TRIP_TAG);
  const [stays, events, budget, expenses, attachments, groceries] = await Promise.all([
    db.select().from(schema.stays).orderBy(asc(schema.stays.checkIn)),
    db.select().from(schema.events).orderBy(asc(schema.events.date), asc(schema.events.sort)),
    db
      .select({ id: schema.budgetLines.id, item: schema.budgetLines.item, amount: schema.budgetLines.amount })
      .from(schema.budgetLines)
      .orderBy(asc(schema.budgetLines.sort)),
    db
      .select({
        id: schema.expenses.id,
        budgetLineId: schema.expenses.budgetLineId,
        label: schema.expenses.label,
        amount: schema.expenses.amount,
        currency: schema.expenses.currency,
        cadRate: schema.expenses.cadRate,
        people: schema.expenses.people,
      })
      .from(schema.expenses)
      .orderBy(asc(schema.expenses.createdAt)),
    db
      .select({
        id: schema.attachments.id,
        filename: schema.attachments.filename,
        contentType: schema.attachments.contentType,
        size: schema.attachments.size,
        eventId: schema.attachments.eventId,
        stayId: schema.attachments.stayId,
      })
      .from(schema.attachments)
      .orderBy(asc(schema.attachments.createdAt)),
    db
      .select({
        id: schema.groceries.id,
        name: schema.groceries.name,
        meal: schema.groceries.meal,
        qty: schema.groceries.qty,
        checked: schema.groceries.checked,
      })
      .from(schema.groceries)
      .orderBy(asc(schema.groceries.sort), asc(schema.groceries.createdAt)),
  ]);
  return { stays, events, budget, expenses, attachments, groceries };
}
