# Sales Portal — UI States & Interaction Matrix

Aligned with `stitch-export/course_sales_management_portal_design_system.md` and `stitch-export/design_2ffac0.md`.

## 1. Global Interactive States
| State | Visual & Accessibility Specification |
|---|---|
| **Default** | White `#FFFFFF` cards (`12px` radius, `1px solid #DAE1ED`), `#F5F5F5` page canvas, `#1F1F1F` body text, `#002761` Navy headings |
| **Hover** | Primary button `#0048B0`; Secondary/Table rows `#F3F8FF` Ice Blue; `150ms ease-out` transition |
| **Focus** | Visible `2px` `#0056D2` focus ring (`focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`) |
| **Active / Selected** | Sidebar active item: `#E3EEFF` Light Blue bg + `#0056D2` Primary Blue semibold text |
| **Disabled** | Reduced opacity (`opacity-50`), `cursor-not-allowed`, `disabled` attribute, blocks duplicate submission |
| **Loading** | Button spinner + disabled submit; skeleton rows or centered spinner with `aria-busy="true"` |
| **Empty / No Results** | Centered Ice Blue icon badge, clear headline, explanation, and `Reset Filters` or primary CTA |
| **Error** | `#FDECEC` surface, `#D32F2F` border, `#B71C1C` text, `role="alert"`, retains user draft/inputs |
| **Success** | `#E8F5EE` surface, `#1B8057` border, `#1A7E55` text, `role="status"` banner or toast |
| **Confirmation** | Modal with `role="dialog"`, `aria-modal="true"`, backdrop click/ESC close, Cancel & Confirm buttons |

## 2. Semantic Badge States
| Domain | Value | Surface | Text / Dot | Note |
|---|---|---|---|---|
| **Order Status** | `Pending Payment` | `#FFF4E5` | `#8A4700` / `#F28100` | Waiting for payment |
| **Order Status** | `Confirming` | `#E3EEFF` | `#0056D2` / `#0056D2` | Never styled or treated as `Paid` |
| **Order Status** | `Paid` | `#E8F5EE` | `#1A7E55` / `#1B8057` | Finalized payment |
| **Order Status** | `Expired` | `#F5F5F5` | `#48546E` / `#757575` | 15-min window elapsed |
| **Order Status** | `Payment Exception` | `#FDECEC` | `#B71C1C` / `#D32F2F` | Discrepancy requiring review |
| **Order Status** | `Cancelled` | `#F5F5F5` | `#48546E` / `#757575` | Handled safely if returned by API/mock |
| **Course Visibility** | `Published` | `#E8F5EE` | `#1A7E55` / `#1B8057` | Visible on storefront |
| **Course Visibility** | `Hidden` | `#F5F5F5` | `#48546E` / `#757575` | Hidden from storefront |
| **Course Visibility** | `Draft` | `#FFF4E5` | `#8A4700` / `#F28100` | Unpublished draft |

## 3. Screen-Specific States
- **Login (`/login`):** Empty validation errors, invalid credentials alert (`"Invalid email or password. Please try again."`), loading button state, show/hide password toggle.
- **AppShell:** Desktop fixed `256px` sidebar; `<1024px` slide-over drawer with backdrop; account dropdown + Sign Out modal.
- **Future Module Placeholders (Phase 1 only):** Clean `Coming in Phase X` notice inside `AppShell` without unauthorized functionality.
