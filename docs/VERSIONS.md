# Resolved Versions

Versions below reflect the checked-in Maven and npm manifests/lockfile, plus the local runtime inspected on 2026-12-23. Keep this file updated when M0 toolchain or dependencies change.

## Runtime versions

| Runtime | Resolved version | Source |
|---|---:|---|
| Java (Temurin) | 25.0.5.1 LTS | Local `java -version`; Maven `java.version` is 25 |
| Node.js | 26.15.1 | Local `node --version`; CI uses major 26 |
| npm | 12.2.3 | Local `npm --version`; lockfile v3 |

## Core frameworks

| Framework | Resolved version | Source |
|---|---:|---|
| Spring Boot | 4.2.1 | `backend/pom.xml` parent |
| Spring Modulith | 2.2.0 | `backend/pom.xml` property |
| React | 19.3.1 | `web/package-lock.json` |
| React DOM | 19.3.1 | `web/package-lock.json` |
| Vite | 8.4.5 | `web/package-lock.json` |
| Tailwind CSS | 4.3.5 | `web/package-lock.json` |
| TypeScript | 5.9.3 | `web/package-lock.json` |
| React Router | 7.18.8 | `web/package-lock.json` |
| TanStack Query | 5.108.9 | `web/package-lock.json` |
| Dexie | 4.4.7 | `web/package-lock.json` |

## Build tools

| Tool | Resolved version | Source |
|---|---:|---|
| Maven Wrapper | 3.3.4 | `backend/.mvn/wrapper/maven-wrapper.properties` |
| Maven distribution | 3.9.11 | `backend/.mvn/wrapper/maven-wrapper.properties` |
| Playwright | 1.66.1 | `web/package-lock.json` |
| Vitest | 4.1.12 | `web/package-lock.json` |

The npm package versions in the tables are the installed, lockfile-resolved versions. `package.json` uses compatible version ranges; `npm ci` installs the exact lockfile versions.

## Compatibility notes

- Java 25 is required by the Maven compiler configuration and the M0 plan. Local Java 25.0.5.1 satisfies it.
- Node 26 and npm 12 satisfy this checkout's Vite 8 toolchain. CI is configured for Node 26.
- React and React DOM are both 19.3.1. The installed `dexie-react-hooks` is 4.4.0 and the plan requires React 19 compatibility.
- Spring Boot 4.2.1 resolves the execution plan's open question about the Boot 4.1/4.2 GA minor. Springdoc is explicitly pinned to 3.2.1.
- TypeScript is pinned to 5.9.3 because `openapi-typescript` 7.13.0 declares a TypeScript `^5.x` peer dependency.
- PostgreSQL is 17 in local Compose; Testcontainers integration is expected to use PostgreSQL 17 as specified by the execution plan.
- Playwright runs from `web/playwright.config.ts` against the specs in `web/e2e/`, locally and in the `e2e` CI job.
