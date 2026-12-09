# Stage 0 — applied 9 Dec 2026 (Asia/Riyadh ~06:30), theme «إبداع» TEST (2140861062)

Approval: Abdulaziz, recorded in SAN-16 / SAN-17 / SAN-18 (stage 0 only).

## What was changed in the store
| Box | Before | After | Check |
| --- | --- | --- | --- |
| Custom CSS | 821 chars (backup/live-custom.css) | 6,486 chars = original + 2 line breaks + custom.css v8 | Editor after reload and the live file `…/2140861062.css` both SHA-256 = 9beafffd…d6b2fc (= stage0/final-custom.css) |
| Custom JS | 312 chars (Metricool) | 36,465 chars = Metricool + 2 line breaks + custom.js v8 | Editor after reload SHA-256 = 86b538a7…a3f022 (= stage0/final-custom.js); live file contains Metricool and the patch, FLAGS all false |

Both CSS switches are `@media not all` (off), all six JS FLAGS are false. Code pasted with the
clipboard from the commit files (no retyping), checked by hash before saving.

## Safety check before / after (stage0/safety.js, frames, Chrome, 390 and 1366 px, 12 s per page)
| Page | Errors before → after (same types: image/track 404s, 429 settings, cross-origin "Script error") | Tracking requests | Shop elements |
| --- | --- | --- | --- |
| Home | 6 → 6 (both widths) | same | 34 cards, 34 add buttons, header, footer |
| Category | 8 → 7 (phone), 9 → 9 (desktop) | same (Snap 2 → 3 once) | 169 cards, 169 add buttons |
| Product | 3 → 3 | same (TikTok 3/5 as before) | instalment block 1, Apple/wallet 2, add button |
| Cart | 4 → 4 | same | checkout button, total 415 |
No error comes from the patch. After: `__snmPatch` = 1 (file loaded), no flags object, 0 patch
elements, 0 `<html>` classes, `--snm-cls` off.

Checkout (guest): «إتمام الطلب» opens `/checkout-next/` with the same sections before and after
(guest details, delivery address, shipping company, payment). Stopped at the guest details form: no
data entered, no order, no payment. The checkout pages do not load the store's custom JS at all.

## Not tested
Safari / iPhone; payment beyond the details form; real devices on the shoppers' side.

## Undo
Paste stage0/RESTORE-live-custom.css and stage0/RESTORE-live-custom.js into the two boxes
(replacing everything) and save.
