// Trip types + pure helpers. Data lives in Neon Postgres (see src/db, src/lib/data.ts).

export const TRIP_YEAR = 2027;
export const TRIP_MONTH = 1; // Tremblant.ca booking: Jan 4–6, 2027.
/** Travellers sharing costs. */
export const GROUP_SIZE = 3;

export type Status = "booked" | "to-book" | "idea" | "no-booking";
export const STATUSES: Status[] = ["to-book", "booked", "idea", "no-booking"];
export type EventKind = "drive" | "ski" | "activity" | "food" | "shopping" | "stay";
export type City = "Toronto" | "Montreal" | "Tremblant";

export interface Place {
  name: string;
  lat: number;
  lng: number;
  /** true when we only know the area, not the exact address yet */
  approximate?: boolean;
  /** Text Google resolves to the real spot (name+city, or street address for Airbnbs). */
  query?: string;
}

export interface Attachment {
  id: string;
  filename: string;
  contentType: string;
  size: number;
  eventId: string | null;
  stayId: string | null;
}

export interface Stay {
  id: string;
  name: string;
  city: City;
  type: "hotel" | "airbnb";
  bookedVia: string;
  checkIn: string; // ISO date
  checkOut: string; // ISO date
  status: Status;
  place: Place;
  confirmation?: string | null;
  url?: string | null;
  address?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  price?: string | null;
  phone?: string | null;
  notes?: string | null;
}

export interface TripEvent {
  id: string;
  date: string; // ISO date
  title: string;
  kind: EventKind;
  status: Status;
  time?: string | null;
  place?: Place | null;
  /** for drives */
  to?: Place | null;
  notes?: string | null;
}

/** A budget category. `amount` = planned spend per person, in CAD. */
export interface BudgetLine {
  id: number;
  item: string;
  amount: number;
}

export type Currency = "CAD" | "USD";
export const CURRENCIES: Currency[] = ["CAD", "USD"];

export interface Expense {
  id: string;
  budgetLineId: number | null;
  label: string;
  amount: number; // total, in `currency`
  currency: Currency;
  cadRate: number; // CAD per 1 unit of `currency`, frozen when added
  people: number; // travellers it covers
}

/** CAD per person for one expense. */
export const expenseCadPerPerson = (e: Expense) => (e.amount * e.cadRate) / Math.max(1, e.people);

export interface Trip {
  stays: Stay[];
  events: TripEvent[];
  budget: BudgetLine[];
  expenses: Expense[];
  attachments: Attachment[];
  groceries: GroceryItem[];
}

export type GroceryMeal = "breakfast" | "lunch" | "dinner" | "snacks" | "drinks" | "other";
export const MEALS: { meal: GroceryMeal; label: string }[] = [
  { meal: "breakfast", label: "Breakfast" },
  { meal: "lunch", label: "Lunch" },
  { meal: "dinner", label: "Dinner" },
  { meal: "snacks", label: "Snacks" },
  { meal: "drinks", label: "Drinks" },
  { meal: "other", label: "Other" },
];

export interface GroceryItem {
  id: string;
  name: string;
  meal: GroceryMeal;
  qty: string | null;
  checked: boolean;
}

// ── Helpers ─────────────────────────────────────────────────────────────
export interface Day {
  date: string;
  index: number; // 1-based trip day
  city: City | "Travel";
  stay?: Stay;
  events: TripEvent[];
}

const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function tripDays({ stays, events }: Pick<Trip, "stays" | "events">): Day[] {
  const dates = [...stays.flatMap((s) => [s.checkIn, s.checkOut]), ...events.map((e) => e.date)].sort();
  if (!dates.length) return [];
  const start = toDate(dates[0]);
  const end = toDate(dates.at(-1)!);
  const out: Day[] = [];
  for (let t = start.getTime(), i = 1; t <= end.getTime(); t += 86_400_000, i++) {
    const date = new Date(t).toISOString().slice(0, 10);
    const stay = stays.find((s) => s.checkIn <= date && date < s.checkOut);
    const dayEvents = events.filter((e) => e.date === date);
    const travel = dayEvents.some((e) => e.kind === "drive");
    out.push({ date, index: i, city: travel ? "Travel" : stay?.city ?? "Tremblant", stay, events: dayEvents });
  }
  return out;
}

/** Which leg of the trip a spot belongs to, from where it is (Toronto / Montreal / Tremblant). */
export function cityOf(p: Place): City {
  if (p.lat > 45.9) return "Tremblant";
  return p.lng < -76 ? "Toronto" : "Montreal";
}

export function fmt(iso: string, opts: Intl.DateTimeFormatOptions) {
  return toDate(iso).toLocaleDateString("en-US", { timeZone: "UTC", ...opts });
}

export const nights = (s: Stay) => (toDate(s.checkOut).getTime() - toDate(s.checkIn).getTime()) / 86_400_000;

/** One leg in Google Maps, driving by default. */
export function legUrl(from: Place, to: Place, mode: "driving" | "walking" = "driving") {
  const q = new URLSearchParams({
    api: "1",
    origin: from.query ?? `${from.lat},${from.lng}`,
    destination: to.query ?? `${to.lat},${to.lng}`,
    travelmode: mode,
  });
  return `https://www.google.com/maps/dir/?${q}`;
}

/** Ordered stops for a day: start at where you slept, visit events, end at where you sleep. */
export function dayRoute(day: Day, days: Day[]): Place[] {
  const prev = days.find((x) => x.index === day.index - 1);
  const start = prev?.stay?.place ?? day.events[0]?.place;
  const stops: Place[] = [];
  if (start) stops.push(start);
  for (const e of day.events) {
    if (e.place) stops.push(e.place);
    if (e.to) stops.push(e.to);
  }
  if (day.stay) stops.push(day.stay.place);
  return stops.filter((p, i) => i === 0 || p.name !== stops[i - 1].name);
}

// ── Rough travel estimates ("vibes", not timetables) ─────────────────────
const km = (a: Place, b: Place) => {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

/** "~2h 15m" / "~45m" from an itinerary time field, else null. */
function parseDuration(s?: string | null): number | null {
  const m = s?.match(/^~?\s*(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?\s*$/);
  if (!m || (!m[1] && !m[2])) return null;
  return Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
}

/**
 * Minutes for one leg. Uses the itinerary's own time when a drive event covers exactly this
 * leg (e.g. "~6h"); otherwise straight-line distance with a detour factor and rough speeds:
 * walking for short hops, city driving, highway driving.
 */
export function estimateLegMinutes(a: Place, b: Place, events: TripEvent[], mode: "driving" | "walking" = "driving"): number {
  const d = km(a, b) * 1.3; // roads aren't straight
  if (mode === "walking") return Math.max(5, Math.round((d / 4.8) * 60));
  const known = events.find((e) => e.kind === "drive" && e.place?.name === a.name && e.to?.name === b.name);
  const fromItinerary = parseDuration(known?.time);
  if (fromItinerary) return fromItinerary;
  if (d < 1) return Math.max(5, Math.round((d / 4.8) * 60)); // just walk
  if (d < 25) return Math.round(8 + (d / 30) * 60); // city driving + parking
  return Math.round(10 + (d / 95) * 60); // highway (401 / 15 / 117)
}

/** 95 -> "1h 35m", 40 -> "40m" (rounded to 5 min). */
export function fmtMinutes(min: number): string {
  const r = Math.max(5, Math.round(min / 5) * 5);
  const h = Math.floor(r / 60), m = r % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}
