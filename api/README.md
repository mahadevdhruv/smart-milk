# Smart Milk API (Go)

Phase 1 backend for Smart Milk.

## What's here

- `cmd/server` — HTTP server entrypoint.
- `internal/server` — `/v1` routes and handlers (customers, rates, deliveries, pauses, payments, bills, sync push/pull, import, health).
- `internal/domain` — frozen business rules ported from the validated MVP (billing, resolution, outstanding) with unit tests.
- `internal/store` — `Store` interface plus an in-memory implementation used for development and tests.
- `migrations/001_init.sql` — target PostgreSQL schema.
- `docker-compose.yml` — PostgreSQL 16 for local schema work.

## Run

```bash
# from api/
go test ./...
DEV_MODE=1 PORT=8080 go run ./cmd/server
```

Health check: `GET http://localhost:8080/healthz` — returns `db:false` while the in-memory store is in use.

## Environment

- `PORT` (default 8080)
- `DATABASE_URL` (PostgreSQL connection string; read but not yet used by the store)
- `DEV_MODE=1`

## Status and limitations

The endpoints are implemented and functional, but currently back onto an in-memory store:

- Data resets when the server restarts.
- There is no authentication and no vendor scoping — all data is global.
- Sync is last-write-wins; there is no per-record conflict response yet.
- Run the API privately (localhost, LAN, VPN or IP allowlist) until auth and Postgres persistence are in place.

## Next implementation steps

1. Add a PostgreSQL store (pgx/sqlc) implementing `store.Store`; run migrations on deploy; add integration tests.
2. Add auth (vendor login/OTP), token refresh, and vendor-scoping middleware on every query.
3. Harden sync: request batching, idempotency keys, per-entry `applied`/`conflict`/`rejected` results, pull pagination.
4. Add missing endpoints: vendor profile, adjustments list/create, reports, PDF statements.
5. Add request logging, rate limiting, CORS allowlist and error tracking.
