// Seeds Neon from scripts/trip-data.local.ts (gitignored). Run: npm run db:seed
// Wipes and re-inserts stays, events, budget, expenses, groceries and attachments (members are kept;
// listed owners are added if missing). `--fresh-only` skips if data exists.
import { config } from "dotenv";
config({ path: ".env.local" });

import { bookedExpenses, budget, events, groceries, owners, stays } from "./trip-data.local";

async function main() {
  const { db, schema } = await import("../src/db/index");
  const { normalizeEmail } = await import("../src/lib/auth/email");
  const freshOnly = process.argv.includes("--fresh-only");
  const already = await db.select({ id: schema.events.id }).from(schema.events).limit(1);
  if (freshOnly && already.length) {
    console.log("Data already present; skipping seed.");
    process.exit(0);
  }
  await db.transaction(async (tx) => {
    await tx.delete(schema.attachments);
    await tx.delete(schema.expenses);
    await tx.delete(schema.events);
    await tx.delete(schema.stays);
    await tx.delete(schema.budgetLines);
    await tx.delete(schema.groceries);
    await tx.insert(schema.stays).values(stays);
    await tx.insert(schema.events).values(events.map((e, i) => ({ ...e, sort: i })));
    const lines = await tx.insert(schema.budgetLines).values(budget.map((b, i) => ({ ...b, sort: i }))).returning();
    await tx.insert(schema.expenses).values(
      bookedExpenses.map((e) => {
        const line = lines.find((l) => l.item === e.line);
        if (!line) throw new Error(`No budget line named "${e.line}"`);
        return { budgetLineId: line.id, label: e.label, amount: e.amount, currency: e.currency, cadRate: 1, people: e.people, stayId: e.stayId ?? null, eventId: e.eventId ?? null };
      }),
    );
    await tx.insert(schema.groceries).values(groceries.map((g, i) => ({ ...g, sort: i })));
    for (const email of owners)
      await tx.insert(schema.members).values({ email: normalizeEmail(email), displayEmail: email, role: "owner" }).onConflictDoNothing();
  });
  console.log(`Seeded ${stays.length} stays, ${events.length} events, ${budget.length} budget lines, ${bookedExpenses.length} expenses, ${groceries.length} groceries.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
