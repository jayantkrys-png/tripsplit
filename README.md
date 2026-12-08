# TripSplit

**Plan together. Travel further. Split fairly.**

TripSplit is a collaborative group trip planner, multi-stop itinerary builder, and deterministic expense settlement platform built for the **GDG IIT Patna × Hack2Skill** challenge.

- **Live App (Vercel):** https://tripsplit-rho-eight.vercel.app
- **Demo Video (Tella):** https://www.tella.com/video/tripsplit-app-demo-2z8p3dx9
- **Source Repository:** https://github.com/jayantkrys-png/tripsplit
- **Instant Evaluation:** Visit `/auth` and click **Continue as guest demo** to sign in as **Riya Sharma** with pre-seeded multi-stop trips (**Rajasthan, Slowly**, **Kerala Backwaters**, and closed **Goa with the College Gang**).

---

## Chosen Vertical & Persona

- **Vertical:** Collaborative Group Travel & Fair Expense Settlement (Consumer Productivity / Travel FinTech).
- **Target Personas:**
  - **Trip Admin** (e.g. *Aman Verma*): Creates trips, configures invite/approval policies, manages members and effective leave dates, applies explicit audited overrides for late joiners, and closes trips to lock edits and generate final settlement transfers.
  - **Trip Member** (e.g. *Riya Sharma*, *Karan Mehta*, *Neha Kapoor*): Joins via link or 6-character code, co-edits stops and travel modes, logs equal/exact/fixed expenses (or uses natural-language AI quick-fill), inspects running balances, and marks settlement transfers as paid.

---

## Demo Video

[![Watch the TripSplit Demo Video on Tella](docs/screenshots/workspace.jpg)](https://www.tella.com/video/tripsplit-app-demo-2z8p3dx9)

> **Watch the walkthrough on Tella:** [TripSplit App Demo](https://www.tella.com/video/tripsplit-app-demo-2z8p3dx9)

---

## Screenshots

| Landing & Editorial Hero | Trip Workspace & Interactive Route Map |
| --- | --- |
| ![TripSplit Landing](docs/screenshots/landing.jpg) | ![Trip Workspace Overview](docs/screenshots/workspace.jpg) |

| Shared Ledger & Running Balances | Trip Closure Analytics & Settlement |
| --- | --- |
| ![Expenses and Balances](docs/screenshots/expenses.jpg) | ![Settlement and Analytics](docs/screenshots/settlement.jpg) |

---

## System Architecture

```mermaid
flowchart TD
    UI["Next.js 15 App Router UI (React 19 + Tailwind v4)"] --> API["REST Route Handlers (Zod Validation + Auth Guard)"]
    API --> Perm["Server RBAC & Optimistic Concurrency (403 / 409)"]
    API --> Domain["Deterministic Financial & Itinerary Domain Engine (Integer Paise)"]
    Perm --> DB["Prisma ORM -> Neon PostgreSQL"]
    Domain --> DB

    API -.->|"Optional: GEMINI_API_KEY"| AI["Gemini AI Adapter (Quick-Fill Expense, Stop & Place Suggestions)"]
    AI -.->|"Timeout / Missing Key Fallback"| AIFallback["Deterministic Regex & Curated Corridor Fallback"]

    API -.->|"Optional: UNSPLASH_ACCESS_KEY"| Img["Unsplash Photography Adapter"]
    Img -.->|"Fallback"| ImgFallback["Curated Destination Photography"]

    UI -.->|"Geocoding"| Map["OpenStreetMap Nominatim + Route SVG"]
```

---

## Core Approach & Domain Logic

### 1. Late-Joiner & Early-Leaver Eligibility Logic

TripSplit records exact `joinedAt` timestamps when a member joins and `leftAt` timestamps when an admin marks a member as left. Every expense evaluates member eligibility against the expense date:

```mermaid
flowchart LR
    Exp["New or Edited Expense (date D)"] --> CheckJoin{"joinedAt > end of day D?"}
    CheckJoin -->|Yes| CheckOverride{"Admin explicitly overrides?"}
    CheckOverride -->|No| ExcludedJoin["Locked & Excluded by Default"]
    CheckOverride -->|Yes| IncludedAudit["Included + Logged in AuditLog (adminOverride = true)"]
    CheckJoin -->|No| CheckLeave{"leftAt < start of day D?"}
    CheckLeave -->|Yes| ExcludedLeft["Locked & Excluded (Left Before Expense)"]
    CheckLeave -->|No| Eligible["Eligible Participant (Persisted in ExpenseShare)"]
```

- **Persisted Shares:** Each expense writes its exact participant shares (`ExpenseShare`) at creation/edit time and is **never recomputed** from the current member list.
- **Worked Example (Seeded in `Rajasthan, Slowly`):**
  - **Jaipur hotel (`₹9,000`, Fixed, Day 1):** Paid by Aman, shared by Aman, Riya, Karan (`₹3,000` each).
  - **Day 2 dinner (`₹2,400`, Equal, Day 2):** Paid by Riya, shared by Aman, Riya, Karan (`₹800` each).
  - **Neha joins on Day 4** (`17 Feb 2027, 08:30`) → automatically excluded from Jaipur hotel and Day 2 dinner.
  - **Day 4 scooter rental (`₹1,200`, Equal, Day 4):** Paid by Karan, shared by all 4 (`₹300` each).
  - **Net Balances:** Aman `+₹4,900`, Riya `−₹1,700`, Karan `−₹2,900`, Neha `−₹300` (Total `₹12,600`, zero-sum).

### 2. Deterministic Money, Rounding & Settlement Flow

```mermaid
sequenceDiagram
    participant M as Trip Member / Admin
    participant S as Server API + Domain Engine
    participant DB as Neon PostgreSQL

    M->>S: POST / PUT Expense (title, amountMinor, splitType, version)
    S->>DB: Verify membership, trip not closed, and version match
    alt Stale version
        S-->>M: 409 Conflict ("Reload latest")
    else Version matches
        S->>S: Integer paise split (remainder +1 paisa to first N participants)
        S->>S: Assert sum(shares) === amountMinor
        S->>DB: Transaction: save Expense, ExpenseShare[], AuditLog, Notification
        S-->>M: Updated balances & audit trail
    end
    M->>S: POST /api/trips/:id/close (Admin only)
    S->>S: Greedy matching (largest debtor -> largest creditor)
    S->>DB: Lock trip & persist Transfer[] rows
    S-->>M: Redirect to /trips/:id/settlement
```

- **Zero Lost Paise:** All money is stored and computed in integer minor units (`amountMinor`). Splitting `₹100` (`10000` paise) 3 ways deterministically produces `3334`, `3333`, `3333` paise (`₹33.34 + ₹33.33 + ₹33.33 = ₹100.00`).
- **Payer's Own Share:** If the payer participates in an expense, their share counts toward their own consumption (`net = paid - consumed`), so they never owe it to themselves.
- **No LLM Financial Math:** AI adapters are strictly isolated to natural-language input parsing and travel suggestions; all financial arithmetic and settlement transfers run in deterministic TypeScript code (`src/lib/domain/`).

---

## Extra Features Implemented

1. **AI Quick-Fill Expense (`POST /api/ai/parse-expense`):** Describe an expense in plain English (e.g. *"Riya paid 2400 for dinner with Aman and Karan"*) inside the Add Expense drawer to pre-fill fields before review, with deterministic regex/keyword fallback when offline or without an API key.
2. **Route-Aware Stop & Place Suggestions (`POST /api/ai/suggest-stops`, `GET /api/stops/:sid/places`):** Suggests realistic intermediate stops tailored to your origin and destination in the Create Trip wizard, plus sights and local food suggestions per stop (via Gemini when configured, or curated regional data).
3. **Interactive Multi-Stop Route Map (`RouteMap.tsx`):** Plots every stop pin using OpenStreetMap Nominatim geocoding, renders travel-mode legs and distances, and provides one-click Google Maps directions.
4. **Dynamic Destination Photography (`images.ts`):** Fetches landscape travel photography via the Unsplash API when `UNSPLASH_ACCESS_KEY` is provided, falling back cleanly to curated Unsplash photos.
5. **Community, Friends-Only Open Trips & In-App Notifications:** Add friends by email or `@username`, discover friends-only open trips, approve/decline join requests, and track activity via the notifications inbox.
6. **Settlement Analytics, CSV Export & Privacy-Scoped UPI:** Category conic-gradient breakdown, day-wise spending columns, paid-vs-consumed bars, downloadable CSV summary, and UPI ID visibility restricted solely to members who owe you.
7. **Accessibility & Reduced Motion:** Skip-to-content link, visible focus rings, `>= 44px` mobile touch targets, `aria-live` status toasts, WCAG-compliant contrast, and honors both `prefers-reduced-motion` and the in-app **Interface motion** setting.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Instrument Sans (`next/font/google`)
- **Backend & Database:** Next.js Route Handlers, Zod validation, Prisma ORM, **Neon PostgreSQL**
- **Auth & Security:** Custom HMAC-SHA256 HTTP-only session cookies, `scrypt` password hashing with `crypto.timingSafeEqual`, server-side RBAC, optimistic concurrency (`409`), security headers (`nosniff`, `DENY`, `strict-origin-when-cross-origin`)
- **Testing & Deployment:** Vitest (unit & security/service tests), Playwright (Chromium E2E + mobile layout + contrast assertions), Vercel

---

## Local Setup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/jayantkrys-png/tripsplit.git
   cd tripsplit
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in `DATABASE_URL` and `DATABASE_URL_UNPOOLED` (PostgreSQL, e.g. Neon) and `SESSION_SECRET`.

3. **Generate Prisma client, push schema, and seed demo data:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Run locally:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | PostgreSQL pooled connection string (Neon / Supabase) |
| `DATABASE_URL_UNPOOLED` | Yes (Prisma push) | PostgreSQL direct connection string for `prisma db push` |
| `SESSION_SECRET` | Yes (Production) | Random 32+ char secret for HMAC-SHA256 session cookies |
| `NEXT_PUBLIC_APP_URL` | Recommended | Base URL used for invite links |
| `GEMINI_API_KEY` | Optional | Google Gemini API key for AI expense quick-fill & stop/place suggestions |
| `UNSPLASH_ACCESS_KEY` | Optional | Unsplash Access Key for dynamic destination photography |

---

## Verification & Scripts

- `npm run typecheck` — TypeScript static check (`tsc --noEmit`)
- `npm test` — Vitest suite (`tests/unit/domain.test.ts` and `tests/unit/security-and-service.test.ts`, covering worked example, `₹100 / 3` rounding, late-joiner lock & admin override, early-leaver exclusion, `409` stale version conflict, closed-trip write rejection, and `403` RBAC matrix)
- `npm run test:e2e` — Playwright Chromium suite (`tests/e2e/mvp.spec.ts`, covering Landing, How It Works calculator, Guest Demo end-to-end flow, contrast verification, and 375px mobile bottom navigation)
- `npm run build` — Production build (`prisma generate && next build`)

---

## Assumptions Made

- **No Money Movement:** TripSplit calculates settlement transfers and lets participants record "Paid" notes; actual payments happen outside the app (with optional UPI ID display for creditors).
- **Single Currency Per Trip:** Each trip uses one base currency (`INR`, `USD`, `EUR`, or `GBP`) without cross-currency FX conversion.
- **Closed Trips Are Read-Only:** Once an admin closes a trip, expenses and itinerary edits are locked to preserve settlement integrity.
- **Deterministic Greedy Settlement:** Matches largest debtor to largest creditor in deterministic sorted order to remove circular debts and reduce transfers without falsely promising mathematical NP-hard optimality.
- **Graceful External Degradation:** External AI, Unsplash, and OpenStreetMap services run behind adapters with strict timeouts and deterministic fallbacks so the core planning and splitting workflow never fails.
