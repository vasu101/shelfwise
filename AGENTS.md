# Repository Guidelines

## Project Structure

`docs/` contains the approved product brief, architecture, UI specification, and execution plan. Read the relevant sections before changing product behavior. `backend/` is the Spring Boot/Maven application; `web/` is the React/Vite client. Milestone M1 (catalog, pantry and quick add in guest mode) is implemented; Today, List, Insights and Settings are empty routes until their milestones in `docs/04_CODEX_EXECUTION_PLAN.md` §8.

## Development Commands

- `cd backend && ./mvnw -q verify` — compile and run backend tests. Testcontainers requires an accessible Docker daemon.
- `cd web && npm run dev` — start the Vite development server.
- `cd web && npm run build` — type-check and build the frontend.
- `cd web && npm run check` — type-check, lint, and run the Vitest suite.
- `cd web && npm run e2e` — run Playwright. Needs the backend on `:8080`; starts Vite if it isn't running.
- `cd web && npm run api:types` — regenerate API types from the backend running with the `dev` profile.

CI runs the backend, frontend and E2E checks and fails when `schema.gen.ts` is out of date.

## Coding and Testing

Follow the approved architecture and UI specs for dependencies, module boundaries, API shapes, and design tokens. Use package-by-feature modules in Java and feature directories in React/TypeScript as implementation grows. Keep shared components free of direct API-client imports. Add focused unit/integration tests and accessible, role-based Playwright coverage as features are implemented. Report commands actually run and their results.

## Configuration and Secrets

Keep `.env.example` as a blank template. Never commit local `.env` files, credentials, or production secrets. Local development defaults belong in `backend/src/main/resources/application-dev.yml` only when they are not secrets.

## Commits and Pull Requests

Use short, imperative commit subjects. PRs should summarize behavior, link relevant spec sections, list verification commands and results, and include mobile and desktop screenshots for UI changes. Update authoritative docs when an approved contract or behavior changes.
