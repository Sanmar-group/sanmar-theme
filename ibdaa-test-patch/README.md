# Sanmar — storefront patch v8 for the live theme «إبداع» (version TEST)

SAN-16 (speed) · SAN-17 (test version) · v8, 9 Dec 2026, prepared by Claude after ChatGPT's review of v7.
**Status: not applied to the store. Do not paste into the store before management's final approval.**

## Why a patch and not a theme copy

The live store runs the marketplace theme «إبداع», version «TEST». Salla does not allow this theme's
versions to be duplicated (`can_duplicate: false`) and its source code is not ours, so there is no
separate test version to edit. The only places to change it are the theme's **custom CSS** and
**custom JS** boxes. This folder holds that CSS and JS, a harness that injects them into the real pages
inside the tester's own browser, and the backups.

How Salla loads the two boxes (checked on the live page): custom CSS is a `<style>` in `<head>`, so it
acts from the first paint; custom JS is a **deferred file at the end of `<body>`**
(`…/themes/customization/1983503879/959852531/2140861062.js`), so it runs only after the page has been
read. All v8 tests use this same timing (`harness3.js`); the v6/v7 numbers were measured with the JS in
`<head>` and were too optimistic for some parts.

| File | What it is |
| --- | --- |
| `custom.css` | For the custom-CSS box, pasted **below** the store's own CSS |
| `custom.js` | For the custom-JS box, pasted **below** the Metricool tracker |
| `harness3.js` | Before/after test in the browser console, with the store's timing |
| `tests/V8_TEST_REPORT.md` | Test report (Arabic) |
| `tests/cls_store_timing_v8.csv` | Raw layout-shift numbers |
| `backup/` | Exact copies of the live custom CSS and JS, theme settings, homepage sections |
| `assets/water-heaters-512.png` | Category image for «سخانات المياه» (dashboard upload, separate approval) |
| `video/compress_720p.sh` | 720p re-encode of the two home videos (needs the original files) |
| `screens/` | Screenshots |

## Switches — everything ships OFF

| Switch | Where | Turn on | What it does |
| --- | --- | --- | --- |
| `cls` | `custom.css`, part A | change `@media not all {` to `@media all {` (first line of part A) | Space reservations against jumping content (breadcrumb, sub-category slider, desktop header, first category list, search result list, phone gallery, instalment block, page body). `custom.js` reads `--snm-cls` and then also keeps product lists and the buy box from collapsing. |
| `navFix` | `custom.css`, part C | same, first line of part C | 12 px gap after desktop menu items that have a dropdown arrow |
| `atmet` | `custom.js`, `FLAGS` | `false` → `true` | The AI assistant panel opens only when the shopper asks |
| `lazyVideo` | `FLAGS` | | Lower home video loads only near the screen |
| `hlsVideo` | `FLAGS` | | Top home video streams at screen size, max 720p, from Gumlet's own versions; MP4 fallback |
| `smartSearch` | `FLAGS` | | Plural / spelling / synonym words in the suggestion box and on the results page |
| `catPaging` | `FLAGS` | | Parent categories: 24 products per page with numbered pages |
| `csButton` | `FLAGS` | | One customer-service button: chat, WhatsApp, call, ticket |

Why two switches are in the CSS: a class set by `custom.js` arrives after the first paint (the JS is
deferred), and adding the reservations late made pages jump more, not less (product page, desktop:
0.85 instead of 0.18). A one-word media switch acts from the first paint and still turns every rule of
the part on or off at once.

With every switch off: no listener, observer, timer, class or element is added (measured: 0), the
store's pages are exactly as today. There is **no URL, cookie or storage switch**; shoppers cannot turn
anything on. `window.SNM_FLAGS` is read only if a script sets it before `custom.js` (the test harness).

## Changes from v7 (ChatGPT review)

1. All layout CSS behind the `cls` switch (part A), menu CSS behind `navFix` (part C); part B only
   styles the patch's own elements.
2. Nothing runs when everything is off (first lines of `custom.js`); part 1's listeners are removed
   again when it unlocks.
3. The `?snm=` switch and its sessionStorage are removed.
4. Category paging: at most 50 pages; one request at a time (extra clicks wait, the last one wins);
   pages already seen are not asked again; an old saved cursor that fails starts over once;
   `?page=99` shows the last page and corrects the address; the original 13 sections are kept and put
   back exactly (with their own «load more» setting) if the first page cannot be loaded; the kept
   sections stop loading while they are out of the page (they did 12 extra requests in v7).
5. Search: no global `window.fetch` wrapper any more. Suggestion box: through `salla.product.api.fetch`
   (first page of a plain search only; merged without duplicates). Results page: the word in the
   address is replaced before the list asks (or the list is asked again once, height held), so
   sorting, filters and paging stay the store's own. Results page keeps the store's order.
6. Video: 12 s watchdog, MP4 fallback for every failure, the video box keeps its height during the
   swap. Tested in Chrome (normal, no hls.js support, manifest 404, no MSE, segment 404).
   Safari was not available here: on iPhone without MSE it uses Safari's own HLS, otherwise hls.js.
7. Service button: moves above bottom bars, then away from any buy button (other corner, or up past
   it); if no spot is free it steps aside until the next scroll. Tested on 7 page types × 2 widths.
8. Backup: live CSS (821 characters) and JS (312 characters) copied exactly and checked character by
   character against the editors. Metricool and all other tracking requests unchanged.
9. Desktop menu arrow: `navFix`.
10. Cart test (patch on, no order): add with options, option change in the cart, quantity, invalid
    coupon, payment methods shown; cart restored to its original state.

## Rollout plan — one stage at a time, each with its own check and undo

Every stage changes the live store and needs management's go-ahead. Undo for a stage = put its switch
back (seconds). Undo for everything = paste `backup/live-custom.css` and `backup/live-custom.js` back
into the two boxes, replacing everything.

| Stage | Change | Check before going on |
| --- | --- | --- |
| 0 | Paste `custom.css` below the store's CSS and `custom.js` below the Metricool tracker. All switches off. | Pages look and work as before; no console errors; GA4 / Ads / TikTok / Snap / Pinterest / Metricool requests fire. |
| 1 | `cls`: `@media all` in part A | Product, category, cart, search on phone and desktop. PageSpeed 3× per page. |
| 2 | `navFix` | Desktop menu row. |
| 3 | `atmet` | The assistant does not open by itself; opens and closes on tap. |
| 4 | `lazyVideo`, then `hlsVideo` | Videos on iPhone Safari, Android Chrome, desktop. |
| 5 | `smartSearch` | 10 words (شطافات، احواض، مرحاض، شنيور، اقفال، افياش، مفكات، بلاعة، حنفية، خلاطات), sort on the results page. |
| 6 | `catPaging` | «أدوات صحية», «كهرباء»: 24 cards, pages, back button, `?page=2`; add to cart from a card. |
| 7 | `csButton` | Four entries; buy buttons never covered at rest. |
| 8 | «سخانات المياه» image (dashboard) | Slider on phone and desktop. |

Wait at least one day of real traffic between stages.

## How to test (no store change)

1. Open `https://sanmar.sa/ar/cart`, DevTools → Console, paste `harness3.js`.
2. `await snmSetup('<commit>')`, then `await snmOpen('/ar/<page>', 390, {cls:true, catPaging:true})`
   (`null` = the page as it is today), `await snmMetrics()`, `snmHooks()`.

## PageSpeed Insights baseline (live store, 9 Dec 2026, 03:19–03:26 Riyadh)

| Page | Device | Score | LCP | TBT | CLS | Page weight |
| --- | --- | --- | --- | --- | --- | --- |
| Home | phone | 43 | 8.7 s | 520 ms | 0.157 | 19.8 MB |
| Home | desktop | 92 | 0.7 s | 150 ms | 0.021 | 19.5 MB |
| Category | phone | 33 | 9.1 s | 390 ms | 1.172 | 4.4 MB |
| Category | desktop | 30 | 2.3 s | 900 ms | 0.83 | 4.7 MB |
| Product | phone | 42 | 6.4 s | 910 ms | 0.092 | 5.4 MB |
| Product | desktop | 61 | 0.6 s | 270 ms | 0.642 | — |

The PageSpeed "after" run needs the patch on the live store, so it comes after stage 1 and stage 7.
