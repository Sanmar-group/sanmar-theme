/* ===== Sanmar storefront patch v7 — theme Ibdaa (TEST) — custom JS =====
 * SAN-16 / SAN-17. Test patch only: not applied to the live store.
 * Each part has its own switch in FLAGS below, so the parts can be switched on
 * one at a time (staged rollout) and switched off again without removing code.
 * 1) cls        – product lists keep their height while they re-render (no jumps)
 * 2) atmet      – the AI assistant panel only opens when the shopper asks
 * 3) lazyVideo  – home videos load only when they scroll near the screen
 * 4) hlsVideo   – home videos stream at the size of the screen (max 720p) from
 *                 Gumlet's own HLS renditions, original MP4 kept as fallback
 * 5) smartSearch– plural / singular / synonym handling and better result order
 * 6) catPaging  – category pages with sub-category sections: one grid of 24
 *                 products with numbered pages instead of 13 lists × autoload
 * 7) csButton   – one customer-service button (chat, WhatsApp, call)
 * Touches no prices, payments, tracking or checkout code.
 * Paste BELOW the Metricool tracker already in the editor; keep the tracker.
 */
(function () {
  if (window.__snmPatch) return;
  window.__snmPatch = 1;

  /* Rollout: everything starts switched off. Each stage of the plan (README)
     changes one «false» to «true» here and saves. */
  var FLAGS = {
    cls: false,
    atmet: false,
    lazyVideo: false,
    hlsVideo: false,
    smartSearch: false,
    catPaging: false,
    csButton: false
  };
  /* testing only: ?snm=smartSearch,catPaging switches parts on for this browser
     tab (shoppers never see it), ?snm=off switches every part off for the tab */
  try {
    var qs = new URLSearchParams(location.search).get('snm');
    if (qs) sessionStorage.setItem('snmFlags', qs);
    var ov = sessionStorage.getItem('snmFlags');
    if (ov === 'off') Object.keys(FLAGS).forEach(function (k) { FLAGS[k] = false; });
    else if (ov) ov.split(',').forEach(function (k) { if (k in FLAGS) FLAGS[k] = true; });
  } catch (e) {}
  if (window.SNM_FLAGS) Object.keys(window.SNM_FLAGS).forEach(function (k) { FLAGS[k] = !!window.SNM_FLAGS[k]; });
  window.__snmFlags = FLAGS;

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
  if (FLAGS.atmet) {
    var gi = setInterval(function () { if (guardAssistant() || ++tries > 60) clearInterval(gi); }, 500);
  }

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
      if (v.__snmLoad) { v.__snmLoad(); return; }       /* part 4 takes over (no v.load(): it would cut the stream) */
      if (v.dataset.snmSrc) { v.setAttribute('src', v.dataset.snmSrc); }
      v.preload = 'auto';
      if (wasAuto) { v.autoplay = true; v.muted = true; try { v.load(); v.play(); } catch (e) {} }
    }, { rootMargin: '400px 0px' });
    io.observe(v);
  }
  function scanVideos() {
    document.querySelectorAll('.s-block--video video').forEach(function (v) {
      if (FLAGS.lazyVideo) lazyVideo(v);
      if (FLAGS.hlsVideo) hlsVideo(v);
    });
  }
  if (FLAGS.lazyVideo || FLAGS.hlsVideo) {
    new MutationObserver(scanVideos).observe(document.documentElement, { childList: true, subtree: true });
  }

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  if (FLAGS.cls) onReady(lockLists);

  /* ---- 4) videos at screen size (max 720p) from Gumlet's HLS renditions ----
     Gumlet already stores 360p…1080p versions of both home videos. The theme
     plays the 1080p original MP4 (5.75 MB / 4.6 MB) on every phone. Stream the
     version that fits the player instead; the original MP4 stays as fallback. */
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
    function fallback() { v.__snmHls = null; v.setAttribute('src', mp4); try { v.load(); if (auto) v.play(); } catch (e) {} }
    function attach() {
      v.removeAttribute('src');
      if (srcEl) srcEl.remove();
      v.muted = true; v.playsInline = true;
      var mse = !!(window.MediaSource || window.ManagedMediaSource);
      function native() {                                  /* iPhone Safari without MSE: built-in HLS */
        v.src = m3u8;
        v.addEventListener('error', fallback, { once: true });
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

  /* ---- 5) search: plurals, spelling variants, synonyms, result order ----
     The store search matches words literally: «شطافات» finds 0 products while
     «شطاف» finds 24+, «احواض» 0 while «أحواض» 24, and «سخان» lists «مسمار سخان»
     before the heaters. Rewrite the words the shopper types to the words used in
     product names, ask for both forms, and put products whose name starts with
     the searched word first. Works for the search box suggestions and the
     search results page (both use salla.product.api.fetch with source=search). */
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
  function patchSearch() {
    var api = window.salla && salla.product && salla.product.api;
    if (!api || !api.fetch || api.__snmSearch) return !!(api && api.__snmSearch);
    var orig = api.fetch.bind(api);
    api.__snmSearch = 1;
    api.fetch = function (params) {
      if (!params || params.source !== 'search' || typeof params.source_value !== 'string') return orig.apply(null, arguments);
      var q0 = params.source_value.trim(), forms = canonForms(q0), qc = forms[0];
      function withQ(q) { var c = {}; for (var k in params) c[k] = params[k]; c.source_value = q; return c; }
      if (params.cursor || params.page > 1) return orig(withQ(qc)); /* next pages follow the rewritten word */
      var qs = forms.slice();
      if (qs.indexOf(q0) < 0) qs.push(q0);
      var calls = qs.slice(0, 4).map(function (q, i) {
        var c = orig(withQ(q));
        return i ? c.catch(function () { return null; }) : c;
      });
      return Promise.all(calls).then(function (rs) {
        var main = rs[0], seen = {}, all = [];
        rs.forEach(function (r) { ((r && r.data) || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; all.push(p); } }); });
        if (all.length) { main.data = rank(all, qc); return main; }
        /* nothing found: try spelling variants one after another */
        var vs = variants(qc), k = 0;
        function next() {
          if (k >= vs.length) return main;
          var v = vs[k++];
          return orig(withQ(v)).then(function (r) {
            if (r && r.data && r.data.length) { r.data = rank(r.data, v); r.snmQuery = v; return r; }
            return next();
          }, next);
        }
        return next();
      });
    };
    return true;
  }
  /* the search results page (/ar/search?q=…) asks the API with window.fetch,
     not through salla.product.api, so the same rewrite is done there */
  function patchFetch() {
    if (!window.fetch || window.fetch.__snm) return;
    var oFetch = window.fetch;
    var wrapped = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url);
      var u;
      try { u = url && url.indexOf('/store/v1/products') >= 0 ? new URL(url, location.href) : null; } catch (e) { u = null; }
      var q0 = u && u.searchParams.get('source') === 'search' ? (u.searchParams.get('source_value') || '').trim() : '';
      if (!q0) return oFetch.apply(this, arguments);
      var forms = canonForms(q0), qc = forms[0];
      var sorted = u.searchParams.get('sort') || u.searchParams.get('sort_by') || u.searchParams.get('sortBy');
      function call(q) {
        var x = new URL(u.toString());
        x.searchParams.set('source_value', q);
        return oFetch(typeof input === 'string' ? x.toString() : new Request(x.toString(), input), init);
      }
      if (u.searchParams.get('cursor')) return call(qc);
      var qs = forms.slice();
      if (qs.indexOf(q0) < 0) qs.push(q0);
      var self = this, args = arguments;
      return Promise.all(qs.slice(0, 4).map(function (q) {
        return call(q).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      })).then(function (js) {
        var main = js[0];
        if (!main || !main.data) return oFetch.apply(self, args);
        var seen = {}, all = [];
        js.forEach(function (j) { ((j && j.data) || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; all.push(p); } }); });
        function reply(obj) {
          return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } });
        }
        if (all.length) { main.data = sorted ? all : rank(all, qc); return reply(main); }
        var vs = variants(qc), k = 0;
        function next() {
          if (k >= vs.length) return reply(main);
          var v = vs[k++];
          return call(v).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
            if (j && j.data && j.data.length) { if (!sorted) j.data = rank(j.data, v); return reply(j); }
            return next();
          }, next);
        }
        return next();
      });
    };
    wrapped.__snm = 1;
    window.fetch = wrapped;
  }
  if (FLAGS.smartSearch) {
    patchFetch();
    var st = 0, si = setInterval(function () { if (patchSearch() || ++st > 80) clearInterval(si); }, 100);
  }

  /* ---- 6) category pages: one grid of 24 products with numbered pages ----
     Parent categories (e.g. «أدوات صحية») show one section per sub-category,
     13 lists that each load more products on scroll: 169+ cards, a 20,000px
     page and no way to reach a given product again. Show the category's own
     products 24 at a time (the API returns parent + sub-category products in
     the store's order) with «السابق / 1 2 3 / التالي». The sub-category icons
     at the top stay. Cards are the theme's own product cards (same buttons,
     same add-to-cart, same tracking). */
  var PER_PAGE = 24;
  /* take each section out the moment the browser parses it: a section that is
     not in the page is never upgraded by the theme, so it never loads products */
  var cp = { first: null, mark: null, count: 0, mo: null };
  function cpCatch(w) {
    if (w.__snmSeen) return;
    w.__snmSeen = 1;
    if (!cp.first) {
      cp.first = w;
      cp.mark = makeBox();                               /* reserves the space from the first paint */
      w.parentNode.insertBefore(cp.mark, w);
    }
    cp.count++;
    w.remove();
  }
  function makeBox() {
    var box = document.createElement('section');
    box.id = 'snm-paged';
    box.className = 'snm-paged';
    box.innerHTML = '<div class="snm-paged__grid" aria-busy="true"></div><nav class="snm-pagination" aria-label="صفحات المنتجات"></nav>';
    return box;
  }
  function cpWatch() {
    if (!/\/c\d+(?:\/|$)/.test(location.pathname) || !window.MutationObserver) return;
    document.documentElement.classList.add('snm-paging');
    cp.mo = new MutationObserver(function (ms) {
      ms.forEach(function (m) {
        m.addedNodes.forEach(function (n) {
          if (n.nodeType !== 1) return;
          if (n.classList.contains('sub-categories-grid-page')) cpCatch(n);
          else if (n.querySelectorAll) n.querySelectorAll('.sub-categories-grid-page').forEach(cpCatch);
        });
      });
    });
    cp.mo.observe(document.documentElement, { childList: true, subtree: true });
  }
  function catPaging() {
    if (cp.mo) { cp.mo.disconnect(); cp.mo = null; }
    document.querySelectorAll('.sub-categories-grid-page').forEach(cpCatch); /* script ran late */
    document.documentElement.classList.remove('snm-paging');
    var m = location.pathname.match(/\/c(\d+)(?:\/|$)/);
    if (!cp.count || !m) return;
    var catId = +m[1], key = 'snmCur:' + catId;
    var firstList = cp.first.querySelector('salla-products-list');
    var cardTag = firstList && firstList.getAttribute('product-card-component');
    var listClass = firstList ? firstList.className.replace(/\bhydrated\b/g, '').trim() : 's-products-list';
    var box = cp.mark;
    cp.first = null;                                   /* the sections are gone for good */
    var shown = false;
    function giveBack() {                              /* loading failed: the store's own endless list */
      if (shown) return;
      shown = true;
      var el = document.createElement('salla-products-list');
      el.setAttribute('source', 'categories');
      el.setAttribute('source-value', String(catId));
      el.setAttribute('autoload', 'true');
      if (cardTag) el.setAttribute('product-card-component', cardTag);
      el.className = listClass;
      grid.innerHTML = ''; nav.innerHTML = '';
      grid.appendChild(el);
    }
    var grid = box.firstChild, nav = box.lastChild;
    var cur;
    try { cur = JSON.parse(sessionStorage.getItem(key) || 'null'); } catch (e) {}
    if (!cur || cur[0] !== null) cur = [null];         /* cur[n-1] = cursor of page n */
    var last = 0;                                       /* last page number, 0 = not known yet */
    function save() { try { sessionStorage.setItem(key, JSON.stringify(cur)); } catch (e) {} }
    var ready = new Promise(function (ok, ko) {         /* the store SDK must be initialised first */
      var t = 0, i = setInterval(function () {
        if (window.salla && typeof salla.onReady === 'function') { clearInterval(i); salla.onReady(ok); }
        else if (++t > 200) { clearInterval(i); ko(); }
      }, 50);
      setTimeout(ko, 15000);
    });
    function fetchPage(n) {                             /* walks forward from the last known page */
      var p = { source: 'categories', source_value: [catId], per_page: PER_PAGE };
      if (cur[n - 1] === undefined) {
        return fetchPage(n - 1).then(function () { return fetchPage(n); });
      }
      if (cur[n - 1]) p.cursor = cur[n - 1];
      return salla.product.fetch(p).then(function (r) {
        var nx = r.cursor && r.cursor.next;
        if (nx) { cur[n] = new URL(nx).searchParams.get('cursor'); }
        else { last = n; cur.length = n; }
        save();
        return r.data || [];
      });
    }
    function pageFromUrl() { var n = parseInt(new URLSearchParams(location.search).get('page'), 10); return n > 0 ? n : 1; }
    function renderNav(n) {
      var known = last || cur.length;                  /* pages we can link to */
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
    function show(n, push) {
      grid.setAttribute('aria-busy', 'true');
      return ready.then(function () { return fetchPage(n); }).then(function (items) {
        if (!items.length && n > 1) return show(1, push);
        var el = document.createElement('salla-products-list');
        el.setAttribute('source', 'selected');
        el.setAttribute('source-value', JSON.stringify(items.map(function (p) { return p.id; })));
        el.setAttribute('autoload', 'false');
        el.setAttribute('limit', String(PER_PAGE));
        if (cardTag) el.setAttribute('product-card-component', cardTag);
        el.className = listClass;
        grid.innerHTML = '';
        grid.appendChild(el);
        grid.removeAttribute('aria-busy');
        shown = true;
        renderNav(n);
        if (push) {
          var u = new URL(location.href);
          if (n > 1) u.searchParams.set('page', n); else u.searchParams.delete('page');
          history.pushState({ snmPage: n }, '', u);
          var top = box.getBoundingClientRect().top + window.pageYOffset - 160;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        }
      }, function () { grid.removeAttribute('aria-busy'); giveBack(); });
    }
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-page]');
      if (b) show(+b.dataset.page, true);
    });
    window.addEventListener('popstate', function () { show(pageFromUrl(), false); });
    show(pageFromUrl(), false);
  }
  /* runs as soon as the page HTML is parsed, before the 13 lists start loading */
  if (FLAGS.catPaging) { cpWatch(); onReady(catPaging); }

  /* ---- 7) one customer-service button ----
     Today: the Atmet launcher (bottom-left) plus its greeting bubble that sits
     over the product price on phones; WhatsApp and phone only in the footer.
     One round button in the same place opens a small menu: live chat (Atmet),
     WhatsApp, call and a support ticket (Salla's «?» button, bottom-right, which is
     hidden but still used). The numbers are read from the footer links, so nothing
     is hard-coded. The greeting bubble is not shown on product, cart and
     checkout pages. */
  var cs = null;
  function csAtmet() {                                 /* the assistant loads late: add it when it is there */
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
  function csTicket() {                                /* Salla «?» ticket button, bottom-right */
    var host = document.querySelector('ticketing-system');
    var sr = host && host.shadowRoot;
    var fab = sr && Array.prototype.find.call(sr.querySelectorAll('button'), function (b) {
      return getComputedStyle(b).position === 'fixed';
    });
    if (!fab || !cs || cs.ticket) return !!(cs && cs.ticket);
    fab.style.setProperty('display', 'none', 'important'); /* hidden, still clickable from the menu */
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.cs = 'ticket';
    b.innerHTML = '<i class="sicon-help-circle" aria-hidden="true"></i><span>تذكرة دعم</span>';
    cs.menu.appendChild(b);
    cs.ticket = fab;
    return true;
  }
  function csButton() {
    if (cs) return true;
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
    cs = { w: w, menu: w.firstChild, fab: w.lastChild, chat: null };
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
    /* lift the button above sticky add-to-cart bars on phones */
    function lift() {
      var bar = document.querySelector('.sticky-product-bar.is-visible, .fixed-cart-bar, salla-add-product-button.fixed');
      w.style.bottom = bar && bar.offsetHeight ? (bar.offsetHeight + 16) + 'px' : '';
    }
    window.addEventListener('scroll', lift, { passive: true });
    lift();
    return true;
  }
  if (FLAGS.csButton) {
    var cst = 0, csi = setInterval(function () {
      csButton();
      var a = csAtmet(), t = csTicket();
      if ((a && t) || ++cst > 60) clearInterval(csi);    /* up to 30 s for the late widgets */
    }, 500);
  }
})();
