# Course Sales Management Portal — Technology Stack (Provisional)

**Status:** Provisionally approved for Sales Portal frontend development; subject to final team confirmation for shared monorepo/backend alignment.

## 1. Core Stack
| Category | Technology | Version Target | Purpose |
|---|---|---|---|
| UI Library | React | `^18.3.x` | Component-driven SPA aligned with Stitch UI patterns |
| Language | TypeScript | `^5.6.x` | Strict typing for FR DTOs, state machines, and repository contracts |
| Build Tool | Vite | `^6.x` | Fast HMR, asset bundling, strict env prefixing (`VITE_*`) |
| Routing | React Router DOM | `^6.28.x` | Protected routes, nested `AppShell`, breadcrumbs |
| Styling | Tailwind CSS v3 | `^3.4.x` | Compiled local CSS matching exact Stitch design tokens (`#0056D2`, `#002761`, etc.) |
| Server State | TanStack React Query | `^5.x` | Caching, loading/error states, optimistic/invalidated mutations |
| Icons | Material Symbols Outlined (`@fontsource` / local CSS) + SVG fallback | Latest stable | Matches Stitch outline iconography without external CDN failures |
| Typography | Source Sans 3 (`@fontsource/source-sans-3`) | `400, 500, 600, 700` | Matches Group 6 typography (`Source Sans Pro` / `Source Sans 3`) |
| Charts (Phase 5) | Recharts | `^2.13.x` | Weekly/monthly/quarterly revenue bar & payment method donut charts |
| Export (Phase 7) | Native CSV + `xlsx` (SheetJS) | Planned | Actual CSV & Excel exports for `FR_S_014` |
| Unit & Component Tests | Vitest + React Testing Library + `@testing-library/jest-dom` | Latest stable | Fast DOM/service/auth/permission tests (`TC-01`–`TC-26`) |
| E2E / Visual QA | Playwright | Latest stable | Browser smoke checks, responsive viewports (`1440px`, tablet, mobile) |
| Linting / Formatting | ESLint (TS + React Hooks) + Prettier | Latest stable | Code consistency and static checks |

## 2. Environment Rules
- Only `VITE_DATA_MODE` (`mock` | `api`) and `VITE_API_BASE_URL` are permitted in `.env`.
- Never place mnemonics, private keys, xPubs, RPC secrets, or Treasury credentials in `VITE_*` variables.
