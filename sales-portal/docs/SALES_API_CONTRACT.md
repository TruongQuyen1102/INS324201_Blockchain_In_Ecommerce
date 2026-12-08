# Sales Portal — Draft Backend API Contract

**Status:** **DRAFT — Requires Backend Team Confirmation.** Frontend consumes these contracts through `src/services/repositories/*` so mock fixtures and live HTTP endpoints share identical TypeScript interfaces.

## 1. Conventions
- Base URL: `${VITE_API_BASE_URL}` (default `/api`).
- Auth & Session: Session cookie (`HttpOnly`, `SameSite=Lax`) or `Authorization: Bearer <token>` (TBD). Backend enforces `role === 'Sales'` and `is_active === true` on every endpoint.
- Money Fields: Decimal strings (e.g. `"49.00"`) to avoid floating-point drift.
- Sensitive Fields: Backend **must omit** `password_hash`, `hd_wallets.derivation_index`, `treasury_configs`, `gas_station_address`, `sweep_logs`, `worker_monitors`, and private keys/xPubs.

## 2. Endpoints by Domain

### Authentication (`FR_S_001`–`FR_S_002`)
- `POST /sales/auth/login` — Body: `{ email, password }` -> `200 { user: SalesProfile }` | `401 { code: "INVALID_CREDENTIALS", message }`
- `POST /sales/auth/logout` — Invalidates server session -> `204`
- `GET /sales/auth/me` — Returns current authenticated Sales profile -> `200 { user: SalesProfile }` | `401`

### Courses (`FR_S_003`–`FR_S_006`) [Phase 2 — Implemented via `CourseRepository` Mock Adapter]
- `GET /sales/categories` — List course categories (`categoryId`, `categoryCode`, `categoryName`)
- `GET /sales/courses` — Query: `search, categoryId, difficultyLevel, visibilityStatus`
- `GET /sales/courses/:courseId` — Full course details + structured modules/lectures
- `POST /sales/courses` — Create course with unique `courseCode`, USD & Stablecoin prices, description, structured syllabus/lectures, visibility/active state (serialization format TBD)
- `PUT /sales/courses/:courseId` — Update course details, pricing, syllabus/lectures (must preserve historical `order_items.unit_price`)
- `PATCH /sales/courses/:courseId/visibility` — Body: `{ visibilityStatus }` (`Published` | `Hidden` | `Draft` — Draft transition rules TBD)
- `PATCH /sales/courses/:courseId/active` — Body: `{ isActive }` (mapping to DB `visibility_status` TBD)
- **Note:** Permanent `DELETE /sales/courses/:courseId` is intentionally omitted per `AGENTS.md` and `FR_S_004`.

### Orders & Reconciliation (`FR_S_007`–`FR_S_011`, `FR_S_014`) [Phase 3 Core, Phase 5 Exceptions/Regeneration & Phase 7 Export Implemented in Mock Mode]
- `GET /sales/orders` — Query: `search, status (Pending Payment|Confirming|Paid|Expired|Payment Exception), channel (STABLECOIN_ERC20|VIETQR), page, pageSize`
- `GET /sales/orders/:orderId` — Sanitized order details, customer info, items, payment summary, `exceptionSummary`, optional authorized `txHash`/`confirmations`/`amountReceived`
- `POST /sales/orders/:orderId/regenerate` — Idempotent initiation creating a linked new order (`regeneratedFromOrderId`); preserves original order [Mock Adapter implemented]
- `GET /sales/orders/export` — Query mirrors `GET /sales/orders` + `format=csv|xlsx` [Phase 7 Client Export implemented from allowlisted DTOs; server streaming export TBD]

### Analytics (`FR_S_012`–`FR_S_013`) [Phase 5 Implemented in Mock Adapter + HTTP Stub]
- `GET /sales/analytics/summary` — KPI summary, order status distribution, and payment channel shares (`STABLECOIN_ERC20` vs `VIETQR`)
- `GET /sales/analytics/revenue` — Query: `period (weekly|monthly|quarterly), courseId, from, to`
- `GET /sales/analytics/revenue-by-course` — Ranked gross `Paid` order value by course item snapshot
- `GET /sales/analytics/payment-methods` — Query: `from, to` (returns `STABLECOIN_ERC20` vs `VIETQR` counts & shares)

### Notifications (`FR_S_015`–`FR_S_016`) [Phase 6 Implemented in Mock Adapter + HTTP Stub]
- `GET /sales/notifications` — Query: `filter (all|unread|read)` (Sales-scoped; excludes `System_Alert`)
- `GET /sales/notifications/:notificationId` — Authorized Sales notification details
- `PATCH /sales/notifications/:notificationId/read` — Body: `{ isRead: boolean }`

### Chat & Escalation (`FR_S_017`–`FR_S_018`) [Phase 6 Implemented in Mock Adapter + HTTP Stub]
- `GET /sales/conversations` — Query: `type (Customer_Support|Internal|all), search`
- `GET /sales/conversations/:conversationId` — Authorized conversation details (participant check required)
- `GET /sales/conversations/:conversationId/messages`
- `POST /sales/conversations/:conversationId/messages` — Body: `{ content }`
- `GET /sales/technicians` — List eligible Technicians for escalation
- `POST /sales/conversations/:conversationId/technicians` — Body: `{ technicianId }` (prevents duplicates; updates status to `Escalated`)
- `POST /sales/conversations/:conversationId/forward` — Body: `{ messageId, technicianId, note? }` (preserves original message & order reference)
- `POST /sales/orders/:orderId/conversation` — Resolve or initiate Customer_Support thread with authorized order context

### Profile (`FR_C_019`–`FR_C_021`) [Phase 4 Implemented via `ProfileRepository` Mock Adapter]
- `GET /sales/profile`
- `PATCH /sales/profile` — Body: `{ fullName }` (additional editable fields TBD)
- `POST /sales/profile/avatar` — Multipart image upload (size/type limits TBD)
- `POST /sales/profile/change-password` — Body: `{ currentPassword, newPassword }`
