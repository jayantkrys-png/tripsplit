# TripSplit

**Plan together. Travel further. Split fairly.**

TripSplit is a shared workspace for group trips: build a multi-stop route, track expenses with join/leave time awareness, and see deterministic simplified transfers at settlement. TripSplit calculates settlement without moving money.

## Features

- **Accounts & Guest Demo:** Email + password authentication with HMAC-SHA256 HTTP-only session cookies, plus one-click Guest Demo mode (`Riya Sharma`) with a seeded trip.
- **Create Trip Wizard:** Guided 4-step flow (Basics, Route, Review, Invite) with live trip card preview, shareable invite link, and join code.
- **Multi-Stop Itinerary:** Add, edit, reorder, insert, and remove stops; per-leg travel modes (`train`, `bus`, `cab`, `flight`, `bike`, `walk`); mode confirmation prompts when legs change; transport comparison and place suggestions behind mocked adapters (all estimates clearly labelled).
- **Fair Expense Splitting:**
  - All money is stored and computed in **integer minor units (paise)** to prevent floating-point drift.
  - **Equal split:** Remainder paise are allocated deterministically (+1 paisa each to the first participants in stable member order). For example, `₹100` split 3 ways is `₹33.34`, `₹33.33`, `₹33.33` totaling `₹100.00`.
  - **Exact split:** Validated server-side so `sum(shares) === amountMinor`.
  - **Persisted shares:** Each expense stores its actual participant shares at write time and is never recomputed from the current member list.
  - **Late joiner & early leaver rules:** Members who joined after an expense date are excluded by default (admins can apply an explicit, audited override). Members who left before an expense date are excluded.
  - **Concurrency & soft deletes:** Optimistic locking (`version` check returning `409 Conflict` on stale edits) and soft-delete/restore with append-only audit logs.
- **Closure & Settlement:** Admin trip closure locks edits and generates deterministic greedy settlement transfers (largest debtor to largest creditor), plus category breakdown, day-wise spending, paid vs consumed bars, and CSV export.
- **Community, Notifications & Settings:** Friends and friend requests, friends-only open trips, in-app notifications, UPI ID visibility (shown only to members who owe you), and an Interface Motion toggle honoring `prefers-reduced-motion`.

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Instrument Sans (`next/font/google`)
- **Database:** Prisma ORM (SQLite for local development, PostgreSQL compatible)
- **Validation & Testing:** Zod, Vitest, Playwright

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables (copy `.env.example` to `.env`):
   ```bash
   cp .env.example .env
   ```

3. Generate Prisma client, push schema, and seed the demo database:
   ```bash
   npx prisma generate
   npm run db:push
   npm run db:seed
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `DATABASE_URL` | Prisma database connection string (SQLite locally; PostgreSQL in production) | `file:./dev.db` |
| `SESSION_SECRET` | Secret (16+ chars) for signing session cookies (required in production) | Dev fallback in non-production |
| `NEXT_PUBLIC_APP_URL` | Base URL used for invite links | `http://localhost:3000` |
| `GEMINI_API_KEY` | Optional Gemini API key for natural-language expense quick-fill & AI place suggestions | Deterministic fallback |
| `UNSPLASH_ACCESS_KEY` | Optional Unsplash Access Key for dynamic destination photography | Curated Unsplash fallback |

## Extra Features (Beyond Core MVP)

- **AI Quick-Fill Expense (`POST /api/ai/parse-expense`):** Describe an expense in plain English (e.g. *"Riya paid 2400 for dinner with Aman and Karan"*) to pre-fill title, amount, category, payer, and participants. Financial splits and rounding remain 100% deterministic integer-paise code.
- **AI Place & Food Suggestions (`GET /api/stops/:sid/places`):** Uses Gemini when `GEMINI_API_KEY` is configured (with curated fallback) to suggest sights and local food for any stop.
- **Interactive Multi-Stop Route Map:** Visualizes stops, travel-mode legs, distances, and one-click Google Maps directions using OpenStreetMap Nominatim geocoding.
- **Dynamic Destination Photography:** Uses Unsplash API when `UNSPLASH_ACCESS_KEY` is set, with curated Unsplash travel photography fallback.
- **Community & Open Trips:** Friends list, friend requests, and friends-only open-trip discovery with direct join or admin approval.
- **In-App Notifications & CSV Settlement Export:** Real-time in-app alerts, UPI ID visibility restricted to debtors, and downloadable settlement CSVs.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run typecheck` — Run `tsc --noEmit`
- `npm test` — Run Vitest unit & service tests
- `npm run test:e2e` — Run Playwright end-to-end tests
- `npm run db:seed` — Seed demo users, Rajasthan trip, expenses, and community data

## Open Decisions & Assumptions

- **Transport, map, and places providers:** Implemented behind adapter interfaces (`src/lib/adapters/`) with deterministic sample data; manual planning always works if providers are unavailable.
- **Delete permissions:** Payer and trip admin can soft-delete and restore expenses; all actions are recorded in the audit log.
- **Closed trips:** Read-only once closed by the trip admin.
- **Settlement algorithm:** Deterministic greedy largest-debtor to largest-creditor matching; reduces transfers and removes circular debts without claiming mathematical optimality.
- **Currency:** One base currency per trip with no cross-currency conversion.
- **Notifications:** In-app only; email and push channels are marked as planned for later.
