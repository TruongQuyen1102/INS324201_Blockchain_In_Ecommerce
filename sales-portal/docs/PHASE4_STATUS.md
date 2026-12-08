# Phase 4 — Profile Management Implementation Status

**Scope:** `FR_C_019` (Must), `FR_C_020` (Should), `FR_C_021` (Could).  
**Status:** Implemented in mock mode using Course Design System; no additional sidebar navigation item added.

## 1. Implemented Route & Capabilities
- `/profile` (`ProfilePage`), accessible via top-right Account Dropdown → `Profile Settings`:
  - **Personal Information (`FR_C_019`):** Loads authenticated Sales profile (`Demo Sales`, `sales@example.test`, `Sales`), keeps `email` and `role` read-only, validates and saves `fullName`, and synchronizes updates across `AuthContext`, Top Header, Account Dropdown, Sidebar user card, and browser refresh via `mockProfileStore`.
  - **Profile Picture (`FR_C_020`):** Supports JPEG/PNG/WebP selection, 2 MB provisional mock size validation, client-side image preview, `Save Avatar`, `Cancel Upload`, `Remove Avatar`, and graceful `QuotaExceededError` handling.
  - **Change Password (`FR_C_021`):** Verifies current password through `MockProfileRepository` → `MockAuthRepository`, enforces provisional password policy (`>= 8` chars, letters + digits), prevents duplicate submissions, updates the in-memory verifier digest so old passwords are rejected and new passwords succeed on subsequent sign-in.

## 2. Security & Mock Limitations
- **Allowlisted Profile DTO (`projectAuthorizedProfileDto`):** Permits only `userId`, `fullName`, `email`, `role`, `avatarUrl`. Excludes `passwordHash`, `oauthId`, `isActive`, tokens, and blockchain fields.
- **Mock Password Persistence Limitation:** Newly set passwords update an in-memory FNV-1a verifier digest and are **never stored in plaintext** in `localStorage` or `sessionStorage`; consequently, a full browser page reload resets the mock password back to the initial synthetic demo password. Production hashing, verification, and session invalidation require backend API enforcement.
- **Avatar Storage Limitation:** Avatars persist as base64 data URLs in `localStorage` (`course_sales_mock_profile_v1`) until a backend multipart upload endpoint is confirmed.
