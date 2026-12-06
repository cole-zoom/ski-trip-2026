import { boolean, date, doublePrecision, integer, jsonb, pgTable, serial, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { City, Currency, EventKind, GroceryMeal, Place, Status } from "@/lib/trip";

export const stays = pgTable("stays", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  city: text("city").$type<City>().notNull(),
  type: text("type").$type<"hotel" | "airbnb">().notNull(),
  bookedVia: text("booked_via").notNull(),
  checkIn: date("check_in").notNull(),
  checkOut: date("check_out").notNull(),
  status: text("status").$type<Status>().notNull().default("booked"),
  place: jsonb("place").$type<Place>().notNull(),
  confirmation: text("confirmation"),
  url: text("url"),
  address: text("address"),
  checkInTime: text("check_in_time"),
  checkOutTime: text("check_out_time"),
  price: text("price"),
  phone: text("phone"),
  notes: text("notes"),
});

export const events = pgTable("events", {
  id: text("id").primaryKey(),
  date: date("date").notNull(),
  sort: integer("sort").notNull().default(0),
  title: text("title").notNull(),
  kind: text("kind").$type<EventKind>().notNull(),
  status: text("status").$type<Status>().notNull(),
  time: text("time"),
  place: jsonb("place").$type<Place>(),
  to: jsonb("to").$type<Place>(),
  notes: text("notes"),
});

export const budgetLines = pgTable("budget_lines", {
  id: serial("id").primaryKey(),
  item: text("item").notNull(),
  amount: doublePrecision("amount").notNull(),
  sort: integer("sort").notNull().default(0),
});

// Files (confirmations, receipts, tickets) live in the Neon "uploads" bucket; rows hold the key.
export const attachments = pgTable("attachments", {
  id: uuid("id").primaryKey().defaultRandom(),
  key: text("key").notNull(),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  eventId: text("event_id").references(() => events.id, { onDelete: "cascade" }),
  stayId: text("stay_id").references(() => stays.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Who may see the trip. Email is normalized (see lib/auth/members.ts). This table, not
// Neon Auth sign-up, is the access gate: a valid session for any other email gets nothing.
export const members = pgTable("members", {
  email: text("email").primaryKey(),
  displayEmail: text("display_email").notNull(),
  role: text("role").$type<"owner" | "member">().notNull().default("member"),
  addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
});

export const accessRequests = pgTable("access_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull(),
  displayEmail: text("display_email").notNull(),
  name: text("name"),
  note: text("note"),
  status: text("status").$type<"pending" | "approved" | "denied">().notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Real money spent/committed, in the currency it was paid in. cadRate is frozen when the
// expense is added (CAD is the budget currency). `people` = how many travellers it covers.
export const expenses = pgTable("expenses", {
  id: uuid("id").primaryKey().defaultRandom(),
  budgetLineId: integer("budget_line_id").references(() => budgetLines.id, { onDelete: "set null" }),
  label: text("label").notNull(),
  amount: doublePrecision("amount").notNull(),
  currency: text("currency").$type<Currency>().notNull().default("CAD"),
  cadRate: doublePrecision("cad_rate").notNull().default(1),
  people: integer("people").notNull().default(3),
  stayId: text("stay_id").references(() => stays.id, { onDelete: "set null" }),
  eventId: text("event_id").references(() => events.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

// Shared grocery list for the condo (breakfasts, dinners, snacks).
export const groceries = pgTable("groceries", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  meal: text("meal").$type<GroceryMeal>().notNull().default("other"),
  qty: text("qty"),
  checked: boolean("checked").notNull().default(false),
  sort: integer("sort").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
