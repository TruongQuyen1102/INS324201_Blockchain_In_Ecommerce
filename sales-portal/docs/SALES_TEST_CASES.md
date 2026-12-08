# Test cases — not executed

Use isolated mock fixtures; never send real transactions.

| Test | FR | Procedure / expected result |
|---|---|---|
| TC-01 | FR_S_001 | Valid Sales credentials enter portal; invalid credentials show error. |
| TC-02 | FR_S_002 | Sign out clears session; protected routes reject subsequent access. |
| TC-03 | FR_S_003 | List includes course details, prices and visibility. |
| TC-04 | FR_S_004 | Create/read/update course and syllabus; activation mapping remains TBD; no permanent deletion. |
| TC-05 | FR_S_005 | Save both USD and stablecoin prices; no invented exchange rate. |
| TC-06 | FR_S_006 | Show/hide updates visibility; preserve draft semantics pending confirmation. |
| TC-07 | FR_S_007 | List orders without Treasury or privileged infrastructure fields. |
| TC-08 | FR_S_008 | Filter Pending, Confirming, Paid, Expired and channel; combined filters work. |
| TC-09 | FR_S_009 | Detail displays customer, purchased courses, payable amount and status. |
| TC-10 | FR_S_010 | Inspect exception and expired fixtures; no manual settlement. |
| TC-11 | FR_S_011 | Initiate regeneration for eligible mock expired order; preserve original and link new ID; repeated submission prevented. |
| TC-12 | FR_S_012 | Select weekly/monthly/quarterly and course; chart changes with fixture data. |
| TC-13 | FR_S_013 | Display traditional versus stablecoin ratio with clearly labeled mock denominator. |
| TC-14 | FR_S_014 | Export only filtered authorized rows in CSV (Excel optional pending format choice). |
| TC-15 | FR_S_015 | Open notification and read full content. |
| TC-16 | FR_S_016 | Toggle read/unread and retain state during mock session. |
| TC-17 | FR_S_017 | Receive seeded customer/internal messages and reply in authorized thread. |
| TC-18 | FR_S_018 | Forward or add technician via confirmed mock action; no unrelated thread access. |
| TC-19 | FR_C_019 | View own profile and save full name. |
| TC-20 | FR_C_020 | Select/change avatar with mock preview; upload policy TBD. |
| TC-21 | FR_C_021 | Verify current password through service; reject incorrect password; no plaintext persistence. |

## Negative and integration checks
- TC-22: Visit protected route without session or as Customer/Technician; deny access. Verify server separately when available.
- TC-23: Inspect network payloads, rendered DOM, exports and built assets; no Treasury address, private keys, mnemonic, password hashes or privileged fields.
- TC-24: Simulate stablecoin confirming at 2 and 39 blocks; UI remains Confirming if backend says so. At 40 display Paid only on backend update. VietQR does not use block thresholds.
- TC-25: Simulate failed API and double-click on regeneration; no duplicate successful action; original order unchanged.
- TC-26: Attempt unauthorized conversation access; service denies. Failed reply retains draft.
- TC-27: Compare each implemented route against Stitch HTML at desktop viewport; record differences, keyboard and overflow checks.
- TC-28: Run build, typecheck, unit and browser smoke tests; record commands and actual results. Do not claim pass without execution.
