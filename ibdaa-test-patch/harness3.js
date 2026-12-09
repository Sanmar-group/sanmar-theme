/* Test harness v3 for the Ibdaa (TEST) patch — runs only in the tester's browser.
 * Open https://sanmar.sa/ar/cart, DevTools → Console, paste this file, then:
 *   await snmSetup('<git commit>')                 // custom.js + custom.css of that commit
 *   await snmOpen('/ar', 390, {catPaging:true})    // phone-size frame, chosen parts on
 *       (cls / navFix switch the CSS «@media not all» to «@media all», like the store edit)
 *   await snmOpen('/ar', 390, null)                // the page as it is today (no patch)
 *   await snmMetrics()                             // CLS, product API calls, cards, height
 *   snmHooks()                                     // what the patch registered (listeners …)
 * Timing is the store's: custom.css goes into <head>; custom.js runs when the page has
 * been read (Salla loads it as a deferred file at the end of <body>). Pass
 * {…, _timing:'head'} to run it in <head> instead. Nothing is saved to the store.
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
  const timing = (flags && flags._timing) || 'defer';
  const fl = flags ? Object.assign({}, flags) : null;
  const prejs = (flags && flags._prejs) || '';      /* test-only code run in <head> before the page's own scripts */
  if (fl) { delete fl._timing; delete fl._prejs; }
  /* «cls» and «navFix» are switched in the CSS (one word each), as in the store */
  let css = fl ? window.__CSS : null;
  if (css && fl.cls) css = css.replace('@media not all {\n  :root { --snm-cls: 1; }', '@media all {\n  :root { --snm-cls: 1; }');
  if (css && fl.navFix) css = css.replace(/@media not all \{(\s*@media \(min-width: 1024px\) \{\s*li\.root-level)/, '@media all {$1');
  if (fl) { delete fl.cls; delete fl.navFix; }
  const js = fl ? 'window.SNM_FLAGS=' + JSON.stringify(fl) + ';\n' + window.__JS + '\n//# sourceURL=snm-patch.js' : null;
  let done = false;
  const hook = () => {
    try {
      const d = f.contentDocument, w = f.contentWindow;
      if (d && d.URL !== 'about:blank' && d.documentElement && !done) {
        done = true;
        try { w.performance.setResourceTimingBufferSize(5000); } catch (e) {}
        /* record what the patch registers: listeners, observers, timers */
        const hooks = (w.__snmHooks = []);
        const mine = () => /snm-patch\.js/.test(new Error().stack || '');
        const wrap = (obj, name, label) => {
          const o = obj[name];
          obj[name] = function () { if (mine()) hooks.push(label + ':' + (typeof arguments[0] === 'string' ? arguments[0] : '')); return o.apply(this, arguments); };
        };
        wrap(w.EventTarget.prototype, 'addEventListener', 'listener');
        wrap(w, 'setInterval', 'interval');
        wrap(w, 'setTimeout', 'timeout');
        ['MutationObserver', 'ResizeObserver', 'IntersectionObserver'].forEach((k) => { if (w[k]) wrap(w[k].prototype, 'observe', k); });
        if (prejs) { const ps = d.createElement('script'); ps.textContent = prejs; (d.head || d.documentElement).appendChild(ps); }
        if (!js) return;
        const mo = new w.MutationObserver(() => {
          if (d.head && !d.getElementById('__patchcss')) {
            const s = d.createElement('style'); s.id = '__patchcss'; s.textContent = css; d.head.appendChild(s);
            if (timing === 'head') { const sc = d.createElement('script'); sc.textContent = js; d.head.appendChild(sc); }
            mo.disconnect();
          }
        });
        mo.observe(d, { childList: true, subtree: true });
        if (timing !== 'head') {
          const run = () => { const sc = d.createElement('script'); sc.textContent = js; d.body.appendChild(sc); };
          if (d.readyState === 'loading') d.addEventListener('readystatechange', function rs() { if (d.readyState === 'interactive') { d.removeEventListener('readystatechange', rs); run(); } });
          else run();
        }
        return;
      }
    } catch (e) { /* not ready */ }
    if (!done) setTimeout(hook, 0);
  };
  f.src = url;
  setTimeout(hook, 0);
  await new Promise((r) => f.addEventListener('load', r, { once: true }));
  await new Promise((r) => setTimeout(r, wait || 4000));
  window.__w = f.contentWindow;
  return 'loaded';
};
window.snmHooks = () => (window.__w.__snmHooks || []).slice();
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
    cards: w.document.querySelectorAll('custom-salla-product-card,salla-product-card').length,
    pageHeight: w.document.documentElement.scrollHeight,
  };
};
'harness v3 ready';
