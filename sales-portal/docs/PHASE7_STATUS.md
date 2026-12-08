# Phase 7 — Order Export, Performance Optimization & Final Verification Status

**Scope:** `FR_S_014` (Could) + Production Bundle Optimization + Full 21-FR Audit + Security & GitHub Readiness Preparation.  
**Status:** Complete in mock mode (`VITE_DATA_MODE=mock`). **Production readiness is explicitly NOT claimed until backend integration checklist items are fulfilled.**

## 1. Filtered Order Export (`FR_S_014`)
- **UI Surface:** `OrderListPage` (`/orders`) `Export` trigger + Stitch-aligned `Export Orders` Modal (`CSV (.csv)` and `Excel (.xlsx)` radio selection).
- **Capabilities Implemented (`src/features/orders/exportOrders.ts`):**
  - Exports **all** matching filtered rows across pagination boundaries (respecting active Search, Payment Status, and Payment Method filters).
  - Projects records through `projectAuthorizedOrderDto` and includes only authorized columns: `Order Code`, `Customer Name`, `Purchased Courses`, `Order Amount (USD)`, `Payment Method`, `Payment Status`, and `Order Creation Date`.
  - Excludes forbidden fields (`txHash`, block confirmations, mnemonics, private keys, master xPub, Treasury/Gas Station addresses, derivation indices, sweep logs, password hashes).
  - Generates dated filenames (`course-orders-export-YYYY-MM-DD.csv` / `.xlsx`), prepends UTF-8 BOM (`\uFEFF`) for Vietnamese diacritic compatibility in CSV, produces a genuine OOXML `.xlsx` workbook dynamically via `write-excel-file/browser`, prevents spreadsheet formula injection (`'`), and disables cleanly when `0` matching rows exist.

## 2. Production Bundle Optimization
- **Strategy Applied:**
  - Route-level code splitting via `React.lazy` in `src/app/AppRouter.tsx` and `<Suspense>` fallback inside `AppShell.tsx` + outer `AppRouter.tsx`.
  - Vendor chunking in `vite.config.ts` (`vendor-react`, `vendor-router`, `vendor-query`, `vendor-charts` separating Recharts + D3 cleanly from core routes).
  - Dynamic import of `write-excel-file/browser` only when triggering Excel export.
  - Removal of unused `src/features/placeholders/ModulePlaceholderPage.tsx`.
  - Did **not** increase `chunkSizeWarningLimit`.
- **Bundle Size Comparison:**
  - **Before optimization (Phase 6 monolithic JS):** `dist/assets/index-DEI3T-Zk.js` — **`847.78 kB`** (`226.77 kB` gzip) with Vite `> 500 kB` chunk warning.
  - **After optimization (Phase 7 split chunks):** Entry `index.js` reduced to **`65.52 kB`** (`18.18 kB` gzip; **-92.3%**); `vendor-react` `143.46 kB`; `vendor-query` `41.22 kB`; `vendor-router` `23.10 kB`; lazy `vendor-charts` (`423.69 kB`, loaded only on `/dashboard`); lazy Excel chunk (`74.25 kB`, loaded only on `.xlsx` export); **zero Vite chunk-size warnings**. (Static `@fontsource` + `material-symbols-outlined.woff2` `3,324.76 kB` and `course-logo.png` `716.06 kB` remain local assets without CDN exposure.)

## 3. Provisional Rules, TBDs & Blockers
- **Export Transport (Provisional):** Currently generates files purely client-side from authorized `OrderRepository` DTOs; large-dataset server streaming (`GET /sales/orders/export`) and final required column ordering remain **TBD** with backend team.
- **Regression & Test Configuration Transparency:** `vitest.config.ts` (`testTimeout: 15000`, `minWorkers: 1`, `maxWorkers: 2`), `src/test/setup.ts` (`ResizeObserver` jsdom polyfill + `asyncUtilTimeout: 7000` for lazy route transforms), `dashboard.test.tsx` (`ResponsiveContainer` fixed dimensions in jsdom), and `orders.test.tsx` (updating prototype line from hidden Export button to non-settlement check after `FR_S_014` shipped) maintain full assertion strength across all 30 test cases with zero skipped tests.
