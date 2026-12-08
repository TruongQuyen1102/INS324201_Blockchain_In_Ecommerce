# Acceptance criteria

Source: finalized Sales FR, Group 6 - blockchain (2).docx. Preserve FR IDs and priorities exactly. Supporting documents are context only. All unapproved implementation details are proposals, not new FRs.

| FR | Priority | Observable acceptance criterion |
|---|---|---|
| FR_S_001 | Must | Valid Sales credentials enter portal; invalid credentials show error. |
| FR_S_002 | Must | Sign out clears session; protected routes reject subsequent access. |
| FR_S_003 | Must | List includes course details, prices and visibility. |
| FR_S_004 | Must | Create/read/update course and syllabus; activation mapping remains TBD; no permanent deletion. |
| FR_S_005 | Must | Save both USD and stablecoin prices; no invented exchange rate. |
| FR_S_006 | Must | Show/hide updates visibility; preserve draft semantics pending confirmation. |
| FR_S_007 | Must | List orders without Treasury or privileged infrastructure fields. |
| FR_S_008 | Must | Filter Pending, Confirming, Paid, Expired and channel; combined filters work. |
| FR_S_009 | Must | Detail displays customer, purchased courses, payable amount and status. |
| FR_S_010 | Should | Inspect exception and expired fixtures; no manual settlement. |
| FR_S_011 | Should | Initiate regeneration for eligible mock expired order; preserve original and link new ID; repeated submission prevented. |
| FR_S_012 | Should | Select weekly/monthly/quarterly and course; chart changes with fixture data. |
| FR_S_013 | Should | Display traditional versus stablecoin ratio with clearly labeled mock denominator. |
| FR_S_014 | Could | Export only filtered authorized rows in CSV (Excel optional pending format choice). |
| FR_S_015 | Should | Open notification and read full content. |
| FR_S_016 | Should | Toggle read/unread and retain state during mock session. |
| FR_S_017 | Should | Receive seeded customer/internal messages and reply in authorized thread. |
| FR_S_018 | Should | Forward or add technician via confirmed mock action; no unrelated thread access. |
| FR_C_019 | Must | View own profile and save full name. |
| FR_C_020 | Should | Select/change avatar with mock preview; upload policy TBD. |
| FR_C_021 | Could | Verify current password through service; reject incorrect password; no plaintext persistence. |

Mock acceptance does not prove backend authorization or blockchain settlement. Mark each criterion Pass/Fail/Blocked/Not implemented; Must first, then Should, then Could. Record evidence and unresolved TBDs.
