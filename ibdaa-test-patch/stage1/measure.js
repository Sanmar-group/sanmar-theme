/* Stage 1 before/after measurement — runs in the tester's browser on https://sanmar.sa.
 * Loads each page as served (no injection) in a fixed-size frame and records, per load:
 * CLS (sum of layout-shift without recent input, whole load), LCP, errors, 429s,
 * tracking requests, conversion event names, key shop elements and the patch switches.
 * Usage: snmMeasure({runs:3, widths:[390,1366]})  → fills window.__snmRes (poll it).
 */
window.snmMeasure = function (opt) {
  opt = opt || {};
  const runs = opt.runs || 3, widths = opt.widths || [390, 1366], wait = opt.wait || 12000;
  const PAGES = opt.pages || {
    home: '/ar',
    category: '/ar/%D8%A7%D8%AF%D9%88%D8%A7%D8%AA-%D8%B5%D8%AD%D9%8A%D8%A9/c1447037176',
    product: '/ar/-/p1096088595',
    cart: '/ar/cart',
    search: '/ar/search?q=%D8%AE%D9%84%D8%A7%D8%B7',
  };
  const TRACK = {
    GA4: /google-analytics\.com\/g\/collect|analytics\.google\.com\/g\/collect/,
    GTM: /googletagmanager\.com\/(gtm|gtag)/,
    TikTok: /analytics\.tiktok\.com\/api/,
    Snap: /tr\.snapchat\.com\/(p|cm|gateway)|tr-shadow\.snapchat/,
    Pinterest: /ct\.pinterest\.com\/(v3|user)/,
    Metricool: /tracker\.metricool\.com/,
    Atmet: /atmet\.app/,
  };
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  window.__snmRes = { done: false, rows: [] };
  (async () => {
    for (let run = 1; run <= runs; run++) for (const wd of widths) for (const [k, u] of Object.entries(PAGES)) {
      document.querySelectorAll('#__sf').forEach((x) => x.remove());
      const f = document.createElement('iframe');
      f.id = '__sf';
      f.style.cssText = `position:fixed;top:0;left:0;width:${wd}px;height:${wd < 600 ? 844 : 900}px;z-index:2147483647;border:0;background:#fff`;
      document.body.appendChild(f);
      let hooked = false;
      const hook = () => {
        try {
          const d = f.contentDocument, w = f.contentWindow;
          if (d && d.URL !== 'about:blank' && d.documentElement && !hooked) {
            hooked = true;
            try { w.performance.setResourceTimingBufferSize(5000); } catch (e) {}
            w.__errs = [];
            w.addEventListener('error', (e) => w.__errs.push('error: ' + String(e.message || (e.target && e.target.tagName) || '').slice(0, 70)), true);
            w.addEventListener('unhandledrejection', (e) => w.__errs.push('promise: ' + String(e.reason && (e.reason.message || e.reason)).slice(0, 70)));
            const ce = w.console.error;
            w.console.error = function () { w.__errs.push('console: ' + Array.from(arguments).map(String).join(' ').slice(0, 70)); return ce.apply(this, arguments); };
            return;
          }
        } catch (e) {}
        if (!hooked) setTimeout(hook, 0);
      };
      const t0 = performance.now();
      f.src = u + (u.includes('?') ? '&' : '?') + 'm=' + Date.now();
      setTimeout(hook, 0);
      await new Promise((r) => f.addEventListener('load', r, { once: true }));
      const loadMs = Math.round(performance.now() - t0);
      await sl(wait);
      const w = f.contentWindow, d = w.document;
      let cls = 0, lcp = 0;
      await new Promise((res) => {
        try {
          new w.PerformanceObserver((l) => { l.getEntries().forEach((e) => { if (!e.hadRecentInput) cls += e.value; }); }).observe({ type: 'layout-shift', buffered: true });
          new w.PerformanceObserver((l) => { const e = l.getEntries(); if (e.length) lcp = e[e.length - 1].startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
        } catch (e) {}
        setTimeout(res, 300);
      });
      const names = w.performance.getEntriesByType('resource').map((e) => e.name);
      const events = [];
      names.forEach((x) => {
        try {
          const q = new URL(x).searchParams;
          if (TRACK.GA4.test(x) && q.get('en')) events.push('GA4:' + q.get('en'));
          if (TRACK.Pinterest.test(x) && q.get('event')) events.push('Pin:' + q.get('event'));
          if (TRACK.Snap.test(x) && q.get('ev')) events.push('Snap:' + q.get('ev'));
        } catch (e) {}
      });
      window.__snmRes.rows.push({
        run, width: wd, page: k, loadMs,
        cls: +cls.toFixed(4), lcp: Math.round(lcp),
        errors: w.__errs.length, err429: w.__errs.filter((e) => /429/.test(e)).length,
        firstErrors: w.__errs.slice(0, 3),
        events: [...new Set(events)].join(' '),
        track: Object.entries(TRACK).map(([n, re]) => n + ' ' + names.filter((x) => re.test(x)).length).join(', '),
        shop: {
          cards: d.querySelectorAll('custom-salla-product-card,salla-product-card').length,
          add: d.querySelectorAll('salla-add-product-button').length,
          installment: d.querySelectorAll('salla-installment').length,
          checkout: [...d.querySelectorAll('button,a')].some((b) => /إتمام الطلب/.test(b.textContent) && b.offsetWidth),
          footer: !!d.querySelector('footer'),
        },
        cssCls: w.getComputedStyle(d.documentElement).getPropertyValue('--snm-cls').trim() || 'off',
        flagsOn: w.__snmFlags ? Object.keys(w.__snmFlags).filter((k) => w.__snmFlags[k]).join(',') : 'none',
      });
    }
    document.querySelectorAll('#__sf').forEach((x) => x.remove());
    window.__snmRes.done = true;
  })();
  return 'started';
};
'measure ready';
