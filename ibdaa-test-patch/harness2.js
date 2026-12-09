/* Test harness v2 for the Ibdaa (TEST) patch — runs only in the tester's browser.
 * Open https://sanmar.sa/ar/cart, open DevTools Console and run:
 *   await snmSetup('<git commit>')            // loads custom.js + custom.css of that commit
 *   await snmOpen('/ar', 390, {smartSearch:true})   // patched page in a phone-sized frame
 *   await snmOpen('/ar', 390, null)                  // same page as it is today
 *   await snmMetrics()                                // CLS, product API calls, cards, page height
 * flags = which parts of custom.js to switch on (see FLAGS at the top of custom.js);
 * null = no patch at all. Nothing is saved to the store.
 */
window.snmSetup = async function (rev) {
  const B = 'https://raw.githubusercontent.com/Sanmar-group/sanmar-theme/' + rev + '/ibdaa-test-patch/';
  window.__JS = await (await fetch(B + 'custom.js')).text();
  window.__CSS = await (await fetch(B + 'custom.css')).text();
  return window.__JS.length + ' / ' + window.__CSS.length;
};
window.snmOpen = async function (url, width, flags, wait) {
  document.querySelectorAll('#__hf').forEach((x) => x.remove());
  const f = document.createElement('iframe');
  f.id = '__hf';
  f.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:${width < 600 ? 844 : 900}px;z-index:2147483647;border:2px solid red;background:#fff`;
  document.body.appendChild(f);
  let inj = false, buf = false;
  const css = flags ? window.__CSS : null;
  const js = flags ? 'window.SNM_FLAGS=' + JSON.stringify(flags) + ';\n' + window.__JS : null;
  const hook = () => {
    try {
      const d = f.contentDocument;
      if (d && d.URL !== 'about:blank' && d.documentElement) {
        if (!buf) { try { d.defaultView.performance.setResourceTimingBufferSize(5000); } catch (e) {} buf = true; }
        if (!inj && js) {
          const mo = new d.defaultView.MutationObserver(() => {
            if (d.head && !d.getElementById('__patch')) {
              const s = d.createElement('style'); s.id = '__patch'; s.textContent = css; d.head.appendChild(s);
              const sc = d.createElement('script'); sc.textContent = js; d.head.appendChild(sc);
              mo.disconnect();
            }
          });
          mo.observe(d, { childList: true, subtree: true });
          inj = true;
        }
        return;
      }
    } catch (e) { /* not ready */ }
    setTimeout(hook, 0);
  };
  f.src = url;
  setTimeout(hook, 0);
  await new Promise((r) => f.addEventListener('load', r, { once: true }));
  await new Promise((r) => setTimeout(r, wait || 4000));
  window.__w = f.contentWindow;
  return 'loaded';
};
window.snmMetrics = async function () {
  const w = window.__w;
  const get = (type) => new Promise((res) => {
    const a = []; const o = new w.PerformanceObserver((l) => a.push(...l.getEntries()));
    o.observe({ type, buffered: true }); setTimeout(() => { o.disconnect(); res(a); }, 200);
  });
  const ls = (await get('layout-shift')).filter((e) => !e.hadRecentInput);
  let cls = 0, cur = 0, prev = -1e9, start = -1e9;
  for (const e of ls) {
    if (e.startTime - prev > 1000 || e.startTime - start > 5000) { cur = 0; start = e.startTime; }
    cur += e.value; prev = e.startTime; cls = Math.max(cls, cur);
  }
  const res = w.performance.getEntriesByType('resource');
  return {
    cls: +cls.toFixed(3),
    productApiCalls: res.filter((e) => /store\/v1\/products/.test(e.name)).length,
    imageRequests: res.filter((e) => e.initiatorType === 'img').length,
    cards: w.document.querySelectorAll('custom-salla-product-card,salla-product-card').length,
    pageHeight: w.document.documentElement.scrollHeight,
  };
};
'harness v2 ready';
