# 03 — UI/UX Specification: Shelfwise

> **Status:** Approved for build · **Version:** 1.0 · **Date:** 2026-12-21
> Feature IDs (F01–F11, N1–N4) come from `01_PRODUCT_BRIEF.md`. Data and API come from `02_TECHNICAL_ARCHITECTURE.md`.
> **This file is the source of truth for screens, components, motion and copy tone.** If a screen needs something not listed here, stop and ask (04 §9). Don't invent it.

---

## 1. Design principles
1. **Freshness is the interface.** Every item shows how much life it has left, using colour, shape *and* text. The user reads urgency before reading names.
2. **Ten-second actions.** Adding, using or wasting an item takes one gesture or two taps.
3. **Honest and calm.** Neutral words ("Wasted", not "Failed"). No guilt-tripping, dark patterns or streak pressure.
4. **Local is instant.** Pantry and list screens never show spinners. Data comes from the device first.
5. **Motion explains, it doesn't decorate.** Each animation shows where something came from or went. Animate only `transform` and `opacity`.
6. **Not a generic dashboard.** No hero gradients, glassmorphism, or grids of identical stat cards. The primary surface is a *triage list*, not a dashboard.

---

## 2. UI toolkit: the smallest set that works

| Library | Use | Status / evidence (retrieved 2026-12-21) | Why it's included |
|---|---|---|---|
| **Tailwind CSS 4.x** (`@tailwindcss/vite`) | Styling, design tokens via CSS variables | Fact: v4.3.x current ([endoflife.date](https://endoflife.date/tailwindcss), [blog](https://tailwindcss.com/blog/tailwindcss-v4-3)) | Utility-first styling that Codex writes reliably. Tokens live in one CSS file. |
| **shadcn/ui** (CLI, **Radix** base) | Owned component source in `src/components/ui` | Fact: Base UI became the default base for new projects in July 2026, and Radix is still fully supported (`-b radix`) ([changelog](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)). Tailwind v4 + React 19 supported ([docs](https://ui.shadcn.com/docs/tailwind-v4)) | Accessible primitives (Dialog, Sheet, Tabs, Select, Checkbox, Popover, Command) as editable code, not a black box. **Radix chosen [Decision]** because it is the more mature base with the most public examples for Codex to draw on. **Never mix Radix and Base UI components.** |
| **Radix UI** | Comes in through shadcn only | — | Don't import Radix packages directly unless a shadcn component wraps them. |
| **Motion for React** (`motion`, import from `motion/react`) | Page/sheet transitions, layout animations, drag-to-swipe | Fact: Framer Motion is now published as `motion`. Migration = uninstall `framer-motion`, install `motion`, change imports. Requires React ≥ 18.2 ([install](https://motion.dev/docs/react-installation), [upgrade](https://motion.dev/docs/react-upgrade-guide)) | `AnimatePresence`, `layoutId`, `drag`, and `MotionConfig reducedMotion="user"` cover every interaction in §5. **Do not install `framer-motion`.** |
| **lucide-react** | Icons | Rec | Consistent stroke icons and the default in shadcn. |
| **React Router** (latest major, **declarative mode**) | Routing | Fact: declarative, data and framework modes all exist. v8 is reported current, with the package `react-router` (no `react-router-dom`) ([modes](https://reactrouter.com/start/modes)) | Data-mode loaders don't fit local-first reads. Declarative mode is the simplest. Confirm the major at setup. |
| **Dexie 4.x** + `dexie-react-hooks` | IndexedDB store + `useLiveQuery` reactive reads | Fact: Dexie 4.4.x on npm, `useLiveQuery(querier, deps)` ([docs](https://dexie.org/docs/Tutorial/React)). React 19 peer range **not verified**, so check `npm view dexie-react-hooks peerDependencies` | The backbone of offline-first (02 AD-02). |
| **TanStack Query** (latest major, v5 per docs) | Online-only server state: session, insights, catalog refresh | Docs label v5 "latest". An unconfirmed report mentions v6, so check at setup ([docs](https://tanstack.com/query/latest)) | Retries, caching, and `isPending`/`isError` states for the 3 online-only reads. **Never used for items or shopping entries** (those come from Dexie). |
| **React Hook Form 7 + Zod 4 + `@hookform/resolvers`** | Forms (add/edit item, auth, settings) | Rec. Versions confirmed at setup | Field-level validation that matches 02 §8. Zod schemas live in `src/lib/validation.ts`. |
| **sonner** (via shadcn `Sonner`) | Toasts with Undo | Fact: shadcn's toast recommendation ([docs](https://ui.shadcn.com/docs/components/radix/sonner)) | Accessible, stacked, supports action buttons. |
| **Recharts** (via shadcn `Chart`) | Insights charts only (lazy-loaded route) | Fact: shadcn Chart docs cover the Recharts v3 update ([docs](https://ui.shadcn.com/docs/components/radix/chart)) | Themed by our CSS variables. Loaded only on `/insights`. |
| **date-fns 4** | Date arithmetic and formatting | Rec | `differenceInCalendarDays`, `addDays`, and locale formatting, all tree-shakeable. |
| **@fontsource-variable/inter**, **@fontsource-variable/fraunces** | Self-hosted fonts | Rec (both SIL OFL) | Fonts are precached, so typography still works offline. |
| **vite-plugin-pwa ≥ 1.3** (Workbox) | Manifest, service worker (`injectManifest`) | Fact: Vite 8 peer support in 1.3.0 | See 02 §6.5. |

**Excluded [Decision]:** `framer-motion` (renamed to `motion`); `vaul` (use shadcn `Sheet side="bottom"` for bottom sheets, which avoids a separate drawer dependency); Redux/Zustand (Dexie + Query + URL state + one small React context are enough); MUI/Chakra/Mantine; axios (a thin `fetch` wrapper); styled-components; Lottie; MSW.

---

## 3. Visual design system

### 3.1 Direction: "Calm kitchen, honest signals"
Warm paper-white surfaces, deep herb-green primary, one serif display face for warmth, and a four-step freshness spectrum as the only saturated colours. Flat surfaces with 1 px borders. Shadows only on things that float (sheets, FAB, toasts).

### 3.2 Colour tokens (CSS variables in `src/styles/globals.css`, oklch; shadcn variable names)

| Token | Light | Dark | Use |
|---|---|---|---|
| `--background` | `oklch(0.985 0.006 95)` | `oklch(0.18 0.012 160)` | App background |
| `--foreground` | `oklch(0.22 0.02 150)` | `oklch(0.95 0.01 95)` | Body text |
| `--card` | `oklch(1 0 0)` | `oklch(0.22 0.014 160)` | Rows, cards, sheets |
| `--muted` / `--muted-foreground` | `oklch(0.955 0.008 95)` / `oklch(0.50 0.02 150)` | `oklch(0.26 0.012 160)` / `oklch(0.72 0.015 150)` | Secondary surfaces and text |
| `--primary` / `--primary-foreground` | `oklch(0.48 0.11 155)` / `oklch(0.985 0.01 95)` | `oklch(0.74 0.12 155)` / `oklch(0.18 0.012 160)` | Primary actions, focus ring (`--ring`) |
| `--border`, `--input` | `oklch(0.91 0.01 95)` | `oklch(0.30 0.012 160)` | Hairlines |
| `--destructive` | `oklch(0.56 0.19 25)` | `oklch(0.66 0.18 25)` | Delete, Wasted |
| `--fresh` | `oklch(0.62 0.13 150)` | `oklch(0.70 0.13 150)` | > lead days left |
| `--soon` | `oklch(0.80 0.14 85)` | `oklch(0.80 0.13 85)` | 1…leadDays left (**always with dark text**) |
| `--today` | `oklch(0.70 0.16 55)` | `oklch(0.74 0.15 55)` | 0 days left |
| `--expired` | `oklch(0.57 0.19 25)` | `oklch(0.66 0.18 25)` | < 0 days |
| `--chart-1…4` | `--primary`, `--destructive`, `--soon`, `--muted-foreground` | same | Insights |

These values are a starting point. **Codex must check every text/background pair for WCAG AA (4.5:1 for text, 3:1 for UI graphics) and adjust only lightness (L) to pass.**

### 3.3 Freshness system (signature component `FreshnessBadge`)
| State | Rule (`d = daysLeft`, 01 F05) | Colour | Icon (lucide) | Text |
|---|---|---|---|---|
| Fresh | `d > leadDays` | `--fresh` | `Leaf` | "12 days" |
| Soon | `1 ≤ d ≤ leadDays` | `--soon` | `Clock` | "2 days" / "Tomorrow" |
| Today | `d = 0` | `--today` | `AlarmClock` | "Today" |
| Expired | `d < 0` | `--expired` | `CircleAlert` | "Expired 3 days ago" |

Visual: a pill with icon + text, and a 3 px bar underneath showing the remaining fraction `clamp(d / (expiresOn − addedOn), 0, 1)`. Status is never shown by colour alone.

### 3.4 Typography
- **UI:** Inter Variable. **Display:** Fraunces Variable (weight 600, optical size auto), used *only* for screen titles, empty-state headlines and big Insights numbers.
- Scale (px / line-height): 12/16 caption · 14/20 secondary · **16/24 body (inputs are never smaller than 16 px, which prevents iOS zoom)** · 18/26 row title · 22/28 section · 28/34 screen title · 40/44 insights figure.
- `font-variant-numeric: tabular-nums` for days, quantities and money.

### 3.5 Spacing, shape, elevation
- 4 px base. Page padding 16 (mobile) / 24 (md) / 32 (lg). Vertical rhythm between sections: 24.
- Radius: controls 12 px, rows/cards 16 px, sheets 24 px (top corners).
- Touch targets ≥ 44 × 44 px. List rows ≥ 64 px tall.
- Elevation: none for rows (border only). `shadow-lg` for sheet, FAB and toast.

### 3.6 Breakpoints & layout (Tailwind defaults)
| Range | Layout |
|---|---|
| `< 768` (base, sm) | Single column. **Bottom tab bar** (4 tabs). FAB bottom-right above the tab bar. Sheets slide up from the bottom. |
| `768–1023` (md) | **Left navigation rail** (icons + labels). Content max-width 720. Sheets become centred dialogs (max-width 560). |
| `≥ 1024` (lg) | Rail + content. **Pantry is two-pane** (list 400 px + detail panel). Today shows *Expired/Today* and *Use soon* in two columns. Max content width 1120. |
Design and test from **360 px** wide upward.

---

## 4. Navigation & routes

| Route | Screen | Nav | Notes |
|---|---|---|---|
| `/welcome` | S01 Onboarding | none | Only while `meta.onboardingDone` is false |
| `/auth?tab=login\|register` | S02 Auth | back | |
| `/today` (default) | S03 Today | tab | `?add=1` opens S05 |
| `/pantry` | S04 Pantry | tab | `?add=1`, `?q=`, `?loc=`, `?cat=`, `?sort=` (filters live in the URL) |
| `/pantry/:id` | S06 Item detail | — | Sheet over S04 (mobile), right pane (lg) |
| `/list` | S07 Shopping list | tab | |
| `/insights` | S08 Insights | tab | Lazy chunk |
| `/settings` | S09 Settings | header button | |
| `*` | Not found | — | Link back to Today |

- Tabs: **Today** (`Sun`), **Pantry** (`Refrigerator`), **List** (`ShoppingBasket`), **Insights** (`ChartColumn`). The active tab gets a filled pill indicator that moves between tabs using a shared `layoutId`.
- Header (every tab screen): Fraunces title · `SyncIndicator` · Settings button (`Settings` icon, labelled "Settings").
- Sheets and dialogs are **URL-addressable** (`?add=1`, `/pantry/:id`), so the Android back button and browser back close them.

---

## 5. Motion specification

| Token | Value |
|---|---|
| `fast` | 120 ms, `cubic-bezier(0.2, 0.8, 0.2, 1)` |
| `base` | 200 ms, same easing |
| `slow` | 320 ms, same easing |
| `sheet` spring | `{ type: "spring", stiffness: 420, damping: 40 }` |

| Transition | Behaviour |
|---|---|
| Tab → tab | Cross-fade + 6 px rise, `base`. No horizontal slide (tabs are peers). |
| Push (Settings, Auth) | Enter from right 24 px + fade, `base`. Reverse on back. |
| Sheet open/close | Slide from bottom with the `sheet` spring. Backdrop fades, `fast`. md+ dialog: scale 0.98 → 1 + fade, `fast`. |
| Row → detail | `layoutId` shared between the row's name + `FreshnessBadge` and the detail header. |
| Row resolved (Used/Wasted/Delete) | The row slides out in the swipe direction, then its height collapses, `base`. Siblings reflow via `layout`. |
| List check-off | Strike-through line draws (`scaleX` 0 → 1, `base`). The row moves to the "In cart" group via `layout`. |
| Insights figures | Count up from 0 over 400 ms the first time per session. |

**Reduced motion [mandatory]:** wrap the app in `<MotionConfig reducedMotion="user">`. With `prefers-reduced-motion: reduce`: no transforms, `layoutId`, count-ups or spinner rotation. Opacity changes stay ≤ `fast`. Swipe gestures still work, but the result applies instantly. Add a global CSS media query that disables `tw-animate-css` keyframes.

---

## 6. Shared components (built on shadcn primitives)

| Component | Spec |
|---|---|
| `AppShell` | Tab bar or rail, header, `<Outlet/>` inside `AnimatePresence mode="wait"` keyed by tab. |
| `FreshnessBadge` | §3.3. Props `{expiresOn, addedOn, leadDays, compact?}`. |
| `ItemRow` | Leading category icon (lucide), name, `qty unit · location`, `FreshnessBadge`. Swipe right = **Used up** (primary bg, `Check`); swipe left = **Wasted** (destructive bg, `Trash2`). Commit when drag ≥ 35% of the width or velocity ≥ 500 px/s. **A visible `⋯` menu offers the same actions** (Used up, Used some…, Wasted, Edit), so swiping is never required. |
| `QuickAddSheet` | S05. |
| `SyncIndicator` | Icon button + tooltip. States: `CloudOff` + count badge "Offline · 3 pending"; `RefreshCw` (rotating) "Syncing"; `CloudCheck` "Up to date" (fades to muted after 2 s); `CloudAlert` "Sync problem". Guests see `HardDrive` "Saved on this device". Tapping opens the **Sync sheet**: status, last sync time, pending count, rejected changes list, *Sync now*, or *Create account to sync* for guests. |
| `UndoToast` | sonner toast with **Undo** for 5 s. Undo writes the inverse change (a new outbox op). |
| `EmptyState` | Icon or small SVG illustration, Fraunces headline, 1-sentence body, one primary action. |
| `InstallCard` | Shown in Settings and (once) on Today. See §9. |
| `ConfirmDialog` | For destructive actions without undo: delete account, discard local data. |

---

## 7. Screen specifications

Each screen lists the feature, data source, states and acceptance criteria (AC). Every screen must define **loading, empty, error, offline, and narrow (360 px)** states.

### S01 Onboarding — F01
- **Layout:** 3 full-height cards (horizontal swipe + dots + "Next"; "Skip" top-right). 1) "Know what to eat first" with a Today illustration. 2) "Add in seconds, dates filled in for you" with a mini quick-add. 3) "Works offline, even in the shop" with the cloud states.
- **End actions:** primary **Start without an account** → `/today`. Secondary **Sign in or create account** → `/auth`.
- **AC:** shown only once. Keyboard: arrow keys move between cards. Reduced motion: cards cross-fade.

### S02 Auth — F02
- **Layout:** Tabs *Sign in* / *Create account*. Email, password (show/hide toggle). Register hint: "At least 10 characters." Primary button full width. Footer: "Continue without an account".
- **States:** submitting (button spinner, inputs disabled); `INVALID_CREDENTIALS` → form-level error "Email or password is incorrect"; `EMAIL_TAKEN` → field error on email with a "Sign in instead" link; `RATE_LIMITED` → "Too many attempts. Try again in N minutes"; offline → button disabled + note "You're offline. Sign in needs a connection."
- **After success:** if local guest data exists → **Merge dialog** (02 §6.4). Then `/today` with toast "Signed in · syncing your items".
- **AC:** autocomplete attributes (`email`, `current-password`, `new-password`). Errors linked through `aria-describedby`.

### S03 Today — F05, F11 badge
- **Layout:** title "Today" + date subtitle ("Monday, 21 December"). Sections in order: **Expired** (count chip), **Use today**, **Use soon**. Each is a list of `ItemRow`. lg: two columns.
- **Summary strip** (one line, not a card grid): "3 to use today · 2 expired".
- **Actions:** swipe or menu → Used up / Wasted / Used some (a small sheet with a quantity stepper; reaching 0 offers "Mark used up") / Edit. After Used up or Wasted: toast "Spinach marked wasted · **Undo** · **Add to list**".
- **Empty, no items at all:** "Nothing tracked yet" + **Add your first item**. **Empty, nothing due:** "All fresh" + "Next up: Yoghurt in 5 days" + subtle leaf illustration (an SVG path draw, once).
- **FAB:** "Add item" (`Plus`, labelled).
- **AC:** grouping matches the 01 F05 formula using the device-local date, and refreshes at local midnight and on focus. The badge count updates after every change.

### S04 Pantry — F04
- **Layout:** search field (sticky). Segmented control **All · Fridge · Freezer · Pantry**. Category filter (Popover with checkboxes). Sort select (*Expiring first* default, *Name*, *Recently added*). Grouped list by location with sticky group headers and counts. lg: the detail panel shows S06 for the selected row, or a placeholder.
- **Empty:** "Your shelves are empty" + Add. **No results:** "No “paneer” in your pantry" + **Add “paneer”** (opens S05 pre-filled).
- **AC:** search matches name and catalog aliases, case- and accent-insensitive, as you type (debounce 100 ms). Filters persist in the URL.

### S05 Add / Edit item sheet — F03, F06
- **Fields in order:** **Name** (combobox; suggestions from Dexie `catalog` by prefix + alias, max 8, showing category + default location). **Location** (3-segment control, icons `Refrigerator`/`Snowflake`/`Package`). **Expires** (date input + quick chips *+3d, +1w, +2w, +1m*). **Quantity** (stepper) + **Unit** (select). *More* (collapsed): **Category**, **Price** (currency prefix), **Notes**.
- **Auto-fill:** choosing a catalog item sets category, location (= default) and the expiry date (02 §5.4). The expires field briefly highlights (`--accent` background, 600 ms) with helper text "Suggested: 7 days in the fridge · USDA FoodKeeper". Changing the location recomputes the date **unless the user has edited the date by hand**.
- **Buttons:** **Save** · **Save & add another** (keeps the sheet open, resets fields except location, refocuses Name, chip "3 added" counts up).
- **Edit mode:** same form, title "Edit item", no "add another".
- **AC:** Enter in Name picks the highlighted suggestion. Validation follows 02 §8 (Zod) with inline errors. Works fully offline. Adding 5 catalog items takes < 60 s (01 §7).

### S06 Item detail — F06
- **Header:** name + large `FreshnessBadge` (shared `layoutId`). Facts: location, quantity, added date, expiry date, opened date, price, category, notes, and source ("Suggested by USDA FoodKeeper" when it came from the catalog).
- **Actions:** **Used up** (primary), **Wasted**, **Used some**, **Mark opened** / *Opened on 18 Dec*, **Edit**, **Delete** (toast with Undo).
- **Mark opened:** if the catalog has `openedDays` and `openedOn + openedDays < expiresOn` → inline prompt "Opened milk keeps about 7 days. Change expiry to 28 Dec?" **[Change] [Keep]**.
- **Resolved items** (only reachable through Undo) are never shown in the lists.

### S07 Shopping list — F07
- **Layout:** inline add field at the top ("Add to list…", same catalog suggestions, Enter adds). Groups: **To buy** and **In cart** (checked). Each row: checkbox (whole row tappable), name, optional quantity, delete through the menu.
- **Bottom action bar** (visible when ≥ 1 item is checked): **Move 3 to pantry** · **Clear checked**.
- **Move to pantry sheet:** a list of the checked entries, each with an editable location and expiry date (defaults from the catalog) → **Add 3 items** creates the pantry items and deletes the entries in one local transaction. Toast "3 items added to your pantry".
- **Empty:** "List is clear" + focus the add field.
- **AC:** every action works in airplane mode. Checking is instant (no network wait).

### S08 Insights — F09
- **Range tabs:** 30 days · 90 days · 12 months.
- **Content (top to bottom):** headline sentence in Fraunces: "You used **87%** of what you tracked" · two figures: **Used** (count + value) and **Wasted** (count + value) · stacked bar chart (used vs wasted per bucket) · "Wasted by category" horizontal bars · "Most wasted" top-5 list.
- **States:** **guest** → "Insights come with an account" + why (sync) + **Create account**. **Loading** → skeletons with the final layout. **< 3 resolved items in range** → "Mark items used or wasted to see your patterns". **Offline** → "Insights need a connection" + **Retry**. **Error** → message + Retry + requestId.
- **AC:** values come from `GET /api/v1/insights`. Charts have a text alternative (a visually hidden table). Money is formatted with `Intl.NumberFormat` in the user's currency.

### S09 Settings — F10, F02, F11
- Sections: **Reminders** (*Use soon* window: a 1–7 day stepper) · **Appearance** (System/Light/Dark) · **Currency** (select; INR default) · **Install app** (`InstallCard`, hidden if already installed) · **Sync** (opens the Sync sheet) · **Account** (guest: Create account / Sign in; signed in: email, **Sign out**, **Delete account** → `ConfirmDialog` requiring the password) · **About** (version, "Shelf-life guidance from USDA FSIS FoodKeeper data (CC0). General guidance, not food-safety advice.", no password reset notice).
- Settings save immediately (local first). For signed-in users, `PATCH /api/v1/me` runs when online.

### S10 System surfaces — F11
- **Install prompt (Chromium):** capture `beforeinstallprompt`. Show `InstallCard` on Today **once**, after the 3rd session if the user has ≥ 3 items. Dismissal is remembered.
- **iOS sheet:** on iOS Safari when not standalone, the Install action opens steps: Share → *Add to Home Screen* (with icons).
- **Update prompt:** toast "A new version is ready" **[Reload]**, which never interrupts a form.
- **Not found** and **Error boundary** pages: illustration, message, **Go to Today**, and *Copy error ID*.

---

## 8. Key interaction flows (each maps to an E2E test in 04 §6)

| Flow | Steps | Expected |
|---|---|---|
| FL1 First run (guest) | `/` → S01 → *Start without account* → Today empty → FAB → add "Milk" | Item appears under its correct section. Sync indicator shows "Saved on this device". |
| FL2 Rapid add | S05 → choose "Milk" → *Save & add another* ×5 | 5 items, all with catalog dates. Counter shows "5 added". |
| FL3 Triage + undo | Today → swipe "Spinach" left | Row leaves. Toast with Undo. Undo restores the row. A second swipe → Add to list → entry appears in S07. |
| FL4 Offline shopping | Go offline → S07 check 3 → *Move 3 to pantry* → confirm | 3 pantry items exist, list entries gone, indicator "Offline · n pending". Back online → "Up to date" within 30 s. |
| FL5 Guest → account | Guest with 5 items → S02 *Create account* | 201 → sync uploads 5 items. A second browser context that logs in sees the same 5. |
| FL6 Login with local data | Guest data + existing account → sign in → Merge | Account contains the union of both. *Discard* leaves only server data. |
| FL7 Install & badge | Chromium: install → expired item exists | App installs. `navigator.setAppBadge` is called with the count (feature-detected; unit-tested with a stub). |

---

## 9. PWA behaviour
- **Manifest:** `name` "Shelfwise", `short_name` "Shelfwise", `id` "/", `start_url` "/today", `scope` "/", `display` "standalone", `background_color` = light `--background` (hex), `theme_color` = `--primary` (hex). Plus `<meta name="theme-color">` per colour scheme. Icons 192, 512 and 512 maskable, `apple-touch-icon` 180. `shortcuts`: *Add item* → `/today?add=1`, *Shopping list* → `/list`.
- **Offline matrix:**

| Capability | Offline behaviour |
|---|---|
| Open app, navigate all tabs | ✅ from precache |
| Add/edit/resolve items, shopping list, move to pantry | ✅ Dexie + outbox |
| Catalog suggestions | ✅ after the first successful catalog download. Before that, free-text entry with a +7 day default |
| Insights, sign in/up, delete account, settings sync | ❌ disabled with an explanation. Settings apply locally and sync later |

- **Badge:** after every local change and on start, `setAppBadge(expired + today)` or `clearAppBadge()` when 0. Feature-detect, never error.
- **First-time offline toast** (once per session): "You're offline. Changes are saved on this device."

---

## 10. Accessibility (WCAG 2.2 AA target)
- Semantic landmarks (`header`, `nav`, `main`). One `h1` per screen (the screen title).
- Everything is reachable by keyboard. Visible focus ring (`--ring`, 2 px + offset). Sheets and dialogs trap focus and return it to their trigger. `Esc` closes.
- **Swipe is never the only way:** every swipe action exists in the row menu and on S06.
- Status is never shown by colour alone (icon + text, §3.3). Contrast is checked (§3.2).
- Toasts are announced through sonner's live region. The Undo button is reachable by keyboard before the toast times out (pause on hover/focus).
- Target size ≥ 44 px. Inputs are labelled (no placeholder-only labels). Errors are linked by `aria-describedby`.
- Charts have a hidden data table. Count-ups don't change accessible text (the final value is announced).
- Respect `prefers-reduced-motion` (§5) and `prefers-color-scheme` (System theme).
- Automated: `@axe-core/playwright` on S01–S09 with zero serious/critical violations. Manual: one keyboard-only pass and one screen-reader pass (TalkBack or VoiceOver) in week 4.

---

## 11. Copy & tone
Plain, warm and brief. Second person. Sentence case. Numbers as digits. Examples: "Use soon", "All fresh", "Spinach marked wasted", "3 changes waiting to sync", "Expired 2 days ago". Avoid: guilt ("You wasted again!"), jokes in error messages, and exclamation marks in errors.

---

## 12. UI finish gate (applied per screen before marking a milestone done)
For each screen, write a 6-line **design contract** in the PR description, using the *UI Finish-Gate Reviewer* agent template (04 §10): user + job, first-read object, primary action, density, hierarchy, responsive priority. The screen **passes** when it is reviewed at 360 px and 1280 px in light and dark, with screenshots attached showing populated, empty, loading/offline and error states. **HOLD** if any state is missing or generic.
