# Phase 6 — Notification Inbox, Chat Workspace & Technician Escalation Status

**Scope:** `FR_S_015` (Should), `FR_S_016` (Should), `FR_S_017` (Should), `FR_S_018` (Should).  
**Status:** Implemented and verified in mock mode using Course Design System, Stitch layouts, DTO allowlisting, and `mockStore`.

## 1. Notification Architecture (`FR_S_015`, `FR_S_016`)
- **Route:** `/notifications` (`NotificationsPage`) backed by `NotificationRepository` (`MockNotificationRepository` + `HttpNotificationRepository` boundary stub) and `projectAuthorizedNotificationDto` / `isSalesAuthorizedNotification`.
- **Capabilities:**
  - Lists Sales-scoped `Payment` and `Order` notifications (`All`, `Unread`, `Read` filter tabs) with unread count pills.
  - Excludes Technician-only `System_Alert` records and notifications addressed to unrelated users (`403 Forbidden` on direct service lookup).
  - Opens right-side `Notification Details` `Drawer` displaying category, Read/Unread pill, full content, formatted timestamp, and optional `View Related Order` link (`/orders/:orderId`).
  - Supports individual `Mark as Read` / `Mark as Unread` actions from both list items and details drawer with loading/feedback states, syncing React Query (`['notifications', 'all']`) across Page header pill, Top Header Bell (`Recent Notifications` dropdown), Sidebar badge, and `localStorage` persistence.
  - Intentionally omits unauthorized bulk mark-all-read, delete, and notification preference actions.

## 2. Chat & Technician Escalation Architecture (`FR_S_017`, `FR_S_018`)
- **Route:** `/messages` (`ChatMessagingPage`) backed by `ConversationRepository` (`MockConversationRepository` + `HttpConversationRepository` boundary stub) and `projectAuthorizedConversationDto` / `projectAuthorizedMessageDto` / `isSalesParticipant`.
- **Three-Panel Workspace:**
  - **Left Panel:** Searchable conversation list with `All`, `Customer Support`, and `Internal` filters plus `Open` / `Escalated` / `Closed` status pills and linked order tags.
  - **Center Panel:** Message history differentiating Customer, Sales, Technician (amber `Technician` pill + ice-blue container), and System escalation notices; validates empty replies; disables concurrent sends; preserves user draft on delivery failure with retry; enforces `Closed` conversation read-only banner.
  - **Right Panel:** Conversation metadata, participants list with roles, assigned Technician, and authorized Related Order context linking back to `/orders/:orderId`.
- **Technician Escalation & Message Forwarding (`FR_S_018`):**
  - `Add Technician` Modal lists eligible Technicians, prevents duplicate Technician assignment (`409 Conflict`), sets status to `Escalated`, preserves Sales/Customer history, and appends a System notice.
  - `Forward to Technician` Modal displays the selected message preview, eligible Technician selector, and optional handover note; appends attributed forwarded context without modifying or deleting the source message.
- **Unauthorized Access Prevention (`TC-26`):** Non-participant threads are omitted from listing and rejected with `403 Forbidden` at the service layer.

## 3. Phase 5 Reconciliation Integration (`FR_S_010` / `FR_S_011` Reassessment)
- Updated `Coordinate in Chat` on Payment Exception Order Details (`/orders/:orderId`) to route to `/messages?orderId=:orderId`, automatically selecting or initializing the authorized support thread with `DEMO-ORD-006` context (`UNDERPAYMENT`, expected vs received amount, channel) without exposing wallet secrets or manual override/refund actions.
- Re-assessed `FR_S_011` coverage: **Confirmed** — `OrderDetailsPage` still preserves `Expired` order regeneration (`DEMO-ORD-004` -> `DEMO-ORD-008`) with idempotency, while `Payment Exception` coordination now flows into `/messages` cleanly without inventing unapproved refund or ticket modules.

## 4. Provisional Mock Rules & Backend Dependencies
- **Conversation Status & Forwarding Model (Provisional):** Escalating or forwarding adds the Technician participant directly to the same thread (`status: 'Escalated'`) and stores a synthetic `forwardedFrom` metadata snapshot; exact database tables/columns and real-time WebSocket/SSE transport remain backend TBDs.
- **Attachments (TBD):** Read-only image URLs are sanitized if present; attachment upload UI is intentionally omitted until backend storage and MIME rules are confirmed.
