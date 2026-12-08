# Sales Portal — Role Permissions & Security Boundaries

**Status:** Derived specification aligned with finalized Sales FRs (`Group 6 - blockchain (2).docx`), `AGENTS.md`, `SALES_BUSINESS_RULES.md`, and `BLOCKCHAIN_PAYMENT_CONTEXT.md`.

## 1. Authorized Actor
- **Role:** `Sales` (authenticated via `users.role = 'Sales'` and `users.is_active = TRUE`).
- **Out of Scope:** `Customer`, `Technician`, `System Worker` portals and multi-role switching.

## 2. Allowed Sales Permissions (Finalized FR Scope)
| Domain | Allowed Actions | Source FRs |
|---|---|---|
| Authentication | Sign in with email/password; sign out and invalidate session | `FR_S_001`, `FR_S_002` |
| Course Management | List courses, view details, create/update courses & syllabus/lectures, activate/deactivate, update USD & Stablecoin tuition, toggle storefront visibility (`Show`/`Hide`) | `FR_S_003`–`FR_S_006` |
| Order Management | List orders, filter by `Pending Payment`/`Confirming`/`Paid`/`Expired` (+ `Payment Exception`) and channel (`Stablecoin (ERC-20)`, `VietQR`), view order details, inspect exceptions & expired (>15 min) orders, initiate regeneration of eligible failed/expired orders | `FR_S_007`–`FR_S_011` |
| Revenue Dashboard | View revenue charts by course and weekly/monthly/quarterly periods, view payment method ratio analytics, export filtered authorized orders (CSV/XLSX) | `FR_S_012`–`FR_S_014` |
| Notifications | List Sales-scoped notifications, open full details, toggle `Read`/`Unread` | `FR_S_015`, `FR_S_016` |
| Chat & Messaging | View/reply in authorized `Customer_Support` and `Internal` threads, forward/add Technician to same thread | `FR_S_017`, `FR_S_018` |
| Profile Management | View/update own personal info (including full name), upload/change own avatar, change own password after verifying current password | `FR_C_019`–`FR_C_021` |

## 3. Strictly Forbidden Permissions & Hidden Fields
- **Never expose in Sales UI, DTOs, logs, or exports:**
  - `MASTER_MNEMONIC`, private keys, `MASTER_XPUB`
  - `treasury_configs` / Enterprise Treasury Wallet address (`treasury_address`) / `treasury_audit_logs`
  - `gas_station_address` / Gas Station private key / `low_gas_threshold_eth`
  - `hd_wallets.derivation_index`, BIP44 paths, or wallet derivation controls
  - `sweep_logs` (gas funding hashes, sweep hashes, Auto-Sweep / Manual Sweep triggers)
  - RPC endpoints/keys, `worker_monitors`, `password_hash`, `oauth_id`, `password_reset_tokens`
- **Never allow Sales to:**
  - Permanently delete courses (use activation/visibility controls; exact `Active/Inactive` vs `Published/Hidden` mapping is TBD)
  - Manually settle, approve, or override order payment status (`Confirming` -> `Paid` is backend-authoritative)
  - Approve, reject, or execute `refund_requests`
  - Administer other user accounts (`Create`/`Disable` Customer or Technician accounts)
  - View `System_Alert` Technician notifications or unrelated chat threads
