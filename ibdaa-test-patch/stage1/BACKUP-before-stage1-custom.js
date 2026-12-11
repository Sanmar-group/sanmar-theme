/* Add custom JS code below */ 
(function () {
  var script = document.createElement("script");
  script.src = "https://tracker.metricool.com/resources/be.js";
  script.onload = function () {
    beTracker.t({
      hash: "9ef97071efe657a346386d28850b546d"
    });
  };
  document.head.appendChild(script);
})();

/* ===== Sanmar storefront patch v8 — theme Ibdaa (TEST) — custom JS =====
 * SAN-16 / SAN-17. Not applied to the live store until management approves.
 * Paste BELOW the Metricool tracker already in the editor; keep the tracker.
 *
 * Every part has its own switch. All switches ship OFF. With every switch off
 * the script stops on its first lines: no listener, observer, timer, class or
 * element is added, so the store behaves exactly as before.
 * Two switches live in custom.css, because they must act from the first paint
 * (this file only runs after the page has been read):
 *  cls         – «@media not all/all» in front of part A: space reservations;
 *                when on, part 1 below also keeps product lists and the buy box
 *                from collapsing (it reads --snm-cls set by part A)
 *  navFix      – «@media not all/all» in front of part C: desktop menu gap
 * Six switches live in FLAGS below:
 *  atmet       – the AI assistant panel only opens when the shopper asks
 *  lazyVideo   – the lower home video loads only when it comes near the screen
 *  hlsVideo    – the top home video streams at screen size (max 720p) from
 *                Gumlet's own versions; the original MP4 is the fallback
 *  smartSearch – plural / singular / spelling / synonym handling
 *  catPaging   – parent categories: one grid of 24 products with numbered pages
 *  csButton    – one customer-service button (chat, WhatsApp, call, ticket)
 * Touches no prices, payments, tracking or checkout code.
 * There is no URL or cookie switch: shoppers cannot turn parts on or off.
 */
(function () {
  if (window.__snmPatch) return;
  window.__snmPatch = 1;

  var FLAGS = {
    atmet: false,
    lazyVideo: false,
    hlsVideo: false,
    smartSearch: false,
    catPaging: false,
    csButton: false
  };
  /* test harness only: a page script that runs BEFORE this file may set
     window.SNM_FLAGS; nothing in the store sets it */
  if (window.SNM_FLAGS) Object.keys(FLAGS).forEach(function (k) {
    if (k in window.SNM_FLAGS) FLAGS[k] = !!window.SNM_FLAGS[k];
  });
  var root = document.documentElement;
  var clsOn = false;
  try { clsOn = getComputedStyle(root).getPropertyValue('--snm-cls').trim() === '1'; } catch (e) {}
  var anyOn = clsOn || Object.keys(FLAGS).some(function (k) { return FLAGS[k]; });
  if (!anyOn) return;                       /* everything off: do nothing at all */
  window.__snmFlags = FLAGS;

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function poll(test, every, max) {             /* resolves when test() is truthy */
    return new Promise(function (ok, ko) {
      var n = 0;
      (function tick() {
        var v;
        try { v = test(); } catch (e) {}
        if (v) return ok(v);
        if (++n > max) return ko();
        setTimeout(tick, every);
      })();
    });
  }
  var sallaReady = null;
  function whenSalla() {                        /* the store SDK, initialised */
    if (!sallaReady) sallaReady = poll(function () { return window.salla && typeof salla.onReady === 'function'; }, 50, 300)
      .then(function () { return new Promise(function (ok) { salla.onReady(ok); }); });
    return sallaReady;
  }

  /* ---- 1) cls (switch in custom.css): no-collapse lock for product lists, instalment block, buy box ----
     Product lists re-render (autoload / currency / auth events) and collapse to 0
     for a moment, pushing everything below. Keep each one at the tallest height
     it has reached, until the shopper uses a filter, sort or pagination control. */
  function lockLists() {
    if (!window.ResizeObserver) return;
    var locked = true, seen = new WeakSet();
    var ro = new ResizeObserver(function (entries) {
      if (!locked) return;
      entries.forEach(function (e) {
        var el = e.target, h = el.getBoundingClientRect().height, m = parseFloat(el.dataset.snmMax || 0);
        if (h > m) { el.dataset.snmMax = h; el.style.minHeight = h + 'px'; }
      });
    });
    function scan() {
      if (!locked) return;
      /* .flex-dts-box > .left-sec = product buy box; it turns into a sticky bar on
         scroll and used to leave the page flow, pulling the content up ~270 px.
         Lists inside the paged grid (part 6) are left alone. */
      document.querySelectorAll('salla-products-list, salla-installment, .flex-dts-box > .left-sec').forEach(function (el) {
        if (seen.has(el) || el.closest('#snm-paged')) return;
        seen.add(el); ro.observe(el);
      });
    }
    var mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    scan();
    function unlock() {
      if (!locked) return;
      locked = false;
      ro.disconnect(); mo.disconnect();
      document.removeEventListener('change', onChange, true);
      document.removeEventListener('click', onClick, true);
      document.querySelectorAll('[data-snm-max]').forEach(function (el) {
        el.style.minHeight = '';
        delete el.dataset.snmMax;
      });
    }
    function onChange(e) {
      if (e.target.closest && e.target.closest('salla-filters,[class*=filter],[class*=sort],form')) unlock();
    }
    function onClick(e) {
      if (e.target.closest && e.target.closest('salla-filters,[class*=filter],[class*=sort],[class*=pagination]:not(.snm-pagination),salla-products-list button')) unlock();
    }
    document.addEventListener('change', onChange, true);
    document.addEventListener('click', onClick, true);
  }
  if (clsOn) onReady(lockLists);

  /* ---- 2) atmet: the assistant panel opens only when the shopper asks ---- */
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
  if (FLAGS.atmet) poll(guardAssistant, 500, 60).catch(function () {});

  /* ---- 3) lazyVideo / 4) hlsVideo ---- */
  /* keep a video's box while its source is swapped, so nothing below moves */
  function holdBox(v) {
    var r = v.getBoundingClientRect();
    if (!r.height || v.style.minHeight) return;
    v.style.minHeight = r.height + 'px';
    v.addEventListener('loadeddata', function () { v.style.minHeight = ''; }, { once: true });
  }
  function lazyVideo(v) {
    if (v.dataset.snmLazy) return;
    v.dataset.snmLazy = 1;
    var r = v.getBoundingClientRect();
    if (r.top < window.innerHeight * 1.5 && r.bottom > -200) return; /* near the screen: leave it */
    var wasAuto = v.autoplay;
    v.autoplay = false; v.preload = 'none';
    try { v.pause(); } catch (e) {}
    var src = v.getAttribute('src');
    if (src) { holdBox(v); v.dataset.snmSrc = src; v.removeAttribute('src'); try { v.load(); } catch (e) {} }
    var io = new IntersectionObserver(function (es) {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (v.__snmLoad) { v.__snmLoad(); return; }       /* part 4 takes over (no v.load(): it would cut the stream) */
      if (v.dataset.snmSrc) { v.setAttribute('src', v.dataset.snmSrc); }
      v.preload = 'auto';
      if (wasAuto) { v.autoplay = true; v.muted = true; try { v.load(); v.play(); } catch (e) {} }
    }, { rootMargin: '400px 0px' });
    io.observe(v);
  }
  var HLS_JS = 'https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.light.min.js';
  /* only videos whose smaller versions are really smaller: the top video (1080p
     original, 5.75 MB → 1.0 MB at 360p, 2.9 MB at 720p). The «الأفياش» video is
     already a light 1920×732 file (4.6 MB) with sound tracks in its stream, so
     streaming it saved nothing in the test; it keeps the MP4 (and part 3). */
  var HLS_IDS = ['6824b6906f9deac57ec074de'];
  var hlsLib = null;
  function loadHls() {
    if (!hlsLib) hlsLib = new Promise(function (ok, ko) {
      if (window.Hls) return ok(window.Hls);
      var sc = document.createElement('script');
      sc.src = HLS_JS; sc.async = true; sc.crossOrigin = 'anonymous';
      sc.onload = function () { window.Hls ? ok(window.Hls) : ko(); };
      sc.onerror = ko;
      document.head.appendChild(sc);
    });
    return hlsLib;
  }
  function hlsVideo(v) {
    if (v.dataset.snmHls) return;
    var srcEl = v.querySelector('source');
    var mp4 = v.dataset.snmSrc || v.getAttribute('src') || (srcEl && srcEl.getAttribute('src')) || '';
    var gm = mp4.match(/^https:\/\/video\.gumlet\.io\/[^/]+\/([^/]+)\/download\.mp4/);
    if (!gm || HLS_IDS.indexOf(gm[1]) < 0) return;
    v.dataset.snmHls = 1;
    var m3u8 = mp4.replace(/\/download\.mp4.*$/, '/main.m3u8');
    var auto = v.autoplay || v.dataset.snmAuto === '1';
    var fellBack = false;
    function fallback() {
      if (fellBack) return;
      fellBack = true;
      v.__snmHls = null; v.dataset.snmHlsFailed = 1;
      v.setAttribute('src', mp4);
      try { v.load(); if (auto) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } } catch (e) {}
    }
    /* the stream must show a picture within 12 s, else the MP4 is used */
    function watchdog(stop) {
      var t = setTimeout(function () {
        if (v.readyState < 2 && !fellBack) { try { stop(); } catch (e) {} fallback(); }
      }, 12000);
      v.addEventListener('loadeddata', function () { clearTimeout(t); }, { once: true });
    }
    function attach() {
      holdBox(v);
      v.removeAttribute('src');
      if (srcEl) srcEl.remove();
      v.muted = true; v.playsInline = true;
      var mse = !!(window.MediaSource || window.ManagedMediaSource);
      function native() {                                  /* iPhone Safari without MSE: built-in HLS */
        v.src = m3u8;
        v.addEventListener('error', fallback, { once: true });
        watchdog(function () {});
        if (auto) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); }
      }
      if (!mse) {
        if (v.canPlayType('application/vnd.apple.mpegurl')) return native();
        return fallback();
      }
      loadHls().then(function (Hls) {
        if (!Hls.isSupported()) return v.canPlayType('application/vnd.apple.mpegurl') ? native() : fallback();
        var h = new Hls({ capLevelToPlayerSize: false, maxBufferLength: 12, maxMaxBufferLength: 20 });
        v.__snmHls = h;
        v.__snmBytes = 0;
        h.on(Hls.Events.FRAG_LOADED, function (ev, d) { v.__snmBytes += (d.frag && d.frag.stats && d.frag.stats.total) || 0; });
        h.on(Hls.Events.MANIFEST_PARSED, function (ev, d) {
          /* smallest version that is at least as tall as the player on screen
             (×2 at most for sharp screens), never above 720p */
          var need = Math.min(720, Math.ceil((v.getBoundingClientRect().height || 360) * Math.min(window.devicePixelRatio || 1, 2)));
          var cap = -1, top = -1;
          d.levels.forEach(function (l, i) {
            if (l.height > 720) return;
            if (top < 0 || l.height > d.levels[top].height) top = i;
            if (l.height >= need && (cap < 0 || l.height < d.levels[cap].height)) cap = i;
          });
          if (cap < 0) cap = top;
          if (cap >= 0) h.autoLevelCapping = cap;           /* automatic choice stays on below the cap */
          if (auto) { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); }
        });
        /* the theme's own video code may reload the element once while the stream
           starts; hls.js can re-attach after that (twice at most), else use the MP4 */
        var retries = 0;
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (!d.fatal) return;
          if (d.type === Hls.ErrorTypes.MEDIA_ERROR && retries++ < 2) { h.recoverMediaError(); return; }
          h.destroy(); fallback();
        });
        h.loadSource(m3u8);
        h.attachMedia(v);
        watchdog(function () { h.destroy(); });
      }, fallback);
    }
    if (v.dataset.snmSrc && !v.getAttribute('src')) {
      /* lazyVideo is holding this video: load it the HLS way when it comes into view */
      v.dataset.snmAuto = auto ? '1' : '';
      v.dataset.snmSrc = '';
      v.__snmLoad = attach;
    } else {
      try { v.pause(); } catch (e) {}
      attach();
    }
  }

  if (FLAGS.lazyVideo || FLAGS.hlsVideo) {
    var scanVideos = function () {
      document.querySelectorAll('.s-block--video video').forEach(function (v) {
        if (FLAGS.lazyVideo) lazyVideo(v);
        if (FLAGS.hlsVideo) hlsVideo(v);
      });
    };
    var vmo = new MutationObserver(scanVideos);
    vmo.observe(root, { childList: true, subtree: true });
    scanVideos();
    onReady(function () { scanVideos(); setTimeout(function () { vmo.disconnect(); }, 8000); });
  }

  /* ---- 5) smartSearch ----
     The store search matches words literally: «شطافات» finds nothing while
     «شطاف» finds 15, «احواض» nothing while «حوض» finds 18.
     a) Suggestion box: the theme asks salla.product.api.fetch; the rewrite is
        done there (both word forms asked, merged without duplicates, products
        whose name starts with the word first). No global fetch is touched.
     b) Results page (/search?q=…): the word in the address is replaced by the
        store's word before the list asks for products (or the list is asked
        again once). Sorting, filters and «more» pages stay the store's own, so
        there is no merging and no duplicate. If the word still finds nothing,
        spelling variants are tried with the SDK and the first that finds
        products is used. */
  var SEARCH_MAP = {
    'سخانات': 'سخان', 'شطافات': 'شطاف', 'خلاطات': 'خلاط', 'لمبات': 'لمبة', 'لمبه': 'لمبة',
    'افياش': 'فيش', 'أفياش': 'فيش', 'فيشة': 'فيش', 'فيشه': 'فيش', 'بريزة': 'فيش', 'بريزه': 'فيش',
    'احواض': 'حوض|أحواض', 'أحواض': 'حوض|أحواض', 'مغاسل': 'مغسلة|مغاسل', 'اقفال': 'قفل', 'أقفال': 'قفل', 'اسلاك': 'سلك', 'أسلاك': 'سلك',
    'كيابل': 'كيبل', 'كيبلات': 'كيبل', 'كابلات': 'كابل', 'مفكات': 'مفك', 'دريلات': 'دريل', 'شنيور': 'دريل',
    'مرحاض': 'كرسي حمام', 'مراحيض': 'كرسي حمام', 'تواليت': 'كرسي حمام', 'كراسي': 'كرسي',
    'ماطور': 'مضخة', 'مواطير': 'مضخة', 'موتور': 'مضخة', 'مضخات': 'مضخة', 'مضخه': 'مضخة', 'غطاسات': 'غطاس',
    'بالوعة': 'صفاية', 'بالوعه': 'صفاية', 'بلاعة': 'صفاية', 'بلاعه': 'صفاية', 'بلاليع': 'صفاية', 'صفايات': 'صفاية',
    'حنفية': 'خلاط', 'حنفيه': 'خلاط', 'حنفيات': 'خلاط', 'صنبور': 'خلاط', 'صنابير': 'خلاط',
    'مراوح': 'مروحة', 'مروحه': 'مروحة', 'شفاطات': 'شفاط', 'دشات': 'دش', 'دشوش': 'دش', 'مغطس': 'بانيو',
    'بويات': 'بوية', 'بويه': 'بوية', 'دهانات': 'دهان', 'كشافات': 'كشاف', 'قواطع': 'قاطع', 'توصيلات': 'توصيلة',
    'ليات': 'لي', 'مجالي': 'مجلى', 'مفاتيح': 'مفتاح', 'فلاتر': 'فلتر', 'براغي': 'برغي', 'مسامير': 'مسمار',
    'سايفون': 'سيفون', 'سليكون': 'سيليكون', 'كماشة': 'زرادية', 'كماشه': 'زرادية', 'غرا': 'غراء', 'غرى': 'غراء'
  };
  /* words that usually start the name of a part or accessory, not the product asked for */
  var PART_WORDS = /^(مسمار|مفتاح|قاعدة|راس|رأس|منظم|وصلة|وصله|قطعة|غطاء|لي|جلدة|جلده|حامل|علبة|شريط|كرتون|طقم)$/;
  /* a map value may hold several forms, «a|b»: the first is the main word,
     the others are searched as well and merged */
  function canonForms(q) {
    var w = q.trim().split(/\s+/), main = [], alts = [];
    w.forEach(function (t, i) {
      var f = (SEARCH_MAP[t] || t).split('|');
      main.push(f[0]);
      f.slice(1).forEach(function (a) { var c = w.map(function (x) { return (SEARCH_MAP[x] || x).split('|')[0]; }); c[i] = a; alts.push(c.join(' ')); });
    });
    return [main.join(' ')].concat(alts);
  }
  function canonQuery(q) { return canonForms(q)[0]; }
  function variants(q) { /* used only when a search finds nothing */
    var out = [];
    function add(x) { x = x.trim(); if (x && x !== q && out.indexOf(x) < 0) out.push(x); }
    var w = q.trim().split(/\s+/);
    add(w.map(function (t) { return t.replace(/^ال(?=..)/, ''); }).join(' '));
    add(w.map(function (t) { return t.replace(/^[أإآ]/, 'ا'); }).join(' '));
    add(w.map(function (t) { return t.replace(/^ا(?=...)/, 'أ'); }).join(' '));
    add(w.map(function (t) { return t.replace(/(ات|ين|ون)$/, '').replace(/ه$/, 'ة'); }).join(' '));
    if (w.length > 1) add(w[0]);
    return out.slice(0, 3);
  }
  function rank(list, q) {
    var words = q.split(/\s+/), first = words[0];
    var asksPart = PART_WORDS.test(first);
    return list.map(function (p, i) {
      var name = String(p.name || '').trim(), nw = name.split(/\s+/), s = 0;
      if (nw[0] === first || nw[0] === first + 'ات') s += 6;
      else if (name.indexOf(first) === 0) s += 4;
      if (words.length > 1 && name.indexOf(q) >= 0) s += 3;
      if (!asksPart && PART_WORDS.test(nw[0])) s -= 4;
      if (p.is_available === false || p.status === 'out') s -= 2;
      return { p: p, s: s, i: i };
    }).sort(function (a, b) { return b.s - a.s || a.i - b.i; }).map(function (x) { return x.p; });
  }
  function patchSuggest() {
    var api = window.salla && salla.product && salla.product.api;
    if (!api || !api.fetch) return false;
    if (api.__snmSearch) return true;
    var orig = api.fetch.bind(api);
    api.__snmSearch = 1;
    api.fetch = function (params) {
      if (!params || params.source !== 'search' || typeof params.source_value !== 'string' ||
          params.cursor || params.page > 1 || params.sort || params.sort_by || params.filters || params.per_page === 1) {
        return orig.apply(null, arguments);         /* only the first page of a plain search */
      }
      var q0 = params.source_value.trim(), forms = canonForms(q0), qc = forms[0];
      function withQ(q) { var c = {}; for (var k in params) c[k] = params[k]; c.source_value = q; return c; }
      var qs = forms.slice();
      if (qs.indexOf(q0) < 0) qs.push(q0);
      var calls = qs.slice(0, 3).map(function (q, i) {
        var c = orig(withQ(q));
        return i ? c.catch(function () { return null; }) : c;
      });
      return Promise.all(calls).then(function (rs) {
        var main = rs[0], seen = {}, all = [];
        rs.forEach(function (r) { ((r && r.data) || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; all.push(p); } }); });
        if (all.length) { main.data = rank(all, qc); return main; }
        var vs = variants(qc), k = 0;
        function next() {
          if (k >= vs.length) return main;
          var v = vs[k++];
          return orig(withQ(v)).then(function (r) {
            if (r && r.data && r.data.length) { r.data = rank(r.data, v); return r; }
            return next();
          }, next);
        }
        return next();
      });
    };
    return true;
  }
  function searchPage() {
    if (!/\/search\/?$/.test(location.pathname)) return;
    var u = new URL(location.href), q0 = (u.searchParams.get('q') || '').trim();
    if (!q0) return;
    var qc = canonForms(q0)[0];
    var listP = poll(function () { return document.querySelector('salla-products-list'); }, 50, 200);
    function asked() {                                /* has the list already asked the API? */
      return performance.getEntriesByType('resource').some(function (e) {
        return /\/store\/v1\/products/.test(e.name) && /source=search/.test(e.name) && !/per_page=1(&|$)/.test(e.name);
      });
    }
    function setQ(q) {
      var x = new URL(location.href);
      x.searchParams.set('q', q);
      history.replaceState(history.state, '', x);
    }
    function use(q) {
      setQ(q);
      return listP.then(function (L) {
        L.style.minHeight = Math.max(L.getBoundingClientRect().height, window.innerHeight) + 'px'; /* no jump while it reloads */
        return (L.componentOnReady ? L.componentOnReady() : Promise.resolve()).then(function () {
          return L.reload ? L.reload() : null;
        }).then(function () {
          setTimeout(function () { L.style.minHeight = ''; }, 800);
        });
      });
    }
    function count(q) {
      return salla.product.fetch({ source: 'search', source_value: q, per_page: 1 })
        .then(function (r) { return (r && r.data && r.data.length) || 0; }, function () { return 0; });
    }
    var early = qc !== q0 && !asked();
    if (early) setQ(qc);                              /* before the list asks: no second request */
    whenSalla().then(function () {
      return count(qc).then(function (n) {
        if (n) return qc !== q0 && !early ? use(qc) : null; /* early: the list already uses the new word */
        var vs = variants(qc), k = 0;
        function next() {
          if (k >= vs.length) return null;
          var v = vs[k++];
          return count(v).then(function (m) { return m ? use(v) : next(); });
        }
        return next();
      });
    }).catch(function () {});
  }
  if (FLAGS.smartSearch) {
    poll(patchSuggest, 100, 100).catch(function () {});
    searchPage();
  }

  /* ---- 6) catPaging: parent categories, 24 products per page ----
     Parent categories (e.g. «أدوات صحية») show one section per sub-category:
     13 lists that each load more products on scroll (169+ cards, a 37,000 px
     phone page, no way back to a given product). Show the category's own
     products 24 at a time (the API returns parent + sub-category products in
     the store's order) with «السابق / 1 2 3 / التالي». The sub-category icons at
     the top stay. Cards are the theme's own product cards. If loading fails,
     the original sections are put back exactly as they were. */
  var PER_PAGE = 24, MAX_PAGES = 50;
  function catPaging() {
    var m = location.pathname.match(/\/c(\d+)(?:\/|$)/);
    var held = Array.prototype.slice.call(document.querySelectorAll('.sub-categories-grid-page'));
    if (!m || !held.length) return;
    var catId = +m[1], key = 'snmCur:' + catId;
    var firstList = held[0].querySelector('salla-products-list');
    var cardTag = firstList && firstList.getAttribute('product-card-component');
    var listClass = firstList ? firstList.className.replace(/\bhydrated\b/g, '').trim() : 's-products-list';
    var parent = held[0].parentNode;
    var box = document.createElement('section');
    box.id = 'snm-paged';
    box.className = 'snm-paged';
    box.innerHTML = '<div class="snm-paged__grid" aria-busy="true"></div><nav class="snm-pagination" aria-label="صفحات المنتجات"></nav>';
    parent.insertBefore(box, held[0]);
    /* kept in memory to put back on failure. Lists the theme has already started
       must not keep loading «more» pages while they are out of the page. */
    var autoAttr = [];
    held.forEach(function (w) {
      w.querySelectorAll('salla-products-list').forEach(function (l) {
        autoAttr.push([l, l.getAttribute('autoload')]);
        l.setAttribute('autoload', 'false');
      });
      w.remove();
    });
    var grid = box.firstChild, nav = box.lastChild, failed = false;
    function restore() {
      if (failed) return;
      failed = true;
      held.forEach(function (w) { parent.insertBefore(w, box); });
      autoAttr.forEach(function (a) {
        if (a[1] === null) a[0].removeAttribute('autoload'); else a[0].setAttribute('autoload', a[1]);
      });
      box.remove();
      window.removeEventListener('popstate', onPop);
    }

    var cur = null;                                       /* cur[n-1] = cursor of page n */
    try { cur = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
    if (!Array.isArray(cur) || cur[0] !== null) cur = [null];
    var last = 0;                                         /* last page, 0 = not known yet */
    var cache = {};                                       /* page n -> product ids */
    function save() { try { sessionStorage.setItem(key, JSON.stringify(cur.slice(0, MAX_PAGES))); } catch (e) {} }
    function one(n) {                                     /* one API call for page n */
      var p = { source: 'categories', source_value: [catId], per_page: PER_PAGE };
      if (cur[n - 1]) p.cursor = cur[n - 1];
      return salla.product.fetch(p).then(function (r) {
        var ids = ((r && r.data) || []).map(function (x) { return x.id; });
        var nx = r && r.cursor && r.cursor.next;
        if (nx && n < MAX_PAGES && ids.length) { cur[n] = new URL(nx).searchParams.get('cursor'); }
        else { last = n; cur.length = n; }
        cache[n] = ids;
        save();
        return ids;
      });
    }
    function walk(n, retried) {                           /* pages one after another, never in parallel */
      n = Math.max(1, Math.min(n, MAX_PAGES));
      if (last && n > last) n = last;
      if (cache[n]) return Promise.resolve({ n: n, ids: cache[n] });
      var k = n;
      while (k > 1 && cur[k - 1] === undefined) k--;      /* nearest page whose cursor we know */
      function step() {
        return one(k).then(function (ids) {
          if (k >= n || (last && k >= last)) return { n: k, ids: ids };
          k++;
          return step();
        });
      }
      return step().catch(function (err) {
        if (retried || n === 1) throw err;
        cur = [null]; cache = {}; last = 0;               /* an old cursor may have expired: start over */
        try { sessionStorage.removeItem(key); } catch (e) {}
        return walk(n, true);
      });
    }
    function pageFromUrl() {
      var n = parseInt(new URLSearchParams(location.search).get('page'), 10);
      return n > 0 ? Math.min(n, MAX_PAGES) : 1;
    }
    function renderNav(n) {
      var known = last || cur.length;
      var h = '';
      function btn(label, page, extra) {
        return '<button type="button" class="snm-page ' + (extra || '') + '" data-page="' + page + '"' +
          (page === n ? ' aria-current="page"' : '') + '>' + label + '</button>';
      }
      if (n > 1) h += btn('السابق', n - 1, 'snm-page--prev');
      var from = Math.max(1, n - 2), to = Math.min(known, n + 2);
      if (from > 1) h += btn('1', 1) + (from > 2 ? '<span class="snm-gap">…</span>' : '');
      for (var i = from; i <= to; i++) h += btn(String(i), i, i === n ? 'is-active' : '');
      if (!last && to === known) h += '<span class="snm-gap">…</span>';
      if (!last || n < last) h += btn('التالي', n + 1, 'snm-page--next');
      nav.innerHTML = h;
    }
    var busy = false, wanted = 0, shownPage = 0;
    function show(n, push) {
      if (busy) { wanted = n; return; }                   /* one request at a time; the last click wins */
      busy = true;
      grid.setAttribute('aria-busy', 'true');
      whenSalla().then(function () { return walk(n); }).then(function (res) {
        busy = false;
        if (failed) return;
        if (!res.ids.length && res.n > 1) { wanted = 0; return show(1, push); }
        if (!res.ids.length) return restore();            /* category is empty: keep the store's page */
        if (res.n !== shownPage) {
          var el = document.createElement('salla-products-list');
          el.setAttribute('source', 'selected');
          el.setAttribute('source-value', JSON.stringify(res.ids));
          el.setAttribute('autoload', 'false');
          el.setAttribute('limit', String(PER_PAGE));
          if (cardTag) el.setAttribute('product-card-component', cardTag);
          el.className = listClass;
          grid.innerHTML = '';
          grid.appendChild(el);
          shownPage = res.n;
        }
        grid.removeAttribute('aria-busy');
        renderNav(res.n);
        var u = new URL(location.href);
        if (res.n > 1) u.searchParams.set('page', res.n); else u.searchParams.delete('page');
        if (!push && u.href !== location.href) history.replaceState(history.state, '', u); /* «?page=99» → last page */
        if (push) {
          history.pushState({ snmPage: res.n }, '', u);
          var top = box.getBoundingClientRect().top + window.pageYOffset - 160;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
        if (wanted && wanted !== res.n) { var w = wanted; wanted = 0; show(w, true); } else wanted = 0;
      }).catch(function () {
        busy = false;
        if (shownPage) {                                  /* a later page failed: stay where we are */
          grid.removeAttribute('aria-busy');
          renderNav(shownPage);
        } else restore();                                 /* first page failed: the store's sections back */
      });
    }
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-page]');
      if (b && !b.disabled) show(+b.dataset.page, true);
    });
    function onPop() { show(pageFromUrl(), false); }
    window.addEventListener('popstate', onPop);
    show(pageFromUrl(), false);
  }
  if (FLAGS.catPaging) onReady(catPaging);

  /* ---- 7) csButton: one customer-service button ----
     Replaces the Atmet launcher + its greeting bubble (bottom-left) and Salla's
     «?» ticket button (bottom-right) with one button that opens: live chat,
     WhatsApp, call, support ticket. Numbers are read from the footer links.
     The button moves up above any bar fixed to the bottom of the screen
     (the product page's sticky buy bar), so it never covers a buy button. */
  var cs = null;
  function csAtmet() {
    var host = document.getElementById('atmet-assistant');
    var sr = host && host.shadowRoot, L = sr && sr.querySelector('.ats-launcher');
    if (!L || !cs || cs.chat) return !!(cs && cs.chat);
    if (!sr.getElementById('snm-cs-hide')) {
      var stl = document.createElement('style');
      stl.id = 'snm-cs-hide';
      stl.textContent = '.ats-launcher,.ats-greet{display:none!important}';
      sr.appendChild(stl);
    }
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.cs = 'chat';
    b.innerHTML = '<i class="sicon-chat-bubbles" aria-hidden="true"></i><span>محادثة فورية</span>';
    cs.menu.insertBefore(b, cs.menu.firstChild);
    cs.chat = { sr: sr, L: L };
    return true;
  }
  function csTicket() {
    var host = document.querySelector('ticketing-system');
    var sr = host && host.shadowRoot;
    var fab = sr && Array.prototype.find.call(sr.querySelectorAll('button'), function (b) {
      return getComputedStyle(b).position === 'fixed';
    });
    if (!fab || !cs || cs.ticket) return !!(cs && cs.ticket);
    fab.style.setProperty('display', 'none', 'important'); /* hidden, still opened from the menu */
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.cs = 'ticket';
    b.innerHTML = '<i class="sicon-help-circle" aria-hidden="true"></i><span>تذكرة دعم</span>';
    cs.menu.appendChild(b);
    cs.ticket = fab;
    return true;
  }
  /* buttons the service button must never cover */
  var BUY_TEXT = /أضف|السلة|إتمام|اتمام|اشتر|شراء|الدفع|ادفع|Pay/;
  function buyControls() {
    var out = [];
    document.querySelectorAll('button, a, salla-add-product-button, [class*=wallet], [class*=apple-pay], [class*=add-to-cart]').forEach(function (b) {
      if (cs.w.contains(b) || !b.offsetWidth || !b.offsetHeight) return;
      var cls = String(b.className || '');
      if (!BUY_TEXT.test(b.textContent || '') && !/wallet|apple-pay|add-to-cart/.test(cls) && b.tagName !== 'SALLA-ADD-PRODUCT-BUTTON') return;
      var r = b.getBoundingClientRect();
      if (r.bottom > 0 && r.top < window.innerHeight) out.push(r);
    });
    return out;
  }
  function csLift() {                                    /* clear bottom bars, then dodge buy buttons */
    if (!cs || !cs.menu.hidden) return;
    var vh = window.innerHeight, vw = window.innerWidth, top = vh;
    document.querySelectorAll('body > *, .sticky-bar-bottom, [class*=sticky]').forEach(function (el) {
      if (el === cs.w || el.contains(cs.w) || !el.offsetHeight) return;
      var c = getComputedStyle(el);
      if (c.position !== 'fixed' && c.position !== 'sticky') return;
      var r = el.getBoundingClientRect();
      if (r.bottom >= vh - 4 && r.top > vh * 0.4 && r.width > vw * 0.6 && c.visibility !== 'hidden') top = Math.min(top, r.top);
    });
    var base = top < vh ? (vh - top + 12) : (vw < 768 ? 14 : 20);
    var size = cs.fab.offsetWidth || 56, side = vw < 768 ? 14 : 20, ctl = buyControls();
    function hits(right, bottom) {                       /* buy buttons under this spot */
      var L = right ? vw - side - size : side, T = vh - bottom - size;
      return ctl.filter(function (r) { return !(r.right < L - 6 || r.left > L + size + 6 || r.bottom < T - 6 || r.top > T + size + 6); });
    }
    /* try the usual corner, then the other one; in each, move up past any buy
       button in the way (a few steps). If no spot is free, step aside until the
       next scroll: a buy button is never covered. */
    var pick = null;
    [false, true].some(function (r) {
      var b = base;
      for (var i = 0; i < 6 && b < vh * 0.7; i++) {
        var h = hits(r, b);
        if (!h.length) { pick = { right: r, bottom: b }; return true; }
        b = vh - Math.min.apply(null, h.map(function (x) { return x.top; })) + 8;
      }
      return false;
    });
    var right = pick ? pick.right : false, bottom = pick ? pick.bottom : base;
    cs.w.classList.toggle('snm-cs--away', !pick);
    cs.w.classList.toggle('snm-cs--right', right);
    cs.w.style.bottom = bottom + 'px';
  }
  function csButton() {
    if (cs) return true;
    if (!document.body) return false;
    var wa = document.querySelector('footer a[href*="wa.me"], footer a[href*="whatsapp"]');
    var tel = document.querySelector('footer a[href^="tel:"]');
    if (!wa && !tel && !document.getElementById('atmet-assistant')) return false;
    var items = [];
    if (wa) items.push('<a data-cs="wa" target="_blank" rel="noopener" href="' + wa.getAttribute('href') + '"><i class="sicon-whatsapp" aria-hidden="true"></i><span>واتساب</span></a>');
    if (tel) items.push('<a data-cs="tel" href="' + tel.getAttribute('href') + '"><i class="sicon-phone" aria-hidden="true"></i><span>اتصل بنا</span></a>');
    var w = document.createElement('div');
    w.id = 'snm-cs';
    w.innerHTML = '<div class="snm-cs__menu" role="menu" hidden>' + items.join('') + '</div>' +
      '<button type="button" class="snm-cs__fab" aria-expanded="false" aria-label="خدمة العملاء"><i class="sicon-headphones" aria-hidden="true"></i></button>';
    document.body.appendChild(w);
    cs = { w: w, menu: w.firstChild, fab: w.lastChild, chat: null, ticket: null };
    function toggle(open) {
      open = open === undefined ? cs.menu.hidden : open;
      cs.menu.hidden = !open; cs.fab.setAttribute('aria-expanded', open ? 'true' : 'false');
      w.classList.toggle('is-open', open);
    }
    cs.fab.addEventListener('click', function () { toggle(); });
    document.addEventListener('click', function (e) { if (!w.contains(e.target)) toggle(false); });
    cs.menu.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cs]');
      if (!c) return;
      toggle(false);
      if (c.dataset.cs === 'chat' && cs.chat) {
        cs.chat.sr.dispatchEvent(new Event('pointerdown'));  /* counts as the shopper's own open for part 2 */
        cs.chat.L.click();
      }
      if (c.dataset.cs === 'ticket' && cs.ticket) cs.ticket.click();
    });
    var idle = 0;
    function later() { clearTimeout(idle); idle = setTimeout(csLift, 120); }
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('resize', later);
    setInterval(csLift, 1000);                            /* bars or cards that move without a scroll */
    csLift();
    return true;
  }
  if (FLAGS.csButton) {
    var cst = 0;
    (function csTry() {
      csButton();
      var a = csAtmet(), t = csTicket();
      if (!(a && t) && ++cst <= 60) setTimeout(csTry, 500);   /* up to 30 s for the late widgets */
    })();
  }
})();