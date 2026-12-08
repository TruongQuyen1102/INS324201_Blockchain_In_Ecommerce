# Sales Portal — Business Rules

**Project:** Course E-commerce Platform with ERC-20 Stablecoin Payments, HD Wallet BIP44 and Auto-Sweeping

**Scope:** Sales frontend only. **Status:** Derived implementation reference; not a new or amended FR specification.

## 1. Authority and interpretation

The finalized Sales FR is authoritative for Sales functionality and MoSCoW priorities. Customer, Technician, System Worker and database documents provide cross-role context, not additional Sales permissions. Stitch exports and DESIGN.md govern visual implementation. Report conflicts rather than silently resolving them. TBD means confirmation is required; do not invent production behavior.

The finalized Sales document contains 21 requirements. Its last three identifiers are FR_C_019–021 despite describing Sales. Preserve those identifiers for traceability; do not edit the approved FR.

## 2. Authentication

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S01 | FR_S_001 | Must | Sales signs in with registered email and password. Invalid credentials produce an appropriate error. |
| BR-S02 | FR_S_002 | Must | Logout invalidates the current administrative session. |

Implementation boundary: production authentication and role authorization are backend responsibilities. Mock login is demonstration only. Session mechanism and error payloads: TBD.

## 3. Course Management

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S03 | FR_S_003 | Must | Sales can list all courses with details, pricing and visibility status. |
| BR-S04 | FR_S_004 | Must | Sales can create, read, update and activate/deactivate courses, including descriptions and lecture content. |
| BR-S05 | FR_S_005 | Must | Sales can update tuition fees with corresponding USD and ERC-20 stablecoin values. |
| BR-S06 | FR_S_006 | Must | Sales can show or hide a course on the storefront. |

Do not infer permanent deletion permission. The mapping between Active/Inactive, Show/Hide and database course states requires confirmation. Required fields, lecture structure, price conversion, precision and validation rules: TBD. Do not hard-code an exchange rate as a production rule.

## 4. Order Management

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S07 | FR_S_007 | Must | Sales can list customer orders without access to sensitive blockchain infrastructure details, including the Treasury Wallet address. |
| BR-S08 | FR_S_008 | Must | Sales can filter by Pending, Confirming, Paid, Expired and payment channel. |
| BR-S09 | FR_S_009 | Must | Sales can view customer details, purchased courses, payable amount and payment status for an order. |
| BR-S10 | FR_S_010 | Should | Sales can look up and inspect payment exceptions (e.g. underpayment) and orders exceeding the 15-minute payment window. |
| BR-S11 | FR_S_011 | Should | Sales can assist learners with reconciliation of failed or expired orders and initiate regeneration of a new order when required. |

### Payment lifecycle context

- Pending Payment: waiting for payment; Confirming: payment detected and awaiting required confirmation; Paid: payment conditions satisfied; Expired: payment window expired; Payment Exception: discrepancy requiring resolution. Customer FR also describes cancellation of unpaid orders. These are contextual states, not an expansion of the approved Sales filter list.
- Stablecoin confirmation thresholds in Customer FR_C_031 (refund requirement) and FR_C_044 (course access): provisional enrollment at 2 block confirmations; Active enrollment and payment finality at 40 confirmations. Do not apply these blockchain thresholds to VietQR.
- Sales must consume authoritative backend status rather than deriving Paid from a timer, button click or client-side confirmation count.
- Order regeneration is an initiation action, not permission to overwrite a paid order, reuse a deposit wallet or manually settle payment. Eligibility, idempotency, old/new order linkage and API response: TBD.
- Refund requests exist in Customer FR; Sales approval, rejection and execution are not defined in finalized Sales FR. Do not implement refund actions without approval.
- Exact exception taxonomy, status enum mapping and channel identifiers: confirm with backend. Do not add filters beyond FR_S_008 without approval.

## 5. Sales Revenue Dashboard

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S12 | FR_S_012 | Should | Revenue charts are categorized by individual courses and weekly, monthly or quarterly periods. |
| BR-S13 | FR_S_013 | Should | Comparative analytics display transaction ratios between traditional payments and ERC-20 stablecoin payments. |
| BR-S14 | FR_S_014 | Could | Export filtered order lists to CSV or Excel. |

Revenue recognition, refund treatment, currency normalization, timezone, period boundaries, transaction-ratio denominator and export columns: TBD. Mock charts must be identified as demo data. Export must respect applied filters and Sales data permissions.

## 6. Notification Management

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S15 | FR_S_015 | Should | Sales can list notifications and open each notification to read full details. |
| BR-S16 | FR_S_016 | Should | Sales can change notification status between Read and Unread. |

Notification event types, automatic mark-as-read behavior, persistence and delivery mechanism: TBD. Do not assume bulk actions are approved.

## 7. Chat & Messaging

| Rule | Source | Priority | Business rule |
|---|---|---|---|
| BR-S17 | FR_S_017 | Should | Sales can receive and reply to messages from internal staff and customers regarding course inquiries. |
| BR-S18 | FR_S_018 | Should | Provide an action to forward a conversation or add a Technician to the same thread for technical or payment issues. |

Escalation mode, participant permissions, message delivery and real-time transport: TBD. Do not infer attachment, deletion or unrestricted access to other conversations from Technician FR.

## 8. Profile Management

| Rule | Source (as approved) | Priority | Business rule |
|---|---|---|---|
| BR-S19 | FR_C_019 | Must | Sales can view and update personal information, including full name. |
| BR-S20 | FR_C_020 | Should | Sales can upload and change their avatar. |
| BR-S21 | FR_C_021 | Could | Sales can change password after verifying the current password. |

Avatar limits, password policy and editable fields beyond full name: TBD. Do not expose role editing or account administration.

## 9. Security and blockchain boundaries

These are implementation safeguards, not additional Sales features.

- Sales does not perform wallet derivation, gas funding, transaction signing, auto-sweeping or Treasury configuration.
- Never include mnemonic, private keys, Treasury infrastructure details or privileged backend credentials in frontend code, mock fixtures, logs or public environment variables.
- Enforce authorization and sensitive-field filtering on the backend; hiding a UI element is not sufficient security.
- Blockchain testing is restricted to Hardhat Local or Sepolia testnet. No real ETH or stablecoin deposits.
- Use synthetic mock records until approved APIs are available. Do not claim mock actions perform real payment or authentication operations.

## 10. Instructions for Antigravity

1. Read the approved FR Sales, related FRs, database documentation, design system and Stitch export before coding.
2. Map each of the 21 requirements to a screen or interaction; preserve original FR identifiers and priorities (10 Must, 9 Should, 2 Could).
3. Implement Must requirements first, then approved Should and Could requirements.
4. Keep business rules separate from presentation and mock data. Use an API adapter to support future backend integration.
5. Record unresolved questions and UI/FR conflicts. Do not silently change requirements or invent endpoints as official contracts.
6. For unresolved behavior, use clearly labeled demo assumptions only if needed for a prototype; do not treat them as approved business rules.
7. Validate each implemented interaction against its source FR. Do not implement other roles.

## 11. Source and verification notes

Primary source: finalized FR Sales, sections 1–7 (four pages). Cross-role context: FR Customer, checkout and course management; FR Technician, payment gateway and monitoring; user-provided test environment constraint. This document is a derived reference, not a replacement for those files. Exact API contracts, database enum mappings, revenue calculations and final Stitch screen coverage remain unverified here and must be checked with the team.
