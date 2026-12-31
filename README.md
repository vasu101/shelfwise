# Shelfwise

An offline-first pantry tracker that helps a household use food before it expires. The product scope is in [`docs/01_PRODUCT_BRIEF.md`](docs/01_PRODUCT_BRIEF.md).

**Status:** milestone M1. Guests can add groceries with suggested expiry dates and browse, search, filter, sort and edit them. Data stays on the device.

## Layout

| Path | Contents |
|---|---|
| `backend/` | Spring Boot modular monolith (Java 25, PostgreSQL 17, Flyway) |
| `web/` | React client; see [`web/README.md`](web/README.md) |
| `docs/` | Approved specifications and resolved versions |

The backend has three modules so far. `catalog` loads `catalog.csv` into the database at start-up and serves it at `GET /api/v1/catalog`, `auth` holds the access rules, and `common` holds error handling, request ids and shared enums. Architecture, schema and API contract are in [`docs/02_TECHNICAL_ARCHITECTURE.md`](docs/02_TECHNICAL_ARCHITECTURE.md).

## Run it locally

Requires JDK 25, Node 26 and Docker.

```sh
docker compose up -d db
(cd backend && SPRING_PROFILES_ACTIVE=dev ./mvnw spring-boot:run)   # http://localhost:8080
```

In a second terminal:

```sh
(cd web && npm ci && npm run dev)   # http://localhost:5173
```

The `dev` profile has working defaults for the Compose database, so nothing else needs to be set. [`.env.example`](.env.example) lists the variables a deployment sets (`docs/04_CODEX_EXECUTION_PLAN.md` §4). The applications read them from the environment, not from a `.env` file.

## Check it

```sh
(cd backend && ./mvnw -q verify)   # unit and integration tests, module boundaries, formatting
(cd web && npm run check)          # types, lint, unit and component tests
(cd web && npm run e2e)            # Playwright, with the backend running
```

If formatting fails, run `./mvnw spotless:apply` in `backend/`.

## Data source

Shelf-life guidance comes from the USDA FSIS FoodKeeper data (CC0), plus manually curated rows marked `MANUAL`. It is general guidance, not food-safety advice.
