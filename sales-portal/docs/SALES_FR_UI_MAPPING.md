# Sales Portal — FR to UI Traceability Mapping

**Status:** Finalized 21 Sales FRs mapped to target SPA routes, Stitch references, and implementation phases.

| FR ID | Priority | Requirement | Target Route / UI Surface | Stitch Reference | Phase | Gap / Decision Note |
|---|---|---|---|---|---|---|
| `FR_S_001` | Must | Sales sign in & invalid credentials error | `/login` | `course_sales_login.html` | Phase 1 | Remove prototype `Test invalid login` button |
| `FR_S_002` | Must | Secure sign out & session invalidation | Global `AppShell` Sign Out modal | Sign Out modal in Stitch shell | Phase 1 | Clear session + enforce route guard |
| `FR_S_003` | Must | View course list with details, pricing, visibility | `/courses`, `/courses/:id` | `course_course_list.html`, `course_course_details.html` | Phase 2 | Remove permanent Delete UI |
| `FR_S_004` | Must | Create, read, update, Active/Inactive courses & lectures | `/courses/new`, `/courses/:id/edit`, `/courses/:id` | `course_create_course.html`, `course_edit_course.html` | Phase 2 | Add structured `Edit Lecture`; no permanent delete; Active/Inactive mapping TBD |
| `FR_S_005` | Must | Update USD & Stablecoin (ERC-20) tuition fees | `/courses/new`, `/courses/:id/edit` | `course_create_course.html`, `course_edit_course.html` | Phase 2 | Manual dual pricing; no auto FX rule |
| `FR_S_006` | Must | Toggle storefront visibility (`Show`/`Hide`) | `/courses`, `/courses/:id`, course forms | `course_course_list.html`, `course_course_details.html` | Phase 2 | Preserve Draft semantics pending backend |
| `FR_S_007` | Must | View orders without sensitive blockchain infrastructure | `/orders`, `/orders/:id` | `course_order_list.html`, `course_order_details.html` | Phase 3 | DTO projection strips forbidden fields |
| `FR_S_008` | Must | Filter orders by status & channel (`Stablecoin (ERC-20)`, `VietQR`) | `/orders` | `course_order_list.html` | Phase 3 | Supports `Payment Exception`; handles `Cancelled` safely if present |
| `FR_S_009` | Must | View order details (customer, courses, amount, status) | `/orders/:id` | `course_order_details.html` | Phase 3 | Distinguish `Confirming` vs `Paid` |
| `FR_S_010` | Should | Inspect payment exceptions & >15-min expired orders | `/orders/:id` (Exception / Expired panels) | `course_payment_exception_details.html`, `course_expired_order_details.html` | Phase 5 | Authoritative status; no manual override |
| `FR_S_011` | Should | Reconcile failed/expired orders & initiate regeneration | `/orders/:id` Regenerate Order modal | `course_expired_order_details.html` | Phase 5 | Idempotent action; preserves original order |
| `FR_S_012` | Should | Revenue charts by course & weekly/monthly/quarterly | `/dashboard` | `course_sales_dashboard.html` | Phase 5 | Calculated from `Paid` orders only (provisional) |
| `FR_S_013` | Should | Ratio between traditional & Stablecoin (ERC-20) | `/dashboard` | `course_sales_dashboard.html` | Phase 5 | Count of all orders (provisional) |
| `FR_S_014` | Could | Export filtered order list to CSV / Excel | `/orders` Export modal | `course_order_list.html` | Phase 7 | Actual `.csv` & `.xlsx` file generation |
| `FR_S_015` | Should | View notifications & open full details | `/notifications` + Detail Drawer | `course_notification_list.html`, `course_notification_details_drawer.html` | Phase 6 | Sales-scoped only; no `System_Alert` |
| `FR_S_016` | Should | Update notification status between `Read` and `Unread` | `/notifications` + Detail Drawer + Header bell | `course_notification_list.html` | Phase 6 | Syncs unread badge count |
| `FR_S_017` | Should | Receive & reply to customer/internal messages | `/messages` | `course_chat_messaging_workspace.html` | Phase 6 | Preserve draft on failed send |
| `FR_S_018` | Should | Forward conversation or add Technician to same thread | `/messages` modals + Escalated view | `course_add_technician_modal.html`, `course_forward_to_technician_modal.html`, `course_escalated_conversation_state.html` | Phase 6 | Preserves message history & order ref |
| `FR_C_019` | Must | View & update personal info (full name) | `/profile` (from top-right account menu) | **Missing in Stitch** (uses Design System) | Phase 4 | No extra sidebar item |
| `FR_C_020` | Should | Upload & change avatar | `/profile` | **Missing in Stitch** (uses Design System) | Phase 4 | Client preview; upload policy TBD |
| `FR_C_021` | Could | Change password after verifying current password | `/profile` | **Missing in Stitch** (uses Design System) | Phase 4 | Service verification; no plaintext storage |
