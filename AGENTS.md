# Repository Guidelines

## Project Structure

`docs/` contains the approved product brief, architecture, UI specification, and execution plan. Read the relevant sections before changing product behavior. `backend/` is the Spring Boot/Maven scaffold; `web/` is the React/Vite scaffold. The current app is an initial setup baseline, not yet the feature-complete Shelfwise product described by the specs.

## Development Commands

- `cd backend && ./mvnw -q verify` — compile and run backend tests. Testcontainers requires an accessible Docker daemon.
- `cd web && npm run dev` — start the Vite development server.
- `cd web && npm run build` — type-check and build the frontend.
- `cd web && npm run lint` — run ESLint.

The frontend does not yet have the planned `check` or `api:types` scripts. Playwright configuration and E2E specs are also not present yet; add them before wiring E2E into CI.

## Coding and Testing

Follow the approved architecture and UI specs for dependencies, module boundaries, API shapes, and design tokens. Use package-by-feature modules in Java and feature directories in React/TypeScript as implementation grows. Keep shared components free of direct API-client imports. Add focused unit/integration tests and accessible, role-based Playwright coverage as features are implemented. Report commands actually run and their results.

## Configuration and Secrets

Keep `.env.example` as a blank template. Never commit local `.env` files, credentials, or production secrets. Local development defaults belong in `backend/src/main/resources/application-dev.yml` only when they are not secrets.

## Commits and Pull Requests

Use short, imperative commit subjects. PRs should summarize behavior, link relevant spec sections, list verification commands and results, and include mobile and desktop screenshots for UI changes. Update authoritative docs when an approved contract or behavior changes.
