# Smart Milk

Smart Milk is an offline-first milk-delivery and customer-ledger app for local vendors (Phase 1).

A vendor can run a route, record deliveries and pauses, generate and finalise monthly bills, record payments, and share the bill as a PDF on WhatsApp with a UPI payment link — in **English, Hindi or Gujarati**, with or without a network connection. Two bill designs are available: a **modern invoice** and a **traditional Gujarati-ledger** format with morning/evening columns; pick one from Settings, with a sample preview of each.

## Project status

| Area | Status |
|---|---|
| Android app (`mobile/`) | Phase 1 feature-complete; debug APK built and tested on a physical device |
| Browser MVP (`index.html`) | Working reference implementation |
| Go API (`api/`) | Running development scaffold: business logic, REST endpoints and sync push/pull; in-memory store; auth and Postgres wiring pending |
| PostgreSQL schema (`api/migrations/001_init.sql`) | Written; not yet wired to the API |

See **[`Smart_Milk_Status_Update_2026-12-11.md`](Smart_Milk_Status_Update_2026-12-11.md)** (also available as PDF/HTML) for the manager-facing status update: delivered features, on-device test evidence, APK details, API behaviour once deployed, the pending roadmap, risks, and decisions needed.

## Repository layout

```
.
├── index.html, app.css, app.js, app_qrcode_lib.js   # Browser MVP (localStorage)
├── api/                                             # Go API + PostgreSQL schema
│   ├── cmd/server/                                  # HTTP server entrypoint
│   ├── internal/domain/                             # Billing/resolution rules + tests
│   ├── internal/server/                             # REST routes and handlers
│   ├── internal/store/                              # Store contract + in-memory implementation
│   └── migrations/001_init.sql                      # Target PostgreSQL schema
├── mobile/                                          # Expo / React Native Android app
│   ├── app/                                         # Expo Router screens
│   ├── src/                                         # Store, SQLite repo, sync, i18n, billing, theme
│   ├── android/                                     # Prebuilt native Android project
│   ├── dist/                                        # Test build output (APK not committed)
│   └── build-android.ps1                            # Standalone APK build script
├── shared/                                          # Frozen domain contract and shared types
├── components/                                      # HTML design-system reference
├── add_customer/, billing_monthly_overview/, ...    # Per-screen HTML design mockups
└── 01_End_to_End_Documentation.md                   # Full product/technical design
```

## Browser app

A static, offline-first reference implementation using browser local storage. Covers Today deliveries, customers/calendar/pauses, billing (generate/finalise/adjustments), payments/outstanding, statement + UPI QR/share/download, EN/HI/GU, light/dark, demo data and JSON/CSV export.

```powershell
python -m http.server 8000
# open http://localhost:8000/
```

## Android app

The product deliverable. Built with Expo Router, React Native and SQLite. All core flows work offline; the app stores a local snapshot plus an outbox of changes for later sync.

**Prerequisites:** Node.js 20 LTS, JDK 17, Android SDK, and a connected device or emulator.

```powershell
cd mobile
npm install
npx expo run:android          # build and run on a connected device
```

Build a standalone APK (debug-signed, arm64 by default):

```powershell
cd mobile
powershell -ExecutionPolicy Bypass -File .\build-android.ps1 -Install
# output: mobile/dist/smart-milk.apk
```

The generated APK is intentionally not committed. `mobile/dist/README-testing.md` contains install steps and a full test script for reviewers.

**Tested:** RMX3844 / Android 16 — welcome and language selection, EN/HI/GU switching, localized customer names, billing, both bill formats (modern invoice and traditional Gujarati ledger) shared as PDF through WhatsApp, and the Today screen layout in all three languages. Demo contacts use two test numbers only, so sharing during testing cannot message real customers.

## API

Go 1.22 + PostgreSQL 16 (Postgres store pending). The app talks to the API through `POST /v1/sync/push` and `GET /v1/sync/pull?cursor=`.

```powershell
cd api
go test ./...
$env:DEV_MODE='1'; $env:PORT='8080'; go run ./cmd/server
# health: http://localhost:8080/healthz
```

Optional local database:

```powershell
cd api
docker compose up -d
```

> **Development only:** the API currently uses an in-memory store, so data resets on restart, and there is no authentication or vendor scoping yet. Do not expose it publicly until those are implemented — see the status document.

## Documentation

- [`01_End_to_End_Documentation.md`](01_End_to_End_Documentation.md) — end-to-end product and technical specification.
- [`02_UI_UX_Design_Document.md`](02_UI_UX_Design_Document.md) — UI/UX specification.
- [`Smart_Milk_Status_Update_2026-12-11.md`](Smart_Milk_Status_Update_2026-12-11.md) — current status, deployment plan and roadmap.
- [`shared/domain.md`](shared/domain.md) — frozen business rules (billing, resolution, finalisation, adjustments).
- [`smart_milk_monsoon_teal_design_system.md`](smart_milk_monsoon_teal_design_system.md) — Monsoon Teal & Mist design system.

## Design rules

Monsoon Teal & Mist is the canonical palette. Status must always use **colour + icon + label** (never colour alone), and primary touch targets must be at least **48dp**.

## Recommended next steps

1. Implement the PostgreSQL store and wire it to the existing `Store` interface.
2. Add vendor authentication (OTP) and vendor scoping on every query.
3. Harden sync: batching, idempotency, per-record conflict results, automatic retry.
4. Add the missing endpoints (vendor profile, adjustments, reports, PDF statements).
5. Set up hosting, HTTPS, backups and monitoring.
6. Produce a release-signed build and move to Play Store internal testing.

The status document contains indicative effort estimates and the decisions needed to schedule this work.
