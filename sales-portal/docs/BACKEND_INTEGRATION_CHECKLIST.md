# Backend Integration Checklist — Course Sales Management Portal

This checklist documents every server-side contract, security control, database mapping, and unresolved TBD required before switching `VITE_DATA_MODE=api` in `.env`.

## 1. Environment & Mode Switching
- Keep `VITE_*` variables strictly non-secret (`VITE_DATA_MODE`, `VITE_API_BASE_URL`).
- Never place RPC URLs, API keys, `MASTER_MNEMONIC`, private keys, `MASTER_XPUB`, Treasury addresses, or Gas Station keys in frontend build environment variables.
- Enable `HttpAuthRepository`, `HttpCourseRepository`, `HttpOrderRepository`, `HttpAnalyticsRepository`, `HttpNotificationRepository`, `HttpConversationRepository`, and `HttpProfileRepository` only after backend endpoints return matching DTO contracts.

## 2. Authentication, RBAC & Password Security (Mandatory Blocking Requirements)
- [ ] **`POST /auth/login`:** Verify email + password against salted bcrypt/argon2 hash server-side; enforce `users.role = 'Sales'` and `users.is_active = TRUE`.
- [ ] **Session Transport:** Issue `HttpOnly; Secure; SameSite=Lax` cookies (or short-lived JWT + refresh rotation); `apiRequest` currently sends `credentials: 'include'`.
- [ ] **`POST /auth/logout`:** Invalidate server session / revoke refresh token (`FR_S_002`).
- [ ] **`POST /sales/profile/change-password`:** Verify current password hash server-side, rotate session/tokens, enforce final password policy (`FR_C_021`).
- [ ] **Server-Side RBAC Middleware:** Enforce `Sales` role authorization on all `/sales/*` routes — hiding UI buttons in React is defense-in-depth presentation only.

## 3. Field-Level DTO Allowlisting & Blockchain Boundary Protection
- [ ] **Order DTO Projection (`GET /sales/orders`, `GET /sales/orders/:orderId`):** Return ONLY business-level fields (`orderId`, `orderCode`, `customer`, `items`, `paymentChannel`, amounts, `orderStatus`, timestamps, `regeneratedFromOrderId`, `exceptionSummary`, and safe public `txHash`/`confirmations`/`requiredConfirmations`).
- [ ] **Strict Server Exclusion:** NEVER serialize `MASTER_MNEMONIC`, private keys, `MASTER_XPUB`, `treasury_configs`, `treasury_address`, `gas_station_address`, `hd_wallets.derivation_index`, `sweep_logs`, `worker_monitors`, `password_hash`, `oauth_id`, or `password_reset_tokens`.
- [ ] **Confirmation Authoritativeness:** Compute `Confirming` (2..39 blocks) vs `Paid` (40 blocks) authoritatively on backend/worker; VietQR orders must not carry block confirmation metadata.

## 4. Confirmed API Endpoints & Open TBDs
- [ ] **Courses (`FR_S_003`–`006`):** Confirm exact serialization format for structured `modules` / `lectures` vs legacy text `syllabus`, Draft-to-Published workflow guards, and exact DB mapping between `isActive` and `visibilityStatus` (`Published` | `Hidden` | `Draft`). Permanent `DELETE` must stay disabled.
- [ ] **Orders & Regeneration (`FR_S_010`–`011`):**
  - Confirm `POST /sales/orders/:orderId/regenerate` with server-enforced idempotency keys (`Idempotency-Key` header or unique parent constraint on `regenerated_from_order_id`) to guarantee atomic `409 Conflict` on concurrent clicks.
  - Confirm whether `Payment Exception` orders are ever eligible for regeneration, and whether regenerated orders use current catalog price or original checkout price.
- [ ] **Analytics (`FR_S_012`–`013`):** Confirm final SQL aggregation semantics for revenue recognition (`Paid` vs settled), currency normalization, UTC vs `Asia/Ho_Chi_Minh` period boundaries, and `Share of All Orders` denominator (`Paid` vs all orders).
- [ ] **Order Export (`FR_S_014`):** Confirm whether large order exports should stream directly from `GET /sales/orders/export` with server-side CSV formula-injection escaping and finalize the approved export column list.
- [ ] **Notifications (`FR_S_015`–`016`):** Enforce `recipient_user_id` + Sales role filtering server-side so `System_Alert` (Technician alerts) and unrelated user notifications return `403`. Confirm WebSocket / SSE push vs polling interval.
- [ ] **Chat & Technician Escalation (`FR_S_017`–`018`):**
  - Enforce participant membership validation on every conversation read, reply, add-technician, and forward action (`403` otherwise).
  - Confirm final DB representation for `forwardedFrom` attribution metadata, `Escalated` status transition rules, real-time transport (WebSocket/SSE), and attachment upload policy (MIME allowlist, size limit, antivirus/CDN).
- [ ] **Profile (`FR_C_019`–`020`):** Confirm allowed editable profile fields beyond `fullName` and configure multipart avatar upload endpoint + size/format policy.
