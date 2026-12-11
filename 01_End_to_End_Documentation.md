# Smart Milk Delivery & Customer Management App
## End-to-End Technical Documentation

**Version:** 0.1 (Draft)
**Source:** Product Proposal, "Smart Milk Delivery & Customer Management App"
**Status:** For engineering review
**Companion document:** `02_UI_UX_Design_Document.md`

---

## Table of Contents

1. Purpose and Scope
2. Product Summary
3. Users and Roles
4. Feature Specification
5. System Architecture
6. Technology Stack
7. Data Model
8. Business Rules
9. Billing Engine
10. Offline-First and Sync Design
11. Backend API Specification (Go)
12. Mobile Application Specification (React Native)
13. Security, Privacy and Compliance
14. Localisation
15. Non-Functional Requirements
16. Project Structure
17. Development Environment and Configuration
18. Testing Strategy
19. Deployment and Operations
20. Delivery Roadmap
21. Future Expansion (Phases 2 to 4)
22. Risks and Mitigations
23. Open Questions and Assumptions
24. Glossary

---

## 1. Purpose and Scope

This document describes the complete technical scope for the first release of the Smart Milk Delivery & Customer Management App. It is the single reference for backend engineers building the Go API, mobile engineers building the React Native app, QA, and the product owner.

**In scope for Phase 1 (individual milk vendors):**

- Customer management
- Daily delivery recording (delivered, skipped, paused, extra quantity)
- Holidays and delivery pauses
- Monthly delivery calendar per customer
- Automatic monthly billing with payment tracking
- WhatsApp bill sharing with UPI QR code
- Offline-first operation with background sync and backup
- Gujarati and Hindi language support

**Out of scope for Phase 1:** multiple delivery agents, route management, bulk milk stock, dairy-level dashboards, fat/SNF billing, household services. These are covered in Section 21.

---

## 2. Product Summary

Small milk vendors (doodhwalas) and small dairy suppliers currently run their business from handwritten notebooks and WhatsApp messages. The app replaces this with a simple mobile-first system that:

1. Stores customer details, delivery addresses, daily quantity and agreed rate.
2. Lets the vendor record each day's deliveries in a few taps.
3. Produces a monthly calendar and automatically computes each customer's bill.
4. Shares a clean statement with the customer on WhatsApp, including a UPI QR code.
5. Tracks payments and outstanding balances.
6. Works without internet and syncs when connectivity returns.

The product must feel simple to a non-technical user. Every design decision is weighed against the vendor doing their daily work faster, not against feature breadth.

---

## 3. Users and Roles

### 3.1 Primary User: Vendor (Doodhwala)

- Owner-operator of a small milk route, typically 30 to 400 customers.
- Limited comfort with complex software. Likely to use an entry-level Android phone.
- Often works in Gujarati or Hindi. Reads numerals and simple English labels.
- Works early morning, with poor or intermittent connectivity.

### 3.2 Secondary User: Customer (Read-Only, Phase 1)

- Receives a WhatsApp statement from the vendor.
- Does not log in to the app in Phase 1.
- Pays via UPI using the QR code or UPI ID on the statement.

### 3.3 Future Roles (Phase 2)

- **Owner:** full access to the business.
- **Delivery Agent:** sees only assigned customers and records deliveries.

Phase 1 has a single role, **Vendor (Owner)**. The data model must still carry a `vendor_id` on every business record so that multi-role access can be added without migration pain.

---

## 4. Feature Specification

Feature IDs are used throughout this document and in the test plan.

### 4.1 Customer Management (CM)

| ID | Requirement | Priority |
|---|---|---|
| CM-01 | Add a customer with name, mobile number, delivery address, and optional notes. | Must |
| CM-02 | Edit and archive customers. Archived customers keep their history but are hidden from the daily list. | Must |
| CM-03 | Set the default daily milk quantity per customer (in litres, steps of 0.25 L). | Must |
| CM-04 | Set the milk rate per customer (rupees per litre) with an effective-from date. | Must |
| CM-05 | Configure billing preferences: billing cycle (calendar month), rounding rule, and whether to include the UPI QR on statements. | Must |
| CM-06 | View a customer's delivery history and payment history on one screen. | Must |
| CM-07 | Search customers by name or mobile number. | Should |
| CM-08 | Import customers from phone contacts. | Could |

### 4.2 Daily Delivery Management (DD)

| ID | Requirement | Priority |
|---|---|---|
| DD-01 | Show today's delivery list, sorted by a vendor-defined route order (default: alphabetical). | Must |
| DD-02 | Each row defaults to the customer's scheduled quantity for the day. | Must |
| DD-03 | Mark a delivery as **Delivered**, **Skipped**, or **Paused**, with one tap. | Must |
| DD-04 | Edit the quantity for a single customer and day (for extra milk or a reduced quantity). | Must |
| DD-05 | Record an extra delivery marked as `extra` so it is visible on the calendar and bill. | Must |
| DD-06 | Mark all remaining customers as Delivered in one action ("Mark rest delivered"). | Should |
| DD-07 | Support different quantities on different weekdays (weekly schedule template). | Should |
| DD-08 | Navigate to previous or future dates. Future dates may be pre-filled but not marked delivered. | Must |
| DD-09 | Edits to past dates are allowed, but are logged with an audit entry (see 8.6). | Must |

### 4.3 Holidays and Pauses (HP)

| ID | Requirement | Priority |
|---|---|---|
| HP-01 | Create a pause for a customer with a start date and an end date (inclusive). | Must |
| HP-02 | During a pause, no delivery is expected. Days in the pause are shown as paused and are not billed. | Must |
| HP-03 | A pause can be cancelled or shortened. | Must |
| HP-04 | Pauses may be applied to multiple customers at once (for example, a vendor's own holiday). | Should |

### 4.4 Monthly Delivery Calendar (MC)

| ID | Requirement | Priority |
|---|---|---|
| MC-01 | Display a month grid for one customer showing each day's status: delivered, skipped, paused, extra, or no record. | Must |
| MC-02 | Show total litres delivered for the month, updated live. | Must |
| MC-03 | Tapping a day opens that day's entry for editing (subject to DD-09). | Must |
| MC-04 | A summary view shows all customers' totals for the selected month. | Should |

### 4.5 Automatic Monthly Billing (MB)

| ID | Requirement | Priority |
|---|---|---|
| MB-01 | Generate a bill for a customer for a calendar month. | Must |
| MB-02 | Compute total litres from delivery records, including extra deliveries, and exclude skipped and paused days. | Must |
| MB-03 | Apply the rate in effect for each day (supports mid-month rate changes). | Must |
| MB-04 | Show the bill with: total litres, rate (or rate breakdown), amount, payments received in the period, carried-forward balance, and amount payable. | Must |
| MB-05 | Generate bills for all customers in one action. | Must |
| MB-06 | Finalise a bill, after which it is locked. Corrections create an adjustment line on the next bill. | Must |
| MB-07 | Keep all previous bills accessible. | Must |
| MB-08 | Track payments (date, amount, mode: cash, UPI, other) against bills. | Must |
| MB-09 | Show outstanding balances per customer and in total. | Must |

### 4.6 WhatsApp Bill Sharing (WS)

| ID | Requirement | Priority |
|---|---|---|
| WS-01 | Generate a clean monthly statement as a PDF or image. | Must |
| WS-02 | Statement contains: customer name, billing month, daily delivery summary, total litres, rate, payable amount, payments received, remaining balance, UPI QR code. | Must |
| WS-03 | Share the statement via the Android share sheet, which opens WhatsApp with the file attached. | Must |
| WS-04 | Pre-fill a short text message with the amount and due date. | Should |
| WS-05 | Generate a UPI QR code from the vendor's UPI ID and the payable amount. | Must |

### 4.7 Offline-First and Backup (OF)

| ID | Requirement | Priority |
|---|---|---|
| OF-01 | All daily operations (view list, mark delivery, edit quantity, add customer, record payment) work with no network. | Must |
| OF-02 | Changes are queued locally and synchronised automatically when connectivity returns. | Must |
| OF-03 | Sync is also triggered manually from the app. | Must |
| OF-04 | Data is backed up to the server on each successful sync. | Must |
| OF-05 | A vendor can restore data on a new device after login. | Must |
| OF-06 | Sync status is always visible (synced, pending, offline, error). | Must |

### 4.8 Account and Settings (AS)

| ID | Requirement | Priority |
|---|---|---|
| AS-01 | Sign up and log in with mobile number and OTP. | Must |
| AS-02 | Business profile: vendor name, business name, address, UPI ID, contact number. | Must |
| AS-03 | Language selection: Gujarati, Hindi, English. | Must |
| AS-04 | Default billing settings (rounding, statement footer text). | Should |
| AS-05 | Export all data (CSV and backup file). | Should |

---

## 5. System Architecture

### 5.1 High-Level Diagram

```
+---------------------------+            +-----------------------------+
|  React Native App         |            |  Go API (REST, JSON)        |
|  (Android first, iOS)     |  HTTPS     |  - Auth (OTP, JWT)          |
|                           | <--------> |  - Customers / Deliveries   |
|  UI layer                 |            |  - Billing engine           |
|  Domain layer             |            |  - Sync service             |
|  Local DB (SQLite)        |            |  - Statement generator      |
|  Sync queue               |            +--------------+--------------+
+---------------------------+                           |
                                                        v
                                        +-----------------------------+
                                        |  PostgreSQL                 |
                                        +-----------------------------+
                                        +-----------------------------+
                                        |  Object storage (S3-compat) |
                                        |  Statements, backups        |
                                        +-----------------------------+
                                        +-----------------------------+
                                        |  SMS / OTP provider         |
                                        +-----------------------------+
```

### 5.2 Architectural Principles

1. **Local-first:** the device database is the working copy during the day. The server is the durable copy and the sync hub.
2. **Stateless API:** the Go service holds no session state; authentication is via short-lived JWT access tokens and rotating refresh tokens.
3. **Tenant isolation:** every business table includes `vendor_id`. Every query is scoped to the authenticated vendor.
4. **Idempotent writes:** every client-created record has a client-generated UUID. Retrying a request never creates duplicates.
5. **Deterministic billing:** bills are computed from immutable delivery records and rates. Finalised bills are snapshotted.
6. **Modular monolith first:** a single Go service with clear internal packages. Extract services only when scale demands it.

---

## 6. Technology Stack

### 6.1 Backend

| Concern | Choice | Rationale |
|---|---|---|
| Language | Go 1.22+ | Performance, simple deployment as a single binary |
| HTTP framework | Chi (`go-chi/chi`) | Lightweight, idiomatic, middleware-friendly |
| Database | PostgreSQL 16 | Relational data, strong constraints, mature tooling |
| DB access | `pgx` v5 with `sqlc` | Type-safe generated queries, no heavy ORM |
| Migrations | `golang-migrate` | Versioned SQL migrations |
| Auth | OTP login, JWT (HS256 or RS256) | Phone-first users, stateless API |
| Validation | `go-playground/validator` | Struct-tag validation for request bodies |
| Config | Environment variables via `caarlos0/env` | Twelve-factor configuration |
| Logging | `log/slog` (JSON output) | Standard library, structured logs |
| PDF generation | `go-pdf/fpdf` or `chromedp` HTML-to-PDF | Statement rendering; decision in Section 23 |
| Object storage | S3-compatible (AWS S3, Cloudflare R2, or MinIO) | Statements and backups |
| Testing | `testing`, `testify`, `testcontainers-go` | Unit and integration tests against real Postgres |
| API docs | OpenAPI 3.1, generated and validated in CI | Shared contract with mobile team |

### 6.2 Mobile

| Concern | Choice | Rationale |
|---|---|---|
| Framework | React Native with Expo (managed workflow, development builds where needed) | Fast iteration, OTA updates, strong Android support |
| Language | TypeScript (strict mode) | Type safety across the codebase |
| Navigation | Expo Router | File-based routing |
| Server state | TanStack Query | Caching, retries, background refetch |
| Local database | `expo-sqlite` with Drizzle ORM | Reliable offline store, typed queries, migrations |
| Sync | Custom outbox pattern (Section 10) | Full control over conflict handling for this domain |
| Forms | React Hook Form with Zod schemas | Validation shared with business rules |
| Localisation | `i18next` with `react-i18next` | Gujarati, Hindi, English |
| Secure storage | `expo-secure-store` | Refresh token storage |
| Sharing | `expo-sharing` and `expo-print` or `react-native-view-shot` | Statement share sheet |
| QR code | `react-native-qrcode-svg` | UPI QR rendering |
| Date handling | `date-fns` with the `Asia/Kolkata` time zone | Consistent day boundaries |
| Testing | Jest, React Native Testing Library, Maestro for end-to-end | Unit, component, and device flows |

**Why not WatermelonDB?** It is a strong option, but `expo-sqlite` with Drizzle keeps the stack simpler for a small team and gives direct SQL control over the outbox and the monthly aggregates.

---

## 7. Data Model

All timestamps are stored as `timestamptz` in UTC. All calendar dates (delivery day, pause start) are stored as `date` in the business time zone, `Asia/Kolkata`. All IDs are UUIDv7 (time-ordered, generated on the client for offline-created records).

### 7.1 Entity Overview

```
Vendor 1 ---- * Customer 1 ---- * DeliveryEntry
                    |
                    +---- * RateCard
                    +---- * Pause
                    +---- * WeeklySchedule
                    +---- * Bill 1 ---- * BillLine
                                  |
                                  +---- * Payment
Vendor 1 ---- * AuditLog
Vendor 1 ---- * SyncChange (server-side change feed)
```

### 7.2 Tables

**vendors**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text | Vendor's name |
| business_name | text | Optional |
| mobile | text unique | E.164 format, +91 |
| address | text | |
| upi_id | text | Used for QR generation |
| language | text | `gu`, `hi`, `en` |
| created_at, updated_at | timestamptz | |

**customers**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id | uuid FK | Tenant key |
| name | text | Required |
| mobile | text | Optional, E.164 |
| address | text | |
| default_qty_l | numeric(6,2) | Litres; steps of 0.25 |
| billing_day_rounding | text | `none`, `nearest_rupee` |
| show_upi_qr | boolean | Default true |
| route_order | integer | Used for daily list ordering |
| is_archived | boolean | Default false |
| version | bigint | Optimistic concurrency |
| created_at, updated_at, deleted_at | timestamptz | Soft delete |

**rate_cards**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id, customer_id | uuid FK | |
| rate_per_litre | numeric(8,2) | INR |
| effective_from | date | Rate applies from this date |
| created_at | timestamptz | |

Rule: a customer has at most one rate card per effective date. The rate for a given day is the rate card with the latest `effective_from` that is on or before that day.

**weekly_schedules**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| customer_id | uuid FK | |
| weekday | smallint | 0 (Sunday) to 6 (Saturday) |
| qty_l | numeric(6,2) | Overrides default qty for that weekday |
| effective_from | date | |

**pauses**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| customer_id | uuid FK | |
| start_date | date | Inclusive |
| end_date | date | Inclusive, must be >= start_date |
| cancelled_at | timestamptz | Null if active |

**delivery_entries**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id, customer_id | uuid FK | |
| delivery_date | date | The day of delivery |
| status | text | `delivered`, `skipped`, `paused` |
| qty_l | numeric(6,2) | Quantity actually delivered; 0 when skipped or paused |
| is_extra | boolean | True for additional deliveries |
| note | text | Optional |
| source | text | `scheduled`, `manual`, `bulk` |
| version | bigint | |
| created_at, updated_at | timestamptz | |

Unique constraint: `(customer_id, delivery_date, is_extra)` where `is_extra = false`. Extra deliveries may coexist with the regular entry for the same day, so they are stored separately and summed in billing.

**bills**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id, customer_id | uuid FK | |
| period_start, period_end | date | Calendar month |
| total_qty_l | numeric(10,2) | Snapshot |
| amount_due | numeric(12,2) | Snapshot |
| previous_balance | numeric(12,2) | Carried forward |
| adjustments | numeric(12,2) | From corrections |
| amount_payable | numeric(12,2) | amount_due + previous_balance + adjustments |
| status | text | `draft`, `finalised`, `void` |
| finalised_at | timestamptz | |
| statement_key | text | Object storage key for the generated statement |

**bill_lines**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| bill_id | uuid FK | |
| line_date | date | |
| qty_l | numeric(6,2) | |
| rate | numeric(8,2) | Rate in force that day |
| amount | numeric(12,2) | qty_l x rate |
| kind | text | `regular`, `extra`, `adjustment` |

**payments**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id, customer_id | uuid FK | |
| bill_id | uuid FK | Nullable; unallocated payments allowed |
| amount | numeric(12,2) | |
| mode | text | `cash`, `upi`, `other` |
| paid_on | date | |
| reference | text | Optional UPI reference |
| created_at, updated_at | timestamptz | |

**audit_logs**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| vendor_id | uuid FK | |
| entity, entity_id | text | |
| action | text | `create`, `update`, `delete`, `finalise` |
| before, after | jsonb | |
| device_id | text | |
| occurred_at | timestamptz | |

**devices**

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | Generated on the device |
| vendor_id | uuid FK | |
| platform | text | `android`, `ios` |
| app_version | text | |
| last_seen_at | timestamptz | |

**refresh_tokens** and **otp_challenges** are standard auth tables; see Section 13.

### 7.3 Key Indexes

- `delivery_entries (vendor_id, delivery_date)`: daily list
- `delivery_entries (customer_id, delivery_date)`: calendar and billing
- `pauses (customer_id, start_date, end_date)`: pause lookup
- `rate_cards (customer_id, effective_from DESC)`: rate resolution
- `bills (customer_id, period_start)` unique for non-void bills

---

## 8. Business Rules

### 8.1 Effective Quantity for a Day

For a customer `C` and a date `D`, the effective state is resolved in this order:

1. If a `delivery_entries` row exists for `(C, D)` with `is_extra = false`, use it. This is the recorded truth.
2. Otherwise, if an active pause covers `D`, the state is `paused` with quantity 0.
3. Otherwise, if a weekly schedule exists for the weekday of `D`, use its quantity.
4. Otherwise, use `customers.default_qty_l`.

The state is **not** materialised for future days. It is computed on read. Only recorded entries are stored. This keeps the database small and avoids mass inserts when a schedule changes.

### 8.2 Extra Deliveries

An extra delivery is a separate row with `is_extra = true` and a positive `qty_l`. It is billed in addition to the regular quantity for that day.

### 8.3 Skipped and Paused Days

- Skipped: quantity 0, not billed.
- Paused: quantity 0, not billed.
- Both are shown on the calendar in distinct colours and labels (see Design Document).

### 8.4 Rates

- A rate applies to the day it covers, from `effective_from` onward.
- Mid-month rate changes are split into separate bill lines by rate.
- Rates are never edited retroactively. A correction to a past rate is recorded as a new rate card with an earlier `effective_from`, and the audit log records the change. (Open question OQ-04 covers whether this is allowed.)

### 8.5 Rounding

- `none`: amounts shown to two decimals.
- `nearest_rupee`: the final payable amount is rounded to the nearest whole rupee. Line amounts remain exact. The rounding difference appears as a separate line on the statement.

### 8.6 Changes to Past Records

- Editing a past delivery is allowed before the bill for that month is finalised.
- Every edit writes an audit log entry.
- After finalisation, the bill is locked. Changes to that month become an `adjustment` line on the next bill, with a reason note.

### 8.7 Archiving Customers

- Archiving hides the customer from the daily list and from new bill generation.
- History, bills and payments remain.
- An archived customer with an outstanding balance still appears in the outstanding report.

---

## 9. Billing Engine

### 9.1 Inputs

- Customer, billing period (calendar month), rate cards, pauses, weekly schedules, default quantity, recorded delivery entries, previous balance, payments, prior adjustments.

### 9.2 Algorithm

```
function generateBill(customer, month):
    days = each date from month.start to month.end

    lines = []
    for day in days:
        state = resolveEffectiveState(customer, day)   // Section 8.1
        if state.status == delivered:
            rate = rateFor(customer, day)              // Section 8.4
            lines.append(regular line: qty=state.qty, rate, amount=qty*rate)
        for extra in extrasOn(customer, day):
            rate = rateFor(customer, day)
            lines.append(extra line: qty=extra.qty, rate, amount=qty*rate)

    amountDue = sum(lines.amount)
    previous = outstandingBefore(customer, month.start)  // from prior finalised bill
    adjustments = sum(adjustmentsFor(customer, month))
    payments = paymentsIn(customer, month)
    payable = amountDue + previous + adjustments - payments
    apply rounding per 8.5
    return bill (status=draft) with lines
```

Notes:

- Lines for regular deliveries are grouped by rate and quantity for display, but stored per day to keep the audit trail exact.
- `payments` in the period reduce the payable. Payments are allocated to the oldest unpaid bill first (FIFO), which is the convention most vendors expect.
- Rounding is applied last, to the payable amount only.

### 9.3 Statement Contents

A statement is generated from a finalised bill. It contains:

1. Header: vendor business name, mobile, and UPI ID.
2. Customer name and billing month.
3. Daily summary: a compact calendar or a day-wise table with qty per delivered day, plus skipped and paused counts.
4. Totals: total litres, rate (or rate breakdown), amount due.
5. Previous balance, adjustments, payments received, amount payable.
6. UPI QR code and UPI ID (when `show_upi_qr` is enabled).
7. Footer: optional custom text and generation date.

The statement is rendered as an A5 or image-sized PDF, optimised for mobile reading. It must remain legible when forwarded through WhatsApp.

### 9.4 UPI QR Payload

The QR encodes a standard UPI intent URL:

```
upi://pay?pa=<vendor_upi_id>&pn=<vendor_name>&am=<payable>&cu=INR&tn=<month>-<customer_short_id>
```

- `am` is included only when the bill is finalised, so the amount is fixed.
- The URL is generated on the client for the on-screen QR and on the server for the statement PDF, from the same function, so they always match.

---

## 10. Offline-First and Sync Design

### 10.1 Local Database

The device stores all vendor data in SQLite with the same logical schema as the server. Each synced table has these extra columns:

- `sync_status`: `synced`, `pending`, `conflict`
- `server_version`: last known server version
- `local_updated_at`: device time of last change

### 10.2 Outbox

Every local write does two things in one SQLite transaction:

1. Applies the change to the business table.
2. Appends an entry to the `outbox` table with: `id` (UUID), `entity`, `entity_id`, `op` (`upsert` or `delete`), `payload`, `base_version`, `created_at`, `attempts`, `last_error`.

### 10.3 Push

1. The sync worker reads outbox entries in order, in batches of up to 100.
2. It sends `POST /v1/sync/push` with the batch.
3. The server applies each change idempotently, keyed by the outbox entry ID. A change already applied returns its prior result.
4. The server returns per-entry results: `applied`, `conflict` (with the current server record), or `rejected` (with a reason).
5. On `applied`, the device removes the outbox entry and updates `server_version`.

### 10.4 Pull

1. The device calls `GET /v1/sync/pull?since=<cursor>`.
2. The server returns changes from the `sync_changes` feed since the cursor, plus a new cursor.
3. The device applies changes in order, skipping any entity with a pending local change (local wins until pushed, then reconciled).

### 10.5 Conflict Resolution

Conflicts are rare because most records are keyed by natural keys (customer and date). Resolution rules:

| Entity | Rule |
|---|---|
| Delivery entry (same customer and date) | Last writer wins by device timestamp. Both values are kept in the audit log. |
| Customer profile | Field-level merge. Last writer wins per field. |
| Rate card | Append-only. No conflict possible; duplicate effective dates are rejected with a message to the vendor. |
| Payment | Append-only. Duplicates detected by `(vendor_id, amount, paid_on, mode, reference)` and flagged for review. |
| Finalised bill | Immutable. A push that tries to change it is rejected and the local copy is refreshed. |

The app shows a "Needs attention" count in the sync indicator when a conflict or rejection occurs. The vendor can open the item and choose to keep the device version or the server version.

### 10.6 Sync Triggers

- On app open
- On network reconnection (via NetInfo)
- After each local write, debounced by 10 seconds when online
- Manually, from the sync indicator
- Periodic background sync every 30 minutes while the app is foregrounded (Android background tasks may be limited)

### 10.7 Backup and Restore

- Every successful push is also a backup of the changed records.
- A full backup snapshot is generated nightly per vendor and stored in object storage, encrypted at rest.
- Restore on a new device: log in, then run a full pull. The pull is paged and resumable.
- A manual export (JSON or CSV) is available from Settings.

### 10.8 Sync Indicator States

| State | Meaning | Icon/Label (EN) |
|---|---|---|
| Synced | Outbox empty, last sync recent | "Synced" |
| Pending | Outbox has entries, online | "Syncing..." |
| Offline | No connectivity; outbox growing | "Offline. Saved on phone." |
| Attention | Conflicts or rejections exist | "Needs attention" |
| Error | Repeated failures | "Sync failed. Tap to retry." |

---

## 11. Backend API Specification (Go)

### 11.1 Conventions

- Base path: `/v1`
- Content type: `application/json; charset=utf-8`
- Auth: `Authorization: Bearer <access_token>` on all routes except auth endpoints
- Dates: `YYYY-MM-DD`. Timestamps: RFC 3339 UTC.
- Money: decimal strings (for example `"1250.00"`), never floats.
- Quantities: decimal strings in litres.
- IDs: UUID strings.
- Pagination: cursor-based (`?cursor=&limit=`), default limit 50, max 200.
- Errors: RFC 7807 problem details.

```json
{
  "type": "https://api.milkapp.example/problems/validation",
  "title": "Validation failed",
  "status": 422,
  "detail": "One or more fields are invalid.",
  "errors": [{ "field": "default_qty_l", "message": "must be a multiple of 0.25" }]
}
```

- Idempotency: write endpoints that create records accept an `Idempotency-Key` header, and the sync push endpoint uses outbox IDs.
- Rate limiting: per IP and per vendor, enforced at the gateway. OTP requests are limited to 3 per mobile number per 10 minutes.

### 11.2 Endpoints

**Authentication**

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/auth/otp/request` | Send OTP to mobile number |
| POST | `/v1/auth/otp/verify` | Verify OTP; returns access and refresh tokens; creates vendor on first login |
| POST | `/v1/auth/refresh` | Rotate refresh token |
| POST | `/v1/auth/logout` | Revoke refresh token |

**Vendor**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/vendor` | Get business profile |
| PATCH | `/v1/vendor` | Update profile, UPI ID, language |

**Customers**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/customers` | List (query: `q`, `archived`, cursor) |
| POST | `/v1/customers` | Create |
| GET | `/v1/customers/{id}` | Get one |
| PATCH | `/v1/customers/{id}` | Update (requires `version` in body) |
| POST | `/v1/customers/{id}/archive` | Archive |
| GET | `/v1/customers/{id}/rate-cards` | List rate history |
| POST | `/v1/customers/{id}/rate-cards` | Add rate card |
| GET | `/v1/customers/{id}/weekly-schedule` | Get weekly schedule |
| PUT | `/v1/customers/{id}/weekly-schedule` | Replace weekly schedule |

**Pauses**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/pauses` | List (query: `customer_id`, `active_on`) |
| POST | `/v1/pauses` | Create pause (one or many customer IDs) |
| PATCH | `/v1/pauses/{id}` | Shorten or cancel |

**Deliveries**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/deliveries?date=YYYY-MM-DD` | Daily list with resolved state for each customer |
| PUT | `/v1/deliveries` | Bulk upsert entries for a date |
| GET | `/v1/customers/{id}/calendar?month=YYYY-MM` | Month calendar with resolved states and totals |
| GET | `/v1/deliveries/summary?month=YYYY-MM` | All customers' totals for the month |

**Bills**

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/bills/generate` | Generate draft bills (body: `month`, optional `customer_ids`) |
| GET | `/v1/bills?month=&customer_id=` | List bills |
| GET | `/v1/bills/{id}` | Bill with lines |
| POST | `/v1/bills/{id}/finalise` | Lock the bill and create the statement |
| GET | `/v1/bills/{id}/statement` | Signed URL for statement PDF |
| POST | `/v1/bills/{id}/void` | Void a draft (not allowed when finalised) |

**Payments**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/payments?customer_id=` | List payments |
| POST | `/v1/payments` | Record payment |
| DELETE | `/v1/payments/{id}` | Reverse payment (audited) |

**Reports**

| Method | Path | Purpose |
|---|---|---|
| GET | `/v1/reports/outstanding` | Outstanding balances per customer |

**Sync and Backup**

| Method | Path | Purpose |
|---|---|---|
| POST | `/v1/sync/push` | Push outbox batch |
| GET | `/v1/sync/pull?cursor=` | Pull changes since cursor |
| POST | `/v1/backup/export` | Request full export (async; returns job ID) |
| GET | `/v1/backup/export/{job_id}` | Poll export status and download link |

### 11.3 Example: Bulk Delivery Upsert

Request:

```http
PUT /v1/deliveries
Authorization: Bearer <token>
Content-Type: application/json

{
  "delivery_date": "2026-12-08",
  "entries": [
    { "id": "0194f2a1-0b0c-7d3e-9a11-2f5c8e7b1a01", "customer_id": "c1...", "status": "delivered", "qty_l": "1.50", "is_extra": false, "version": 3 },
    { "id": "0194f2a1-0b0c-7d3e-9a11-2f5c8e7b1a02", "customer_id": "c2...", "status": "skipped", "qty_l": "0.00", "is_extra": false, "version": 0 }
  ]
}
```

Response (200):

```json
{
  "results": [
    { "id": "0194f2a1-0b0c-7d3e-9a11-2f5c8e7b1a01", "result": "applied", "version": 4 },
    { "id": "0194f2a1-0b0c-7d3e-9a11-2f5c8e7b1a02", "result": "applied", "version": 1 }
  ]
}
```

### 11.4 Example: Bill Generation Response

```json
{
  "id": "b7e...",
  "customer_id": "c1...",
  "period": { "start": "2026-11-01", "end": "2026-11-30" },
  "total_qty_l": "42.50",
  "amount_due": "1275.00",
  "previous_balance": "150.00",
  "adjustments": "0.00",
  "payments": "1000.00",
  "amount_payable": "425.00",
  "status": "draft",
  "lines": [
    { "date": "2026-11-01", "kind": "regular", "qty_l": "1.50", "rate": "30.00", "amount": "45.00" }
  ]
}
```

---

## 12. Mobile Application Specification (React Native)

### 12.1 Navigation Structure

```
Root
+-- Auth (if logged out)
|   +-- Welcome
|   +-- Enter mobile
|   +-- Enter OTP
|   +-- Business profile setup (first login)
+-- Main (tabs)
    +-- Today            (daily delivery list)
    +-- Customers        (list, search, add)
    |   +-- Customer detail
    |       +-- Calendar
    |       +-- Bills
    |       +-- Payments
    |       +-- Edit customer
    +-- Billing          (month selector, generate, outstanding)
    |   +-- Bill detail (share, finalise, QR)
    +-- Settings
        +-- Business profile
        +-- Language
        +-- Sync and backup
        +-- Export
```

### 12.2 Screen Inventory

| Screen | Purpose | Key Actions |
|---|---|---|
| Today | Daily delivery list | Mark delivered, skipped, paused; edit qty; add extra; mark rest delivered; change date |
| Customers | Directory | Search, add, open detail |
| Customer detail | Single customer overview | Calendar, bills, payments, pause, edit |
| Calendar | Month view per customer | Tap day to edit; view totals |
| Pause form | Create or edit pause | Select range; choose customers |
| Billing home | Monthly billing overview | Select month; generate; view outstanding |
| Bill detail | Single bill | Finalise; share statement; show QR |
| Payment form | Record payment | Amount, mode, date, reference |
| Settings | Configuration | Profile, language, sync, export |

Detailed visual and interaction specifications are in the UI/UX Design Document.

### 12.3 State Management

- **Server state:** TanStack Query, with query keys scoped by vendor and entity. Mutations write to local SQLite first and enqueue to the outbox; the query cache is invalidated from local data, not the network.
- **Local data:** read directly from SQLite through repository functions. A thin reactive layer re-runs queries when the outbox or business tables change.
- **UI state:** local component state or a small store (Zustand) for selected date, filters and transient UI.
- **Session:** access token in memory; refresh token in `expo-secure-store`.

### 12.4 Module Layout (Client)

```
src/
  app/                 Expo Router routes
  features/
    auth/
    customers/
    deliveries/
    calendar/
    pauses/
    billing/
    payments/
    settings/
    sync/
  domain/              Pure TypeScript business rules (no React, no I/O)
    schedule.ts        effective quantity resolution
    billing.ts         bill computation (mirrors server)
    rates.ts
    money.ts
    dates.ts
  data/
    db/                Drizzle schema, migrations, repositories
    outbox/
    api/               typed API client generated from OpenAPI
  i18n/
    locales/gu.json
    locales/hi.json
    locales/en.json
  components/          shared UI components
  theme/               design tokens
  lib/                 utilities
```

### 12.5 Shared Business Logic

The rules in `domain/` must match the Go service exactly. To guarantee this:

- The Go service and the mobile app both run the same golden test cases, stored as JSON fixtures in `/contracts/fixtures/billing/`.
- Any billing change requires updating the fixtures first.

### 12.6 Permissions and Device Features

| Permission | Purpose | When requested |
|---|---|---|
| Internet | Sync | Install (automatic) |
| Contacts (optional) | Import customers (CM-08) | When the vendor taps Import |
| Storage (Android, scoped) | Save exported statements and backups | When exporting |

---

## 13. Security, Privacy and Compliance

### 13.1 Authentication

- Login by mobile OTP. OTP is 6 digits, valid for 5 minutes, maximum 5 attempts.
- OTP codes are stored as salted hashes, never in plain text.
- Access token (JWT): 15-minute lifetime, claims: `sub` (vendor ID), `did` (device ID), `iat`, `exp`.
- Refresh token: 60-day lifetime, rotated on every use. Reuse of a rotated token revokes the whole token family.
- Tokens are never placed in URLs or logs.

### 13.2 Authorisation

- Every query filters by `vendor_id` from the token. There is no endpoint that accepts a vendor ID from the client.
- Object storage access uses short-lived signed URLs (15 minutes).

### 13.3 Data Protection

- TLS 1.2+ for all traffic. Certificate pinning is considered for a later release.
- Encryption at rest: managed by the database and object storage provider; backups encrypted with a server-held key.
- On device: the SQLite database is stored in the app sandbox. Consider SQLCipher (`expo-sqlite` supports encryption via a build option) for a later release, with the key in secure storage.
- Customer mobile numbers and addresses are personal data. Only the vendor has access. Customers do not have accounts in Phase 1.

### 13.4 Compliance Notes

- Applicable Indian law includes the Digital Personal Data Protection Act, 2023. The vendor acts as the data fiduciary for their customers' data, and the company acts as a processor. A privacy notice and a data processing agreement must be prepared before launch. This is flagged for legal review (see Section 23).
- The app does not handle money movement. Payments are made by the customer directly to the vendor via UPI. The app only records them. This keeps it outside payment-aggregator requirements. Legal review should confirm this.
- Statements are informational bills, not tax invoices. If GST applies to the vendor, a separate invoicing feature is needed. Milk is generally exempt from GST when sold as unbranded, unpacked milk, but this must be confirmed by a tax advisor before any invoice feature is built.

### 13.5 Logging and Monitoring

- No personal data (names, numbers, addresses, amounts) in application logs. Use customer IDs.
- Structured logs with request ID, vendor ID (hashed in shared logs), route, status, latency.
- Errors reported to an error tracker (for example Sentry) with PII scrubbing enabled.

---

## 14. Localisation

### 14.1 Languages

- **Gujarati (gu)** and **Hindi (hi)** are primary. **English (en)** is included for vendors who prefer it and for internal use.
- Default language is chosen on first launch from the device locale and can be changed in Settings.

### 14.2 Implementation

- All UI strings are keys in `i18n/locales/*.json`. No hard-coded strings in components.
- Plurals and number formats handled by i18next. Use Indian numbering (lakhs, crores) for currency, for example `₹1,25,000.00`.
- Numerals: use Western digits (0 to 9) by default for clarity; this is a design decision to confirm with the first pilot vendor (see Section 23).
- Dates: display as `8 Dec 2026` in English; localised month names in Gujarati and Hindi.
- Statements are generated in the vendor's selected language. Font support for Gujarati and Devanagari must be verified in the PDF renderer.
- Right-to-left is not required.

### 14.3 Translation Process

- Keys are authored in English. Gujarati and Hindi translations are reviewed by a native speaker who knows dairy and doodhwala vocabulary (for example, "litre", "bill", "holiday", "extra").
- Translation review is a release gate.

---

## 15. Non-Functional Requirements

| Category | Requirement |
|---|---|
| Performance | Today screen loads in under 1 second from local data with 400 customers. Marking a delivery responds in under 100 ms (local write). |
| API latency | p95 under 300 ms for read endpoints; under 800 ms for bill generation of 400 customers. |
| Offline | Full daily workflow functional for at least 14 consecutive days offline with no data loss. |
| Sync | Outbox of 1,000 pending changes syncs in under 60 seconds on a 4G connection. |
| Availability | 99.5% monthly for the API. |
| Device support | Android 9 (API 28) and above, 2 GB RAM minimum. iOS 16 and above. |
| App size | Under 40 MB installed on Android. |
| Accessibility | Minimum touch target 48 dp. Text scales with system font size up to 130%. Colour is never the only status indicator. |
| Scalability | Single vendor up to 2,000 customers. Platform up to 10,000 vendors in Phase 1. |
| Backup | Nightly full backup, 30-day retention. Restore tested monthly. |
| Data retention | Business records retained for 8 years (aligned with typical accounting practice; confirm with legal). |

---

## 16. Project Structure

### 16.1 Repository Layout

Monorepo recommended for contract sharing:

```
smart-milk/
  api/                         Go service
    cmd/
      server/main.go
    internal/
      auth/
      vendor/
      customers/
      schedule/                effective quantity logic
      deliveries/
      pauses/
      billing/                 bill engine
      payments/
      statements/              PDF and QR generation
      sync/
      backup/
      reports/
      platform/
        config/
        db/                    pgx pool, sqlc generated code
        httpx/                 router, middleware, problem details
        logging/
        storage/               S3 client
        otp/                   SMS provider adapter
    migrations/
    queries/                   sqlc SQL files
    test/
      integration/
    Makefile
    Dockerfile
  mobile/                      React Native app (Expo)
    app/
    src/
    assets/
    app.config.ts
    package.json
  contracts/
    openapi.yaml               API contract (source of truth)
    fixtures/
      billing/                 golden test cases shared by API and app
      schedule/
  docs/
    01_End_to_End_Documentation.md
    02_UI_UX_Design_Document.md
  infra/
    docker-compose.yml
    terraform/                 (later)
  .github/workflows/
```

### 16.2 Coding Standards

- Go: `gofmt`, `golangci-lint` with `errcheck`, `govet`, `staticcheck`, `revive`. No package-level mutable state. Errors wrapped with context.
- TypeScript: strict mode, ESLint, Prettier. No `any` without a comment explaining why.
- Commit messages: Conventional Commits.
- Branching: trunk-based with short-lived feature branches and PR review.

---

## 17. Development Environment and Configuration

### 17.1 Prerequisites

- Go 1.22+, `sqlc`, `golang-migrate`, Docker Desktop
- Node.js 20 LTS, npm or pnpm, Expo CLI
- Android Studio (emulator) and/or a physical Android device with Expo Go or a development build
- PostgreSQL 16 (via Docker Compose)

### 17.2 Local Startup

```bash
# 1. Infrastructure
docker compose -f infra/docker-compose.yml up -d postgres minio

# 2. API
cd api
cp .env.example .env
make migrate-up
make run

# 3. Mobile
cd mobile
npm install
npx expo start
```

### 17.3 Configuration (API)

| Variable | Purpose | Example |
|---|---|---|
| `APP_ENV` | `dev`, `staging`, `prod` | `dev` |
| `HTTP_ADDR` | Listen address | `:8080` |
| `DATABASE_URL` | Postgres connection | `postgres://...` |
| `JWT_SIGNING_KEY` | Token signing secret | (secret) |
| `ACCESS_TOKEN_TTL` | | `15m` |
| `REFRESH_TOKEN_TTL` | | `1440h` |
| `OTP_PROVIDER` | `console` (dev), `msg91`, `twilio` | `console` |
| `OTP_PROVIDER_KEY` | Provider credential | (secret) |
| `STORAGE_ENDPOINT`, `STORAGE_BUCKET`, `STORAGE_KEY`, `STORAGE_SECRET` | S3-compatible storage | |
| `BUSINESS_TZ` | Business time zone | `Asia/Kolkata` |
| `CORS_ORIGINS` | Allowed origins for admin tools | |
| `LOG_LEVEL` | | `info` |

### 17.4 Configuration (Mobile)

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | API base URL per environment |
| `EXPO_PUBLIC_SENTRY_DSN` | Error tracking |
| `APP_VARIANT` | `development`, `staging`, `production` |

---

## 18. Testing Strategy

### 18.1 Test Pyramid

| Layer | Scope | Tools | Target coverage |
|---|---|---|---|
| Unit (Go) | Schedule resolution, billing, rounding, validation | `testing`, `testify` | 90% on `billing` and `schedule` |
| Unit (TS) | `domain/` functions | Jest | 95% on `domain/` |
| Integration (Go) | Repositories and endpoints against real Postgres | `testcontainers-go` | All endpoints |
| Contract | OpenAPI validation; fixture parity between Go and TS | Spectral, shared fixtures | 100% of billing fixtures pass in both |
| Component (RN) | Screens and forms | RNTL | Key screens |
| End-to-end (device) | Daily workflow, offline, sync, share | Maestro on Android | Release-critical flows |

### 18.2 Critical Test Scenarios

**Billing**

- Customer with no deliveries for the month: amount zero.
- Pause spanning two months: days counted in the correct bill.
- Mid-month rate change: two rate lines, correct totals.
- Extra delivery on a skipped day: extra is billed, regular is not.
- Payment exceeding amount due: carries forward as credit.
- Rounding to nearest rupee with a negative balance.
- Finalised bill rejects a change; adjustment appears on the next bill.

**Offline and Sync**

- Mark 50 deliveries offline, restart app, reconnect: all applied once.
- Same customer-date edited on two devices: conflict rule applied, audit entry created.
- Network drops mid-batch: retry does not duplicate entries.
- Restore on a new device returns identical totals to the source device.

**Daily Operations**

- Mark rest delivered does not overwrite skipped or paused entries.
- Editing a past date after its bill is finalised is blocked with a clear message.

**Statements and Sharing**

- Statement renders Gujarati and Hindi text correctly.
- UPI QR decodes to the correct VPA and amount.
- Share sheet opens WhatsApp with the file on a device with WhatsApp installed; graceful fallback otherwise.

### 18.3 Device Test Matrix

| Device class | Android version | Priority |
|---|---|---|
| Entry-level (2 GB RAM) | Android 11 | Must test |
| Mid-range | Android 13 | Must test |
| Current flagship | Android 14/15 | Smoke |
| iPhone | iOS 17+ | Smoke (Phase 1 secondary) |

---

## 19. Deployment and Operations

### 19.1 Environments

| Environment | Purpose | Data |
|---|---|---|
| dev | Developer work | Synthetic |
| staging | Pilot rehearsal, QA | Anonymised or synthetic |
| prod | Live vendors | Real |

### 19.2 Release Pipeline

1. Pull request: lint, unit tests, contract checks, integration tests.
2. Merge to main: build Docker image, deploy to staging automatically.
3. Staging: Maestro device suite runs; manual QA on release candidate.
4. Production: manual approval. API rolled out via container platform with health checks.
5. Mobile: Android release via Play Console internal track, then staged rollout (10%, 50%, 100%). OTA updates via Expo for JavaScript-only changes; native changes require a new store build.

### 19.3 Hosting (Recommended)

- API: container on a managed platform (for example Render, Fly.io, Google Cloud Run, or AWS ECS). Choose based on the team's existing cloud accounts.
- Database: managed PostgreSQL with daily backups and point-in-time recovery.
- Storage: S3-compatible bucket with lifecycle rules.
- Region: Mumbai (`ap-south-1`) or Singapore for lowest latency from Gujarat.

### 19.4 Observability

- Metrics: request rate, error rate, latency, sync push/pull counts, outbox backlog reported by clients (aggregated), bill generation duration.
- Alerts: API error rate above 2% for 5 minutes; database CPU above 80%; OTP provider failures; backup job failures.
- Dashboards: API health, sync health, billing jobs.

### 19.5 Support Operations

- In-app "Send feedback" with device info and app version. No personal data attached automatically.
- Support tooling for the internal team to view a vendor's sync status and outbox size, without access to customer records unless the vendor consents.

---

## 20. Delivery Roadmap

Estimated for a team of 1 backend engineer, 1 mobile engineer, 1 designer (part-time), and 1 product owner. Durations are planning estimates and should be re-baselined after Sprint 1.

| Milestone | Scope | Duration (est.) |
|---|---|---|
| M0: Foundations | Repo, CI, infra, OpenAPI skeleton, design tokens, OTP login spike | 2 weeks |
| M1: Core data and API | Vendors, customers, rate cards, schedules, pauses, deliveries, calendar | 4 weeks |
| M2: Mobile daily ops | Auth, Today screen, customers, calendar, offline store, outbox | 4 weeks |
| M3: Billing and payments | Bill engine, fixtures, bill detail, payments, outstanding report | 3 weeks |
| M4: Statements and sharing | PDF statement, UPI QR, WhatsApp share, Gujarati and Hindi fonts | 2 weeks |
| M5: Sync and backup | Pull, conflicts, restore, nightly backup, export | 3 weeks |
| M6: Pilot | 3 to 5 pilot vendors, onboarding, bug fixing, translation review | 4 weeks |
| M7: Production release | Hardening, privacy notice, Play Store release | 2 weeks |

**Total:** approximately 24 weeks for Phase 1 at a planning level. The pilot (M6) is the key learning gate before scaling.

### 20.1 Definition of Done (Phase 1)

- All Must-priority requirements in Section 4 pass acceptance tests.
- Billing fixtures pass in both Go and TypeScript.
- A pilot vendor has run a full month (one billing cycle) with the app, with no manual correction needed for billing.
- Offline test (14 days, no data loss) passed on an entry-level device.
- Privacy notice and terms published in-app.

---

## 21. Future Expansion (Phases 2 to 4)

Included so the Phase 1 design does not block them.

| Phase | Scope | Design implication in Phase 1 |
|---|---|---|
| 2: Commercial dairies | Multiple delivery agents, agent-wise allocation, route management, bulk milk stock, milk issued vs delivered reconciliation, business reports and dashboards | `vendor_id` on all tables; `route_order` already present; add `agents` and `routes` tables later; stock ledger as a separate module |
| 3: Household utilities | Recurring services for families: milk, newspaper, laundry, maid, cook | Generalise `customers` to `accounts` and `deliveries` to `service_events` with a `service_type` column; keep the calendar and billing engine service-agnostic |
| 4: Advanced dairy | Fat and SNF-based billing, dairy product subscriptions, recurring product orders, advanced reports | Quantity model must allow a second dimension (fat %, SNF %) without breaking litre-based billing; rate card supports multiple rate bases |

**Architectural note:** to keep Phase 3 feasible, the billing engine should consume a generic "billable event" (date, quantity, unit, rate basis) rather than milk-specific fields. This is a small cost in Phase 1 with a large benefit later. Recommended.

---

## 22. Risks and Mitigations

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R1 | Vendors resist moving from notebooks | High | High | Pilot with a supportive vendor; onboarding by the team; import of existing customer lists; keep the screens minimal |
| R2 | Billing disagreement on first use | Medium | High | Golden fixtures; show the calculation on the statement; allow a preview before finalising |
| R3 | Data loss on a cheap phone | Medium | High | Outbox persistence; nightly backup; restore tested; export option |
| R4 | Sync conflicts confuse vendors | Medium | Medium | Natural keys; rare-conflict design; clear "Needs attention" UI |
| R5 | WhatsApp sharing limits (no direct API send) | High | Medium | Use share sheet with attachment; defer WhatsApp Business API to a later phase |
| R6 | Gujarati/Hindi font rendering in PDFs | Medium | Medium | Bundle fonts; test on real statements early in M4 |
| R7 | OTP delivery failures or cost | Medium | High | Multiple providers; allow login with a backup code; rate limits |
| R8 | Tax or legal obligations on statements or invoices | Medium | High | Legal and tax review before pilot; statements explicitly labelled as informational |
| R9 | Android background sync restrictions | High | Medium | Sync on open and on reconnect; manual sync; do not rely on background jobs |
| R10 | Scope creep toward phases 2 to 4 | High | Medium | Phase gate; the proposal's roadmap is the reference |
| R11 | Low-end device performance with 400+ customers | Medium | Medium | Paginated lists; indexed SQLite queries; performance test in M2 |

---

## 23. Open Questions and Assumptions

### 23.1 Open Questions

| ID | Question | Owner | Needed by |
|---|---|---|---|
| OQ-01 | Statement format: PDF or image? A5 or mobile-sized? | Product + Design | M4 |
| OQ-02 | PDF engine: Go-native (`fpdf`) or HTML rendering via headless Chrome? Chrome adds hosting weight; `fpdf` needs manual font handling. | Backend | M4 start |
| OQ-03 | Do vendors need to edit a rate after the month has started, and should that apply retroactively? | Product | M3 |
| OQ-04 | Is a payment allocated FIFO to the oldest bill acceptable, or do vendors want manual allocation? | Product | M3 |
| OQ-05 | Should Gujarati and Hindi numerals be used on statements, or Western digits only? | Pilot vendor | M4 |
| OQ-06 | Are customers' mobile numbers required, given that WhatsApp sharing needs them? | Product | M2 |
| OQ-07 | Do vendors work with a fixed route order, and how often does it change? | Pilot vendor | M2 |
| OQ-08 | Is a single phone number per vendor enough, or do some vendors run multiple routes on one account? | Product | M1 |
| OQ-09 | Legal and tax: is a statement an acceptable record, or will customers expect a GST-compliant invoice? | Legal and tax advisor | Before pilot |
| OQ-10 | Preferred OTP provider and budget per OTP | Product + Backend | M0 |
| OQ-11 | Hosting region and existing cloud accounts | Engineering lead | M0 |
| OQ-12 | Pricing and commercial model (subscription, per-customer, one-time) | Business | Before pilot |
| OQ-13 | Do customers need any self-service view in Phase 1, or is the WhatsApp statement sufficient? | Product | M3 |
| OQ-14 | Minimum supported Android version: is API 28 acceptable for the target market? | Mobile | M0 |

### 23.2 Assumptions

- A1: The vendor has an Android phone and a UPI ID. Customers pay via UPI.
- A2: Quantities are in litres, in steps of 0.25 L.
- A3: Billing cycle is the calendar month, time zone `Asia/Kolkata`.
- A4: A single vendor account per phone number. One vendor, one business.
- A5: The app does not collect payments or hold money.
- A6: English is used for internal development; UI copy is translated before pilot.
- A7: Deliveries are once per day. Multiple deliveries in a day are handled as one regular entry plus extras.
- A8: The proposal's features are the complete Phase 1 scope unless changed by the product owner.

---

## 24. Glossary

| Term | Meaning |
|---|---|
| Doodhwala | Local milk vendor (Hindi/Gujarati term) |
| Vendor | The business owner using the app |
| Customer | A household or person receiving milk |
| Delivery entry | A recorded outcome for one customer on one date |
| Extra delivery | Additional milk beyond the regular quantity on a given day |
| Pause | A date range in which no delivery is expected |
| Rate card | The price per litre for a customer from an effective date |
| Bill | Monthly statement of consumption and amount payable |
| Statement | The shareable, customer-facing rendering of a bill |
| Outbox | Local queue of changes waiting to sync |
| SNF | Solids-Not-Fat, a milk quality measure (Phase 4) |
| UPI | Unified Payments Interface, India's real-time payment system |
| VPA | Virtual Payment Address (UPI ID), for example `name@bank` |
| OTP | One-time password sent by SMS |
