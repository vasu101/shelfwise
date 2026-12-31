# Shelfwise web

The React and Vite client. It is local-first: screens read from IndexedDB (Dexie), and the network is only used to download the food catalog. See [`../README.md`](../README.md) to run the whole stack.

## Source layout

| Path | Responsibility |
|---|---|
| `src/app/` | Providers, routes and the shell (header and navigation) |
| `src/features/pantry/` | Pantry screen (S04): search, filters, sorting and grouping |
| `src/features/item-editor/` | Add/edit sheet (S05) |
| `src/components/` | Components shared by features |
| `src/components/ui/` | shadcn/ui primitives; edit only for tokens and variants |
| `src/lib/db/` | Dexie schema and repositories, the only code that touches IndexedDB |
| `src/lib/api/` | HTTP client and the types generated from the backend's OpenAPI description |
| `src/lib/domain/` | Rules without I/O: dates, freshness, expiry defaults, money |
| `src/lib/validation.ts` | Form rules, mirroring `docs/02_TECHNICAL_ARCHITECTURE.md` §8 |
| `src/styles/globals.css` | Design tokens (`docs/03_UI_UX_SPECIFICATION.md` §3) |

Dependencies point downwards: `app` → `features` → `components` → `lib`. ESLint stops components and features from importing the API client.

## Data flow

- **Reads:** `useLiveQuery` with a function from `lib/db`, so a screen updates when the data changes.
- **Writes:** a `lib/db/items.ts` function stores the record and its outbox operation in one transaction. The outbox holds what has not been uploaded; nothing sends it before accounts and sync (M3).
- **Catalog:** `refreshCatalog` downloads it at start-up and revalidates with the stored version as `If-None-Match`. Suggestions always read the local copy.

## Commands

```sh
npm ci
npm run dev        # http://localhost:5173, proxies /api to VITE_DEV_API_TARGET (default http://localhost:8080)
npm run check      # type-check, lint, unit and component tests
npm run build
npm run e2e        # Playwright; needs the backend
npm run api:types  # regenerate src/lib/api/schema.gen.ts; needs the backend with the dev profile
```

Run `npx playwright install chromium` once before the first `npm run e2e`.
