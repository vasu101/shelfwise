# 02 — Technical Architecture: Shelfwise

> **Status:** Approved for build · **Version:** 1.0 · **Date:** 2026-12-21
> Scope comes from `01_PRODUCT_BRIEF.md`. UI behaviour comes from `03_UI_UX_SPECIFICATION.md`. Process comes from `04_CODEX_EXECUTION_PLAN.md`.
> **This file is the source of truth for the API contract (§7) and the database schema (§5).** Code must match it. To change it, follow 04 §9.

---

## 1. Architectural decisions (ADR summary)

| ID | Decision | Reason | Trade-off accepted |
|---|---|---|---|
| AD-01 | **One modular monolith.** A Spring Boot app serves the REST API *and* the built React SPA from the same origin. | One deployable, no CORS, first-party `SameSite=Lax` cookies, one Docker image. Matches a solo developer. | Frontend and backend deploy together. |
| AD-02 | **Local-first client.** IndexedDB (Dexie) is the UI's source of truth for pantry and shopping data. A coalescing outbox pushes changes, and a cursor pulls them. | Offline in the shop/kitchen is a core requirement (F08). Instant UI. Hides hosting cold starts. | We must implement and test a sync protocol (§6). |
| AD-03 | **Last-writer-wins by client modification time. Deletes are final.** | Single-user data on a few devices, so conflicts are rare. LWW is easy to explain and test. | Simultaneous edits to the same item on two offline devices keep only the later one. |
| AD-04 | **Session-cookie auth** (Spring Security + Spring Session JDBC, 30-day idle timeout). | Simplest secure option for a same-origin SPA. Sessions survive restarts and Render spin-down. No token storage in JS. | Requires a CSRF token (§9). |
| AD-05 | **Spring JDBC (`JdbcClient`) + Flyway.** No JPA. | Sync needs `INSERT … ON CONFLICT` and sequence-based versions, which plain SQL expresses clearly. No lazy-loading or dirty-checking surprises. Easy for Codex to verify. | More hand-written mapping code. |
| AD-06 | **Package-by-feature modules, verified by Spring Modulith** (`ApplicationModules.verify()` in a test). | A test fails when one module reaches into another's internals. This is the main guard against architecture drift. | One extra test dependency. |
| AD-07 | **RFC 9457 `ProblemDetail` for every error**, with a stable `code` property. | Spring supports it natively. One error shape for the frontend. | None material. |
| AD-08 | **No Redis, queues, brokers, microservices, Kubernetes, or object storage.** Background work = `@Scheduled` in the same process. | No MVP requirement needs them (01 §6). | Single instance only. In-memory rate limiting resets on restart. |
| AD-09 | **Hosting: Render web service (Docker) + Neon Postgres.** | Free tiers exist for both. Render's free Postgres expires after 30 days, so the DB goes on Neon (§10). | Render free tier cold-starts (about 1 minute). The offline-first UI masks it. |
| AD-10 | **API types are generated** from the backend's OpenAPI (springdoc) into a committed TS file. Zod is used only for *form/input* validation. | Prevents frontend/backend drift without hand-maintaining two schemas. | The generation step must be rerun after any API change (CI checks this). |

---

## 2. Technology versions

"Fact" = confirmed in a cited source on 2026-12-21. "Rec" = our recommendation, to be confirmed during setup with the commands in 04 §3. **Codex must record the exact resolved versions in `docs/VERSIONS.md` during M0 and not upgrade majors afterwards.**

| Component | Version policy | Status / evidence |
|---|---|---|
| Java | **25 (LTS)** | Rec. Spring Boot 4.2 docs state Java 17 minimum and compatibility up to Java 26 ([system requirements](https://docs.spring.io/spring-boot/4.2/system-requirements.html)). |
| Spring Boot | **Latest 4.2.x GA**. If start.spring.io doesn't offer 4.2 GA, use latest **4.1.x**. **Do not use 4.0.x.** | Fact: 4.1.2 released 2026-10-23 ([spring.io](https://spring.io/blog/2026/10/23/spring-boot-4-1-2-available-now/)). 4.2.0 GA reported 2026-11-19 by secondary sources only. 4.0 OSS support ends 2026-12-31 ([endoflife.date](https://endoflife.date/spring-boot)). |
| Spring Modulith | 2.x line compatible with the chosen Boot | Fact: 2.0 GA targets Boot 4 ([docs](https://docs.spring.io/spring-modulith/reference/2.0/verification.html)). |
| springdoc-openapi | 3.x line compatible with the chosen Boot minor | Fact: 3.x targets Boot 4 ([GitHub](https://github.com/springdoc/springdoc-openapi)). Confirm the minor-version match in its release notes. |
| PostgreSQL | **17** (local Docker, Testcontainers, Neon) | Rec. Same major everywhere. |
| Flyway, Testcontainers, HikariCP, Jackson | Managed by the Spring Boot BOM. Never pin these manually. | Rec. |
| Node.js | Current **LTS** (24.x at time of writing) | Rec. Verify with `node -v` against nodejs.org. |
| React | **19.x** (19.3 current) | Fact: [react.dev blog, 2026-09-09](https://react.dev/blog/2026/09/09/react-19-3). |
| Vite | **8.x** | Fact: Vite 8 (Rolldown) released March 2026, 8.1 in June 2026 ([vite.dev](https://vite.dev/blog/announcing-vite8-1)). |
| vite-plugin-pwa | **≥ 1.3** (adds the Vite 8 peer dependency) | Fact: [release notes](https://newreleases.io/project/npm/vite-plugin-pwa/release/1.3.0). |
| Others (Tailwind, shadcn, Motion, Router, Query, Dexie…) | See 03 §2 | — |

---

## 3. System overview

```
┌──────────────────────── Browser / installed PWA ────────────────────────┐
│ React 19 SPA (Vite build)                                               │
│  UI (shadcn/ui + Tailwind + Motion)                                     │
│   │ reads (useLiveQuery)          │ online-only reads (TanStack Query)  │
│   ▼                               ▼                                     │
│  Dexie / IndexedDB  ◄──────►  Sync engine ──── fetch /api/v1/sync/* ──┐ │
│  items, shoppingEntries,      (outbox, cursor,                        │ │
│  catalog, outbox, meta        triggers: online/focus/30s/after write) │ │
│  Service worker (Workbox via vite-plugin-pwa): precache app shell     │ │
└───────────────────────────────────────────────────────────────────────┼─┘
                                         HTTPS, same origin, cookie+CSRF │
┌─────────────────────── Render web service (1 container) ──────────────▼─┐
│ Spring Boot 4 (Java 25)                                                 │
│  /            → static SPA (index.html, hashed assets, sw.js)           │
│  /api/v1/**   → auth · user · catalog · sync · pantry(insights) [· push]│
│  /actuator/health                                                       │
│  @Scheduled: purge processed ops (daily) [N1: push digest, every 15 min]│
└───────────────────────────────────────┬─────────────────────────────────┘
                                        │ JDBC (TLS), Hikari pool ≤ 5
                              ┌─────────▼─────────┐
                              │ Neon PostgreSQL 17 │
                              └────────────────────┘
```

---

## 4. Backend module structure

Base package `app.shelfwise`. Each direct sub-package is a Spring Modulith **module**. Only types in a module's root package are public API. Sub-packages named `internal` are private.

```
backend/src/main/java/app/shelfwise/
├── ShelfwiseApplication.java
├── common/        # ProblemDetail handler, error codes, RequestIdFilter, Clock bean, SpaForwardController
├── auth/          # SecurityConfig, AuthController, LoginAttemptLimiter, CurrentUser resolver
├── user/          # UserService (public), MeController; internal/UserRepository
├── catalog/       # CatalogController, CatalogService; internal/CatalogSeeder (CSV → upsert on startup)
├── pantry/        # PantryItem record, PantryItemStore (public API used by sync), InsightsController; internal/*
├── shopping/      # ShoppingEntry record, ShoppingEntryStore (public API used by sync); internal/*
├── sync/          # SyncController, SyncService, OpValidator; internal/ProcessedOpRepository, PurgeJob
└── push/          # N1 only. Do not create until N1 starts.
backend/src/main/resources/
├── application.yml, application-dev.yml, application-prod.yml
├── db/migration/V1__users.sql, V2__spring_session.sql, V3__catalog.sql, V4__pantry_shopping_sync.sql
└── catalog/catalog.csv          # curated FoodKeeper-derived seed (see §5.4)
```

**Dependency rules:** `sync → pantry, shopping` (through their public `*Store` interfaces). `pantry, shopping → catalog` (id reference only). Everything may use `common`. `auth → user`. No other cross-module calls. Controllers call services or stores. Controllers never use `JdbcClient` directly.

**Layering inside a module:** `Controller` (HTTP mapping + Bean Validation) → `Service` (transactions, rules) → `Store/Repository` (SQL via `JdbcClient`). Use Java `record`s for DTOs and rows. No Lombok.

---

## 5. Domain model & database schema

### 5.1 Domain concepts
- **User:** owns everything. Holds settings `currency`, `leadDays`, `theme`.
- **PantryItem:** one physical food item or pack. Lifecycle `ACTIVE → USED | WASTED` (resolved once, terminal). It can be *opened* (affects expiry) and *partially used* (quantity goes down). It can be deleted (tombstone).
- **ShoppingEntry:** a line on the shopping list. Has `checked`. It can be "moved to pantry", which creates PantryItems and deletes the entries.
- **CatalogItem:** read-only reference data giving default category, location and shelf-life days.
- **Change version:** a global Postgres sequence value stamped on every write. It is the pull cursor.

### 5.2 Enumerations (shared by DB, API and UI; never add values without 04 §9)
- `Location`: `FRIDGE`, `FREEZER`, `PANTRY`
- `Category`: `DAIRY`, `FRUIT`, `VEGETABLES`, `MEAT_FISH`, `BAKERY`, `GRAINS_PULSES`, `SNACKS`, `BEVERAGES`, `CONDIMENTS_SPICES`, `FROZEN`, `LEFTOVERS`, `OTHER`
- `Unit`: `PCS`, `G`, `KG`, `ML`, `L`, `PACK`
- `ItemStatus`: `ACTIVE`, `USED`, `WASTED`
- `Theme`: `SYSTEM`, `LIGHT`, `DARK`

### 5.3 Schema (Flyway; Postgres 17)

```sql
-- V1__users.sql
create table app_user (
  id             uuid primary key,
  email          varchar(254) not null,
  password_hash  varchar(100) not null,
  currency       char(3)      not null default 'INR',
  lead_days      smallint     not null default 3 check (lead_days between 1 and 7),
  theme          varchar(6)   not null default 'SYSTEM',
  created_at     timestamptz  not null default now(),
  updated_at     timestamptz  not null default now()
);
create unique index ux_app_user_email on app_user (lower(email));

-- V2__spring_session.sql : copy of Spring Session JDBC's schema-postgresql.sql for the resolved version

-- V3__catalog.sql
create table catalog_item (
  id               varchar(40) primary key,          -- slug, e.g. 'milk'
  name             varchar(80) not null,
  aliases          text[]      not null default '{}',-- e.g. {'doodh'}
  category         varchar(20) not null,
  default_location varchar(7)  not null,
  pantry_days      integer, fridge_days integer, freezer_days integer,  -- null = not recommended
  opened_days      integer,                           -- shelf life after opening, if known
  source           varchar(10) not null check (source in ('FOODKEEPER','MANUAL')),
  source_ref       varchar(40)                        -- FoodKeeper product ID when applicable
);

-- V4__pantry_shopping_sync.sql
create sequence change_version_seq;

create table pantry_item (
  id                 uuid primary key,                -- client-generated (UUID v4)
  user_id            uuid not null references app_user(id) on delete cascade,
  name               varchar(80)  not null,
  category           varchar(20)  not null,
  location           varchar(7)   not null,
  quantity           numeric(8,2) not null check (quantity >= 0),
  initial_quantity   numeric(8,2) not null check (initial_quantity > 0),
  unit               varchar(4)   not null,
  added_on           date not null,
  expires_on         date not null,
  opened_on          date,
  price_minor        integer check (price_minor >= 0),  -- in user's currency minor units, for the whole item
  catalog_item_id    varchar(40) references catalog_item(id),
  status             varchar(6)   not null default 'ACTIVE',
  resolved_on        date,
  notes              varchar(280),
  deleted            boolean      not null default false,
  version            bigint       not null,           -- nextval(change_version_seq) on every write
  client_modified_at timestamptz  not null,
  server_modified_at timestamptz  not null default now(),
  check ((status = 'ACTIVE') = (resolved_on is null))
);
create index ix_item_user_version  on pantry_item (user_id, version);
create index ix_item_user_resolved on pantry_item (user_id, resolved_on) where status <> 'ACTIVE' and not deleted;

create table shopping_entry (
  id                 uuid primary key,
  user_id            uuid not null references app_user(id) on delete cascade,
  name               varchar(80) not null,
  quantity           numeric(8,2),
  unit               varchar(4),
  checked            boolean not null default false,
  catalog_item_id    varchar(40) references catalog_item(id),
  created_at         timestamptz not null,
  deleted            boolean not null default false,
  version            bigint not null,
  client_modified_at timestamptz not null,
  server_modified_at timestamptz not null default now()
);
create index ix_entry_user_version on shopping_entry (user_id, version);

create table processed_op (
  op_id        uuid primary key,
  user_id      uuid not null references app_user(id) on delete cascade,
  processed_at timestamptz not null default now()
);
```

The `N1` table (`push_subscription`) is created in a later migration **only if N1 starts**.

### 5.4 Catalog seed
- Source: USDA FSIS **FoodKeeper** data, CC0 ([data.gov](https://catalog.data.gov/dataset/fsis-foodkeeper-data)). The developer curates **≥ 150 rows** into `catalog/catalog.csv`. Where FoodKeeper gives a range, use the **lower bound** (conservative), converted to days.
- Items without a FoodKeeper match (e.g. paneer, dosa batter) use `source=MANUAL`, with days chosen conservatively by the developer **[Assumption: general guidance, not food-safety advice; the UI says so]**.
- `CatalogSeeder` upserts every row on startup. `catalogVersion` = first 12 hex characters of the CSV's SHA-256, used as the HTTP `ETag`.
- **Default expiry rule (client and server agree):** `expiresOn = addedOn + days(location)`. If that location's days value is null, fall back to the item's `default_location`. If there is no catalog item, use `addedOn + 7` and highlight the date field for review.

---

## 6. Offline & sync protocol

### 6.1 Client storage (Dexie, DB name `shelfwise`, schema v1)
| Table | Key | Contents |
|---|---|---|
| `items` | `id` | PantryItem fields (camelCase) + `version` (server, 0 if never synced) |
| `shoppingEntries` | `id` | ShoppingEntry fields + `version` |
| `catalog` | `id` | CatalogItem rows |
| `outbox` | `key` = `` `${entity}:${id}` `` | Latest pending op per record (**coalescing**: a newer write replaces the older op for that record) |
| `meta` | `key` | `cursor`, `catalogVersion`, `settings`, `onboardingDone`, `mode` (`guest` / `account`), `lastSyncAt` |

Every local write = **one Dexie transaction** that updates the record *and* puts the outbox op, with `clientModifiedAt = new Date().toISOString()` and a fresh `opId` (UUID v4).

**Deletes and Undo:** because server deletes are final (AD-03), a local delete (1) sets `deleted: true` on the local record (hidden from every query) and (2) writes a `DELETE` op with `notBefore = now + 6 s`. The sync engine skips ops whose `notBefore` is in the future. **Undo** within the 5 s toast sets `deleted: false` and replaces the op with an `UPSERT` (coalescing). After the server answers `APPLIED`, the local record is hard-deleted. Undo for *Used up / Wasted* is a normal `UPSERT` back to `ACTIVE` (§8).

### 6.2 Sync cycle (account mode only)
Triggers: app start, `online` event, `visibilitychange` → visible, 2 seconds after the last local write (debounced), and every 30 seconds while visible. Only one cycle runs at a time (a mutex in memory).

1. **Push:** send up to 200 outbox ops to `POST /api/v1/sync/push`. For each result: `APPLIED`/`DUPLICATE`/`STALE`/`IGNORED_DELETED` → write the returned canonical `record` locally *if the outbox op for that key is still the same opId*, then delete the outbox entry. `REJECTED` → delete the outbox entry, keep the record, and add it to `meta.syncErrors` (shown in the sync sheet, 03 §6). Repeat while the outbox is not empty.
2. **Pull:** `GET /api/v1/sync/changes?since={cursor}` until `hasMore=false`. For each record: if the outbox has a pending op for that key, **skip it** (the local version wins and will be pushed). Otherwise overwrite locally (and hard-delete locally if `deleted=true`). Save `cursor`.
3. A network error or 5xx → exponential backoff (2 s, 4 s … max 60 s). 401 → switch the UI to "Session expired, sign in to sync" (keep the outbox, don't lose data).

### 6.3 Server rules (`SyncService.push`, one DB transaction per batch)
For each op, in order:
1. If `opId` is in `processed_op` → `DUPLICATE` (return the current record).
2. Validate the payload (§8). If invalid → `REJECTED` with field errors. The batch continues.
3. Load the existing row **scoped to the session user**. If the row exists for a *different* user → `REJECTED` (`code=FORBIDDEN_RECORD`).
4. If the existing row has `deleted=true` → `IGNORED_DELETED`.
5. If `existing.client_modified_at > op.clientModifiedAt` → `STALE` (return the existing record).
6. Otherwise upsert (`DELETE` op = set `deleted=true`, keep the row as a tombstone), with `version = nextval('change_version_seq')` → `APPLIED`.
7. Insert `opId` into `processed_op`.

`processed_op` rows older than 30 days are purged daily (`@Scheduled`, 03:00 UTC). Tombstones are kept for the MVP (data volume is negligible).

### 6.4 Guest mode and account transitions
- **Guest:** writes still go to the outbox, and no sync runs. The outbox doubles as the "not yet uploaded" set.
- **Register from guest:** after 201, run a normal sync cycle, which uploads everything.
- **Log in from guest with local data:** show a dialog with *Merge into account* (sync) or *Discard this device's data* (clear the tables, then pull).
- **Settings** (`currency`, `leadDays`, `theme`) are stored in `meta.settings`. Guests: local only. Signed in: each change is applied locally and sent with `PATCH /api/v1/me`. If that fails or you're offline, a `settingsDirty` flag triggers a retry at the next sync cycle. On login or register, the server's `user` settings overwrite local ones (guest settings are not merged).
- **Log out:** if the outbox is not empty and online, sync first. If it is still not empty, warn "n changes not uploaded will be lost". Then clear all tables except `catalog` and set `mode=guest`.

### 6.5 Service worker caching
- Precache: the app shell (HTML, JS, CSS, fonts, icons) generated by vite-plugin-pwa (`injectManifest` strategy, own `src/sw.ts`, so N1 push handlers can be added without changing strategy).
- Navigation fallback: `index.html`, **denylist** `/api/`, `/actuator/`, `/v3/api-docs`, `/swagger-ui`.
- **API responses are never cached by the service worker.** Offline data lives in Dexie. Insights are online-only.
- Updates: `registerType: 'prompt'`. The UI shows "Update available → Reload" (03 §9).

---

## 7. API contract (v1)

Conventions: JSON, camelCase. Dates are `YYYY-MM-DD`. Instants are ISO-8601 UTC. IDs are UUID strings (catalog ids are slugs). Money is integer minor units plus the user's `currency`. All `/api/v1/**` endpoints except `auth/register`, `auth/login`, `auth/session` and `catalog` require a session. All state-changing requests require the CSRF header (§9).

| Method & path | Auth | Request | Success | Errors (`code`) | Feature |
|---|---|---|---|---|---|
| `POST /api/v1/auth/register` | – | `{email, password}` | `201 {user}` + session cookie | `VALIDATION_FAILED`, `EMAIL_TAKEN` | F02 |
| `POST /api/v1/auth/login` | – | `{email, password}` | `200 {user}` + session cookie | `INVALID_CREDENTIALS`, `RATE_LIMITED` | F02 |
| `POST /api/v1/auth/logout` | ✓ | – | `204` | – | F02 |
| `GET /api/v1/auth/session` | – | – | `200 {user}` or `401` | `UNAUTHENTICATED` | F02 |
| `PATCH /api/v1/me` | ✓ | `{currency?, leadDays?, theme?}` | `200 {user}` | `VALIDATION_FAILED` | F10 |
| `DELETE /api/v1/me` | ✓ | `{password}` | `204`, session invalidated | `INVALID_CREDENTIALS` | F02 |
| `GET /api/v1/catalog` | – | `If-None-Match` | `200 {version, items[]}` + `ETag`, or `304` | – | F03 |
| `POST /api/v1/sync/push` | ✓ | `{ops[] (1–200)}` | `200 {results[], cursor}` | `VALIDATION_FAILED` (envelope only), `PAYLOAD_TOO_LARGE` | F08 |
| `GET /api/v1/sync/changes?since={long}&limit={1–500, default 500}` | ✓ | – | `200 {items[], shoppingEntries[], cursor, hasMore}` | `VALIDATION_FAILED` | F08 |
| `GET /api/v1/insights?range=30d\|90d\|12m` | ✓ | – | `200 Insights` | `VALIDATION_FAILED` | F09 |
| `GET /actuator/health` | – | – | `200 {status:"UP"}` | – | ops |

`user` = `{id, email, currency, leadDays, theme, createdAt}`.

**Sync op**
```json
{ "opId": "uuid", "entity": "PANTRY_ITEM | SHOPPING_ENTRY", "action": "UPSERT | DELETE",
  "id": "uuid", "clientModifiedAt": "2026-12-21T08:15:30.120Z",
  "payload": { "...full record fields for UPSERT; omitted for DELETE..." } }
```
**PantryItem payload/record**
```json
{ "id":"uuid","name":"Milk","category":"DAIRY","location":"FRIDGE","quantity":1,"initialQuantity":1,
  "unit":"L","addedOn":"2026-12-21","expiresOn":"2026-12-28","openedOn":null,"priceMinor":6800,
  "catalogItemId":"milk","status":"ACTIVE","resolvedOn":null,"notes":null,
  "deleted":false,"version":1042,"clientModifiedAt":"…","serverModifiedAt":"…" }
```
(`version`, `deleted`, `serverModifiedAt` appear only in responses.)
**ShoppingEntry record:** `{id, name, quantity?, unit?, checked, catalogItemId?, createdAt, deleted, version, clientModifiedAt, serverModifiedAt}`
**Push result:** `{opId, outcome: "APPLIED|DUPLICATE|STALE|IGNORED_DELETED|REJECTED", record?, errors?: [{field, code, message}]}`
**Insights**
```json
{ "range":"30d","from":"2026-11-22","to":"2026-12-21","currency":"INR",
  "totals":{"usedCount":41,"wastedCount":6,"usedValueMinor":182000,"wastedValueMinor":24500,"wasteRate":0.128},
  "byCategory":[{"category":"VEGETABLES","wastedCount":3,"wastedValueMinor":9000}],
  "trend":[{"period":"2026-12-15","usedCount":9,"wastedCount":1}],
  "topWasted":[{"name":"Spinach","count":2}] }
```
Rules: based on `resolved_on` within `[from, to]`, excluding deleted rows. `trend` buckets: weekly (Monday start) for 30d/90d, monthly (`YYYY-MM`) for 12m, with zero-filled buckets. Wasted value = `round(price_minor × quantity / initial_quantity)`. Used value = `price_minor`. Items without a price count toward counts but not value. `wasteRate = wasted / (used + wasted)`, or `0` when both are 0.

**Error body (all errors)**
```json
{ "type":"about:blank","title":"Validation failed","status":400,"code":"VALIDATION_FAILED",
  "detail":"2 fields are invalid","instance":"/api/v1/me","requestId":"8f3c…",
  "errors":[{"field":"leadDays","code":"RANGE","message":"must be between 1 and 7"}] }
```
Codes: `VALIDATION_FAILED` 400 · `UNAUTHENTICATED` 401 · `INVALID_CREDENTIALS` 401 · `CSRF_INVALID` 403 · `FORBIDDEN_RECORD`, `INVALID_TRANSITION` (per-op results only) · `NOT_FOUND` 404 · `EMAIL_TAKEN` 409 · `PAYLOAD_TOO_LARGE` 413 · `RATE_LIMITED` 429 (+ `Retry-After`) · `INTERNAL_ERROR` 500 (no stack traces or SQL in the body).

**Ownership:** this table and the JSON shapes are authoritative. springdoc publishes `/v3/api-docs` (dev profile only). `npm run api:types` generates `web/src/lib/api/schema.gen.ts` from it, and that file is committed. CI fails if regeneration produces a diff.

---

## 8. Validation (identical rules on client [Zod] and server [Bean Validation + OpValidator])

| Field | Rule |
|---|---|
| email | trimmed, lower-cased, RFC-ish format, ≤ 254 |
| password | 10–128 characters. No composition rules. Rejected if it equals the email. |
| name (item/entry) | trimmed, 1–80 characters |
| quantity | item: `0 ≤ quantity ≤ initialQuantity ≤ 9999.99`, 2 decimals. Entry: optional, `> 0` |
| dates | `addedOn ≤ today+1`. `expiresOn ≥ addedOn − 365 days` and `≤ addedOn + 3650 days`. `openedOn` between `addedOn` and today+1 |
| status/resolvedOn | `ACTIVE` ⇔ `resolvedOn == null`, otherwise `INVALID_TRANSITION`. `USED/WASTED → ACTIVE` **is allowed** (this is how Undo works after a sync has already happened). |
| priceMinor | optional integer, `0…10 000 000` |
| enums | must be one of the §5.2 values |
| notes | ≤ 280 characters |
| clientModifiedAt | not more than 24 hours in the future relative to server time (clock-skew guard) |

---

## 9. Security

- **Passwords:** Spring Security `DelegatingPasswordEncoder` (bcrypt default).
- **Sessions:** Spring Session JDBC. Cookie `SESSION`: `HttpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/`. Idle timeout 30 days. Session ID rotates on login (Spring default).
- **CSRF:** enabled. Cookie-to-header pattern (`XSRF-TOKEN` cookie readable by JS → `X-XSRF-TOKEN` header), configured per the *Single-Page Applications* section of the Spring Security reference for the resolved version ([CSRF docs](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html)). The client fetches `GET /api/v1/auth/session` at start-up so the token cookie exists.
- **Authorisation:** the user id always comes from the session principal. Every SQL statement on user data includes `user_id = :currentUser`. There are no endpoints that take a `userId`.
- **Brute force:** `LoginAttemptLimiter` allows 5 failed logins per (lower(email), client IP) per 15 minutes, then `429`. In-memory (AD-08). Read the client IP from `X-Forwarded-For` only behind Render's proxy (`server.forward-headers-strategy=framework`).
- **Headers:** `Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'` (inline *styles* are needed by Motion/Recharts; no inline *scripts*). Also `Referrer-Policy: strict-origin-when-cross-origin`, `X-Content-Type-Options: nosniff`, and HSTS in prod.
- **Limits:** request body ≤ 512 KB. Push ≤ 200 ops. `limit` ≤ 500.
- **Secrets:** only in environment variables (04 §4). Never commit `.env`.
- **Privacy:** data stored = email, password hash, food items. `DELETE /api/v1/me` cascades all rows. No third-party scripts or analytics.

---

## 10. Deployment

| Concern | Decision |
|---|---|
| Build | Multi-stage `Dockerfile`: (1) `node:<LTS>` builds `web/` → `dist/`; (2) `eclipse-temurin:25-jdk` runs `./mvnw -DskipTests package` with `dist/` copied to `src/main/resources/static/`; (3) `eclipse-temurin:25-jre` runtime, non-root user. |
| Runtime flags | `JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC"` (512 MB instance). Hikari `maximum-pool-size=5`. |
| App host | **Render** web service from the Dockerfile, auto-deploy on `main`, health check `/actuator/health`. Free tier: spins down after 15 minutes idle, about 1 minute to spin up, 750 instance-hours/month ([Render docs](https://render.com/docs/free)). **Starter** is always-on at $7/month, 512 MB, 0.5 CPU ([pricing](https://render.com/pricing)). Recommendation: free while building, Starter for the demo week (01 Q4). |
| Database | **Neon** Free: 1 GB storage/project, 100 CU-hours/project/month, scale-to-zero after 5 minutes ([Neon free plan](https://neon.com/docs/introduction/free-plan)). Use the **direct (non-pooler)** connection string. Hikari is the pool, which avoids PgBouncer transaction-mode issues with prepared statements. Render's own free Postgres is **not** used: it expires after 30 days and has no backups ([Render docs](https://render.com/docs/free)). |
| Static caching | `index.html`, `sw.js`, `manifest.webmanifest`: `Cache-Control: no-cache`. `/assets/**` (hashed): `public, max-age=31536000, immutable`. |
| SPA routing | `SpaForwardController` forwards `GET` requests that aren't under `/api`, `/actuator` or `/v3`, and have no file extension, to `/index.html`. |
| CI | GitHub Actions: `backend` (`./mvnw verify`, Testcontainers on the hosted runner), `web` (`npm ci && npm run check && npm run build`), `e2e` (Docker Compose stack + Playwright). Merging to `main` requires all three. |
| Local dev | `docker compose up db` (Postgres 17). Backend on `:8080` (`dev` profile). Vite on `:5173` with a proxy for `/api` → `:8080`, so cookies stay same-origin. |

---

## 11. Logging & observability
- Structured JSON console logs in prod (Spring Boot structured logging, `logging.structured.format.console=ecs`). Human-readable logs in dev.
- `RequestIdFilter`: accepts or creates `X-Request-Id`, puts it in MDC and the response header, and includes it in `ProblemDetail.requestId`.
- Log **user id, never email or password**. Never log request bodies.
- INFO: one line per sync batch (`userId, ops, applied, stale, rejected, ms`), login success/failure (without email), and startup catalog version. WARN: rejected ops, 429s. ERROR: unhandled exceptions (with stack trace, in logs only).
- Actuator: expose only `health` (and `info`) in prod.

---

## 12. Testing architecture (requirements and gates in 04 §6)
- **Backend unit:** JUnit 5 + AssertJ for `OpValidator`, LWW decision logic, the expiry-default rule, insights bucketing (with a fixed `Clock`).
- **Backend integration:** `@SpringBootTest` + Testcontainers PostgreSQL 17 (`@ServiceConnection`) covering every endpoint in §7, the auth/CSRF flow, user isolation (user B cannot read or modify A's records), sync idempotency/stale/tombstone cases, and Flyway migration from empty. Plus a Spring Modulith `verify()` test.
- **Frontend unit/component:** Vitest + Testing Library + `fake-indexeddb` for the sync engine, outbox coalescing, date/freshness helpers, and key components.
- **E2E:** Playwright against the Docker Compose stack, including the offline scenario (`context.setOffline(true)`) and `@axe-core/playwright` checks.
