# Sales Portal — Final Test, Build, Responsive & Security Report

**Execution Mode:** Mock Mode (`VITE_DATA_MODE=mock`) using canonical `salesMockData.json` and `mockStore`.  
**Important:** Mock-mode tests confirm frontend UI/UX, DTO filtering, validation, and local browser state; they do **not** replace backend API integration tests, RBAC enforcement verification, or Hardhat/Sepolia blockchain testing (`TC-28` scope caveat).

## 1. Static Checks & Production Build (Executed After Final Code Edit)
| Check | Command | Result |
|---|---|---|
| TypeScript Check | `npm run typecheck` (`tsc --noEmit`) | **Passed** (`0` errors) |
| ESLint | `npm run lint` (`eslint .`) | **Passed** (`0` errors, `0` warnings) |
| Prettier Formatting | `npm run format:check` | **Passed** (`All matched files use Prettier code style!`) |
| Production Build | `npm run build` (`tsc -b && vite build`) | **Passed** (`✓ 639 modules transformed`, `✓ built in 5.87s`, `0` chunk warnings) |

### Production Bundle Optimization Summary
- **Before optimization (Phase 6 build):** `dist/assets/index-DEI3T-Zk.js` = **`847.78 kB`** (`226.77 kB` gzip), triggering Vite `> 500 kB` chunk advisory.
- **After optimization (Phase 7 route-level `React.lazy` + `<Suspense>` + `vite.config.ts` `manualChunks` + on-demand Excel import):**
  - Entry chunk `index-CktxWXyh.js`: **`65.52 kB`** (`18.17 kB` gzip; **-92.3%** initial JS)
  - `vendor-react`: **`143.46 kB`** (`46.01 kB` gzip)
  - `vendor-query`: **`41.22 kB`** (`12.22 kB` gzip)
  - `vendor-router`: **`23.10 kB`** (`8.50 kB` gzip)
  - Lazy Dashboard + Recharts (`vendor-charts`): **`423.69 kB`** (`114.30 kB` gzip) + `SalesDashboardPage` `15.75 kB`
  - Lazy Excel generator (`browser-BB3o7bGU.js`): **`74.25 kB`** (`20.77 kB` gzip)
  - All per-route chunks (`ChatMessagingPage` `24.30 kB`, `OrderDetailsPage` `21.75 kB`, `OrderListPage` `17.52 kB`, `CourseListPage` `17.75 kB`, `NotificationsPage` `11.47 kB`, `ProfilePage` `11.23 kB`, etc.) are well under `500 kB` without raising `chunkSizeWarningLimit`.

## 2. Automated Vitest Regression Suite
- **Result:** **Test Files: `9 passed (9)` | Tests: `30 passed (30)` | Duration: `37.72s`** (`vitest run`).

| Test File | Tests | Scope Covered (`TC-01`–`TC-26`) |
|---|---|---|
| `src/features/auth/__tests__/auth.test.tsx` | `6/6` | `TC-01`, `TC-02`, `TC-22` (Sign-in, invalid credentials, sign out, route guard) |
| `src/features/courses/__tests__/courses.test.tsx` | `6/6` | `TC-03`–`TC-06` (Course catalog, create, edit, lecture editor, visibility, active/inactive, no permanent delete) |
| `src/features/orders/__tests__/orders.test.tsx` | `4/4` | `TC-07`–`TC-09`, `TC-23`, `TC-24` (Order list/filters, Confirming vs Paid 40 blocks, VietQR, DTO allowlist, historical snapshot) |
| `src/features/profile/__tests__/profile.test.tsx` | `3/3` | `TC-19`–`TC-21` (Full name sync, avatar preview/limits, verified password change, no plaintext storage) |
| `src/features/orders/__tests__/phase5Orders.test.tsx` | `3/3` | `TC-10`, `TC-11`, `TC-25` (Payment Exception discrepancy, Expired regeneration -> `DEMO-ORD-008`, concurrent/duplicate `409` idempotency) |
| `src/features/dashboard/__tests__/dashboard.test.tsx` | `2/2` | `TC-12`, `TC-13` (Paid-only KPIs `$98.00`, period tabs, course filter, `85.7%` Stablecoin vs `14.3%` VietQR) |
| `src/features/notifications/__tests__/notifications.test.tsx` | `2/2` | `TC-15`, `TC-16` (Notification list/drawer, `System_Alert` exclusion `403`, Read/Unread sync, refresh persistence) |
| `src/features/messages/__tests__/messages.test.tsx` | `2/2` | `TC-17`, `TC-18`, `TC-26` (Reply/draft retention, Add Technician & duplicate `409`, Forward preservation, `/orders/6` coordination, unauthorized thread `403`) |
| `src/features/orders/__tests__/phase7Export.test.tsx` | `2/2` | `TC-14`, `TC-23` (CSV UTF-8 BOM + Vietnamese diacritics, real OOXML `.xlsx` `PK` workbook, formula injection `'`, cross-page filtered export, empty-state block) |

### Regression Audit Disclosures (Section 17)
- `vitest.config.ts`: Bounded parallel worker pool (`minWorkers: 1, maxWorkers: 2`) and `testTimeout: 15000` prevent Windows process-spawning CPU contention on multi-suite runs; no assertions or tests were skipped or weakened.
- `src/test/setup.ts`: Added global `ResizeObserver` jsdom polyfill (for Recharts `ResponsiveContainer` on `/dashboard`) and `asyncUtilTimeout: 7000` to accommodate first-time lazy route transforms cleanly.
- `orders.test.tsx`: Updated prototype Phase 3 check (`queryByRole('button', { name: /export/i }).not.toBeInTheDocument()`) to assert absence of manual settlement (`mark as paid`) once `FR_S_014` shipped the authorized Export button.
- `profile.test.tsx`, `phase5Orders.test.tsx`, `dashboard.test.tsx`: All original assertions remain active and verified with zero skipped tests.

## 3. Browser E2E, Download & Responsive Verification (`verify_phase6_7.mjs`)
- **Command:** Playwright headless Chromium (`1440x900`, `768x1024`, `375x812`) against live `http://localhost:5173`.
- **Result:** `{"ok":true,"csvFilename":"course-orders-export-2026-12-08.csv","xlsxFilename":"course-orders-export-2026-12-08.xlsx","responsiveChecksPassed":18,"consoleErrors":[],"pageErrors":[],"failedRequests":[]}`.
- **Responsive Overflow Audit (`TC-27`):** `0` horizontal overflows across all `18` route/viewport checks (`/dashboard`, `/courses`, `/orders`, `/notifications`, `/messages`, `/profile` × `1440px`, `768px`, `375px`).
- **Storage Cleanup:** Browser `localStorage` and `sessionStorage` cleared at completion.

## 4. Security Scan (`TC-23`)
- **Built Bundle (`dist/`) Scan:** `0` matches for sample wallet addresses, `xpub`, master mnemonic keywords, private key identifiers, Treasury or Gas Station addresses, external image CDN URLs, or demo database/login credentials.
- **Source (`src/`) Scan:** Only matches are intentional security doc comments (`orderDtoMapper.ts`, `exportOrders.ts`) and negative unit-test fixture inputs (`orders.test.tsx`, `phase7Export.test.tsx`) verifying forbidden field removal.
