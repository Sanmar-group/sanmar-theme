/* PSI report page: read lab metrics of the visible form factor; if ff=desktop, click the desktop tab first. Waits up to 150 s. */
await (async (ff) => {
  const W = ['First Contentful Paint','Largest Contentful Paint','Total Blocking Time','Cumulative Layout Shift','Speed Index'];
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  if (ff === 'desktop') { const b=[...document.querySelectorAll('button,[role=tab]')].find((x)=>/كمبيوتر مكتبي/.test(x.textContent)); b && b.click(); await sl(1500); }
  for (let i = 0; i < 75; i++) {
    const t = document.body.innerText, k = t.indexOf('المقاييس');
    if (k > 0 && t.indexOf('Speed Index', k) > 0) {
      const seg = t.slice(k, k + 600), o = { ff, report: location.pathname.split('/').pop() };
      W.forEach((w) => { const m = seg.match(new RegExp(w + '\\n([^\\n]+)')); o[w.split(' ').map((x) => x[0]).join('')] = m && m[1].replace(/ ثانية| مللي ثانية/, ''); });
      const p = t.match(/تشخيص مشاكل الأداء\n(\d+)/); o.score = p && +p[1];
      return o;
    }
    await sl(2000);
  }
  return { ff, timeout: true };
})(FF)
