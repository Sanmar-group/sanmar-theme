/* Before/after test harness for the Ibdaa (TEST) patch — runs only in the tester's browser.
 * Usage: open https://sanmar.sa/ar, open DevTools Console, paste this file, then paste
 * custom.css into PATCH_CSS and custom.js into PATCH_JS below and run:
 *     await snmCompare(3)
 * It loads each page in a same-origin iframe at phone width (390) and desktop width (1366),
 * once as-is and once with the patch injected into <head> as early as possible, and reports
 * CLS (session-window, as in Core Web Vitals) and LCP. Nothing is saved to the store.
 */
const PATCH_CSS = `/* paste custom.css here */`;
const PATCH_JS = `/* paste custom.js here */`;
const PAGES = {
  home: '/ar',
  category: '/ar/%D8%A7%D8%AF%D9%88%D8%A7%D8%AA-%D8%B5%D8%AD%D9%8A%D8%A9/c1447037176',
  product: '/ar/-/p1096088595',
  cart: '/ar/cart',
};

async function snmLoad(url, width, css, js, waitMs = 5000, scroll = false) {
  document.querySelectorAll('#__hf').forEach((x) => x.remove());
  const f = document.createElement('iframe');
  f.id = '__hf';
  f.style.cssText = `position:fixed;top:0;left:0;width:${width}px;height:${width < 600 ? 844 : 900}px;z-index:2147483647;border:2px solid red;background:#fff`;
  document.body.appendChild(f);
  let injected = false;
  const hook = () => {
    try {
      const d = f.contentDocument;
      if (d && d.URL !== 'about:blank' && d.documentElement) {
        if (!injected && (css || js)) {
          const mo = new d.defaultView.MutationObserver(() => {
            if (d.head && !d.getElementById('__patch')) {
              if (css) { const s = d.createElement('style'); s.id = '__patch'; s.textContent = css; d.head.appendChild(s); }
              if (js) { const sc = d.createElement('script'); sc.textContent = js; d.head.appendChild(sc); }
              mo.disconnect();
            }
          });
          mo.observe(d, { childList: true, subtree: true });
          injected = true;
        }
        return;
      }
    } catch (e) { /* not ready */ }
    setTimeout(hook, 0);
  };
  f.src = url + (url.includes('?') ? '&' : '?') + 'h=' + Date.now();
  setTimeout(hook, 0);
  await new Promise((r) => f.addEventListener('load', r, { once: true }));
  const w = f.contentWindow;
  if (scroll) {
    await new Promise((r) => setTimeout(r, 3000));
    for (let y = 0; y < Math.min(w.document.body.scrollHeight, 6000); y += 60) { w.scrollTo(0, y); await new Promise((r) => setTimeout(r, 50)); }
  }
  await new Promise((r) => setTimeout(r, waitMs));
  const get = (type) => new Promise((res) => { const a = []; const o = new w.PerformanceObserver((l) => a.push(...l.getEntries())); o.observe({ type, buffered: true }); setTimeout(() => { o.disconnect(); res(a); }, 200); });
  const ls = (await get('layout-shift')).filter((e) => !e.hadRecentInput);
  let cls = 0, cur = 0, prev = -1e9, start = -1e9;
  for (const e of ls) { if (e.startTime - prev > 1000 || e.startTime - start > 5000) { cur = 0; start = e.startTime; } cur += e.value; prev = e.startTime; cls = Math.max(cls, cur); }
  const lcpE = await get('largest-contentful-paint');
  return { cls: +cls.toFixed(3), lcp: lcpE.length ? Math.round(lcpE[lcpE.length - 1].startTime) : null };
}

async function snmCompare(runs = 3) {
  const rows = [];
  for (const [name, url] of Object.entries(PAGES)) {
    for (const width of [390, 1366]) {
      const base = [], patched = [];
      for (let i = 0; i < runs; i++) {
        base.push(await snmLoad(url, width, '', ''));
        patched.push(await snmLoad(url, width, PATCH_CSS, PATCH_JS));
      }
      const med = (a) => a.map((x) => x.cls).sort((x, y) => x - y)[Math.floor(a.length / 2)];
      rows.push({ page: name, width, clsBefore: med(base), clsAfter: med(patched) });
    }
  }
  console.table(rows);
  return rows;
}
