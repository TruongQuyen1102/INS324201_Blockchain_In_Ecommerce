# Sales Portal — Phased Implementation Plan

**Execution Priority:** **Must** requirements first, then **Should**, then **Could**. Stop and await user approval after each phase.

| Phase | Scope | Covered FRs & Priorities | Verification Gate |
|---|---|---|---|
| **Phase 0** | Inventory, FR-UI mapping, gap analysis, architecture & questions | All 21 FRs analyzed | Approved by user |
| **Phase 1** | Workspace prep, missing docs, React/Vite/TS/Tailwind scaffold, Stitch Design System, `AppShell`, Service Adapter, Sales Login & Logout | `FR_S_001` (Must), `FR_S_002` (Must) | **Completed** (`6/6` auth tests, build, Playwright E2E) |
| **Phase 2** | Course Management (List, Details, Create, Edit, Lectures, USD/ERC-20 Pricing, Visibility, Activate/Deactivate — **no permanent delete**) | `FR_S_003`–`FR_S_006` (Must) | **Completed** (`12/12` unit/integration tests, build, Playwright E2E) |
| **Phase 3** | Order Management Core (List, Status/Channel Filters, Details, Confirming vs Paid, Forbidden Field Exclusion) | `FR_S_007`–`FR_S_009` (Must) | **Completed** (`TC-07`–`TC-09`, `TC-23`, `TC-24` verified) |
| **Phase 4** | Profile Management (`/profile` via top-right account menu: info, avatar, password change) | `FR_C_019` (Must), `FR_C_020` (Should), `FR_C_021` (Could) | **Completed** (`TC-19`–`TC-21` verified) |
| **Phase 5** | Order Exceptions, Expired Order Regeneration & Sales Revenue Dashboard | `FR_S_010`–`FR_S_013` (Should) | **Completed** (`TC-10`–`TC-13`, `TC-25` verified) |
| **Phase 6** | Notification Inbox + Detail Drawer + Read/Unread & 3-Column Chat + Technician Escalation | `FR_S_015`–`FR_S_018` (Should) | **Completed** (`TC-15`–`TC-18`, `TC-26` verified) |
| **Phase 7** | Filtered Order Export (CSV & XLSX), Bundle Optimization & Final Regression (`TC-01`–`TC-28`) | `FR_S_014` (Could) + Full Portal | **Completed (Mock Mode)** (`TC-14`, `TC-27`, `TC-28` verified) |
