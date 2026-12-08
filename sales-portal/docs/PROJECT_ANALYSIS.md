# Phase 0 — Project Analysis & Decisions Record

**Project:** Course — Sales Management Portal (E-Commerce Course Platform with ERC-20 Stablecoin Payments, HD Wallet BIP44, and Auto-Sweeping)  
**Authority:** Finalized Sales FR (`Group 6 - blockchain (2).docx` — 21 FRs: 10 Must, 9 Should, 2 Could).

## 1. Summary of Resolved Phase 0 Decisions
1. **Profile Management (`FR_C_019`–`021`):** Approved to implement via `/profile` accessible from the top-right account menu (no extra sidebar item) in Phase 4, resolving the conflict between `Group 6 - blockchain (2).docx` (`FR_C_019` Must) and `design_2ffac0.md`.
2. **Course Deletion vs Active/Inactive (`FR_S_004`):** Permanent `Delete Course` buttons/modals from Stitch (`course_course_list.html`, `course_course_details.html`) are removed. Support Create, Read, Update, Activate/Deactivate, and Storefront Visibility (`Published`, `Hidden`, `Draft`); exact DB mapping remains **TBD**.
3. **Canonical Mock Dataset:** `SALES_MOCK_DATA.json` is the single canonical fixture source, extended synthetically as needed without credentials, private keys, or wallet secrets.
4. **Order Filters & Channels (`FR_S_008`, `FR_S_010`):** Filter by `Pending Payment`, `Confirming`, `Paid`, `Expired`, and `Payment Exception`; handle `Cancelled` safely if returned; only `Stablecoin (ERC-20)` and `VietQR` channels are supported.
5. **Blockchain Data Boundaries (`FR_S_007`, `FR_S_009`, `FR_S_010`):** Business-level `txHash`, confirmation progress, and `amountReceived` may be shown synthetically subject to backend authorization. Never expose mnemonics, private keys, xPub, Gas Station, Treasury, HD derivation, sweep logs, or RPC credentials.
6. **Dashboard & Export (`FR_S_012`–`014`):** Provisional mock analytics rules: revenue from `Paid` orders only; Total Orders = all orders; Revenue by Course = `Paid` order items; Payment Method Distribution = count of all orders; weekly/monthly/quarterly periods; actual CSV and XLSX downloads in Phase 7.
7. **Syllabus & Lectures (`FR_S_004`):** Structured mock modules/lectures with Add/Edit/Remove and stable IDs, decoupled from backend `TEXT` serialization (TBD).
8. **Technology Stack (Provisional):** React 18 + TypeScript + Vite + Tailwind CSS v3 + React Router + TanStack Query + Material Symbols Outlined + Recharts + Vitest + React Testing Library + Playwright.

## 2. Security & Hygiene Notes from Archive Inspection
- Excluded `build_deploy_word.py` and `Group6_Huong_Dan_Deploy_va_Demo.docx` from the frontend workspace because they contain testnet contract addresses, Treasury/Gas Station addresses, Master xPub, and plaintext demo passwords.
- Replaced all external Stitch `https://lh3.googleusercontent.com/aida/...` logo/image URLs with locally bundled assets (`src/assets/course-logo.png` cropped from `logo nền trắng.png`).
- Removed Stitch prototype-only controls (`Test invalid login`, `Preview Visibility States`, `View State:` dropdowns) from application screens.
