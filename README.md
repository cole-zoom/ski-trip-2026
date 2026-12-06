# Tremblant 2027 ⛷️

A private trip planner for our ski trip (Toronto → Montreal → Mont Tremblant, Jan 4–6, 2027): a day-by-day itinerary, the condo, driving routes for each day, a shared grocery list, and a budget split three ways.

Live at **https://ski-trip-2026.vercel.app**. No login: anyone with the link can view and edit.

## Features

Everything is editable in the app. No database edits needed.

| Page | What it does |
| --- | --- |
| **Itinerary** | Every day of the trip. **+ Add** (top right, or *Add to this day*) adds an item with a Google place search, so it shows on the map. Each item has **Edit** (change anything, including moving it to another day), up/down arrows to reorder, delete, a status (Booked / To book / Idea / No booking) and attachments. |
| **Map** | *Whole trip*: every stop on a Google map. *A single day*: Google's driving (or walking) route for each leg, with "Open in Google Maps". |
| **Stay** | The condo: dates, check-in/out times, address, confirmation, phone, price, notes and files. **Add stay** / **Edit** / delete. |
| **Groceries** | Shared shopping list by meal. Add items, tick them off at the store, tap one to edit it. |
| **Budget** | Booked vs. planned per category, a Per person / For 3 toggle, and editable categories, planned amounts and expenses (CAD or USD). |

On phones the app has its own layout with a bottom tab bar, and it can be added to the home screen.

## Stack

- **Next.js 16** (App Router, Cache Components) + **React 19** + **Tailwind CSS 4**, written in TypeScript
- **Neon**:
  - **Postgres** via Drizzle ORM and `node-postgres`, with the pool attached to Vercel Fluid compute
  - **Object Storage** (private `uploads` bucket) for attachments
- **Google Maps**: Embed API for day routes (free), Maps JavaScript API for the whole-trip view, and Places API (New) autocomplete when adding events and stays, all on one referrer-restricted key (GCP project `maplequery`)
- **Vercel** for hosting. PRs get preview deploys; merging to `main` deploys production.
- UI styled after [Attio](https://attio.com) (Inter only, light grays) with a glacier-blue accent. Forked from our Japan 2027 planner.

## How it's put together

```
src/
  app/
    (app)/            # pages: itinerary, map, stays, groceries, budget
    api/files/[id]    # attachment download → short-lived presigned URL
    actions.ts        # events, stays, statuses, attachments (server actions)
  components/         # Sidebar, TripMap, event/stay dialogs, Peak logo, …
  db/                 # Drizzle schema + pool
  lib/
    data.ts           # getTrip(): one cached read of the whole trip
    storage.ts        # Neon bucket client (created lazily)
    fx.ts             # CAD exchange rates (Frankfurter / ECB)
scripts/
  seed.ts             # full reseed from trip-data.local.ts (destructive)
  trip-data.local.ts  # PRIVATE trip data — gitignored, not in this repo
drizzle/              # SQL migrations
neon.ts               # Neon services for this project (Postgres, bucket)
```

### Data
All trip data lives in Neon Postgres. `getTrip()` reads it all at once and caches it under the `trip` tag, and every write calls `updateTag("trip")`.

Booking details (addresses, confirmation codes, phones, prices) are **not in this repo**. They live in the database and in the gitignored `scripts/trip-data.local.ts`, which only the seed scripts use.

## Local development

Prereqs: Node 22+, the [Neon CLI](https://neon.com/docs/cli) (`npm i -g neon`), and access to the Neon project.

```bash
npm install
neon login            # once
neon env pull         # writes DATABASE_URL, AWS_* into .env.local
npm run dev
```

Add the variables Neon doesn't write to `.env.local` yourself:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_GOOGLE_MAPS_EMBED_KEY` | Google key allowed for the Maps Embed, Maps JavaScript and Places (New) APIs, restricted to the production site and localhost:3000 / 3123 |

On **Vercel**, storage credentials are named `NEON_STORAGE_ENDPOINT`, `NEON_STORAGE_REGION`, `NEON_STORAGE_ACCESS_KEY_ID` and `NEON_STORAGE_SECRET_ACCESS_KEY`, because Vercel reserves the `AWS_*` names. The code reads `NEON_STORAGE_*` first and falls back to `AWS_*` locally.

### Database scripts

| Command | What it does |
| --- | --- |
| `npm run db:generate` | Create a migration from changes to `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations (uses the direct, non-pooled URL) |
| `npm run db:seed` | ⚠️ **Wipes** stays, events, budget, expenses, groceries and attachments, then reloads them from `scripts/trip-data.local.ts`. Anything changed in the app is lost. |

## Shipping changes

Work on a branch and open a PR. Vercel builds a preview for each PR, and merging to `main` deploys production. Note that previews use the same Neon branch as production, so run migrations carefully and keep them additive.

## Known limits
- **No login** by design: the link is the password. Don't post it publicly.
- **Drive times** on the map are rough estimates; the Google Maps link has live traffic.
- **Pin style:** the whole-trip map uses classic Google markers (deprecated but supported, with 12 months' notice before removal).
