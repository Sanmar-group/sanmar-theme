# Sanmar — layout-stability and speed patch for the live theme «إبداع» (version TEST)

SAN-16 (speed) · SAN-17 (test version) · prepared 9 Dec 2026 by Claude.
**Status: test patch only. Not applied to the store. Do not paste into the store until management approves.**

## Why a patch and not a theme copy

The live store runs the marketplace theme «إبداع», version «TEST». Salla does not allow this
theme's versions to be duplicated (`can_duplicate: false`), and its source code is not ours, so
there is no separate test version to edit. The only places to change it are the theme's
**custom CSS** and **custom JS** boxes. This folder holds that CSS and JS, plus a harness that
injects them into the real pages inside the tester's own browser, so the result can be measured
and reviewed without touching the store.

| File | What it is |
| --- | --- |
| `custom.css` | CSS for the theme's custom-CSS box |
| `custom.js` | JS for the theme's custom-JS box |
| `harness.js` | Before/after test, run in the browser console on sanmar.sa |
| `screens/` | Screenshots from the live pages and from the patched pages |

## What the patch changes

Nothing visual: no colours, fonts, logos, layouts, prices, payment methods, tracking pixels or
checkout steps. Each rule reserves space that the page fills a moment later, so content stops
jumping.

| # | Problem found on the live pages | Fix |
| --- | --- | --- |
| 1 | Cart and other short pages: footer flashes up, then jumps down when the cart loads | `main { min-height: 100vh }` |
| 2 | Category / product: breadcrumb appears late and pushes the page down 26–38 px | Reserve its height |
| 3 | Category: sub-category slider grows after load | Reserve its height (239 px phone, 304 px desktop) |
| 4 | Desktop: header shrinks from 150 to 80 px when it pins on scroll, so the whole page jumps up 70 px on every scroll | Keep the header box at 150 px |
| 5 | Category: product lists render empty, then fill and push the rest of the page | First list fills the screen until its cards arrive; JS keeps every list from collapsing when it re-renders |
| 6 | Product: Tabby / Tamara / Madfu block loads late (374–462 px) and pushes the buy button down | Reserve its height |
| 7 | Phone product page: the image gallery grows by ~190 px after load | Reserve a square image + thumbnail row |
| 8 | Product: the buy box turns into a sticky bar on scroll and leaves the page flow, so the content below jumps up ~270 px | JS keeps the buy box's space |
| 9 | The Atmet AI assistant panel can open by itself over the add-to-cart button | JS closes it unless the shopper tapped the launcher (shopper can still open and close it) |
| 10 | Home: two section videos (1920 px MP4, 5.5 MB and 4.6 MB) autoplay and download even far below the fold | JS holds the lower video until it is near the screen |

## Results — layout shift (CLS), median of 2 runs each, same browser, same session

Lower is better; Google's "good" threshold is 0.1. Measured with `harness.js` (no scrolling, 5 s after
load) and a scroll test for the sticky header / buy box.

| Page | Width | Before | After |
| --- | --- | --- | --- |
| Category «أدوات صحية» | phone 390 | 0.96 – 2.39 | **0** |
| Category «أدوات صحية» | desktop 1366 | 0.68 – 1.97 | **0.017** |
| Product GY003 | phone 390 | 0.23 | **0.058** |
| Product GY003 | desktop 1366 | 0.44 | **0.14** |
| Product GY003, while scrolling | phone 390 | 0.30 | **0.058** |
| Product GY003, while scrolling | desktop 1366 | 0.41 | **0.15** |
| Cart | phone 390 | 0.37 | **0.12** |
| Cart | desktop 1366 | 0.21 – 0.35 | **0.03** |
| Home | phone 390 | 0.04 | 0.04 (unchanged) |
| Home | desktop 1366 | 0.017 | 0.017 (unchanged) |

Home page, phone: the lower video no longer downloads at load (0 s buffered instead of 9 s); it
starts when scrolled to.

Assistant panel test: opened by script → closed by the patch within 1.5 s; opened by a tap on the
launcher → stays open; tapped again → closes.

## PageSpeed Insights baseline (live store, 9 Dec 2026, 03:19–03:26 Riyadh)

| Page | Device | Score | LCP | TBT | CLS | Page weight |
| --- | --- | --- | --- | --- | --- | --- |
| Home | phone | 43 | 8.7 s | 520 ms | 0.157 | 19.8 MB |
| Home | desktop | 92 | 0.7 s | 150 ms | 0.021 | 19.5 MB |
| Category | phone | 33 | 9.1 s | 390 ms | 1.172 | 4.4 MB |
| Category | desktop | 30 | 2.3 s | 900 ms | 0.83 | 4.7 MB |
| Product | phone | 42 | 6.4 s | 910 ms | 0.092 | 5.4 MB |
| Product | desktop | 61 | 0.6 s | 270 ms | 0.642 | — |

Field data (real visitors, 28 days): CLS 0.32 phone / 0.44 desktop. Items 4 and 8 above happen on
every scroll, which matches the high field CLS.

The PSI "after" run needs the patch to be live, so it can only be taken after approval (see below).

## Not fixable from custom CSS/JS (store settings or content)

1. **Category page loads 15 sub-category lists × 15 products = 225 product cards** (page ~38,700 px
   tall on phone). This drives the category TBT (900 ms) and much of the weight. Change the category
   page layout in the theme settings to a single paginated list, or fewer products per sub-category.
2. **Home videos**: re-export at 720 px / ~1 MB each, or use a poster image on phones.
3. **Floating buttons**: the Atmet assistant (bottom-left) and Salla ticketing «?» (bottom-right)
   both float over product cards on phones. Consider one support entry point.
4. **Missing image**: the «سخانات المياه» sub-category shows a placeholder icon on the category page.
5. **Search**: «سخان» returns «مسمار سخان» and «مفتاح سخان» before the water heaters (the best-selling
   items), and the plural «شطافات» returns no results. ة/ه spelling and SKU / model search work.
6. Header navigation on desktop: the dropdown arrow overlaps the next item («أدوات صحية ⌄كهرباء»).

## How to test (no store change)

1. Open `https://sanmar.sa/ar` in Chrome, open DevTools → Console.
2. Paste `harness.js`, then set `PATCH_CSS` and `PATCH_JS` to the contents of `custom.css` and `custom.js`.
3. Run `await snmCompare(3)`; a table with CLS before/after per page and width is printed.

## How to apply after approval

The «TEST» version is the live version, so applying = changing the live store.

1. Theme editor «إبداع» → version TEST → custom CSS: paste `custom.css`; custom JS: paste `custom.js`.
2. Check the home, a category, a product, the cart and checkout on phone and desktop; check that
   Tabby / Tamara / Madfu, Apple Pay, add-to-cart and the assistant still work.
3. Re-run PageSpeed Insights 3× per page and compare with the baseline above.

**Rollback:** delete the pasted CSS and JS and save. Nothing else is changed.
