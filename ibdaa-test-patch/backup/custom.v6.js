/* ===== Sanmar layout-stability patch v6 — theme Ibdaa (TEST) — custom JS =====
 * SAN-16 / SAN-17. Test patch only: not applied to the live store.
 * 1) Product lists re-render (autoload / currency / auth events) and collapse to 0
 *    for a moment, pushing everything below. Keep each list at the tallest height it
 *    has reached, until the shopper uses a filter, sort or pagination control.
 * 2) The Atmet AI assistant panel can open by itself and cover the add-to-cart
 *    button. Close it unless the shopper opened it (click / key on the launcher).
 * Touches no prices, payments, tracking or checkout code.
 */
(function () {
  if (window.__snmPatch) return;
  window.__snmPatch = 1;

  /* ---- 1) no-collapse lock for product lists and the instalment block ---- */
  var locked = true, ro = null;
  function lockLists() {
    if (!window.ResizeObserver) return;
    ro = new ResizeObserver(function (entries) {
      if (!locked) return;
      entries.forEach(function (e) {
        var el = e.target, h = el.getBoundingClientRect().height, m = parseFloat(el.dataset.snmMax || 0);
        if (h > m) { el.dataset.snmMax = h; el.style.minHeight = h + 'px'; }
      });
    });
    var seen = new WeakSet();
    function scan() {
      /* .flex-dts-box > .left-sec = product buy box; it turns into a sticky bar on scroll
         and used to leave the page flow, pulling the content below up by ~270px */
      document.querySelectorAll('salla-products-list, salla-installment, .flex-dts-box > .left-sec').forEach(function (el) {
        if (!seen.has(el)) { seen.add(el); ro.observe(el); }
      });
    }
    scan();
    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  }
  function unlock() {
    if (!locked) return;
    locked = false;
    document.querySelectorAll('[data-snm-max]').forEach(function (el) {
      el.style.minHeight = '';
      delete el.dataset.snmMax;
    });
  }
  document.addEventListener('change', function (e) {
    if (e.target.closest && e.target.closest('salla-filters,[class*=filter],[class*=sort],form')) unlock();
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('salla-filters,[class*=filter],[class*=sort],[class*=pagination],salla-products-list button');
    if (t) unlock();
  }, true);

  /* ---- 2) assistant panel: only open when the shopper asks ---- */
  var userTouched = 0;
  function guardAssistant() {
    var host = document.getElementById('atmet-assistant');
    if (!host || !host.shadowRoot) return false;
    var sr = host.shadowRoot, L = sr.querySelector('.ats-launcher'), P = sr.querySelector('.ats-panel');
    if (!L || !P) return false;
    sr.addEventListener('pointerdown', function () { userTouched = Date.now(); }, true);
    sr.addEventListener('keydown', function () { userTouched = Date.now(); }, true);
    setInterval(function () {
      var open = P.offsetHeight > 0;
      if (open && Date.now() - userTouched <= 3000) P.dataset.snmUser = 1;
      if (open && !P.dataset.snmUser) L.click();          /* opened by itself: close it */
      if (!open) delete P.dataset.snmUser;
    }, 500);
    return true;
  }
  var tries = 0;
  var gi = setInterval(function () { if (guardAssistant() || ++tries > 60) clearInterval(gi); }, 500);

  /* ---- 3) home-page videos: load and play only when they scroll into view ----
     The two section videos are 1920px MP4 files (5.5 MB and 4.6 MB) that autoplay
     even when far below the fold. Hold them until they are near the screen. */
  function lazyVideo(v) {
    if (v.dataset.snmLazy) return;
    v.dataset.snmLazy = 1;
    var r = v.getBoundingClientRect();
    if (r.top < window.innerHeight * 1.5 && r.bottom > -200) return; /* near the screen: leave it */
    var wasAuto = v.autoplay;
    v.autoplay = false; v.preload = 'none';
    try { v.pause(); } catch (e) {}
    var src = v.getAttribute('src');
    if (src) { v.dataset.snmSrc = src; v.removeAttribute('src'); try { v.load(); } catch (e) {} }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (v.dataset.snmSrc) { v.setAttribute('src', v.dataset.snmSrc); }
      v.preload = 'auto';
      if (wasAuto) { v.autoplay = true; v.muted = true; try { v.load(); v.play(); } catch (e) {} }
    }, { rootMargin: '400px 0px' });
    io.observe(v);
  }
  function scanVideos() { document.querySelectorAll('.s-block--video video').forEach(lazyVideo); }
  new MutationObserver(scanVideos).observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', lockLists);
  else lockLists();
})();
