# Sanmar — speed, layout-stability and usability patch for the live theme «إبداع» (version TEST)

SAN-16 (speed) · SAN-17 (test version) · v7, 9 Dec 2026, prepared by Claude.
**Status: test patch only. Not applied to the store. Do not paste into the store until ChatGPT's
review is done and management approves.**

## Why a patch and not a theme copy

The live store runs the marketplace theme «إبداع», version «TEST». Salla does not allow this
theme's versions to be duplicated (`can_duplicate: false`), and its source code is not ours, so
there is no separate test version to edit. The only places to change it are the theme's
**custom CSS** and **custom JS** boxes. This folder holds that CSS and JS, plus a harness that
injects them into the real pages inside the tester's own browser, so the result can be measured
and reviewed without touching the store.

| File | What it is |
| --- | --- |
| `custom.css` | CSS for the theme's custom-CSS box (part B = stage 0, part A = stage 1) |
| `custom.js` | JS for the theme's custom-JS box; 7 parts, each with an on/off switch |
| `harness2.js` | Before/after test with switches, run in the browser console on sanmar.sa (`harness.js` = v6) |
| `assets/water-heaters-512.png` / `.webp` / `-1024.png` | Category image for «سخانات المياه» |
| `assets-src/water_heater_icon.py` | Script that draws that image |
| `video/compress_720p.sh` | 720p re-encode of the two home videos (needs the original files) |
| `backup/` | Copy of the live custom CSS / JS, theme settings, homepage sections, video links (9 Dec 2026) |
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

## New in v7 (9 Dec 2026)

Each part has its own switch at the top of `custom.js` (`FLAGS`). All switches ship **off**; each
stage of the rollout turns one on. A tester can try a part on the live site in his own browser
tab only with `?snm=<part>` (for example `https://sanmar.sa/ar?snm=smartSearch`), and
`?snm=off` turns everything off for that tab. Shoppers never see a part until its switch is on.

| Switch | What it does | Test result (in the browser, patch injected) |
| --- | --- | --- |
| `cls` | v6 layout reservations (parts 1, 5–8 of the table below) | see CLS table below |
| `atmet` | assistant panel opens only when the shopper asks | auto-open closed; tap open stays |
| `lazyVideo` | lower home video loads only near the screen | 0 s buffered at load |
| `hlsVideo` | top home video streams at screen size, max 720p, from Gumlet's own versions; MP4 kept as fallback | phone: 360p, **1.0 MB** for 26 s (MP4: 5.75 MB); desktop: 720p, **2.8 MB** (MP4 1080p: 5.75 MB) |
| `smartSearch` | plural / singular / spelling / synonym rewrite + name-first ordering, in the suggestion box and on the results page | «شطافات» 0 → 15, «احواض» 0 → 29, «مرحاض» 0 → 15, «شنيور» 0 → 9, «اقفال» 0 → 15; «سخان» now starts with the water heaters instead of «مسمار سخان» |
| `catPaging` | parent categories: one grid of 24 products with numbered pages instead of 13 auto-loading section lists | «أدوات صحية»: 169 cards → 24, page 37,500 px → 6,600 px (phone), product API calls 13 → 2, CLS phone 0.96 → 0, desktop 0.68–1.12 → 0.017; pages 1→2→3 and the back button work; `?page=N` links work |
| `csButton` | one customer-service button: live chat (Atmet), WhatsApp, call, support ticket (Salla «?») | 4 entries; Atmet bubble and «?» button hidden; chat opens and closes; ticket opens Salla's sign-in |

Notes:
* The «الأفياش ومنافذ الشحن» video is not streamed: its Gumlet versions are not smaller than its
  4.6 MB file (720p = 3.95 MB, and the stream carries a sound track). It stays lazy-loaded.
* `catPaging` must run while the page is still being read by the browser. If Salla places the
  custom JS at the end of the page, the 13 lists may already have started loading; the part still
  works (24 cards, numbered pages) but the first load is not lighter and CLS on phones was 0.56 in
  that case. Stage 5 checks this on the live site (`productApiCalls` should be 2).
* The category order is the store's own order for the parent category. The API pages by cursor,
  so the page numbers grow as the shopper moves forward (1 2 3 … التالي); a page link `?page=7`
  walks there in the background.
* Search words come from real searches on the store (`SEARCH_MAP` in `custom.js`). New words can
  be added in one line each. «ثريا / ثريات» found nothing because the store has no chandeliers.

### Other items prepared

* **«سخانات المياه» image** — `assets/water-heaters-512.png` (transparent, 512 px, same style as
  the other sub-category icons: coloured disc + 3D object). Mock-up in the real slider:
  `screens/water-heaters-in-slider-mock.png`. To apply: Products → Categories → «سخانات المياه»
  → image. (Store change: needs approval.)
* **720p videos** — `video/compress_720p.sh` (H.264, CRF 23, no sound track, fast start; tested on
  sample clips). The shell here cannot download from Gumlet, so it needs the two original files.
  Expected: about 2–2.5 MB and 1.5–2 MB. Alternative with no new files: switch `hlsVideo`.
* **Backup** — `backup/`: the live custom CSS (44 lines, full), the live custom JS (Metricool
  tracker; its address is partly cut off on screen, so step 0 copies it again), theme settings,
  the 24 homepage sections, both video links, menus.

## Results v6 — layout shift (CLS), median of 2 runs each, same browser, same session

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

## Items from the v6 review and where they stand in v7

1. **Category page with 13–15 sub-category lists** — the theme has no setting for it (checked:
   `theme_settings_list` of TEST has none). Handled by `catPaging` (24 per page).
2. **Home videos** — `hlsVideo` for the top video; `video/compress_720p.sh` for MP4 copies.
3. **Floating buttons** (Atmet bottom-left, Salla «?» bottom-right) — `csButton`.
4. **Missing «سخانات المياه» image** — `assets/water-heaters-512.png`, to upload in the dashboard.
5. **Search** — `smartSearch`. A store-side complement (no code): add the plural / spoken forms
   to product names or keywords where it reads naturally; not done (no product changes allowed).
6. Header navigation on desktop: the dropdown arrow overlaps the next item («أدوات صحية ⌄كهرباء»)
   — still open; small, theme-side.

## How to test (no store change)

1. Open `https://sanmar.sa/ar/cart` in Chrome, open DevTools → Console, paste `harness2.js`.
2. `await snmSetup('<commit>')` loads `custom.js` and `custom.css` of that commit from GitHub.
3. `await snmOpen('/ar/<page>', 390, {catPaging:true})` opens the page with the chosen parts in a
   phone-sized frame (`null` instead of the switches = the page as it is today);
   `await snmMetrics()` gives CLS, product API calls, cards and page height.

## Rollout plan — one part at a time, each with its own check and undo

The «TEST» version is the live version: every stage below changes the live store and needs
management's go-ahead. Do one stage, check it, wait at least one day of real traffic, then the next.
Undo for any stage = set its switch back to `false` and save (seconds). Undo for everything =
remove the pasted block and save; the store's own CSS and the Metricool tracker stay.

| Stage | What changes | Check before going on |
| --- | --- | --- |
| 0 | Copy the current CSS and JS text from the editor into `backup/` (full, exact). Paste `custom.js` **below** the Metricool tracker and part B of `custom.css` **below** the store's CSS. All switches off → shoppers see nothing new. | Site loads, no console errors, Metricool / GA4 / TikTok / Snap / Pinterest still fire (Tag Assistant / pixel helpers), add-to-cart and checkout open. Try each part privately with `?snm=…`. |
| 1 | `cls: true` + paste part A of `custom.css` | Category, product, cart on phone and desktop: nothing overlaps, buy box and header look as before. PSI 3× per page. |
| 2 | `atmet: true` | Assistant does not pop up by itself; opens and closes when tapped. |
| 3 | `lazyVideo: true`, then `hlsVideo: true` | Both home videos play on iPhone Safari, Android Chrome, desktop. |
| 4 | `smartSearch: true` | 10 test words (شطافات، سخان، احواض، مرحاض، شنيور، اقفال، افياش، مفكات، بلاعة، حنفية) give products; results page and suggestion box agree. |
| 5 | `catPaging: true` | «أدوات صحية» and «كهرباء»: 24 cards, pages 1–3, back button, `?page=2` link; `productApiCalls` = 2 with `harness2.js`; Tabby/Tamara badges and add-to-cart on the cards. |
| 6 | `csButton: true` | All four entries work on phone and desktop; nothing covers the add-to-cart button. |
| 7 | Category image «سخانات المياه» (dashboard, not code) | Image shows in the slider on phone and desktop. |
| 8 | Videos at 720p (only if original files are supplied and `hlsVideo` is not used) | Replace the link in the video section; check quality on a large screen. |

After stage 6: PageSpeed Insights 3× per page (home, category, product, cart) and compare with
the baseline above; record in SAN-16.
