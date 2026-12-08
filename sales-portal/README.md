# Course Sales Management Portal

Frontend single-page application for the **Course** Sales role (`users.role = 'Sales'`), built with React 18, TypeScript, Vite, Tailwind CSS, TanStack React Query, Recharts, and on-demand Excel (`write-excel-file`) export.

> **Mock Mode Notice:** By default (`VITE_DATA_MODE=mock`), all authentication, catalog, order, analytics, notification, and messaging operations execute against synthetic fixtures (`src/services/mock/salesMockData.json` and `localStorage`). Real backend APIs, blockchain confirmation monitoring, and HD wallet infrastructure are external dependencies.

## Scope Summary
- Implements all **21 finalized Sales Functional Requirements** (`FR_S_001`–`FR_S_018` and `FR_C_019`–`FR_C_021`) in mock mode.
- Preserves strict role and security boundaries: excludes master mnemonics, private keys, master xPub, Treasury/Gas Station configurations, HD derivation paths, sweep logs, RPC credentials, password hashes, `System_Alert` Technician notifications, permanent course deletion, manual payment settlement, and refund execution.

## Implemented Routes
| Route | Description | FR Coverage |
|---|---|---|
| `/login` | Sales sign-in page | `FR_S_001` |
| `/dashboard` | Revenue analytics (`Weekly`/`Monthly`/`Quarterly`), channel ratio, KPI summary | `FR_S_012`, `FR_S_013` |
| `/courses`, `/courses/new`, `/courses/:courseId`, `/courses/:courseId/edit` | Course & lecture catalog, dual USD/ERC-20 pricing, visibility & activation | `FR_S_003`–`FR_S_006` |
| `/orders`, `/orders/:orderId` | Order monitoring, `Confirming` vs `Paid`, exceptions, regeneration, CSV/XLSX export | `FR_S_007`–`FR_S_011`, `FR_S_014` |
| `/notifications` | Sales notification inbox, Details Drawer, Read/Unread sync | `FR_S_015`, `FR_S_016` |
| `/messages` | 3-column Chat Workspace, Technician assignment, message forwarding, order coordination | `FR_S_017`, `FR_S_018` |
| `/profile` | Personal profile info, avatar upload/preview, verified password change | `FR_C_019`–`FR_C_021` |

## Local Development & Verification Commands
Requires Node.js >= 18 and npm.

```bash
npm install
npm run dev          # Start Vite development server (http://localhost:5173)
npm run typecheck    # Run TypeScript check
npm run lint         # Run ESLint
npm run format:check # Verify Prettier formatting
npm test             # Run Vitest unit & integration test suite
npm run build        # Run tsc -b && vite build -> dist/
```

## Synthetic Demo Credentials (Mock Mode Only)
- **Email:** `sales@example.test`
- **Password:** `DemoSales2026!`
- **Note:** Stored mock profile changes persist in `localStorage` (`course_sales_mock_store_v1`, `course_sales_mock_profile_v1`), while changed passwords update an in-memory FNV-1a verifier digest and reset to default upon full browser reload.

## Repository Integration Notes
- Do not commit `.env`, `node_modules/`, `dist/`, test outputs, or deployment credential guides.
- Switching to production backend endpoints requires setting `VITE_DATA_MODE=api` and `VITE_API_BASE_URL` in `.env` after confirming all endpoints in `docs/BACKEND_INTEGRATION_CHECKLIST.md` and `docs/SALES_API_CONTRACT.md`.
