# Timeline Event Manager

A single-user web app for managing events on an interactive timeline, built with Next.js (App Router), TypeScript, and the Simile Timeline library. Data is stored in a local SQLite database via `better-sqlite3`.

## Features

- Create an event by clicking a date on the timeline (opens a form pre-filled with that date)
- Create, update, and delete events through the API (`POST`/`PUT`/`DELETE /api/events`)
- Associate an event with a category (color) and/or a location
- Filter the event list by category, start date, and end date (server-side)
- Two-band Simile Timeline (month + year scales, synchronized)

## Technology Stack

- **Frontend / backend**: Next.js 16 (App Router, Turbopack) + React 19, TypeScript
- **Styling**: Tailwind CSS 4
- **Database**: SQLite, accessed with `better-sqlite3` (raw SQL, not the Prisma client)
- **Visualization**: Simile Timeline, loaded at runtime from its CDN

> Note: Prisma is a dev dependency and `prisma/schema.prisma` exists, but the app does not use the Prisma client for queries. The runtime schema is the DDL in `lib/db.ts`. See `IMPLEMENTATION-SUMMARY.md` for details.

## Setup

1. Install dependencies:
```bash
npm install
```
2. Start the development server:
```bash
npm run dev
```
3. Open [http://localhost:3000](http://localhost:3000)

The database file `prisma/dev.db` and its tables are created automatically the first time `lib/db.ts` is imported (on first request). No seed data is required to start.

### About categories and locations

There are **no endpoints to create categories or locations** — only `GET /api/categories` and `GET /api/locations`. The category and location dropdowns in the create/edit forms read from those endpoints, so they will be empty until rows are inserted into the database directly (e.g. a manual `INSERT` into `Category` / `Location` with `userId = 'user-000000000001'`). Events can still be created without a category or location.

## Usage

1. **Create an event** — click on a date in the timeline. A form opens with that date pre-filled; enter a title and any details, then submit.
2. **See events** — events render as colored markers on the timeline.
3. **Edit / delete** — the API supports `PUT` and `DELETE /api/events/[id]`. (See the "Current limitations" note below about the in-app edit/delete UI.)

## Project Structure

```
timeline-app/
├── app/
│   ├── page.tsx                 # Main (client) page: state + all fetch calls
│   ├── layout.tsx               # Root layout
│   ├── globals.css
│   └── api/
│       ├── events/route.ts      # GET list, POST create
│       ├── events/[id]/route.ts # GET/PUT/DELETE one event (also a date-style GET)
│       ├── categories/route.ts  # GET categories
│       └── locations/route.ts   # GET locations
├── components/
│   ├── Timeline/TimelineWrapper.tsx   # Wraps Simile Timeline
│   ├── modals/CreateEventModal.tsx    # Create form
│   ├── modals/EditEventModal.tsx      # Edit form
│   ├── modals/EventPopup.tsx          # Event detail popup
│   └── filters/EventFilters.tsx       # Search + category filter UI
├── lib/
│   └── db.ts                    # better-sqlite3 connection + table creation
├── prisma/
│   ├── schema.prisma            # Present but not used by the app
│   └── dev.db                   # SQLite database (auto-created)
├── types/index.ts               # Shared TypeScript types
└── public/                      # Static assets
```

There is no `src/` directory — the path alias `@/*` maps to the repository root.

## Database Schema

The tables (created by `lib/db.ts`) are:

- **User** — `id`, `username`, `email`, `passwordHash`, `createdAt` (defined but unused; there is no auth)
- **Category** — `id`, `name`, `color`, `userId`, `createdAt`
- **Location** — `id`, `name`, `address?`, `userId`, `createdAt`
- **Event** — `id`, `title`, `description?`, `startDate`, `endDate?`, `userId`, `categoryId?`, `locationId?`, `createdAt`

The `userId` column is always the fixed value `user-000000000001`. No foreign-key constraints are declared in the DDL.

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/events` | List events. Query params: `categoryId`, `startDate` (>=), `endDate` (<=). |
| POST | `/api/events` | Create an event. Body: `title`, `startDate`, and optional `description`, `endDate`, `categoryId`, `locationId`. |
| GET | `/api/events/[id]` | Get one event by id. If the segment looks like a date, returns events for that day. |
| PUT | `/api/events/[id]` | Partially update an event. |
| DELETE | `/api/events/[id]` | Delete an event. |
| GET | `/api/categories` | List categories for the user. |
| GET | `/api/locations` | List locations for the user. |

All routes assume the fixed user `user-000000000001` and require no authentication.

## Current limitations

- **No authentication / single user.** Every request uses the hardcoded `user-000000000001`.
- **Title search is not applied.** The page sends a `search` param, but the API does not read it — only `categoryId`, `startDate`, `endDate` are filtered server-side.
- **Filter dropdowns are placeholders.** The category/location dropdowns in the filter bar and in the create/edit forms are not yet populated with real data.
- **Event detail/edit popup is not wired.** The timeline's event-dot click handler looks for a `data-event-id` attribute that Simile's default event painter does not emit, so clicking a marker does not currently open the detail popup. Create/edit/delete work through the API and the create form.
- **Simile Timeline loads over `http://`**, not `https://`. On a secure (HTTPS) deployment the browser may block the mixed-content script.

## Future Enhancements

- [ ] Authentication and per-user data
- [ ] Endpoints + UI to create/edit/delete categories and locations
- [ ] Server-side title search
- [ ] Working event-dot click → detail/edit popup
- [ ] Serve the Simile Timeline locally (bundle `timeline-api.js`)
- [ ] Drag-and-drop event editing, recurrence, export/import, calendar view
