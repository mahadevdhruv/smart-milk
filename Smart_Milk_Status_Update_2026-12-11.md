# Smart Milk — Project Status Update

- **Date:** 11 December 2026
- **Prepared for:** Manager / project sponsor
- **Prepared by:** Development team
- **Subject:** Delivered features, on-device test results, current API status, and what is required to deploy on a server
- **Attached:** `mobile/dist/smart-milk.apk` (Android test build — install instructions in Section 4)

---

## 1. Bottom line

The product is **usable and testable today** as an Android app and as a browser app. A vendor can add customers, mark daily deliveries, handle pauses and corrections, generate and finalise monthly bills, collect payments, and share a fully formatted PDF bill on WhatsApp in **English, Hindi or Gujarati** - all without a network connection. Two printable bill designs ship in the Android app: a **modern invoice** and a **traditional Gujarati dairy ledger** with morning/evening columns, selectable from Settings with a sample preview of each.

The server side is **built but not production-ready**. The Go API runs, the business logic is implemented and tested, and the Android app can already push and pull changes from it. However, the API currently stores data in memory (it resets on restart), has no login/authentication, and does not yet separate one vendor's data from another. Those three items — **PostgreSQL persistence, authentication, and vendor scoping** — are the gate between "working demo" and "pilot with real customer data".

| Area | Status | Notes |
|---|---|---|
| Android app (deliverable) | **Done** | Installed and verified on a physical phone |
| Browser app (reference MVP) | **Done** | Runs locally; useful for desktop demos |
| Daily deliveries, customers, pauses, calendar | **Done** | Offline-first, saved on the device |
| Billing, finalisation, adjustments, payments | **Done** | Draft → finalise lock → adjustments |
| PDF bill sharing (EN/HI/GU) | **Done** | Two formats — modern invoice or traditional Gujarati ledger — shared via the Android share sheet |
| Local storage and offline outbox | **Done** | SQLite snapshot + queued changes |
| Go API — business logic and endpoints | **Partial** | Works, but on an in-memory store |
| PostgreSQL persistence | **Partial** | Schema and migrations written; store not wired |
| Authentication / vendor scoping | **Pending** | Not started; blocks public hosting |
| Production hosting, TLS, backups | **Pending** | Deployment recipe ready; not executed |
| Play Store release | **Pending** | Current APK is debug-signed for testing |

**Recommendation:** use the attached APK for a hands-on review and a small controlled pilot. Approve the backend production work (Section 7) before any real customer data is stored on a server.

---

## 2. What has been delivered

### 2.1 Android app (the deliverable to review)

Built with Expo / React Native, packaged as an installable APK. Everything is stored locally on the phone, so it works with no internet.

**Daily operations**
- **Today** screen lists the route with one-tap **Delivered** / **Skip** per customer, a quantity stepper, **+ Extra** litres, and live totals for delivered, skipped and litres.
- Date navigation (previous/next day) with localized accessibility labels for screen readers.
- **Customers** directory with cards showing name, mobile, default quantity, rate and outstanding balance.
- **Add / edit customer** captures English, Hindi and Gujarati names, mobile, address, default litres, per-litre rate, route order and opening balance, with a live `EN · हिंदी · ગુજરાતી` preview.
- **Customer detail** shows a monthly calendar where any day can be marked delivered, skipped, paused, corrected or given an extra delivery; rate changes are supported by effective date.

**Money**
- **Billing** generates or refreshes monthly draft bills from delivery history, with month navigation and totals for quantity, previous dues and amount payable.
- Bill detail shows total quantity, amount due, previous balance, adjustments, payments received in the period, rounding and final payable amount.
- **Finalise** locks a bill. Later corrections to a finalised month are posted as adjustments to the next bill rather than silently rewriting history.
- **Payments** can be recorded for a customer (amount, cash mode, optional reference) and immediately reduce the outstanding balance.
- **Bill sharing** renders a complete PDF statement — business name, customer name, period, every delivery line, all amounts, UPI ID and a UPI payment link — and opens the Android share sheet so the vendor can send it through WhatsApp, email or Drive.
- **Two bill formats, chosen with a sample.** Settings → **Bill format** shows a live sample of each design and saves the choice:
  - **Modern invoice** — clean A4 statement with an itemised table, totals panel and UPI block.
  - **Traditional ledger** — Gujarati-style two-panel dairy ledger (days 1–15 and 16–end) with **તા. / સવાર / સાંજ** columns, per-panel litre totals, amount paid, balance and a signature line. Regular deliveries map to the morning column; extras map to the evening column. The format can also be switched on the bill screen, just above **Share bill as PDF**.
- Bill sharing follows the selected language: the same PDF is generated in **English, Hindi or Gujarati**, including the customer's name in that script. Both bill formats use the selected language. The PDF is shared as a file with no text message.

**Language and accessibility**
- Full interface in **English / हिंदी / ગુજરાતી**, switchable instantly from Settings and from the welcome screen.
- Customer names are stored per language with English fallback when a translation is not filled in.
- Status is always shown as **colour + icon + label** (never colour alone), per the design rules.
- Touch targets are 48dp or larger; interactive icons carry accessibility labels.
- Welcome screen: first launch waits for the vendor to choose a language; return visits move to Today automatically after ~1.4 seconds.

**Data**
- **Settings** holds business profile, owner, mobile, UPI ID and language.
- **Export JSON** produces a complete backup file; **Import / merge** restores it.
- The sync endpoint is configurable in Settings, and **Sync now** pushes queued changes and pulls remote changes.

**Look and feel**
- Monsoon Teal & Mist palette applied consistently across light and dark mode.
- Custom app icon, splash screen and adaptive icon.

### 2.2 Browser app (reference MVP)

A static, offline-first web version of the same product using browser local storage: Today, customers, calendar, pauses, billing, payments, printable bills with UPI QR, a WhatsApp chat link, EN/HI/GU, light/dark, demo data and JSON/CSV export. It runs at `http://localhost:8000` and is useful for showing the flow on a laptop, but the **Android app is the deliverable**.

> The two apps share the same frozen business rules. The browser version is the validated reference; the Android version is the productised port with a proper local database.

### 2.3 Business rules already locked down

These are written once and implemented identically in the browser app, the Android app and the Go API (with unit tests on the Go side):

- A day's status resolves in order: explicit record → active pause → future/today "planned" → past unrecorded day treated as **delivered** at the scheduled quantity.
- Scheduled quantity = weekday override if set, otherwise the customer's default litres.
- Rate for a date = the latest rate card effective on or before that date.
- Bill payable = amount due + previous balance + adjustments − payments in period, then rounding applied last.
- Generating a bill creates or refreshes a **draft** and never overwrites a finalised bill.
- Finalised bills are locked; later changes become adjustments against the next month.

> **One business decision to confirm:** past days with no record are currently assumed delivered (this matches how most small vendors reconcile at month end). If the pilot should instead treat unmarked days as not delivered, it is a small rules change and can be decided before go-live. See Section 9.

---

## 3. On-device test evidence

Final verification was performed on a physical phone, not an emulator.

| Item | Detail |
|---|---|
| Device | RMX3844 |
| Android version | Android 16 |
| Test date | 11 December 2026 |
| Build tested | `smart-milk.apk`, built 16:09, `versionName 0.1.0`, `versionCode 1` |
| Install method | Uninstall → fresh install via ADB, to reproduce a true first launch |

| Test | Result |
|---|---|
| First launch shows welcome screen and stays until language is chosen | Pass |
| Language pills switch the whole welcome screen live (EN / HI / GU) | Pass |
| "Get started" enters Today | Pass |
| Return launch auto-advances to Today (~1.4 s) | Pass |
| Settings language switch updates tabs, headers, summaries, statuses, months, empty states | Pass |
| Customer names change script: Asha Patel → आशा पटेल → આશા પટેલ | Pass |
| Add-customer form shows EN / HI / GU name fields, live preview chips, correct Devanagari/Gujarati placeholders | Pass |
| Previous/next day and month accessibility labels are localized | Pass |
| Generate December bills for 3 demo customers | Pass |
| Bill detail amounts and status chips (colour + icon + label) | Pass |
| PDF layout (EN/HI/GU) renders business, customer, delivery lines, totals and UPI block | Pass |
| Traditional ledger template renders two half-month panels with તા./સવાર/સાંજ, totals, paid/balance and signature | Pass (generated HTML, EN/HI/GU) |
| Settings shows sample previews and persists the chosen bill format | Built; on-device re-check pending |
| Share PDF uses the selected format | Built; on-device re-check pending |
| PDF share opens the Android share sheet with a PDF file and no text body | Pass |
| Sharing to WhatsApp delivers a 2-page PDF document with no message text | Pass |
| Today card: Delivered / Skip sit in their own full-width row with no overlap | Pass (EN/HI/GU) |
| Demo customer and vendor numbers are limited to 9427149323 / 9714741372 | Pass |
| Switch back to English — UI and names restore | Pass |
| Force-stop and relaunch — data persists, app returns to Today | Pass |

**Demo values used:** 3 customers (Asha Patel, Meena Shah, Ravi Joshi), ₹60 per litre, December 2026 bills. Example: Asha Patel, 10.25 L, ₹615.00 payable.

---

## 4. The APK being shared

| Property | Value |
|---|---|
| File | `mobile/dist/smart-milk.apk` |
| Package | `com.smartmilk.app` |
| Version | `0.1.0` (versionCode 1) |
| Size | 32,237,169 bytes (~30.7 MiB) |
| SHA-256 | `5F44C1EFEB92998DDF9F74EC629F75FD0478329A37F1A19007FD2BDCD91AD0C1` |
| Signing | Debug key (test only) |
| Architecture | arm64 (64-bit ARM) |
| Minimum Android | Android 7.0 (API 24) and above |
| Internet needed? | No, for all core flows. Only for future sync. |

### 4.1 How to install

1. Copy `smart-milk.apk` to the phone (WhatsApp, email, Drive or USB).
2. Open it and allow **"Install unknown apps"** for the app you used to open the file when prompted. This is expected because the build is not yet distributed through the Play Store.
3. If Play Protect warns about an unknown developer, choose **Install anyway**. The build is debug-signed, not malware.
4. Open **Smart Milk** from the app drawer.

> The build is **arm64 only**. It runs on essentially all phones from the last several years. Very old 32-bit devices are not supported by this build.

### 4.2 Five-minute review script

1. On first launch, tap **हिंदी** then **ગુજરાતી** — the whole welcome screen switches. Choose **English** if preferred.
2. Tap **Get started**.
3. On **Today**, tap **Delivered** for Asha Patel, then **+ Extra** once. Watch the totals update.
4. Open **Customers → + Add**, type a name and see the `EN · हिंदी · ગુજરાતી` preview chips. Close without saving if you prefer.
5. Open **Billing**, choose December 2026, tap **Create / Refresh draft**, then open Asha Patel's bill.
6. Tap **Share bill as PDF**. The Android share sheet opens with the PDF; pick WhatsApp, choose a demo contact, and confirm the PDF arrives with no prefilled message.
7. Open **Bill format** on the bill (or **Settings → Bill format**), switch to **Traditional ledger**, and share again. The PDF should show the two half-month panels with **તા. / સવાર / સાંજ**, total litres, paid, balance and a signature line. Switch back to **Modern invoice** to compare.
8. In **Settings**, switch the language, open the bill again and share it — the PDF is generated in the new language, including the customer's name in that script, in both formats.
9. In **Settings**, tap **Export** to see the JSON backup, and **Sync now** to see the sync status message.

**Demo caveat:** this build ships with demo data. Uninstalling the app removes that data; use **Settings → Export** first if you want to keep anything you enter.

---

## 5. How it works today

### 5.1 Architecture

```mermaid
flowchart LR
    subgraph Phone["Android phone (works offline)"]
        UI["React Native UI<br/>EN / HI / GU"] --> STORE["App state<br/>(single source of truth)"]
        STORE --> SQLITE[("SQLite:<br/>app_state snapshot<br/>+ outbox")]
    end

    subgraph Server["Server (planned production)"]
        CADDY["Caddy / nginx<br/>HTTPS + TLS"] --> API["Go API<br/>/v1/*"]
        API --> PG[("PostgreSQL 16<br/>vendors, customers,<br/>deliveries, bills...")]
    end

    SQLITE -- "POST /v1/sync/push<br/>GET /v1/sync/pull" --> CADDY
```

Today the API box runs with an **in-memory store** instead of PostgreSQL: everything else in the diagram exists.

### 5.2 On the phone

- One reducer/store holds the whole app state. Every action updates state, then saves a JSON snapshot to SQLite (`app_state`) and appends an entry to the `outbox` table in the same step.
- The UI reads only from the store, so the app is fast and works with no connection.
- Billing and delivery resolution run on the phone using the frozen rules, so bills can be produced offline.
- **Export** writes the same state as a portable JSON file; **Import** merges it back.

### 5.3 Sync, as implemented

1. Each change is queued in the outbox with an entity type (`customer`, `rate_card`, `delivery_entry`, `pause`, `payment`, `adjustment`, `bill`), an operation and the full record.
2. **Sync now** sends the queued changes to `POST /v1/sync/push`.
3. The app then calls `GET /v1/sync/pull?cursor=<last>` to fetch changes made elsewhere since its last cursor.
4. Pulled changes are merged into local state and the new cursor is saved.
5. The local outbox is cleared after a successful push.

The server assigns a monotonically increasing cursor to every accepted change, which is what makes incremental pull possible.

**Current limitations of sync:** pushes are sent in one batch with no size cap; conflicts are resolved last-write-wins by record ID (there is no per-record conflict response or manual merge screen yet); there is no automatic background sync — the vendor taps **Sync now**. These are tracked in Section 7.

---

## 6. How the APIs will work once deployed on a server

### 6.1 Deployment shape

A single small Linux VM is enough for the pilot:

```
Internet
   │  HTTPS (443)
   ▼
Caddy or nginx  ── automatic TLS certificate
   │  reverse proxy to :8080
   ▼
Go API (Docker container)
   │  DATABASE_URL
   ▼
PostgreSQL 16 (Docker container, persistent volume)
```

- Docker Compose already exists for the database (`api/docker-compose.yml`, Postgres 16 with migrations mounted).
- The API reads `PORT`, `DATABASE_URL` and `DEV_MODE` from the environment.
- Caddy provides automatic HTTPS, which Android requires for non-local traffic.
- Backups: nightly `pg_dump` to object storage, plus a tested restore procedure.
- The API should **not** be exposed directly on port 8080; only the proxy should be public.

**Indicative running cost:** a 2 vCPU / 4 GB VM is typically ₹1,500–3,000 per month, plus a domain at roughly ₹800 per year. Exact pricing depends on the provider and region.

### 6.2 What happens on a normal day after deployment

1. The vendor marks deliveries on the phone. The app writes locally and queues the changes; no waiting on the network.
2. When the phone has internet, the vendor taps **Sync now** (later: automatically in the background).
3. The app sends the queued changes. The API applies them, writes them to PostgreSQL and records each one in the change log. (Today the same flow runs against the in-memory store.)
4. The API returns the count applied. The app clears those outbox entries.
5. The app pulls everything changed since its cursor — for example, a bill finalised on another device or a payment entered by an accountant — and merges it.
6. Bills can be generated on the phone offline, or generated server-side with `POST /v1/bills/generate`. Finalisation is enforced on both the phone and the server, so a locked bill cannot be overwritten.

This is an **offline-first** model, not a live-connection model: the phone is always the primary place work happens, and the server is the shared source of truth that devices reconcile with.

### 6.3 Endpoint catalogue

All routes are under `/v1` except the health check. **Important:** the endpoints below are implemented and return real results, but currently read/write the in-memory store, so they reset when the API restarts and they are not yet vendor-scoped.

| Method | Path | Purpose | Status |
|---|---|---|---|
| GET | `/healthz` | Liveness + whether a real DB is connected | Working (dev) |
| GET | `/v1/export/schema` | Reports the export format version | Working (dev) |
| GET | `/v1/customers` | List customers | Working (dev) |
| POST | `/v1/customers` | Create/upsert a customer | Working (dev) |
| GET | `/v1/customers/{id}` | Get one customer | Working (dev) |
| PUT | `/v1/customers/{id}` | Update/upsert a customer | Working (dev) |
| GET | `/v1/rates` | List rate cards | Working (dev) |
| POST | `/v1/rates` | Add a rate card | Working (dev) |
| GET | `/v1/deliveries` | List deliveries (filter by customer/date) | Working (dev) |
| POST | `/v1/deliveries` | Record/update a delivery | Working (dev) |
| GET | `/v1/pauses` | List pauses | Working (dev) |
| POST | `/v1/pauses` | Add a pause | Working (dev) |
| GET | `/v1/payments` | List payments (filter by customer) | Working (dev) |
| POST | `/v1/payments` | Record a payment | Working (dev) |
| GET | `/v1/bills` | List bills (filter by month/customer) | Working (dev) |
| GET | `/v1/bills/{id}` | Get one bill | Working (dev) |
| POST | `/v1/bills/generate` | Generate/refresh a draft bill | Working (dev) |
| POST | `/v1/bills/{id}/finalise` | Finalise and lock a bill | Working (dev) |
| POST | `/v1/sync/push` | Apply a batch of queued device changes | Working (dev) |
| GET | `/v1/sync/pull?cursor=` | Fetch changes since a cursor | Working (dev) |
| POST | `/v1/import` | Bulk import an export payload | Working (dev) |

**Verified locally:** `GET /healthz` returns `{"db":false,"ok":true,"service":"smartmilk-api"}`. `db:false` is deliberate — it tells us the memory store is in use. `go test ./...` passes (Go 1.22.2).

### 6.4 Endpoints still to be added

| Area | What is missing | Why it matters |
|---|---|---|
| Auth | `POST /v1/auth/otp/request`, `POST /v1/auth/otp/verify`, session/refresh | No login exists; anyone who can reach the API can read/write |
| Vendor | `GET/PUT /v1/vendor`, device registration | Profile currently lives only on the phone |
| Scoping | Vendor-ID middleware on every query | Today all data is global; two vendors would see each other's records |
| Adjustments | `GET/POST /v1/adjustments` | Adjustments can only arrive through sync/import today |
| Statements | Server-rendered PDF statement endpoint | Bills are currently rendered on-device as a PDF + UPI link |
| Reports | Route sheet, monthly collection, outstanding report | Needed for day-to-day operations at scale |
| Admin | Backup/restore triggers, audit export | Ops and support |
| Hardening | Rate limiting, request logging, error tracking, CORS allowlist | Required before public exposure |

### 6.5 Sync contract (target behaviour)

- **Idempotency:** every outbox entry carries a client-generated ID; re-sending the same change must not duplicate it.
- **Cursor:** the server returns a cursor with every pull; clients store it and ask only for what is newer.
- **Conflicts:** target behaviour is per-record result (`applied` / `conflict` with the server record / `rejected` with a reason), with a simple "keep mine / keep server" prompt on the phone. Today it is last-write-wins.
- **Batching:** target is batches of up to 100 changes with retry/backoff; today a single batch is sent.
- **Validation:** quantity steps, rate positivity, bill locking and date rules are enforced server-side, not trusted from the client.

### 6.6 Security posture — read before hosting

The current API has **no authentication**. It is safe only on a development machine, a private LAN, or behind a VPN/IP allowlist. It must not be exposed to the public internet with real data until login and vendor scoping are in place. That is the single most important item in the pending list.

Production target: mobile OTP login → short-lived access token + refresh token → every request scoped to the authenticated vendor → HTTPS only → secrets in environment/secret manager → audit log on sensitive actions (the `audit_logs` table already exists in the schema).

---

## 7. What is pending

Effort is **indicative for one developer** and excludes review/QA waiting time. It is meant for planning, not as a commitment.

### Phase A — Make the backend production-safe (highest priority)

| # | Item | Detail | Indicative |
|---|---|---|---|
| A1 | PostgreSQL store | Implement the `Store` interface against Postgres (pgx/sqlc), run migrations on deploy, integration tests | 4–5 days |
| A2 | Auth + OTP | Request/verify OTP, token issue/refresh, logout, device registration | 4–5 days |
| A3 | Vendor scoping | Attach `vendor_id` to every read/write; reject cross-vendor access; seed vendor on signup | 2–3 days |
| A4 | Sync hardening | Batch cap, idempotency keys, per-entry results, conflict prompt, retry/backoff, pull pagination | 4–6 days |
| A5 | Missing endpoints | Vendor profile, adjustments list/create, reports, statement PDF | 4–6 days |
| A6 | Ops | Structured logs, error tracking, rate limits, CORS allowlist, health/readiness checks | 2–3 days |
| A7 | Test coverage | Postgres integration tests, sync round-trip tests, negative/security tests | 3–4 days |

**Phase A total: roughly 5–6 working weeks.** This is the work that turns the demo API into something that can hold real customer data.

### Phase B — Pilot readiness (can overlap with A)

| # | Item | Detail | Indicative |
|---|---|---|---|
| B1 | Hosting | Provision VM, domain, TLS, Docker Compose, staging + production environments | 2–3 days |
| B2 | Backups | Nightly database dump, retention, documented and rehearsed restore | 1–2 days |
| B3 | App configuration | Production API URL as a build setting (not typed by the vendor), environment switching | 1 day |
| B4 | Background sync | Automatic sync on connectivity/app foreground, visible queue/error state | 2–3 days |
| B5 | Crash reporting | Sentry (or equivalent), basic usage analytics with consent | 1–2 days |
| B6 | Release build | Generate a proper release keystore, signed release APK/AAB, versioning policy | 1–2 days |
| B7 | Pilot data | Decide start-clean vs import from the MVP JSON export; run a migration dry run | 1–2 days |

**Phase B total: roughly 2–3 working weeks.**

### Phase C — Store release and growth (after pilot)

| # | Item | Detail | Indicative |
|---|---|---|---|
| C1 | Play Store | Play Console account, listing, screenshots, privacy policy, data-safety form, internal → closed → production tracks | 1–2 weeks incl. review |
| C2 | Product gaps | Bulk WhatsApp reminders, route sheet printing, advanced reports, customer read-only portal (Phase 2) | 3–5 weeks |
| C3 | iOS | Build, TestFlight, App Store review | 2–3 weeks |
| C4 | WhatsApp Business API | Optional paid upgrade from click-to-chat to template messages and delivery status | scoping needed |

### Not started, explicitly out of scope for now

- Customer-facing login/app (Phase 2 in the product document).
- Multi-staff roles and permissions.
- Accounting/Tally integration.
- Route optimisation or GPS tracking.

---

## 8. Risks and limitations to be aware of

| # | Risk / limitation | Impact | Mitigation |
|---|---|---|---|
| 1 | APK is **debug-signed** | Not publishable; some devices warn on install | Fine for review/pilot; release keystore in Phase B |
| 2 | API has **no auth and no vendor scoping** | Cannot safely hold real multi-vendor data | Do A2/A3 before public hosting; keep it private until then |
| 3 | API data is **in memory** | Restart loses server data | A1; until then the phone remains the source of truth |
| 4 | No **automatic background sync** | Vendor must tap Sync now | B4 |
| 5 | Conflicts are **last-write-wins** | A concurrent edit can overwrite another | A4; low risk with a single vendor device |
| 6 | **Uninstall loses local data** | Demo data and any trial entries disappear | Settings → Export first; real deployments use server sync + backup |
| 7 | Bill sharing is **manual** through the share sheet | Vendor picks WhatsApp and taps send; no automated delivery | By design; no Business API cost. Upgrade optional later |
| 8 | Past unrecorded days count as **delivered** | Month-end totals assume milk was left | Matches common practice; confirm or change before pilot (Section 9) |
| 9 | Names need **manual transliteration** | Hindi/Gujarati name may fall back to English if not filled | Form captures all three; preview shows exactly what will be sent |
| 10 | **Android/arm64 only** in this build | No iOS, no 32-bit devices | iOS is Phase C; arm64 covers current phones |
| 11 | Demo seed data (3 customers, ₹60/L) | Not the manager's real data | Add real customers in-app, or wait for import tooling (B7) |

---

## 9. Decisions needed

1. **Pilot scope and vendor.** Which real vendor(s), for how long, and what "success" looks like (e.g. 2 weeks, 20 customers, bills sent on WhatsApp with zero manual corrections). *Needed before Phase A/B scheduling.*
2. **Hosting and ownership.** Approve a single VM + managed domain, or use an existing cloud account. Who owns billing, DNS and access? *Recommended: one small VM, Caddy for TLS, nightly backups.*
3. **Login method.** Mobile OTP is recommended for vendors. Is an OTP SMS provider account available, or should the pilot use a PIN/password until SMS is procured?
4. **Release path.** Confirm: review APK now → closed pilot via APK → Play Store internal testing at the end of Phase B. Or publish to Play Store earlier?
5. **Starting data.** Start the pilot clean, or import the existing browser MVP data? If importing, we need a representative export to test the migration.
6. **Unmarked past days.** Keep "assume delivered" (current rule), or switch to "assume not delivered"? This materially affects month-end bills.
7. **Launch target date.** A date lets us sequence Phase A (backend safety) before any real data is entered.

---

## 10. Appendix

### A. Local run commands (for the technical reviewer)

```powershell
# Browser MVP
cd C:\dhruvapps\milk_delivery
python -m http.server 8000        # open http://localhost:8000

# Go API
cd C:\dhruvapps\milk_delivery\api
go test ./...
$env:DEV_MODE="1"; $env:PORT="8080"; go run ./cmd/server
# health: http://localhost:8080/healthz

# Database (optional, for schema work)
docker compose up -d              # Postgres 16 + migrations from ./migrations

# Android app
cd C:\dhruvapps\milk_delivery\mobile
npx tsc --noEmit
.\build-android.ps1 -Install
```

To point a development build at a local API, open **Settings → API base URL** and enter `http://<your-PC-LAN-IP>:8080`, then tap **Sync now**.

### B. Example API calls

```bash
# Health
curl http://localhost:8080/healthz

# Create a customer
curl -X POST http://localhost:8080/v1/customers \
  -H "Content-Type: application/json" \
  -d '{"id":"c1","vendorId":"v1","name":"Asha Patel","defaultQty":1,"mobile":"+919427149323"}'

# Push one queued change
curl -X POST http://localhost:8080/v1/sync/push \
  -H "Content-Type: application/json" \
  -d '{"changes":[{"entity":"customer","op":"upsert","payload":{"id":"c1","name":"Asha Patel","defaultQty":1}}]}'

# Pull changes after cursor 0
curl "http://localhost:8080/v1/sync/pull?cursor=0"

# Generate and finalise a bill
curl -X POST http://localhost:8080/v1/bills/generate \
  -H "Content-Type: application/json" \
  -d '{"customerId":"c1","month":"2026-12","today":"2026-12-11"}'
```

### C. Where things live

| Path | Contents |
|---|---|
| `mobile/` | Android app (Expo / React Native), SQLite store, i18n, billing rules |
| `mobile/dist/smart-milk.apk` | The test build being shared |
| `mobile/dist/README-testing.md` | Install and test guide for the APK |
| `api/` | Go API, domain rules + tests, memory store, Postgres schema |
| `api/migrations/001_init.sql` | Full target schema (vendors, customers, rate cards, pauses, deliveries, bills, payments, adjustments, audit logs, sync outbox) |
| `api/docker-compose.yml` | Postgres 16 for local/schema work |
| `api/internal/server/server.go` | All implemented `/v1` routes |
| `api/internal/domain/` | Billing/resolution rules with unit tests |
| `app.js`, `index.html`, `app.css` | Browser MVP |
| `shared/domain.md` | Frozen business rules |
| `01_End_to_End_Documentation.md` | Full product and technical design |
| `02_UI_UX_Design_Document.md` | UI/UX specification |

### D. Glossary

- **Outbox** — a queue on the phone of changes not yet sent to the server. Lets the app work offline and sync later.
- **Cursor** — a number marking how far a device has read the server's change log; used to fetch only new changes.
- **Draft bill** — a bill that can still be regenerated while deliveries are being corrected.
- **Finalised bill** — a locked bill; later changes are recorded as adjustments, preserving the original document.
- **Offline-first** — the app reads and writes local data first and reconciles with the server when connectivity allows.

---

*Prepared 11 December 2026. The attached APK is a test build for review; it is not the final store release.*
