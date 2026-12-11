/* ---- 7) ui: Sanmar 2027 storefront layer — runs only when custom.css part D is on (--snm-ui = 1) ----
   Home + category: trust strip (delivery to every Saudi city, Tabby/Tamara, wholesale for projects,
   secure payment). Product: spec card built from the product's own description lines
   («<li><strong>الضمان:</strong> 5 سنوات</li>»), assurance box (delivery, warranty only when the
   product states one) and a wholesale-quote button to the store's own WhatsApp (read from the footer).
   No number, price, warranty or claim is written here that the store does not already show. */
(function () {
  'use strict';
  var root = document.documentElement;
  var on = false;
  try { on = getComputedStyle(root).getPropertyValue('--snm-ui').trim() === '1'; } catch (e) {}
  if (!on || window.__snmUi) return;
  window.__snmUi = 1;

  var B = document.body;
  var WHOLESALE_URL = '/ar/%D8%B3%D9%88%D9%82-%D8%A7%D9%84%D8%AC%D9%85%D9%84%D8%A9/c1895101118';
  var I = {
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>',
    split: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 10h18M7 15h3"/></svg>',
    crane: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V4h3l12 3H7M7 4v17M4 21h7M17 7v4"/><path d="M15.5 11h3v2.5a1.5 1.5 0 0 1-3 0z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.3z"/><path d="M9 10h6M9 13h4"/></svg>'
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ready(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  function track(name, extra) {
    try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: name }, extra || {})); } catch (e) {}
  }
  /* WhatsApp: the number the footer already links to; message prefilled */
  function waLink(text) {
    var a = document.querySelector('footer a[href*="wa.me"], footer a[href*="whatsapp"]');
    if (!a) return null;
    var num = (a.getAttribute('href').match(/(\d{9,15})/) || [])[1];
    if (!num) return null;
    return 'https://wa.me/' + num + '?text=' + encodeURIComponent(text);
  }

  /* --- trust strip: home and category pages --- */
  function trustStrip() {
    var isHome = B.classList.contains('index') || location.pathname.replace(/\/+$/, '') === '/ar' || location.pathname === '/';
    if (!isHome && !B.classList.contains('product-index')) return;
    var main = document.getElementById('main-content') || document.querySelector('main');
    if (!main || document.querySelector('.snm-trust')) return;
    var items = [
      ['truck', 'التوصيل لجميع مدن المملكة', 'من سنمار مباشرة', null],
      ['split', 'قسّطها بدون فوائد', 'تابي وتمارا ومدفوع', null],
      ['crane', 'توريد جملة للمشاريع والمقاولين', 'أسعار كميات — اطلب عرض سعر', WHOLESALE_URL],
      ['lock', 'دفع آمن', 'مدى · Apple Pay · البطاقات', null]
    ];
    var html = items.map(function (it) {
      var tag = it[3] ? 'a' : 'div', href = it[3] ? ' href="' + it[3] + '" data-snm="trust-wholesale"' : '';
      return '<' + tag + ' class="snm-trust__i"' + href + '><span class="snm-trust__ic">' + I[it[0]] + '</span><span>' + esc(it[1]) + '<small>' + esc(it[2]) + '</small></span></' + tag + '>';
    }).join('');
    var s = document.createElement('section');
    s.className = 'snm-trust';
    s.setAttribute('aria-label', 'مزايا التسوق من سنمار');
    s.innerHTML = '<div class="snm-trust__in">' + html + '</div>';
    main.insertBefore(s, main.firstChild);
    s.addEventListener('click', function (e) { if (e.target.closest('[data-snm=trust-wholesale]')) track('snm_wholesale_click', { snm_place: 'trust_strip' }); });
  }

  /* --- product page: spec card + assurance/wholesale box --- */
  function readSpecs() {
    var box = document.querySelector('.description--main') || document.querySelector('.p-about') || document.querySelector('.product__description');
    if (!box) return [];
    var out = [], seen = {};
    box.querySelectorAll('li > strong:first-child, p > strong:first-child').forEach(function (st) {
      var label = st.textContent.replace(/[:：]\s*$/, '').trim();
      var value = st.parentElement.textContent.slice(st.parentElement.textContent.indexOf(st.textContent) + st.textContent.length).trim();
      if (!label || !value || label.length > 24 || value.length > 80 || seen[label]) return;
      seen[label] = 1;
      out.push([label, value]);
    });
    return out.slice(0, 8);
  }
  function productPage() {
    if (!B.classList.contains('product-single')) return;
    var dts = document.querySelector('.flex-dts-box');
    var form = document.querySelector('.flex-dts-box form.product-form') || document.querySelector('form.product-form');
    if (!dts || !form || document.querySelector('.snm-assure')) return;
    var specs = readSpecs();
    var warranty = null;
    specs.forEach(function (r) { if (/الضمان|ضمان/.test(r[0])) warranty = r[1]; });
    if (!warranty) {
      var p = document.querySelector('.promotion-title');
      var m = p && p.textContent.trim().match(/^ضمان\s+(.{1,20})$/);
      if (m) warranty = m[1];
    }
    var name = (document.querySelector('h1.p-name') || {}).textContent || document.title;
    name = String(name).trim();

    /* spec card: desktop — end of the details column; phone — after the buy box */
    if (specs.length >= 2) {
      var card = document.createElement('section');
      card.className = 'snm-spec';
      card.innerHTML = '<h2>المواصفات الأساسية</h2><dl>' + specs.map(function (r) {
        return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>';
      }).join('') + '</dl>';
      var mainDts = dts.querySelector('.main-dts');
      var left = dts.querySelector('.left-sec');
      if (window.matchMedia('(min-width: 1024px)').matches && mainDts) mainDts.appendChild(card);
      else if (left) left.parentNode.insertBefore(card, left.nextSibling);
      else form.parentNode.insertBefore(card, form.nextSibling);
    }

    /* assurance + wholesale box, right under the buy buttons */
    var rows = ['<div class="snm-assure__r">' + I.truck + '<span><b>التوصيل لجميع مدن المملكة</b></span></div>'];
    if (warranty) rows.push('<div class="snm-assure__r">' + I.shield + '<span>الضمان: <b>' + esc(warranty) + '</b></span></div>');
    var wa = waLink('السلام عليكم، أرغب بعرض سعر كمية/جملة لمشروع للمنتج:\n' + name + '\n' + location.origin + location.pathname);
    var box = document.createElement('div');
    box.className = 'snm-assure';
    box.innerHTML = rows.join('') + (wa ? '<a class="snm-wholesale" data-snm="pdp-wholesale" target="_blank" rel="noopener" href="' + esc(wa) + '">' + I.chat + '<span>كمية لمشروع؟ اطلب سعر الجملة</span></a>' : '');
    form.parentNode.insertBefore(box, form.nextSibling);
    box.addEventListener('click', function (e) { if (e.target.closest('[data-snm=pdp-wholesale]')) track('snm_wholesale_click', { snm_place: 'product' }); });
  }

  ready(function () { trustStrip(); productPage(); });
})();
