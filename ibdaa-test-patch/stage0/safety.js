/* Stage 0 safety check — runs in the tester's browser on https://sanmar.sa (any page).
 * Loads each page as it is served by the store (no injection) in a frame and reports:
 * errors, tracking requests, key shop elements, whether the patch file is present and
 * that every part is off. Usage: await snmSafety()  →  array of result rows.
 */
window.snmSafety = async function (widths) {
  const PAGES = {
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
  const rows = [];
  for (const wd of widths || [390, 1366]) {
    for (const [k, u] of Object.entries(PAGES)) {
      document.querySelectorAll('#__sf').forEach((x) => x.remove());
      const f = document.createElement('iframe');
      f.id = '__sf';
      f.style.cssText = `position:fixed;top:0;left:0;width:${wd}px;height:${wd < 600 ? 844 : 900}px;z-index:2147483647;border:2px solid blue;background:#fff`;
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
      f.src = u + (u.includes('?') ? '&' : '?') + 'safety=' + Date.now();
      setTimeout(hook, 0);
      await new Promise((r) => f.addEventListener('load', r, { once: true }));
      await sl(12000);
      const w = f.contentWindow, d = w.document;
      const names = w.performance.getEntriesByType('resource').map((e) => e.name);
      const track = Object.entries(TRACK).map(([n, re]) => n + ' ' + names.filter((x) => re.test(x)).length).join(', ');
      /* conversion events by name (GA4 «en», Pinterest «event», Snap «ev»), no other parameters */
      const events = [];
      names.forEach((x) => {
        try {
          const q = new URL(x).searchParams;
          if (TRACK.GA4.test(x) && q.get('en')) events.push('GA4:' + q.get('en'));
          if (TRACK.Pinterest.test(x) && q.get('event')) events.push('Pin:' + q.get('event'));
          if (TRACK.Snap.test(x) && q.get('ev')) events.push('Snap:' + q.get('ev'));
        } catch (e) {}
      });
      const err429 = w.__errs.filter((e) => /429/.test(e)).length;
      const patchFile = names.some((x) => /themes\/customization\/1983503879\//.test(x));
      const cssHasPatch = [...d.querySelectorAll('style')].some((s) => /snm-cs__fab/.test(s.textContent));
      const shop = {
        cards: d.querySelectorAll('custom-salla-product-card,salla-product-card').length,
        addButtons: d.querySelectorAll('salla-add-product-button').length,
        installment: d.querySelectorAll('salla-installment').length,
        walletButtons: d.querySelectorAll('[class*=wallet],[class*=apple-pay]').length,
        checkoutButton: [...d.querySelectorAll('button,a')].some((b) => /إتمام الطلب/.test(b.textContent) && b.offsetWidth),
        footer: !!d.querySelector('footer'),
        header: !!d.querySelector('.ps-header, header'),
      };
      const patch = {
        loaded: w.__snmPatch === 1,
        flagsObject: !!w.__snmFlags,
        cssSwitchCls: w.getComputedStyle(d.documentElement).getPropertyValue('--snm-cls').trim() || 'off',
        htmlClasses: [...d.documentElement.classList].filter((c) => /snm/.test(c)).length,
        elements: d.querySelectorAll('[id^=snm-],[class*=snm-]').length,
        customJsFile: patchFile,
        cssPresent: cssHasPatch,
      };
      rows.push({ width: wd, page: k, errors: w.__errs.length, err429, events: [...new Set(events)].join(' '), firstErrors: w.__errs.slice(0, 3), track, shop, patch });
    }
  }
  document.querySelectorAll('#__sf').forEach((x) => x.remove());
  return rows;
};
'safety ready';
