# Timeline Event Manager — Implementation Summary

This document describes what the code in this repository **actually does**. It corrects earlier drafts of these docs, which described a multi-user, authentication-backed version that is not implemented.

## Overview

A single-user timeline application built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, and the Simile Timeline library. Events are stored in a local SQLite database (`prisma/dev.db`) accessed with `better-sqlite3` and raw SQL.

There is **no authentication and no multi-user support**. A single fixed user id, `user-000000000001`, is hardcoded in the page and in every API route.

## What is implemented

- **Event creation** — clicking a date on the timeline opens `CreateEventModal`, pre-filled with that date. Submitting posts to `POST /api/events`.
- **Event CRUD via API** — `POST /api/events` (create), `GET /api/events/[id]` (read), `PUT /api/events/[id]` (partial update), `DELETE /api/events/[id]` (delete), `GET /api/events` (list with filters).
- **Category / location assignment** — events may reference a `categoryId` and/or `locationId`.
- **Reference data (read-only)** — `GET /api/categories` and `GET /api/locations`. There is no create endpoint for either.
- **Server-side filtering** on the list endpoint — by `categoryId`, `startDate` (>=), and `endDate` (<=).
- **Timeline visualization** — a two-band Simile Timeline (month scale + synchronized year scale).

## Technology stack

- Next.js 16.4.6 (App Router, Turbopack)
- React 19 / react-dom 19
- TypeScript (strict)
- Tailwind CSS 4
- better-sqlite3 (database driver)
- Simile Timeline (visualization, loaded at runtime)
- Prisma 8 (dev dependency only — see "Database")

## Project structure

Flat layout, **no `src/` directory**. The `@/*` path alias maps to the repository root.

```
timeline-app/
├── app/
│   ├── page.tsx                 # Client page: owns all state and makes every fetch call
│   ├── layout.tsx               # Root layout
│   ├── globals.css
│   ├── favicon.ico
│   └── api/
│       ├── events/route.ts      # GET list, POST create
│       ├── events/[id]/route.ts # GET/PUT/DELETE one event (+ a date-style GET), and a duplicate POST
│       ├── categories/route.ts  # GET categories
│       └── locations/route.ts   # GET locations
├── components/
│   ├── Timeline/TimelineWrapper.tsx
│   ├── modals/CreateEventModal.tsx
│   ├── modals/EditEventModal.tsx
│   ├── modals/EventPopup.tsx
│   └── filters/EventFilters.tsx
├── lib/db.ts
├── prisma/schema.prisma
├── prisma/dev.db
├── types/index.ts
└── public/                      # SVG assets only
```

## Database

Data access is **raw SQL through `better-sqlite3`**, set up in `lib/db.ts`:

- Opens `prisma/dev.db` (resolved from `process.cwd()`) and enables the `foreign_keys` pragma.
- On **first import**, `initializeDb()` runs `CREATE TABLE IF NOT EXISTS` for `User`, `Category`, `Location`, and `Event`, plus several indexes. Importing `@/lib/db` therefore has the side effect of creating the schema.
- The runtime schema is defined by the DDL string in `lib/db.ts`.

`prisma/schema.prisma` and the Prisma client are present in the project but **not used by the application code** for queries. The Prisma schema and the `db.ts` DDL also diverge (e.g. `db.ts` adds `createdAt` to `Category`/`Location`; the Prisma models do not have it). Treat `lib/db.ts` as the source of truth for the running database.

Tables (per `lib/db.ts`):

```sql
User     (id, username, email, passwordHash, createdAt)
Category (id, name, color, userId, createdAt)
Location (id, name, address, userId, createdAt)
Event    (id, title, description, startDate, endDate, userId, categoryId, locationId, createdAt)
```

Indexes: `Category_userId`, `Location_userId`, `Event_userId`, `Event_startDate`, `Event_categoryId`, `Event_locationId`. No foreign-key constraints are declared in the DDL.

## API routes

All routes use the fixed `CURRENT_USER_ID = 'user-000000000001'` and require no authentication.

### `/api/events`
- **GET** — lists the user's events with `LEFT JOIN`s to `Category` and `Location`. Applies optional filters `categoryId`, `startDate` (>=), `endDate` (<=). Ordered by `startDate`. Note: it does **not** read a `search` param, even though the page sends one.
- **POST** — validates `title` and `startDate`, inserts, and returns the created event with its category/location joined in.

### `/api/events/[id]`
- **GET** — if the id segment looks like a date, returns the events for that day; otherwise returns the single event by id.
- **PUT** — partial update of `title`, `description`, `startDate`, `endDate`, `categoryId`, `locationId`.
- **DELETE** — deletes by id.
- **POST** — present, but a duplicate of the create handler in `/api/events` and not part of the intended routes.

### `/api/categories` and `/api/locations`
- **GET** only — list the user's categories / locations ordered by name.

### Response shape
Event rows are returned with `category` and `location` expanded into objects (e.g. `{ id, name, color }` / `{ id, name, address }`), matching the `Event` type in `types/index.ts`.

## Frontend

- `app/page.tsx` is a client component that holds all state (`events`, modal open flags, `selectedEvent`, `selectedDate`, `filters`) and performs all `fetch` calls. It loads events on mount and whenever `filters` change.
- `components/modals/CreateEventModal.tsx` and `EditEventModal.tsx` are form components. Each fetches `/api/categories` and `/api/locations` to populate its dropdowns.
- `components/filters/EventFilters.tsx` debounces (300 ms) and reports `{ searchTerm, categoryId }` up to the page.
- `components/modals/EventPopup.tsx` exists but is not rendered by the page.

## Timeline integration

`components/Timeline/TimelineWrapper.tsx`:

- Injects `<script src="http://simile.mit.edu/timeline/api/timeline-api.js">` at runtime (note: **http**, not https) and initializes the timeline on load.
- Creates two bands: a month-scale band (70% width) and a year-scale band (30% width) synchronized to the first band.
- Renders events into band 0's event source using `Timeline.DefaultEventSource.Event`, then calls `paint()`.
- Wires a band click handler that calls `onDateClick` (used to open the create form) and an event-dot click handler that looks for a `.t-line-event` element with a `data-event-id` attribute.

## Known gaps / not currently working

These are honest limitations of the current code, not bugs introduced recently:

1. **Title search is a no-op** — the `search` param is sent by the page but not applied by the API.
2. **Category / location dropdowns are empty** — there is no way to create them, and the filter-bar dropdowns are placeholder `<option>`s only.
3. **Event-dot detail/edit popup is not reachable** — Simile's default event painter does not emit `data-event-id`, so the dot-click handler (and the edit flow reached from the popup) does not fire. Editing/deleting is still possible through the API.
4. **`EventPopup.tsx` and part of `TimelineWrapper`'s internal modal/state are unused** — scaffolding that is not wired into the page.
5. **Mixed-content risk** — the Simile script is loaded over `http://`.

## Future enhancements

- [ ] Authentication and per-user data
- [ ] Endpoints + UI for creating/editing/deleting categories and locations
- [ ] Server-side title search
- [ ] Working event-dot click → detail/edit popup
- [ ] Bundle the Simile Timeline locally instead of the CDN
- [ ] Drag-and-drop editing, recurrence, export/import, calendar view
