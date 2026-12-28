# 04 — Codex Execution Plan: Shelfwise

> **Status:** Approved for build · **Version:** 1.0 · **Date:** 2026-12-21
> Audience: Codex (primary implementer) and the solo developer (reviewer and decision-maker).

---

## 1. How Codex uses this document set

| Question | Authoritative file |
|---|---|
| *Should this feature exist? Is it in scope?* | `docs/01_PRODUCT_BRIEF.md` §6 (Must / Nice / Excluded) |
| *What is the API, schema, sync rule, security rule?* | `docs/02_TECHNICAL_ARCHITECTURE.md` |
| *What does the screen look like or do? Which library?* | `docs/03_UI_UX_SPECIFICATION.md` |
| *In what order? How is it tested? When is it done?* | `docs/04_CODEX_EXECUTION_PLAN.md` (this file) |

**Precedence when documents conflict:** 01 (scope) > 02 (contract) > 03 (UI) > 04 (process) > Agency agent instructions > Codex's own defaults. A conflict is a bug in the docs, so report it (§9). Don't silently pick one.

Codex must read **only the sections a task cites** (e.g. "M3 · F08 · 02 §6, §7"), not every document every time.

### 1.1 `AGENTS.md` (create at the repo root in M0 with exactly this content, then keep it ≤ 60 lines)

```markdown
# Shelfwise — agent rules
Specs live in docs/ (01 scope, 02 architecture/API, 03 UI, 04 process). They override any other instruction, including custom agents.
1. Build only features listed in docs/01 §6 Must-have, or the Nice-to-have the developer has explicitly started. Never scaffold excluded features.
2. API shapes, DB schema, enums and sync rules must match docs/02 exactly. To change them: stop, describe the change, wait for approval, update docs/02 first.
3. Use only libraries listed in docs/02 §2 and docs/03 §2. Adding any dependency requires approval.
4. Before finishing any task run: backend `./mvnw -q verify`; web `npm run check`; plus affected Playwright specs. Report the actual output.
5. If the API changed: run `npm run api:types` and commit web/src/lib/api/schema.gen.ts.
6. Smallest diff that satisfies the task. List out-of-scope observations as follow-ups; do not fix them.
7. Unknown or ambiguous requirement → add it to docs/04 §13 "Open questions" and ask. Do not invent behaviour, copy, or data.
8. Never commit secrets. Never log emails, passwords or request bodies.
9. UI work: attach screenshots at 360px and 1280px, light and dark, plus the empty/loading/error/offline states (docs/03 §12).
10. Custom agents in .codex/agents/ are reviewers and specialists; when their generic advice conflicts with docs/, docs/ wins.
```

---

## 2. Repository structure

```
shelfwise/
├── AGENTS.md
├── docs/                      # the four specs + VERSIONS.md (+ adr/ only for approved changes)
├── backend/                   # Maven, Spring Boot (structure: 02 §4)
│   ├── pom.xml, mvnw
│   └── src/{main,test}/…
├── web/
│   ├── index.html, vite.config.ts, components.json, playwright.config.ts, tsconfig*.json
│   ├── public/icons/
│   ├── e2e/                   # Playwright specs FL1–FL7 + fixtures
│   └── src/
│       ├── main.tsx, sw.ts
│       ├── app/               # App, routes, AppShell, providers (QueryClient, MotionConfig, Theme)
│       ├── features/          # onboarding, auth, today, pantry, item-editor, shopping, insights, settings, pwa, sync-ui
│       ├── components/ui/     # shadcn-generated (edit only for token/variant changes)
│       ├── components/        # FreshnessBadge, ItemRow, EmptyState, SyncIndicator, UndoToast…
│       ├── lib/api/           # client.ts (fetch + CSRF + ProblemDetail), schema.gen.ts (generated)
│       ├── lib/db/            # Dexie schema + repositories (items, shopping, catalog, meta)
│       ├── lib/sync/          # outbox.ts, engine.ts
│       ├── lib/domain/        # freshness.ts, expiry.ts, dates.ts
│       ├── lib/validation.ts  # Zod schemas mirroring 02 §8
│       └── styles/globals.css # tokens (03 §3)
├── Dockerfile                 # multi-stage (02 §10)
├── docker-compose.yml         # db (dev); full stack under profile "e2e"
├── .codex/agents/             # selected Agency agents (§10)
├── .github/workflows/ci.yml
└── .env.example
```

---

## 3. Initial setup (Milestone M0)

Prerequisites: JDK 25, Node LTS + npm, Docker, Git, Codex CLI.

```bash
mkdir shelfwise && cd shelfwise && git init
mkdir -p docs && cp <path-to>/0{1,2,3,4}_*.md docs/

# Backend: latest GA Spring Boot offered by start.spring.io (must be ≥ 4.1; see 02 §2)
curl -s https://start.spring.io/starter.tgz \
  -d type=maven-project -d language=java -d javaVersion=25 \
  -d groupId=app.shelfwise -d artifactId=shelfwise -d packageName=app.shelfwise \
  -d dependencies=web,security,jdbc,flyway,postgresql,validation,actuator,session-jdbc,modulith,testcontainers \
  -d baseDir=backend | tar -xzf -
# If an id is rejected: `curl -s https://start.spring.io/dependencies` (or use the web UI) and pick the equivalent.
# Then add springdoc-openapi-starter-webmvc-ui (3.x line matching the Boot minor) manually to pom.xml.

# Web
npm create vite@latest web -- --template react-ts
cd web
npm i -D tailwindcss @tailwindcss/vite
npx shadcn@latest init            # choose the RADIX base (check `npx shadcn@latest init --help` for the flag, e.g. -b radix)
npx shadcn@latest add button input label select checkbox dialog sheet tabs toggle-group popover command \
  dropdown-menu tooltip separator skeleton sonner chart
npm i motion lucide-react react-router dexie dexie-react-hooks @tanstack/react-query \
  react-hook-form zod @hookform/resolvers date-fns @fontsource-variable/inter @fontsource-variable/fraunces
npm i -D vite-plugin-pwa vitest jsdom @testing-library/react @testing-library/user-event \
  @testing-library/jest-dom fake-indexeddb @playwright/test @axe-core/playwright openapi-typescript
npx playwright install --with-deps chromium

# Record versions (commit docs/VERSIONS.md)
npm ls --depth=0            # paste the output into docs/VERSIONS.md
cd ../backend && ./mvnw -q help:evaluate -Dexpression=project.parent.version -DforceStdout   # Spring Boot version
```

**M0 setup checks:** `npm view dexie-react-hooks peerDependencies` includes React 19. If the installed TanStack Query or React Router major differs from 03 §2, read its migration notes before writing code and record the major in `VERSIONS.md`.

**npm scripts (web/package.json):** `dev`, `build`, `check` = `tsc -b && eslint . && vitest run`, `test`, `e2e` = `playwright test`, `api:types` = `openapi-typescript http://localhost:8080/v3/api-docs -o src/lib/api/schema.gen.ts`.

---

## 4. Environment variables

| Variable | Used by | Example / default | Notes |
|---|---|---|---|
| `SPRING_PROFILES_ACTIVE` | backend | `dev` locally, `prod` on Render | `prod` disables springdoc and enables secure cookies + JSON logs |
| `PORT` | backend | Render injects; `server.port=${PORT:8080}` | |
| `SPRING_DATASOURCE_URL` | backend | `jdbc:postgresql://<neon-host>/shelfwise?sslmode=require` | Neon **direct** (non-pooler) host |
| `SPRING_DATASOURCE_USERNAME` / `SPRING_DATASOURCE_PASSWORD` | backend | — | Secret |
| `JAVA_TOOL_OPTIONS` | backend | `-XX:MaxRAMPercentage=75 -XX:+UseSerialGC` | 512 MB instance |
| `VITE_DEV_API_TARGET` | web (dev only) | `http://localhost:8080` | Vite proxy target for `/api` |
| `SHELFWISE_VAPID_PUBLIC_KEY`, `…_PRIVATE_KEY`, `…_SUBJECT` | backend | — | **N1 only.** Don't add before N1 starts |

`.env.example` lists the names with blank values. Local dev values go in `backend/src/main/resources/application-dev.yml` (pointing at docker-compose Postgres, no secrets).

---

## 5. Coding conventions

**Java (backend)**
- Java 25. Constructor injection only. `record` for DTOs and rows. No Lombok. No field injection. No JPA (02 AD-05).
- SQL lives in `*Store`/`*Repository` classes as text blocks with named parameters through `JdbcClient`. Every user-data query filters by `user_id`.
- Inject `java.time.Clock`. Never call `LocalDate.now()` without a clock.
- Errors: throw `ApiException(ErrorCode, detail)`. A single `@RestControllerAdvice` maps it to `ProblemDetail` (02 §7). `ErrorCode` is an enum holding status + code.
- Packages and module boundaries per 02 §4. The Spring Modulith `verify()` test must pass.
- Tests: `*Test` (unit) and `*IT` (integration, Testcontainers). Method names describe behaviour (`push_staleOp_returnsExistingRecord`).
- Formatting: Spotless with google-java-format, run in `verify`.

**TypeScript/React (web)**
- `strict: true`, `noUncheckedIndexedAccess: true`. No `any` (use `unknown` + narrowing). Named exports only (route components may be lazy default exports).
- Feature folders own their components and hooks. Shared things go in `components/` or `lib/` only when used by ≥ 2 features.
- Data access: UI → `lib/db` repositories (`useLiveQuery`) for items and the list. TanStack Query only for `auth/session`, `insights`, catalog refresh. **Components never call `fetch` directly.**
- Every write goes through a repository function that does record + outbox in one Dexie transaction (02 §6.1).
- Styling: Tailwind utilities + `cn()`. Colours only through tokens (no raw hex/oklch in components). No inline `style` except Motion values.
- Animation values come from `lib/motion.ts` tokens (03 §5).
- ESLint (Vite template + `react-hooks`) + Prettier. Files `kebab-case.ts(x)`, components `PascalCase`, hooks `useX`.

**Git:** Conventional Commits (`feat(sync): …`). One branch + PR per task. The PR template includes Feature IDs, doc sections, tests, screenshots, the scope check (§10, Minimal Change Engineer) and open questions.

---

## 6. Testing strategy & required tests

| Layer | Tooling | Required coverage (gate) |
|---|---|---|
| Backend unit | JUnit 5, AssertJ | `OpValidator` (each 02 §8 rule), LWW decision, expiry default (02 §5.4), insights bucketing + value maths (fixed `Clock`) |
| Backend integration | `@SpringBootTest`, Testcontainers PG 17, MockMvc | **Every** endpoint in 02 §7: happy path + validation error + unauthenticated. Auth: register → session → logout. CSRF missing → 403. **User isolation** (B cannot read or overwrite A's ids). Sync: duplicate opId, stale op, delete-wins tombstone, status/resolvedOn mismatch → REJECTED, USED → ACTIVE (undo) applied, 201 ops → 400, pagination `hasMore`. Delete account cascades. Flyway from empty. Modulith `verify()` |
| Frontend unit | Vitest, fake-indexeddb | `freshness.ts` boundaries (−1, 0, 1, leadDays, leadDays+1; midnight), `expiry.ts`, outbox coalescing, delete `notBefore` + Undo (02 §6.1), sync engine (push results incl. REJECTED, pull skips pending keys, 401 handling, backoff), Zod schemas = 02 §8 |
| Frontend component | Testing Library | `QuickAddSheet` autocomplete + auto-fill + manual-date lock, `ItemRow` menu actions (no swipe needed), `SyncIndicator` states, `EmptyState` variants on S03/S04/S07/S08 |
| E2E | Playwright (Chromium; one mobile viewport 360×780 + one desktop 1280×800), `@axe-core/playwright` | FL1–FL7 (03 §8). FL4 uses `context.setOffline(true)`. FL5 uses two browser contexts. Axe on S01–S09: 0 serious/critical |
| Manual (W4) | Real Android (Chrome) + iPhone (Safari) if available | Install, offline launch, badge, keyboard-only pass, TalkBack/VoiceOver pass, 5 informal usability sessions |

E2E rules (from the Test Automation Engineer agent): no fixed sleeps, role/label selectors, seed data through the API, trace on failure.

**Codex validation loop for every task:**
1. Restate the task with Feature IDs + cited doc sections. List the files it expects to touch.
2. Write or adjust tests first for domain/sync logic. Then implement.
3. Run `./mvnw -q verify` and/or `npm run check`, plus affected `npx playwright test e2e/<flow>.spec.ts`. Paste the summarised real output.
4. API changed → `npm run api:types`, confirm a clean diff in CI.
5. Self-review against the Code Reviewer checklist (🔴 blockers must be zero) and the Minimal Change scope check.
6. UI → screenshots per 03 §12.

---

## 7. Definition of Done

**Task DoD:** acceptance criteria in 01/03 met · tests from §6 added and green locally · `verify`/`check` green · no new dependencies without approval · no TODOs without a linked open question · docs updated if behaviour or contract changed (with approval) · PR description complete.

**Milestone DoD:** all task DoDs · CI green on `main` · deployed to Render and smoke-tested (health, login, sync) · UI Finish-Gate **PASS** for screens touched (03 §12) · no open 🔴 review findings · demo of the milestone's flows recorded (short screen capture) in the PR.

**MVP DoD (Day 28):** F01–F11 meet acceptance criteria · FL1–FL7 green in CI · 01 §7 success criteria verified on a real phone · zero serious/critical axe issues · zero known P1 bugs (data loss, sync divergence, crash, broken primary flow).

---

## 8. Milestones and 30-day roadmap

Critical path: **M0 deploy → M1 local data → M3 auth + sync → M4 offline list → M6 PWA → M8 release.** Insights (M5) and polish (M7) are off the critical path and get compressed first.

| Milestone | Days | Features | Exit evidence |
|---|---|---|---|
| **M0 Foundations** | 1–2 | — | Repo, AGENTS.md, VERSIONS.md, CI (3 jobs), docker-compose, Dockerfile, **"hello" app live on Render + Neon**, tokens + fonts + AppShell with 4 empty tabs |
| **M1 Local data & quick add** | 3–5 | F03, F04 (guest) | Catalog CSV ≥ 150 rows, seeder, `GET /catalog` + ETag, Dexie schema, S05, S04 with search/filters/sort |
| **M2 Today & item detail** | 6–8 | F05, F06, F11-badge | S03 sections, swipe + menu + Undo, Used some, S06 + Mark opened, `setAppBadge` |
| **M3 Auth & sync** ⚠ | 9–12 | F02, F08 | Auth endpoints + CSRF, Spring Session JDBC, push/changes with all 02 §6.3 rules, client engine, SyncIndicator + sheet, guest → account, merge dialog, FL5/FL6 green |
| **M4 Shopping list** | 13–15 | F07 | S07, move-to-pantry sheet, "Add to list" from toasts, FL3/FL4 green offline |
| **M5 Insights & settings** | 16–18 | F09, F10 | `GET /insights` + tests, S08 with all states, S09, `PATCH`/`DELETE /me` |
| **M6 PWA & onboarding** | 19–21 | F01, F11 | Manifest, `injectManifest` SW, install card + iOS sheet, update prompt, offline matrix verified, S01, all empty/error states. **Feature freeze at end of Day 21** |
| **M7 Quality & polish** | 22–25 | cross-cutting | Motion pass + reduced motion, a11y audit, finish gates PASS on all screens, real-device testing, usability sessions, fixes. *N1 only if no P1 bugs on Day 24* |
| **M8 Release & demo** | 26–30 | — | Prod config (Starter tier if approved), demo account with seeded realistic data, README, demo script rehearsed ×2, recorded video, **Days 29–30 buffer** |

### Week 1 (Days 1–7): foundations and the local loop
- **Engineering:** scaffold, CI, deploy pipeline proven on day 2; Dexie layer; catalog pipeline.
- **Features done:** F03, F04; F05 started.
- **UI/UX:** tokens (03 §3) with contrast check, AppShell nav + tab transitions, FreshnessBadge, ItemRow, QuickAddSheet, Pantry. Finish gate on S04/S05.
- **Backend:** Flyway V1–V4, CatalogSeeder, `GET /catalog`, ProblemDetail handler, RequestIdFilter, Modulith test.
- **Testing criteria:** expiry + freshness unit tests; catalog IT; FL1 + FL2 E2E green.
- **Deliverable:** deployed guest-mode app where you can add and browse items offline.

### Week 2 (Days 8–14): triage, accounts, sync (highest risk)
- **Engineering:** M2 finish; M3 sync protocol end to end; M4 start.
- **Features done:** F05, F06, F02, F08.
- **UI/UX:** swipe + Undo, item detail with shared-element transition, auth screens, SyncIndicator/sheet, merge dialog.
- **Backend:** security config (session, CSRF, limiter), auth + sync endpoints, user isolation, processed-op purge job.
- **Testing criteria:** all sync ITs from §6; sync engine unit tests; FL3 (partial), FL5, FL6 green. **Real-phone check of install + offline on Day 14.**
- **Deliverable:** two devices stay in sync; offline edits survive and upload.

### Week 3 (Days 15–21): complete the MVP
- **Engineering:** M4, M5, M6. Feature freeze Day 21.
- **Features done:** F07, F09, F10, F01, F11.
- **UI/UX:** shopping list interactions, Insights charts + skeletons, Settings, onboarding, install/update surfaces, every empty/error/offline state.
- **Backend:** insights SQL (bucketing, value maths), `PATCH`/`DELETE /me`, static caching headers, CSP.
- **Testing criteria:** FL1–FL7 green; axe 0 serious/critical; insights unit + IT.
- **Deliverable:** feature-complete MVP on Render.

### Week 4 (Days 22–30): quality, release, demo
- **Engineering:** bug fixing under Minimal Change discipline; performance (lazy Insights chunk, font subsetting check, bundle review).
- **UI/UX:** motion polish, reduced-motion audit, finish gate PASS on S01–S10, copy review (03 §11), 5 usability sessions → fix the top 3 issues only.
- **Backend:** log review, prod profile hardening, backup note (Neon point-in-time per plan, or a manual `pg_dump` before the demo).
- **Testing criteria:** MVP DoD (§7) met on Day 28; manual device + screen reader passes.
- **Deliverables:** production URL, demo video, README (setup, architecture summary, data attribution), final demo script.

### Risks
| # | Risk | L/I | Mitigation | Trigger → fallback |
|---|---|---|---|---|
| R1 | Sync bugs or data divergence | M/H | Protocol fully specified (02 §6), tests first, 4-day timebox | Day 12 not green → drop the merge dialog (always merge) and the 30 s timer (keep online/focus/write triggers) |
| R2 | Limited frontend experience | M/M | shadcn primitives, fixed token set, finish gates, Codex does the bulk | A screen fails its gate twice → simplify the layout, keep the states |
| R3 | iOS PWA quirks (install, storage, badge) | M/M | Real-device test Day 14; Android is the primary demo device | Document the limitation in About |
| R4 | Hosting cold start / limits | H/L | Deploy on Day 2; offline-first hides latency; Starter for demo week (01 Q4) | Cloud cold start during demo → pre-warm 5 min before |
| R5 | Catalog curation takes too long | M/M | 1-day timebox, script-assisted extraction from FoodKeeper JSON | Ship ≥ 100 rows, free text covers the rest |
| R6 | New-major breaking changes (Boot 4.x/Jackson 3, React Router, TanStack) | M/M | VERSIONS.md pinning, read migration notes in M0, no upgrades after M0 | Downgrade to the previous major if blocked > 2 h |
| R7 | Scope creep | H/H | 01 Excluded list, AGENTS.md rules, cut rule | Any new idea → backlog note, not code |
| R8 | CSRF/session misconfiguration | M/M | Integration tests in M3 day 1 | — |

---

## 9. Change control and anti-drift
1. **Contract-first:** a change to 02 §5/§7/§8 needs (a) an "API change" note in the PR, (b) developer approval, (c) the doc updated in the same PR, (d) regenerated `schema.gen.ts`, (e) updated ITs. CI fails on a stale `schema.gen.ts`.
2. **Scope:** a feature not in 01 §6 Must-have is rejected unless the developer moves it there (edit 01 first).
3. **Dependencies:** only libraries in 02 §2 / 03 §2. Additions require an approved one-line ADR in `docs/adr/`.
4. **Structure:** the Modulith `verify()` test enforces module boundaries. Lint enforces web layering where possible (`no-restricted-imports`: components cannot import `lib/api/client` directly).
5. **No hallucinated requirements:** if the docs don't answer a question, Codex adds it to §13 and asks. It may propose 2 options with a recommendation, but must not implement either until answered.
6. **Weekly doc review (Day 7, 14, 21):** reconcile docs with reality. Any divergence is fixed in code or by an approved doc edit.

---

## 10. Agency Agents mapping

Source: local clone of `msitarzewski/agency-agents` (commit `8ae6164`, 2026-11-08). All paths are relative to that repo. **No Java- or Spring Boot-specific agent exists in the repository**, so Java conventions come from §5 of this file.

### Selected (install these 8)
| Agent (exact `name`) | File | Responsibility here | What to ignore from its instructions |
|---|---|---|---|
| **Software Architect** | `engineering/engineering-software-architect.md` | Reviews change requests and writes ADRs (its ADR template). Guards dependency direction and "no architecture astronautics". Its pattern table recommends a modular monolith for small teams | C4/event-storming depth beyond what a change needs |
| **Backend Architect** | `engineering/engineering-backend-architect.md` | Reviews schema, migrations, API contract governance (standard errors, pagination), structured logs with request IDs | Its scale targets (100k+ entities, sub-20 ms, WebSocket streaming, ETL), microservices, circuit breakers, DLQs, auto-scaling, caching layers: all conflict with 02 AD-08. It is language-agnostic |
| **Frontend Developer** | `engineering/engineering-frontend-developer.md` | React/TS implementation guidance, PWA/offline, Core Web Vitals, WCAG | The "Editor Integration Engineering" section (editor extensions, RPC bridges) and Redux/Zustand suggestions |
| **UX Architect** | `design/design-ux-architect.md` | CSS token foundation, layout system, light/dark/system theme (matches F10), component hierarchy | Claims to own API contracts and repo topology (02 owns these). References to "LuxuryDeveloper" handoffs |
| **UI Finish-Gate Reviewer** | `design/design-ui-finish-gate-reviewer.md` | Per-screen design contract and PASS/HOLD gate (03 §12). Prohibits generic gradients/glass/card grids, consistent with 03 §1 | The optional external UIZZE catalogue (not needed) |
| **Code Reviewer** | `engineering/engineering-code-reviewer.md` | Reviews every milestone PR with 🔴/🟡/💭 priorities (security, contracts, N+1, missing tests) | — |
| **Test Automation Engineer** | `testing/testing-test-automation-engineer.md` | Playwright suite design: no sleeps, role selectors, API-seeded data, traces, flake quarantine | CI sharding and large-suite operations (our suite is small) |
| **Minimal Change Engineer** | `engineering/engineering-minimal-change-engineer.md` | Bug-fix phase (M7–M8) and any scope-sensitive task. Its "Scope Self-Check" goes in every PR | — |

**Optional, one-off:** **Accessibility Auditor** (`testing/testing-accessibility-auditor.md`) for the W4 audit report. **Product Manager** (`product/product-manager.md`) only to judge change requests against 01 (its rule 8: "Scope creep kills products").

### Merged or excluded (inspected)
| Agent | File | Why |
|---|---|---|
| UI Designer | `design/design-ui-designer.md` | Overlaps with UX Architect (both produce token systems). We keep the more developer-oriented one |
| Senior Developer | `engineering/engineering-senior-developer.md` | Specific to Laravel/Livewire/FluxUI/Three.js |
| Senior Project Manager | `project-management/project-manager-senior.md` | Tied to `ai/memory-bank/site-setup.md`, Laravel and FluxUI. §8 already provides the task plan |
| Reality Checker, Evidence Collector | `testing/testing-reality-checker.md`, `testing/testing-evidence-collector.md` | The principle (default "NEEDS WORK", screenshot evidence) is adopted in §7, but their mandatory commands reference `resources/views`, `qa-playwright-capture.sh` and port 8000, none of which exist here |
| Agents Orchestrator | `specialized/agents-orchestrator.md` | A multi-agent pipeline (PM → ArchitectUX → dev/QA loops) is overhead for a solo developer with Codex as the implementer |
| Rapid Prototyper | `engineering/engineering-rapid-prototyper.md` | A speed-first validation mindset conflicts with the polish goal |
| API Platform Engineer, API Tester, Database Optimizer | `engineering/…`, `testing/…`, `engineering/…` | Public API versioning/SDKs, separate API QA, and query tuning are unnecessary at this scale. Covered by ITs |
| Workflow Architect | `specialized/specialized-workflow-architect.md` | Useful but heavy (≈600 lines). Sync states are already specified in 02 §6 |
| Whimsy Injector | `design/design-whimsy-injector.md` | Gamification conflicts with 03 §1.3 (no streak pressure) |

### Installing into the project for Codex
Codex loads custom agents from standalone TOML files (`name`, `description`, `developer_instructions`), either personal (`~/.codex/agents/`) or project-scoped (`.codex/agents/`) ([Codex subagents docs](https://developers.openai.com/codex/subagents)). The repo's converter produces exactly that format (`scripts/convert.sh`, function `convert_codex`), and `install.sh` honours `CODEX_AGENTS_DIR` and `--agents-file`.

```bash
cd <agency-agents>
./scripts/convert.sh --tool codex
cat > /tmp/shelfwise-agents.txt <<'EOF'
Software Architect
Backend Architect
Frontend Developer
UX Architect
UI Finish-Gate Reviewer
Code Reviewer
Test Automation Engineer
Minimal Change Engineer
EOF
CODEX_AGENTS_DIR=<shelfwise>/.codex/agents ./scripts/install.sh --tool codex --agents-file /tmp/shelfwise-agents.txt
```
Commit `.codex/agents/` so the team's agent set is versioned. Invoke by name, e.g. *"Use the Code Reviewer agent to review this PR against docs/02 §7."* AGENTS.md rule 10 makes the project docs override generic agent advice.

### When to use which agent
| Moment | Agent |
|---|---|
| Any proposed change to 02 | Software Architect (+ Backend Architect for schema/API) |
| Implementing a backend task | Codex default (follow §5); Backend Architect review on M1, M3, M5 PRs |
| Implementing a UI task | Frontend Developer; UX Architect for M0 tokens/layout |
| End of M1, M2, M4, M6, M7 | UI Finish-Gate Reviewer per touched screen |
| Every PR | Code Reviewer |
| Writing/fixing E2E | Test Automation Engineer |
| M7–M8 bug fixes | Minimal Change Engineer |

---

## 11. Demo preparation (Days 26–30)
- Demo account seeded through a **dev-only** script that uses the sync API (≈ 40 items over 12 weeks with realistic used/wasted history, so Insights looks meaningful). It is never run against real users' data.
- Script = 01 §4 main journey, 4–5 minutes. Rehearse twice. Use an Android phone in airplane mode for the offline segment, and a laptop as the second device.
- Fallbacks: a pre-recorded video; a local Docker Compose stack in case of network trouble.

---

## 12. Established decisions (do not reopen without §9)
Product = Shelfwise (01). Must-have F01–F11. Modular monolith Spring Boot 4 / Java 25 serving the SPA. Spring JDBC + Flyway + Postgres 17. Session cookies + CSRF. Local-first Dexie with an outbox, LWW, final deletes. React 19 + Vite 8 + Tailwind 4 + shadcn (Radix) + Motion + TanStack Query (online-only) + RHF/Zod. Render + Neon. Playwright + Testcontainers.

## 13. Open questions (Codex appends here; the developer answers)
| # | Question | Raised | Answer |
|---|---|---|---|
| OQ1 | Final product name / trademark check (01 Q1) | Doc v1 | — |
| OQ2 | Upgrade to Render Starter for the demo week? (01 Q4) | Doc v1 | Decide by Day 25 |
| OQ3 | Exact Spring Boot minor (4.2 GA vs 4.1) at M0 | Doc v1 | Resolved at M0 → VERSIONS.md |
