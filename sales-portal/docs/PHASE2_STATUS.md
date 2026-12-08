# Phase 2 — Course Management Implementation Status

**Scope:** `FR_S_003`, `FR_S_004`, `FR_S_005`, `FR_S_006` (all **Must**).  
**Status:** Implemented in mock mode; awaiting backend confirmation for production persistence and unresolved rules.

## 1. Implemented Routes & Capabilities
- `/courses` (`CourseListPage`): Canonical courses from `SALES_MOCK_DATA.json` via `mockStore`, live KPI summary cards (`Total`, `Published`, `Hidden`), search by code/title/instructor, filters (Category, Difficulty Level, Visibility), pagination (`5` items/page), visibility toggle, and Active/Inactive confirmation modal. **All permanent Delete Course actions removed.**
- `/courses/new` (`CreateCoursePage`): Validation, unique `courseCode` enforcement, manual USD & Stablecoin (ERC-20) tuition inputs, local thumbnail preview, structured `LectureEditor` (`Add / Edit / Remove Lecture` with stable IDs), visibility + mock Active/Inactive selection, duplicate-submit protection.
- `/courses/:courseId` (`CourseDetailsPage`): Course overview, description, structured modules/lectures, pricing & metadata, authorized visibility toggle (`Published ↔ Hidden`, `Draft` gated as TBD), mock Active/Inactive modal, and invalid/missing ID handling.
- `/courses/:courseId/edit` (`EditCoursePage`): Prefilled edit form preserving `courseId` and historical order price snapshots (`mockStore.orders`), unsaved-changes confirmation modal, and `beforeunload` warning.

## 2. Provisional Mock-Only Decisions vs Confirmed Requirements
- **Confirmed:** Finalized `FR_S_003`–`FR_S_006`, no permanent course deletion, manual dual pricing (no auto FX), `visibility_status` values (`Published`, `Hidden`, `Draft`), preservation of historical order item unit prices.
- **Mock-Only / Provisional (TBD):**
  - `isActive` (`Active`/`Inactive`) is stored as a mock-only domain property separate from `visibilityStatus` until DB mapping is confirmed.
  - `Draft` -> `Published` transition rules remain `TBD`; UI prevents silent auto-publishing of `Draft` courses from list/details toggles.
  - `courses.modules` / `CourseLecture` structure is kept decoupled from `courses.syllabus` (`TEXT`); final backend serialization format remains `TBD`.
  - Thumbnail upload uses client-side `FileReader` data URLs; backend media storage endpoint remains `TBD`.
