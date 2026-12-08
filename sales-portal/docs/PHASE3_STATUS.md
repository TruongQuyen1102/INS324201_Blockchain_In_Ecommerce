# Phase 3 — Order Management Core Implementation Status

**Scope:** `FR_S_007` (Must), `FR_S_008` (Must), `FR_S_009` (Must).  
**Status:** Implemented in mock mode and verified prior to Phase 4.

## 1. Implemented Routes & Components
- `/orders` (`OrderListPage`): Displays canonical `mockStore.orders` (`DEMO-ORD-001`–`007`) via `OrderRepository` with dynamic KPI cards (`Total Orders`, `Paid Orders`, `Pending & Confirming`, `Payment Exceptions`, `Expired Orders`), search by Order Code/ID/customer, filters (`Pending Payment`, `Confirming`, `Paid`, `Expired`, `Payment Exception`; channels `Stablecoin (ERC-20)` and `VietQR`), safe `Cancelled` rendering, `Reset Filters`, and pagination (`5` per page).
- `/orders/:orderId` (`OrderDetailsPage`): Displays customer info, historical `order_items` price snapshots, original/discount/final amounts, payment/expiration timestamps, and channel-specific details separating Stablecoin (ERC-20) confirmation progress from VietQR transfer details.

## 2. Security & DTO Allowlisting (`FR_S_007`, `TC-23`)
- `projectAuthorizedOrderDto` in `src/services/orderDtoMapper.ts` performs strict allowlist projection at the `OrderRepository` boundary (`MockOrderRepository` and `HttpOrderRepository`).
- **Excluded fields:** `mnemonic`, `privateKey`, `xpub`, `treasuryAddress`, `treasuryConfig`, `gasStationAddress`, `derivationIndex`, `bip44Path`, `sweepLogs`, `rpcUrl`, `passwordHash`.
- **Production Requirement:** Backend APIs must independently enforce Sales RBAC and field-level filtering; frontend allowlisting is defense-in-depth only.

## 3. Payment Status & Channel Rules (`TC-24`)
- `Confirming` (2–39 confirmations) is displayed distinctly from `Paid` (40-block finality) with explicit informational notice; Sales cannot override or settle payments.
- VietQR orders never display blockchain confirmation progress or `txHash`.
- Dedicated exception investigation (`FR_S_010`), order regeneration (`FR_S_011`), and order export (`FR_S_014`) remain deferred to Phase 5 / Phase 7.
