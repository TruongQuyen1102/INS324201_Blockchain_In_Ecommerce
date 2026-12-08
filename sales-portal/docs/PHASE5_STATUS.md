# Phase 5 — Order Exceptions, Order Regeneration & Dashboard Analytics Implementation Status

**Scope:** `FR_S_010` (Should), `FR_S_011` (Should), `FR_S_012` (Should), `FR_S_013` (Should).  
**Status:** Implemented in mock mode using Course Design System, Recharts visualizations, and `mockStore` (`salesMockData.json`).

## 1. Implemented Capabilities

### Order Exception Inspection (`FR_S_010`)
- `/orders/:orderId` (`OrderDetailsPage`) displays a prominent `Payment Exception` alert banner and structured `Exception Information` card when `orderStatus === 'Payment Exception'`:
  - Renders **Expected Amount**, **Received Amount**, and **Payment Discrepancy** (e.g., `49.00 USDC` expected vs `35.00 USDC` received / `14.00 USDC short` on `DEMO-ORD-006`).
  - Displays a reference catalog covering all 6 finalized exception classifications (`UNDERPAYMENT`, `OVERPAYMENT`, `WRONG_TOKEN`, `LATE_PAYMENT`, `DUPLICATE_PAYMENT`, `CHAIN_REORG`) with the active exception highlighted.
  - Provides a non-privileged navigation action (`Coordinate in Chat (Phase 6)`) linking to `/messages`.
  - Enforces role boundaries: no manual settlement, status override, or refund execution controls exist.

### Expired Order Inspection & Regeneration (`FR_S_010`, `FR_S_011`)
- `/orders/:orderId` detects `orderStatus === 'Expired'` (e.g., `DEMO-ORD-004`), explains the 15-minute ERC-20 payment window, and provides `Regenerate Order` -> Confirmation `Modal`.
- `MockOrderRepository.regenerateOrder(orderId)` validates `Expired` eligibility, prevents concurrent double submission via an in-flight `Set<number>` lock and existing link check (`regeneratedFromOrderId`), creates a linked new order (`DEMO-ORD-008`, `Pending Payment`, `regeneratedFromOrderId: 4`), and preserves the original `Expired` order intact.
- Displays a success banner with `View New Order` linking to `/orders/:orderId` and renders a bidirectional `Regenerated from Original Order #4` backlink on regenerated orders.

### Sales Dashboard Analytics (`FR_S_012`, `FR_S_013`)
- `/dashboard` (`SalesDashboardPage`) backed by `MockAnalyticsRepository` (`getDashboardSummary`, `getRevenueSeries`, `getRevenueByCourse`) and `HttpAnalyticsRepository` boundary stub:
  - **KPI Summary Cards:** `Gross Paid Order Value` (`$98.00`), `Total Orders` (`7`), `Paid Orders` (`2`), `Total Courses` (`3`).
  - **Revenue Overview (`FR_S_012`):** Interactive Recharts `BarChart` with `Weekly` / `Monthly` / `Quarterly` period tabs, Course filter dropdown (`All Courses` + catalog courses including empty-state handling), and strict `Paid`-only revenue aggregation.
  - **Payment Method Distribution (`FR_S_013`):** Recharts donut chart (`Share of All Orders`) comparing `Stablecoin (ERC-20)` (`6 orders — 85.7%`) vs `VietQR (Bank Transfer)` (`1 order — 14.3%`).
  - **Revenue by Course & Status Breakdown:** Ranked horizontal progress bars for `Paid` course item snapshots, `Order Status Overview`, and `Recent Orders` linking to `/orders/:orderId`.

## 2. Provisional Mock Rules & Limitations (TBDs)
- **Revenue & Ratio Definitions (Provisional):** Dashboard KPIs and charts compute revenue exclusively from finalized `Paid` orders in `mockStore` (`USD` value) and payment channel share across all `7` orders; final accounting recognition rules (`Paid` vs swept/settled, `VietQR` conversion rate, timezone boundaries) require backend confirmation.
- **Regeneration Eligibility & Concurrency (Provisional):** Mock idempotency uses an in-memory lock + stored `regeneratedFromOrderId` uniqueness check (`409 Conflict` on duplicate attempt, `400 Bad Request` on non-`Expired` orders). Real server-side idempotency keys, course price re-quoting vs historical snapshotting, and HD address derivation remain backend/worker responsibilities.
