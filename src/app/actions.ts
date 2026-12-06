"use server";

import { asc, eq, max } from "drizzle-orm";
import { updateTag } from "next/cache";
import { db, schema } from "@/db";
import { TRIP_TAG } from "@/lib/data";
import { storage } from "@/lib/storage";
import { requireMember } from "@/lib/auth/members";
import { STATUSES, type City, type EventKind, type Place, type Status } from "@/lib/trip";

const MAX_BYTES = 4 * 1024 * 1024; // Vercel function bodies cap at 4.5 MB

export async function setEventStatus(id: string, status: Status) {
  await requireMember();
  if (!STATUSES.includes(status)) throw new Error("Bad status");
  await db.update(schema.events).set({ status }).where(eq(schema.events.id, id));
  updateTag(TRIP_TAG);
}

export async function uploadAttachment(formData: FormData) {
  await requireMember();
  const file = formData.get("file");
  const eventId = (formData.get("eventId") as string) || null;
  const stayId = (formData.get("stayId") as string) || null;
  if (!(file instanceof File) || file.size === 0) return { error: "No file" };
  if (file.size > MAX_BYTES) return { error: "Max 4 MB" };
  if (!eventId && !stayId) return { error: "Attach to an event or stay" };

  const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-80);
  const key = `attachments/${eventId ?? stayId}/${crypto.randomUUID()}-${safe}`;
  const contentType = file.type || "application/octet-stream";
  await storage().upload(key, file, { contentType });
  await db.insert(schema.attachments).values({ key, filename: file.name, contentType, size: file.size, eventId, stayId });
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function deleteAttachment(id: string) {
  await requireMember();
  const [row] = await db.delete(schema.attachments).where(eq(schema.attachments.id, id)).returning();
  if (row) await storage().delete(row.key);
  updateTag(TRIP_TAG);
}

const KINDS: EventKind[] = ["activity", "ski", "food", "shopping", "drive"];

export interface NewEvent {
  date: string;
  title: string;
  kind: EventKind;
  status: Status;
  time?: string;
  notes?: string;
  place?: Place | null;
  to?: Place | null;
}

const cleanPlace = (p: Place | null | undefined): Place | null =>
  p && typeof p.name === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lng)
    ? { name: p.name.slice(0, 200), lat: p.lat, lng: p.lng, ...(p.query ? { query: String(p.query).slice(0, 300) } : {}) }
    : null;

function cleanEvent(input: NewEvent) {
  const title = input.title?.trim();
  if (!title) return { error: "Give it a name" } as const;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { error: "Pick a day" } as const;
  if (!KINDS.includes(input.kind)) return { error: "Pick a type" } as const;
  if (!STATUSES.includes(input.status)) return { error: "Pick a status" } as const;
  return {
    values: {
      date: input.date,
      title: title.slice(0, 200),
      kind: input.kind,
      status: input.status,
      time: input.time?.trim().slice(0, 60) || null,
      notes: input.notes?.trim().slice(0, 2000) || null,
      place: cleanPlace(input.place),
      to: input.kind === "drive" ? cleanPlace(input.to) : null,
    },
  } as const;
}

const nextSort = async (date: string) => {
  const [{ last }] = await db.select({ last: max(schema.events.sort) }).from(schema.events).where(eq(schema.events.date, date));
  return (last ?? 0) + 1;
};

/** Add an event to the end of its day. */
export async function addEvent(input: NewEvent) {
  await requireMember();
  const c = cleanEvent(input);
  if ("error" in c) return { error: c.error };
  await db.insert(schema.events).values({ id: `u-${crypto.randomUUID().slice(0, 8)}`, sort: await nextSort(c.values.date), ...c.values });
  updateTag(TRIP_TAG);
  return { ok: true };
}

/** Edit any field of an event. Moving it to another day puts it at the end of that day. */
export async function updateEvent(id: string, input: NewEvent) {
  await requireMember();
  const c = cleanEvent(input);
  if ("error" in c) return { error: c.error };
  const [old] = await db.select({ date: schema.events.date }).from(schema.events).where(eq(schema.events.id, id));
  if (!old) return { error: "That item no longer exists" };
  const sort = old.date === c.values.date ? undefined : await nextSort(c.values.date);
  await db.update(schema.events).set({ ...c.values, ...(sort !== undefined ? { sort } : {}) }).where(eq(schema.events.id, id));
  updateTag(TRIP_TAG);
  return { ok: true };
}

/** Swap an event with its neighbour on the same day. */
export async function moveEvent(id: string, dir: "up" | "down") {
  await requireMember();
  const [ev] = await db.select().from(schema.events).where(eq(schema.events.id, id));
  if (!ev) return;
  const day = await db.select({ id: schema.events.id, sort: schema.events.sort }).from(schema.events).where(eq(schema.events.date, ev.date)).orderBy(asc(schema.events.sort));
  const i = day.findIndex((d) => d.id === id);
  const j = dir === "up" ? i - 1 : i + 1;
  if (j < 0 || j >= day.length) return;
  // Renumber the whole day so equal sort values can't get stuck.
  const order = day.map((d) => d.id);
  [order[i], order[j]] = [order[j], order[i]];
  await db.transaction(async (tx) => {
    for (const [n, eid] of order.entries()) await tx.update(schema.events).set({ sort: n }).where(eq(schema.events.id, eid));
  });
  updateTag(TRIP_TAG);
}

/** Remove an event (and, via the FK cascade, its attachment rows; the files go too). */
export async function deleteEvent(id: string) {
  await requireMember();
  const files = await db.select({ key: schema.attachments.key }).from(schema.attachments).where(eq(schema.attachments.eventId, id));
  await db.delete(schema.events).where(eq(schema.events.id, id));
  await Promise.all(files.map((f) => storage().delete(f.key).catch(() => {})));
  updateTag(TRIP_TAG);
}

// ── Stays ────────────────────────────────────────────────────────────────
const CITIES: City[] = ["Toronto", "Montreal", "Tremblant"];

export interface StayInput {
  name: string;
  city: City;
  type: "hotel" | "airbnb";
  bookedVia: string;
  checkIn: string;
  checkOut: string;
  status: Status;
  place: Place | null;
  confirmation?: string;
  url?: string;
  address?: string;
  checkInTime?: string;
  checkOutTime?: string;
  price?: string;
  phone?: string;
  notes?: string;
}

function cleanStay(input: StayInput) {
  const name = input.name?.trim();
  if (!name) return { error: "Give it a name" } as const;
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(input.checkIn) || !iso.test(input.checkOut)) return { error: "Pick check-in and check-out dates" } as const;
  if (input.checkOut <= input.checkIn) return { error: "Check-out must be after check-in" } as const;
  if (!CITIES.includes(input.city)) return { error: "Pick a city" } as const;
  if (!STATUSES.includes(input.status)) return { error: "Pick a status" } as const;
  const place = cleanPlace(input.place);
  if (!place) return { error: "Search for the place so it shows on the map" } as const;
  const t = (v: string | undefined, n = 200) => v?.trim().slice(0, n) || null;
  return {
    values: {
      name: name.slice(0, 200),
      city: input.city,
      type: input.type === "airbnb" ? ("airbnb" as const) : ("hotel" as const),
      bookedVia: input.bookedVia?.trim().slice(0, 80) || "—",
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      status: input.status,
      place,
      confirmation: t(input.confirmation, 80),
      url: t(input.url, 500),
      address: t(input.address, 300),
      checkInTime: t(input.checkInTime, 40),
      checkOutTime: t(input.checkOutTime, 40),
      price: t(input.price, 80),
      phone: t(input.phone, 80),
      notes: t(input.notes, 2000),
    },
  } as const;
}

export async function addStay(input: StayInput) {
  await requireMember();
  const c = cleanStay(input);
  if ("error" in c) return { error: c.error };
  await db.insert(schema.stays).values({ id: `s-${crypto.randomUUID().slice(0, 8)}`, ...c.values });
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function updateStay(id: string, input: StayInput) {
  await requireMember();
  const c = cleanStay(input);
  if ("error" in c) return { error: c.error };
  await db.update(schema.stays).set(c.values).where(eq(schema.stays.id, id));
  updateTag(TRIP_TAG);
  return { ok: true };
}

export async function deleteStay(id: string) {
  await requireMember();
  const files = await db.select({ key: schema.attachments.key }).from(schema.attachments).where(eq(schema.attachments.stayId, id));
  await db.delete(schema.stays).where(eq(schema.stays.id, id));
  await Promise.all(files.map((f) => storage().delete(f.key).catch(() => {})));
  updateTag(TRIP_TAG);
}
