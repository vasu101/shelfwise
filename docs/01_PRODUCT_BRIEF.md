# 01 — Product Brief: Shelfwise

> **Status:** Approved for build · **Version:** 1.0 · **Date:** 2026-12-21
> **Document set:** 01 Product Brief (this) · 02 Technical Architecture · 03 UI/UX Specification · 04 Codex Execution Plan
> **Authority:** This file is the only source of product scope. If a feature is not listed in §6 Must-have, it is not in the MVP.

Labels used throughout:
- **[Fact]** verified against a cited source (retrieved 2026-12-21).
- **[Assumption]** reasonable belief, not validated with users. Do not treat as research.
- **[Decision]** a choice we have made; change it only through 04 §9 (change control).

---

## 1. Summary

**Shelfwise** is an installable, offline-first PWA that helps a household use food before it expires. You add groceries in seconds with sensible expiry dates filled in, and each day the app shows you what to use first. Marking things *used* or *wasted* builds an honest picture of what you throw away. The shopping list works without a signal in the shop.

Why this idea won: it scores highest overall (§3). Its problem is real and backed by data, it gets used every day, it shows well in a demo, and it lets a backend-strong developer show real engineering (offline sync, idempotent APIs, SQL aggregations) without needing distributed infrastructure.

---

## 2. Five candidate ideas

### Idea A — Shelfwise: food expiry & pantry tracker (offline-first)
- **Problem:** Household food gets forgotten and thrown away. **[Fact]** UNEP's *Food Waste Index Report 2024* estimates that households waste about **79 kg of food per person per year**, which is **60%** of all food waste (1.05 billion tonnes in 2022). [UNEP press release](https://www.unep.org/index.php/news-and-stories/press-release/world-squanders-over-1-billion-meals-day-un-report) · [Report](https://www.unep.org/index.php/resources/publication/food-waste-index-report-2024)
- **Audience:** Students and young professionals in shared flats, couples, and small families who cook at home.
- **Competition [Fact, from App Store listings; features as described by the developers]:** FridgeBuddy (barcode, waste tracker, iCloud sharing), Expirely (tracks waste and money saved), PantryWise, NoSpoil, Food Saver (iCloud sync, geofenced reminders), and others. Most listings we found were native iOS apps. [FridgeBuddy](https://apps.apple.com/us/app/id1500190823) · [Expirely](https://apps.apple.com/us/app/-/id6757304445) · [Food Saver](https://apps.apple.com/app/id894059283)
- **Differentiation:** (1) Works on any device as an installable web app, with no app-store friction. (2) Truly offline-first, including in the shop. (3) Guest mode: useful before you sign up. (4) Expiry defaults come from the public USDA FoodKeeper dataset, not guesswork. (5) A daily "Use first" triage instead of a passive inventory list.

### Idea B — Renewly: subscription & recurring-bill radar
- **Problem:** People forget renewals and keep paying for services they don't use.
- **Audience:** Anyone with 3 or more digital subscriptions.
- **Competition:** Rocket Money, Bobby, and bank-app features. *(Capabilities not verified in this research.)*
- **Assessment:** Simple and demo-friendly (a calendar of upcoming charges), but people use it weekly at most. Offline adds little, and without bank integration (out of scope) the user has to enter everything by hand.

### Idea C — Hearth: shared household chore rota
- **Problem:** Unfair or forgotten chores in shared flats.
- **Competition [Fact]:** Flatastic offers a chore schedule, shared shopping lists, expenses, a pinboard, chat and offline access. Flatify and Flatflow are also active. [Flatastic](https://apps.apple.com/us/app/flatastic-manage-your-home/id840810742)
- **Assessment:** Used daily, but it only works with several users. Invitations, permissions, per-member notifications and real-time conflicts make it the riskiest idea for one person in 30 days. The market is also crowded.

### Idea D — LifeAdmin: document & warranty expiry vault
- **Problem:** Missed renewals for passports, licences, insurance, warranties and vehicle pollution certificates.
- **Assessment:** The problem matters, but people use it only a few times a year, so there's little daily engagement and a weak demo loop. File uploads bring storage cost and security work (sensitive documents).

### Idea E — Plateful: weekly meal planner → shopping list
- **Problem:** Deciding what to cook and buying the right ingredients.
- **Competition:** Mealime, Paprika, Plan to Eat, AnyList. *(Capabilities not verified in this research.)*
- **Assessment:** It depends on recipe content (licensing, data entry, ingredient parsing). That is content work, not engineering, and it puts the 30-day timeline at risk.

---

## 3. Scoring (1–10, higher is better)

"Complexity" and "Delivery risk" are scored so that **higher means simpler or safer**.

| Criterion | A Shelfwise | B Renewly | C Hearth | D LifeAdmin | E Plateful |
|---|---|---|---|---|---|
| Problem significance | 8 | 7 | 7 | 7 | 6 |
| Target audience size | 8 | 8 | 7 | 7 | 7 |
| Frequency of use | 8 | 5 | 8 | 3 | 7 |
| Competition / differentiation | 6 | 5 | 5 | 6 | 4 |
| Demo & visual appeal | 9 | 8 | 7 | 6 | 8 |
| UI/UX potential | 9 | 8 | 8 | 7 | 8 |
| Backend engineering depth | 8 | 7 | 8 | 7 | 6 |
| Development complexity (simplicity) | 6 | 8 | 5 | 6 | 4 |
| One-month feasibility | 8 | 9 | 6 | 7 | 5 |
| Delivery risk (safety) | 7 | 8 | 5 | 7 | 5 |
| **Total / 100** | **77** | **73** | **66** | **63** | **60** |

Scores are team judgement **[Assumption]**, not user research.

### Core journeys of the two strongest candidates
- **A Shelfwise:** You come back from shopping and add 6 items in about a minute using autocomplete and default dates. Each morning you open **Today**, see "Use first: spinach (1 day), yoghurt (2 days)", and swipe *Used*. Something goes off, so you swipe *Wasted* and add it to the shopping list with one tap. In the shop, with no signal, you tick off the list and move the bought items into the pantry. Each month, **Insights** shows what you wasted and how much it cost.
- **B Renewly:** You add subscriptions with amount and cycle, see a monthly cost total and a timeline of upcoming renewals, and get a reminder N days before each one.

**Why A over B:** B is safer but shallower. It's opened weekly, gains little from offline support, and its main moment of value (the reminder) depends on push notifications that iOS only supports for installed apps. A gives a daily habit, a believable offline story, and a richer interaction surface. Its extra complexity (sync) is exactly the backend depth this developer can deliver.

---

## 4. Final product definition

| | |
|---|---|
| **Working name** | Shelfwise *(trademark and domain availability not checked; see §8)* |
| **Problem statement** | People buy food with good intentions, forget what they have and when it expires, and throw it away. That wastes money and food, and leads to duplicate purchases. |
| **Target user** | **Primary [Assumption]:** "Riya, 27", who shares a flat, shops 1–2 times a week, cooks 4–5 dinners a week, and is mobile-first and price-aware. **Secondary:** couples and small families who share one phone-based routine. |
| **Value proposition** | Know what to eat first, waste less, and stop buying duplicates, with 10 seconds of effort per item. |
| **USP** | The only *installable web* pantry tracker that works fully offline (including the shopping list), needs no sign-up to start, and fills in expiry dates from public USDA FoodKeeper storage guidance. |
| **Why it deserves to be built** | It tackles a measurable everyday problem (§2-A). It's useful from the first session (guest mode). It shows PWA capabilities that most hackathon apps skip (offline sync, install, badging). |
| **Memorable UI/UX** | A **freshness system** (colour + shape + text) on every item. A **swipe-to-triage** Today view with undo. **Shared-element transitions** from card to detail. An **offline-to-synced** indicator that makes sync feel trustworthy. See 03. |

### Main user journey (the demo script)
1. **First run:** a 3-step onboarding, then "Start without an account".
2. **Quick add:** type "mil…", pick *Milk · Fridge*, and the expiry date fills in. Save. Repeat 5 times in under 60 seconds.
3. **Today:** items are grouped into *Expired*, *Use today*, *Use soon*. Swipe right for *Used*, left for *Wasted* (with Undo).
4. **Shopping list:** a wasted item gets an "Add to list" action. Turn on airplane mode. Tick items off, then "Move 3 bought items to pantry". It all works.
5. **Create an account:** local data uploads, and the sync indicator goes from "Syncing…" to "Up to date".
6. **Second device:** log in and the same data appears.
7. **Insights:** used-vs-wasted ratio, value wasted, and the top wasted categories.
8. **Install:** add to the home screen. The app badge shows the number of items to use today.

---

## 5. Problem → feature traceability

| # | User problem (P) | Addressed by |
|---|---|---|
| P1 | "I don't know what I have." | F04 Pantry |
| P2 | "I forget things until they've gone off." | F05 Today, F11 App badge |
| P3 | "Entering items is tedious, and I don't know shelf lives." | F03 Quick add + catalog defaults |
| P4 | "Opened items go off faster than the label says." | F06 Mark opened |
| P5 | "I rebuy what I already have / forget what I ran out of." | F07 Shopping list, F04 search |
| P6 | "No signal in the shop or kitchen corner." | F08 Offline-first sync |
| P7 | "I don't believe I waste much." | F09 Insights |
| P8 | "I won't sign up for an app before I see its value." | F02 Guest mode |
| P9 | "I use my phone and my laptop." | F02 Account + F08 Sync |

---

## 6. MVP scope

### Must-have (all are required for "done")

| ID | Feature | Acceptance summary (full criteria in 03 screen specs) |
|---|---|---|
| F01 | **Onboarding** | 3 swipeable intro cards, then a choice between *Start without account* and *Sign in / Create account*. Shown once (a flag in local storage). Skippable. |
| F02 | **Accounts & guest mode** | Register (email + password), log in, log out. Guest mode stores data only on the device. Creating an account or logging in while holding guest data uploads that data through sync. Delete account (server data removed; local data cleared). |
| F03 | **Quick add with catalog defaults** | Name autocomplete from the offline catalog (≥150 items derived from USDA FoodKeeper). Picking an item pre-fills category, storage location and expiry date. Every field can be edited. Fields: quantity + unit, optional price. "Save & add another" keeps the sheet open. |
| F04 | **Pantry inventory** | Active items grouped by location (Fridge / Freezer / Pantry), with search, a category filter, and sort (expiry ↑ default, name, recently added). Each row shows a freshness indicator. |
| F05 | **Today ("Use first")** | Sections by `daysLeft = expiresOn − today` (device-local date): *Expired* (`< 0`), *Use today* (`= 0`), *Use soon* (`1…leadDays`, default 3). Opened items with no date change are not special-cased. Actions: **Used up**, **Wasted**, **Used some** (lower the quantity), **Edit**. Swipe gestures plus visible buttons. 5-second Undo. |
| F06 | **Item detail & edit** | View and edit all fields. **Mark opened**: if the catalog gives an "after opening" shelf life and it's shorter, offer to shorten the expiry date. Delete with Undo. |
| F07 | **Shopping list** | Add, check and uncheck, delete, and clear checked entries. **Move checked to pantry** (opens a batch confirm with default dates). After *Used up / Wasted*, the toast offers "Add to list". |
| F08 | **Offline-first & sync** | Every read and write in F03–F07 works offline. Changes queue in a local outbox and sync automatically when online and signed in. A sync status indicator shows *Offline · n pending / Syncing / Up to date / Sync error*. Changes reach a second device within 30 seconds of it coming online or being focused. |
| F09 | **Insights** | Signed-in only, needs a connection. Ranges: 30 days, 90 days, 12 months. Shows used vs wasted counts and value, waste by category, a monthly trend chart, and the top 5 wasted item names. |
| F10 | **Settings** | "Use soon" lead days (1–7), currency (default INR), theme (system / light / dark), account section (sign out, delete account), "About & data sources" (FoodKeeper attribution). |
| F11 | **PWA install & badge** | Valid manifest. Works offline after first load. Custom install prompt on Chromium. iOS "Add to Home Screen" instructions sheet. App badge = number of Expired + Use today items (where the Badging API is supported). "Update available" prompt. |

Cross-cutting requirements (not optional): WCAG 2.2 AA target, `prefers-reduced-motion` support, mobile-first layout from 360 px, and light and dark themes. See 03.

### Nice-to-have (only after every Must-have passes Definition of Done; build in this order, each timeboxed)

| Order | ID | Feature | Timebox | Why it's not a Must-have |
|---|---|---|---|---|
| 1 | N1 | **Web Push daily digest** ("3 items to use today") at the user's chosen hour | 2 days | iOS supports push only for installed home-screen apps ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). VAPID, scheduling and device testing add risk. F05 + F11 already cover reminders. |
| 2 | N2 | **Data export** (JSON + CSV) | 0.5 day | Low risk, but not needed for the core loop. |
| 3 | N3 | **Barcode scan** where `BarcodeDetector` exists, with Open Food Facts name lookup | 2 days | Browser support is uneven. Needs an external API and camera permission UX. |
| 4 | N4 | **Haptic feedback** on triage (Vibration API, where supported) | 0.25 day | Pure polish. |

**Cut rule [Decision]:** if a Nice-to-have isn't finished by the end of its timebox, revert it entirely. Don't ship it half-done.

### Explicitly excluded (do not build, do not scaffold, do not add "hooks for later")
- Multi-user households, sharing, invitations, roles.
- Recipes, meal planning, AI suggestions, chat assistants.
- Receipt OCR, expiry-date OCR, image upload of any kind.
- Password reset by email, email verification, any outbound email. *(Known gap. Guest mode and account deletion reduce the impact. See §8.)*
- Social / OAuth login, passkeys, 2FA.
- Native apps, app-store distribution, Capacitor or other wrappers.
- Nutrition data, prices from stores, grocery delivery integration.
- Admin panel, analytics/telemetry SDKs, A/B testing.
- Internationalisation beyond English UI (currency selection is in scope).
- Partial-quantity history or per-unit consumption logs (each item is resolved once).

---

## 7. Success criteria for the demo
1. The full §4 journey runs on a real Android phone and a desktop browser, including the airplane-mode segment.
2. Quick-adding 5 catalog items takes under 60 seconds.
3. Every Must-have meets its acceptance criteria, and the automated suites in 04 §6 are green.
4. No WCAG 2.2 AA "serious" or "critical" violations from automated axe checks on the 8 main screens.
5. The app loads from cache in under 2 seconds on a mid-range Android phone (repeat visit, offline) **[target, to be measured]**.

---

## 8. Assumptions and open questions

| # | Item | Type | Owner / resolution |
|---|---|---|---|
| Q1 | The product name "Shelfwise" may clash with existing apps or trademarks. | Open | Developer checks before public demo. The name is easy to change because it lives in one config constant. |
| Q2 | The FoodKeeper dataset is CC0 on data.gov ([dataset](https://catalog.data.gov/dataset/fsis-foodkeeper-data)), but its items reflect US storage guidance. | Assumption | Curate about 150 items relevant to Indian and global kitchens. Add manual items where FoodKeeper has no match (flag `source = 'manual'`). Label the guidance as general, not food-safety advice. |
| Q3 | People will log *Used / Wasted* often enough for Insights to mean something. | Assumption | Try it during the week-4 usability sessions (5 people, informal). The demo uses seeded data. |
| Q4 | Paying for the hosting tier during the demo week (about $7/month; see 02 §10). | Open | Developer decides by Day 25. The free tier works but has about 1 minute of cold start. |
| Q5 | No password reset in the MVP. | Accepted risk | Documented in Settings help text. N/A for guest users. |
