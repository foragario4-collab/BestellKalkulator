/* Bestell-Kalkulator – Oberfläche */
(function () {
  'use strict';
  var A = window.Android || null;
  var L = window.Logic;
  var app = document.getElementById('app');
  var VERSION = '1.0';

  /* ---------- Dark Mode ---------- */
  function setDark(d) { document.documentElement.classList.toggle('dark', !!d); }
  window.setDark = setDark;
  if (!A && window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    setDark(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', function (e) { setDark(e.matches); });
  }

  /* ---------- Speicher ---------- */
  function emptyDb() { return { v: 1, orders: [], settings: { manual: null }, rate: null }; }
  function load() {
    try {
      var s = A ? A.load() : localStorage.getItem('bk_db');
      if (s) {
        var d = JSON.parse(s);
        if (d && Array.isArray(d.orders)) {
          d.settings = d.settings || { manual: null };
          d.orders.forEach(function (o) { o.persons = o.persons || []; o.persons.forEach(function (p) { p.ov = p.ov || {}; }); });
          return d;
        }
      }
    } catch (e) { }
    return emptyDb();
  }
  var db = load();
  var saveT = null;
  function saveNow() {
    var s = JSON.stringify(db);
    try { if (A) A.save(s); else localStorage.setItem('bk_db', s); } catch (e) { }
  }
  function save(later) {
    clearTimeout(saveT);
    if (later) saveT = setTimeout(saveNow, 400); else saveNow();
  }

  /* ---------- Kataloge ---------- */
  var CAT_WWB = { id: 'wwb', name: 'WWB China', sub: 'Stand 11-23', builtin: true };
  if (!Array.isArray(db.catalogs)) db.catalogs = [];
  function catList() { return [CAT_WWB].concat(db.catalogs); }
  function catById(id) {
    if (!id || id === 'wwb') return CAT_WWB;
    for (var i = 0; i < db.catalogs.length; i++) if (db.catalogs[i].id === id) return db.catalogs[i];
    return CAT_WWB;
  }
  function catOf(o) { return catById(o && o.cat); }
  function useCat(c) { c = c || CAT_WWB; L.useCatalog(c.id, c.builtin ? null : c.products); return c; }
  function catCount(c) { return c.builtin ? (window.PRODUCTS || []).length : (c.products || []).length; }

  /* ---------- Helfer ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayIso() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dObj(iso) { var p = String(iso || todayIso()).split('-'); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); }
  var MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var MONS = ['Jän', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  var WDS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  var WD = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  function dLong(iso) { var d = dObj(iso); return d.getDate() + '. ' + MON[d.getMonth()] + ' ' + d.getFullYear(); }
  function dShort(iso) { var d = dObj(iso); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function dMid(iso) { var d = dObj(iso); return d.getDate() + '. ' + MONS[d.getMonth()]; }
  function wd(iso) { return WD[dObj(iso).getDay()]; }
  function usd(x) { return L.usd(x); }
  function eurFmt(x) {
    if (x == null || isNaN(x)) return '–';
    return x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }
  function rateFmt(r) { return r ? r.toLocaleString('de-DE', { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : '–'; }
  function initials(n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p[1] ? p[1][0] : '')).toUpperCase(); }
  var CHEV = '<svg class="chev" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1.5 1.5 6.5 7l-5 5.5"/></svg>';
  var BACK = '<svg width="13" height="21" viewBox="0 0 13 21" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 2 2.5 10.5l8 8.5"/></svg>';
  var ICON_COPY = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8.5" y="8.5" width="12" height="12" rx="2.5"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/></svg>';
  var ICON_SHARE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6.5A2.5 2.5 0 0 0 4 13.5v5A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-5a2.5 2.5 0 0 0-2.5-2.5H16"/></svg>';
  var ICON_REFRESH = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
  var ICON_REFRESH_S = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v5h-5"/></svg>';
  var ICON_SEARCH = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/></svg>';
  var ICON_PLUS = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';

  var toastT;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }
  function copy(text) {
    if (A && A.copy) { A.copy(text); toast('Kopiert'); return; }
    try { navigator.clipboard.writeText(text).then(function () { toast('Kopiert'); }); } catch (e) { toast('Kopieren nicht möglich'); }
  }
  function share(text) {
    if (A && A.share) { A.share(text); return; }
    if (navigator.share) navigator.share({ text: text }).catch(function () { }); else copy(text);
  }
  function openUrl(u) { if (A && A.openUrl) A.openUrl(u); else window.open(u, '_blank'); }

  /* ---------- Wechselkurs ---------- */
  var rate = db.rate || null; // {v, date, src, t}
  var rateLoading = false;
  function curRate(o) {
    if (o && o.fixRate) return o.fixRate;
    if (db.settings.manual) return db.settings.manual;
    return rate ? rate.v : null;
  }
  function fetchRate() {
    if (rateLoading) return;
    rateLoading = true; updateRateViews();
    if (A && A.fetchRate) { A.fetchRate(); return; }
    var urls = ['https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR', 'https://open.er-api.com/v6/latest/USD'];
    (function next(i) {
      if (i >= urls.length) { window.onRate(0, '', ''); return; }
      fetch(urls[i]).then(function (r) { return r.json(); }).then(function (j) {
        var v = j && j.rates && j.rates.EUR;
        if (v > 0) window.onRate(v, j.date || (j.time_last_update_utc || '').slice(5, 16), i === 0 ? 'EZB' : 'ER-API'); else next(i + 1);
      }).catch(function () { next(i + 1); });
    })(0);
  }
  window.onRate = function (v, date, src) {
    rateLoading = false;
    if (v > 0) {
      rate = { v: Math.round(v * 1e6) / 1e6, date: date || '', src: src || '', t: Date.now() }; db.rate = rate; save();
      var ae = document.activeElement;
      if (sheetOpen || (ae && /INPUT|TEXTAREA/.test(ae.tagName))) {
        updateRateViews();
        var ag = document.querySelector('[data-rate-age]');
        document.querySelectorAll('[data-rate-v]').forEach(function (e) { e.textContent = '1 $ = ' + rateFmt(curRate()) + ' €'; });
        if (ag && !db.settings.manual) ag.textContent = rateAge();
      } else render(true);
    }
    else { updateRateViews(); toast('Kurs nicht geladen – letzter Kurs aktiv'); }
  };
  window.onResume = function () { if (!rate || Date.now() - rate.t > 10 * 60 * 1000) fetchRate(); };
  function rateAge() {
    if (!rate) return 'noch nicht geladen';
    var m = Math.round((Date.now() - rate.t) / 60000);
    var when = m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min.' : 'vor ' + Math.round(m / 60) + ' Std.';
    var ds = '';
    if (rate.date && /^\d{4}-\d{2}-\d{2}$/.test(rate.date)) ds = ' · Stand ' + dShort(rate.date);
    return (rate.src ? rate.src + ' · ' : '') + 'aktualisiert ' + when + ds;
  }
  function rateCard() {
    var manual = db.settings.manual;
    var r = curRate();
    return '<div class="card"><div class="row tap" data-act="refreshRate">' +
      '<div class="main"><div class="t" data-rate-v style="font-weight:600">1 $ = ' + rateFmt(r) + ' €</div><div class="s" data-rate-age>' +
      (manual ? 'Eigener Kurs' : esc(rateAge())) + '</div></div>' +
      '<span class="blue' + (rateLoading ? ' spin' : '') + '" data-rate-icon style="display:flex">' + ICON_REFRESH + '</span></div></div>';
  }
  function rateLine() {
    var r = curRate();
    return '<div class="lsub tap" data-act="refreshRate" style="display:inline-flex;border-radius:8px">' +
      '<span data-rate-v>1 $ = ' + rateFmt(r) + ' €</span><span class="sepd">·</span><span data-rate-src>' + esc(db.settings.manual ? 'Eigener Kurs' : (rate ? (rate.src || 'Live') : 'lädt …')) + '</span>' +
      '<span class="rf' + (rateLoading ? ' spin' : '') + '" data-rate-icon>' + ICON_REFRESH_S + '</span></div>';
  }
  function updateRateViews() {
    document.querySelectorAll('[data-rate-icon]').forEach(function (e) { e.classList.toggle('spin', rateLoading); });
  }

  /* ---------- Berechnung ---------- */
  var OPEN = { unknown: 1, nodose: 1, needdose: 1, askform: 1, confirm: 1, choose: 1, askqty: 1 };
  function applyOrderChanges(items, o) {
    if (!o) return items;
    var sub = o.subst || {}, un = o.unavail || {};
    items.forEach(function (it) {
      if (it.status !== 'ok' || !it.code) return;
      var to = sub[it.code];
      if (to && L.byCode(to)) {
        var np = L.byCode(to), op = L.byCode(it.code);
        it.origCode = it.code; it.code = np.c;
        if (np.s !== op.s || (np.s === 'oil' && it.unit !== 'vial' && it.unit !== 'kit')) it.unit = L.defaultUnit(np, it.unit === 'vial' ? 'vial' : null);
      }
      if (un[it.code]) it.status = 'unavail';
    });
    return items;
  }
  function itemKey(it) { return it.cart ? 'cart|' + it.code + '|' + it.unit : 'l|' + L.lineKey(it.line); }
  function applyPersonChanges(items, p) {
    var chg = p.chg || {}, out = [];
    items.forEach(function (it) {
      it.key = itemKey(it);
      out.push(it);
      if (it.status !== 'ok') return;
      var c = chg[it.key]; if (!c) return;
      if (c.type === 'del') { it.status = 'removed'; return; }
      var np = c.type === 'rep' ? L.byCode(c.to) : null;
      if (!np) return;
      it.status = 'removed'; it.repTo = np.c;
      out.push({ status: 'ok', code: np.c, qty: c.q != null ? c.q : (np.s === 'raw' ? 100 : it.qty), unit: c.u || L.defaultUnit(np), line: it.line, cart: it.cart, repOf: it.code, key: it.key, isRep: true });
    });
    return out;
  }
  function personItems(p, o) {
    return applyPersonChanges(applyOrderChanges(L.parseText(p.text || '', p.ov).concat(cartItems(p)), o), p);
  }
  /* Menge pro Code in der ganzen Bestellung (für den 10+ Preis) */
  function orderQty(o) {
    var m = {};
    if (!o) return m;
    o.persons.forEach(function (pp) {
      personItems(pp, o).forEach(function (i) { if (i.status === 'ok' && (i.unit === 'kit' || i.unit === 'bottle')) m[i.code] = (m[i.code] || 0) + i.qty; });
    });
    return m;
  }
  /* 10+ Rabatt, den diese Person durch die Sammelbestellung bekommen kann */
  function tierOffers(items, o) {
    var oq = orderQty(o), own = {}, out = [];
    items.forEach(function (i) { if (i.status === 'ok' && (i.unit === 'kit' || i.unit === 'bottle')) own[i.code] = (own[i.code] || 0) + i.qty; });
    Object.keys(own).forEach(function (c) {
      var pr = L.byCode(c);
      if (!pr || (pr.s !== 'pep' && pr.s !== 'oral') || pr.p[1] == null || pr.p[0] == null || pr.p[1] >= pr.p[0]) return;
      if (own[c] >= 10 || (oq[c] || 0) < 10) return;
      out.push({ code: c, qty: own[c], total: oq[c], old: L.round2(pr.p[0] * own[c]), neu: L.round2(pr.p[1] * own[c]), unit: pr.s === 'oral' ? 'bottle' : 'kit' });
    });
    return out;
  }
  function personCalc(p, o) {
    if (!o) o = findOrderOf(p);
    useCat(catOf(o));
    var items = personItems(p, o);
    var offers = tierOffers(items, o), force = {}, dec = p.tierDec || {};
    offers.forEach(function (f) { f.dec = dec[f.code] || null; if (f.dec === 'yes') force[f.code] = true; });
    var priced = L.priceItems(items, { forceTier: force });
    var remItems = items.filter(function (i) { return i.status === 'removed' || i.status === 'unavail'; });
    var removed = L.priceItems(remItems.map(function (i) { return { status: 'ok', code: i.code, qty: i.qty, unit: i.unit }; })).lines;
    removed.forEach(function (l) { remItems.forEach(function (i) { if (i.code === l.p.c) { if (i.repTo) l.repTo = i.repTo; if (i.status === 'unavail') l.unav = true; } }); });
    var issues = items.filter(function (i) { return OPEN[i.status]; }).length;
    var count = items.filter(function (i) { return i.status === 'ok'; }).length;
    var adj = adjSum(p.adj);
    var end = L.round2(priced.total + adj);
    return { items: items, priced: priced, removed: removed, issues: issues, count: count, adj: adj, end: end, pay: payInfo(p, o, end), offers: offers, tierOpen: offers.filter(function (f) { return !f.dec; }) };
  }
  function findOrderOf(p) {
    for (var i = 0; i < db.orders.length; i++) if (db.orders[i].persons.indexOf(p) >= 0) return db.orders[i];
    return null;
  }
  /* Zahlungen: in Euro gerechnet (Dollar-Zahlungen werden mit dem Kurs umgerechnet) */
  function payInfo(p, o, endUsd) {
    var r = curRate(o) || 0;
    var totalEur = L.round2(endUsd * r), paid = 0;
    var refunded = false;
    (p.pays || []).forEach(function (x) {
      var v = x.cur === 'USD' ? (Number(x.amt) || 0) * r : (Number(x.amt) || 0);
      if (x.kind === 'refund') { paid -= v; refunded = true; } else paid += v;
    });
    paid = L.round2(paid);
    var legacy = p.paid && !(p.pays || []).length;
    var open = legacy ? 0 : L.round2(totalEur - paid);
    var state = endUsd <= 0 ? 'none' : (open <= 0.005 ? 'paid' : (paid > 0 ? 'part' : 'open'));
    if (open < -0.005 && !legacy) state = 'back';
    return { totalEur: totalEur, paid: legacy ? totalEur : paid, open: open < 0 && !legacy ? open : Math.max(0, open), over: open < -0.005 && !legacy, back: open < -0.005 && !legacy ? L.round2(-open) : 0, state: state, rate: r, settled: refunded && state === 'paid' };
  }
  function defShip() { var v = db.settings.shipping; return v != null && !isNaN(v) ? v : 50; }
  function shipOf(o) { return o.shipping != null && !isNaN(o.shipping) ? o.shipping : defShip(); }
  function adjSum(list) {
    var t = 0;
    (list || []).forEach(function (a) { t += (Number(a.amt) || 0) * (a.sign < 0 ? -1 : 1); });
    return L.round2(t);
  }
  function numIn(v) { var x = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isNaN(x) ? 0 : x; }
  function numOut(x) { return x ? String(L.round2(x)).replace('.', ',') : ''; }
  function orderCalc(o) {
    useCat(catOf(o));
    var all = [], persons = [], sum = 0, issues = 0;
    o.persons.forEach(function (p) {
      var c = personCalc(p, o);
      persons.push({ p: p, c: c });
      sum += c.priced.total; issues += c.issues;
      all = all.concat(c.items);
    });
    var agg = L.priceItems(all);
    var unav = L.priceItems(all.filter(function (i) { return i.status === 'unavail'; }).map(function (i) { return { status: 'ok', code: i.code, qty: i.qty, unit: i.unit }; }));
    var ship = shipOf(o), adj = adjSum(o.adj);
    var paid = 0, open = 0, back = 0;
    persons.forEach(function (x) { paid += x.c.pay.paid; open += Math.max(0, x.c.pay.open); back += x.c.pay.back || 0; });
    return { persons: persons, agg: agg, unav: unav, sumPersons: L.round2(sum), issues: issues, ship: ship, adj: adj, end: L.round2(agg.total + ship + adj), paid: L.round2(paid), open: L.round2(open), back: L.round2(back) };
  }

  /* ---------- Navigation ---------- */
  var state = { tab: 'orders', stack: [{ v: 'orders' }], anim: '', priceQ: '', priceSec: 'all', shopQ: '', shopSec: 'pep' };
  function top() { return state.stack[state.stack.length - 1]; }
  function push(v) { state.stack.push(v); state.anim = 'push'; render(); window.scrollTo(0, 0); }
  function pop() {
    if (state.stack.length > 1) { state.stack.pop(); state.anim = 'pop'; render(); window.scrollTo(0, 0); return true; }
    return false;
  }
  function findOrder(id) { for (var i = 0; i < db.orders.length; i++) if (db.orders[i].id === id) return db.orders[i]; return null; }
  function findPerson(o, id) { if (!o) return null; for (var i = 0; i < o.persons.length; i++) if (o.persons[i].id === id) return o.persons[i]; return null; }

  window.appBack = function () {
    if (sheetOpen) { closeSheet(); return true; }
    if (state.tab !== 'orders') { setTab('orders'); return true; }
    return pop();
  };

  function setTab(t) {
    state.tab = t; state.anim = '';
    document.querySelectorAll('#tabbar button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === t); });
    render(); window.scrollTo(0, 0);
  }

  /* ---------- Rendern ---------- */
  function renderCat() {
    if (state.tab === 'prices') return catById(state.priceCat);
    if (state.tab === 'orders') { var t = top(), id = t.id || t.oid; if (id && t.v !== 'orders') return catOf(findOrder(id)); }
    return CAT_WWB;
  }
  function render(keepScroll) {
    var y = window.scrollY;
    var html, rc = useCat(renderCat());
    if (state.tab === 'prices') html = vPrices();
    else if (state.tab === 'settings') html = vSettings();
    else {
      var t = top();
      if (t.v === 'order') html = vOrder(t);
      else if (t.v === 'person') html = vPerson(t);
      else if (t.v === 'shop') html = vShop(t);
      else if (t.v === 'recon') html = vRecon(t);
      else html = vOrders();
    }
    var cls = keepScroll ? 'screen' : 'screen' + (state.anim ? ' ' + state.anim : '');
    if (keepScroll) cls = 'screen noanim';
    useCat(rc);
    var shopOn = state.tab === 'orders' && top().v === 'shop';
    document.body.classList.toggle('shopmode', shopOn);
    app.innerHTML = '<div class="' + cls + '"' + (keepScroll ? ' style="animation:none"' : '') + '>' + html + '</div>';
    state.anim = '';
    if (keepScroll) window.scrollTo(0, y);
    afterRender();
    onScroll();
  }

  function navBar(backLabel, title, actHtml) {
    return '<div class="nav" id="nav">' +
      (backLabel ? '<button class="back" data-act="back">' + BACK + '<span style="overflow:hidden;text-overflow:ellipsis">' + esc(backLabel) + '</span></button>' : '<span></span>') +
      '<div class="ntitle">' + esc(title || '') + '</div>' + (actHtml || '<span></span>') + '</div>';
  }

  /* Bestellungen */
  function vOrders() {
    var h = navBar('', 'Bestellungen', '<button class="act" data-act="newOrder" aria-label="Neue Bestellung">' + ICON_PLUS + '</button>');
    h += ptrHtml();
    h += '<div class="lt">Bestellungen</div>';
    h += '<div style="padding:0 0 0 0">' + rateLine() + '</div>';
    if (!db.orders.length) {
      h += '<div class="empty"><div class="ic"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="14" y="8" width="36" height="48" rx="7"/><path d="M23 22h18M23 31h18M23 40h11"/></svg></div>' +
        '<b>Keine Bestellungen</b>Lege eine Sammelbestellung an und füge die Personen mit ihrem Bestelltext hinzu.</div>';
      h += '<div class="btnrow" style="margin:22px 60px 0"><button class="btn primary" data-act="newOrder">Neue Bestellung</button></div>';
      return h;
    }
    var sorted = db.orders.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || '') || (b.created || 0) - (a.created || 0); });
    var groups = {}, keys = [];
    sorted.forEach(function (o) {
      var d = dObj(o.date), k = MON[d.getMonth()] + ' ' + d.getFullYear();
      if (!groups[k]) { groups[k] = []; keys.push(k); }
      groups[k].push(o);
    });
    keys.forEach(function (k, gi) {
      h += '<div class="sec"' + (gi === 0 ? ' style="margin-top:22px"' : '') + '><div class="sh">' + esc(k) + '</div><div class="card">';
      groups[k].forEach(function (o) {
        var c = orderCalc(o), r = curRate(o), d = dObj(o.date);
        var parts = [];
        if (o.tracking) {
          var tc = o.trackInfo && o.trackInfo.ok && o.trackInfo.id === trackIdOf(o.tracking) ? trkState(o.trackInfo).color : 'var(--sub)';
          parts.push('<span class="trs" style="color:' + tc + ';font-weight:500">' + esc(trackShort(o)) + '</span>');
        }
        if (c.issues) parts.push('<span class="warnc">' + c.issues + (c.issues === 1 ? ' Frage' : ' Fragen') + '</span>');
        if (c.open > 0.005) parts.push('<span class="warnc">' + eurFmt(c.open) + ' offen</span>');
        var sub;
        if (o.tracking) {
          var rest = parts.slice(1, 3);
          sub = parts[0] + '</div><div class="tagline">' + (rest.length ? rest.join('<span class="sepd">·</span>') : esc(o.persons.length + (o.persons.length === 1 ? ' Person' : ' Personen')));
        } else {
          if (parts.length < 2) parts.unshift(esc(o.persons.length + (o.persons.length === 1 ? ' Person' : ' Personen')));
          sub = parts.slice(0, 2).join('<span class="sepd">·</span>');
        }
        h += '<div class="row tap ind" data-act="openOrder" data-id="' + o.id + '">' +
          '<div class="dtile"><span>' + WDS[d.getDay()] + '</span><b>' + d.getDate() + '</b></div>' +
          '<div class="main"><div class="t">' + esc(o.title || dLong(o.date)) + '</div><div class="tagline">' + sub + '</div></div>' +
          '<div class="right"><div class="t">' + usd(c.end) + '</div><div class="s">' + (r ? eurFmt(c.end * r) : '–') + '</div></div>' + CHEV + '</div>';
      });
      h += '</div></div>';
    });
    h += '<div class="spacer"></div>';
    return h;
  }

  /* Eine Bestellung */
  function vOrder(t) {
    var o = findOrder(t.id);
    if (!o) { state.stack = [{ v: 'orders' }]; return vOrders(); }
    var c = orderCalc(o), r = curRate(o);
    var h = navBar('Zurück', dShort(o.date), '<button class="act" data-act="editOrder">Ändern</button>');
    h += '<div class="lt tap" data-act="editOrder">' + esc(dLong(o.date)) + '</div>';
    h += '<div class="lsub">' + esc(wd(o.date)) + (o.title ? ' · ' + esc(o.title) : '') + (db.catalogs.length ? ' · ' + esc(catOf(o).name) : '') + '</div>';

    // Total
    var npos = 0; c.persons.forEach(function (x) { npos += x.c.count; });
    h += '<div class="sec" style="margin-top:18px"><div class="card"><div class="hero">' +
      '<div class="l">Total</div><div class="big" data-tot="endUsd">' + usd(c.end) + '</div>' +
      '<div class="eur" data-tot="endEurA">' + (r ? eurFmt(c.end * r) : '– €') + '</div>' +
      '<div class="meta">' + o.persons.length + (o.persons.length === 1 ? ' Person' : ' Personen') + '<span class="sepd">·</span>' + npos + (npos === 1 ? ' Position' : ' Positionen') + (c.issues ? '<span class="sepd">·</span><span class="warnc">' + c.issues + ' Fragen</span>' : '') + '</div></div>' +
      (o.persons.length ? '<div class="paybar"><div><span class="l">Bezahlt</span><span class="v okc">' + eurFmt(c.paid) + '</span></div><div><span class="l">Offen</span><span class="v' + (c.open > 0.005 ? ' warnc' : '') + '">' + eurFmt(c.open) + '</span></div>' + (c.back > 0.005 ? '<div><span class="l">Zurück</span><span class="v blue">' + eurFmt(c.back) + '</span></div>' : '') + '</div>' : '') +
      '<div class="row"><div class="main"><div class="t" style="font-size:16px">Kurs fixieren</div><div class="s">' +
      (o.fixRate ? '1 $ = ' + rateFmt(o.fixRate) + ' € (fixiert)' : '1 $ = ' + rateFmt(r) + ' € (live)') + '</div></div>' +
      '<button class="sw' + (o.fixRate ? ' on' : '') + '" data-act="toggleFix" aria-label="Kurs fixieren"></button></div></div></div>';

    // Personen
    h += '<div class="sec"><div class="sh">Personen</div><div class="card">';
    c.persons.forEach(function (x) {
      var p = x.p, pc = x.c;
      var sub = esc(pc.count + (pc.count === 1 ? ' Position' : ' Positionen'));
      if (pc.issues) sub = '<span class="warnc">' + pc.issues + (pc.issues === 1 ? ' Frage offen' : ' Fragen offen') + '</span>';
      if (pc.tierOpen.length) sub = '<span class="okc">● Rabatt verfügbar</span>';
      if (!p.text && !(p.cart || []).length) sub = 'Noch nichts bestellt';
      var paySub = pc.pay.state === 'back' ? '<span class="blue">' + eurFmt(pc.pay.back) + ' zurück</span>' : pc.pay.state === 'paid' ? '<span class="okc">✓ ' + (pc.pay.settled ? 'beglichen' : 'bezahlt') + '</span>' :
        (pc.pay.state === 'open' || pc.pay.state === 'part') ? '<span class="warnc">' + eurFmt(pc.pay.open) + ' offen</span>' : (r ? eurFmt(pc.end * r) : '–');
      h += '<div class="row tap ind" data-act="openPerson" data-id="' + p.id + '"><div class="avatar">' + esc(initials(p.name)) + '</div>' +
        '<div class="main"><div class="t">' + esc(p.name) + '</div><div class="tagline">' + sub + '</div></div>' +
        '<div class="right"><div class="t">' + usd(pc.end) + '</div><div class="s">' + paySub + '</div></div>' + CHEV + '</div>';
    });
    h += '<div class="row tap" data-act="addPerson"><div class="main"><div class="t blue">Person hinzufügen</div></div></div>';
    h += '</div></div>';

    // Gesamtbestellung (so wie sie kopiert wird)
    if (c.agg.lines.length) {
      var save10 = L.round2(c.sumPersons - c.agg.total);
      h += summaryBlock('order', 'Alles zusammen', c.agg.lines, c.agg.total, c.ship, o.adj, c.end, r, save10 > 0.005 ? save10 : 0);
      if (c.agg.missing.length) h += '<div class="sf orange">Ohne Preis in der Liste: ' + esc(c.agg.missing.join(', ')) + '</div>';
      h += '<div class="sf">Tippe auf ein Produkt, um es als nicht verfügbar zu markieren oder zu ersetzen.</div>';
      h += '<div class="btnrow"><button class="btn" data-act="copyOrder">' + ICON_COPY + 'Kopieren</button><button class="btn" data-act="shareOrder">' + ICON_SHARE + 'Teilen</button></div>';
      var rc = o.supplierText ? reconCalc(o) : null;
      h += '<div class="sec" style="margin-top:22px"><div class="card"><div class="row tap" data-act="openRecon"><span class="ti-s">' + ICON_SCALE + '</span>' +
        '<div class="main"><div class="t">Abgleich mit Lieferant</div><div class="s">' +
        (!rc ? 'Rechnung einfügen und vergleichen' : rc.diffs ? '<span class="warnc">' + rc.diffs + (rc.diffs === 1 ? ' Unterschied' : ' Unterschiede') + '</span>' : '<span class="okc">✓ Alles stimmt</span>') +
        '</div></div>' + CHEV + '</div></div></div>';
    }

    if (c.unav.lines.length) {
      h += '<div class="sec"><div class="sh">Nicht verfügbar</div><div class="card"><div class="rcpt">';
      c.unav.lines.forEach(function (l) {
        h += '<div class="rc tap" data-act="aggItem" data-code="' + esc(l.p.c) + '" style="margin:0 -16px;padding:6px 16px"><span class="c strike">' + esc(l.p.c) + '</span><span class="q strike">' + esc(L.fmtQ(l.qty) + ' ' + L.unitLabel(l.unit, l.qty)) + '</span><span class="p red" style="font-weight:500;font-size:14px">nicht verfügbar</span></div>';
      });
      h += '</div></div><div class="sf">Wird bei allen Personen nicht berechnet. Antippen zum Rückgängigmachen.</div></div>';
    }
    if (o.subst && Object.keys(o.subst).length) {
      h += '<div class="sec"><div class="sh">Ersetzt</div><div class="card">';
      Object.keys(o.subst).forEach(function (from) {
        var fp = L.byCode(from), tp = L.byCode(o.subst[from]); if (!fp || !tp) return;
        h += '<div class="row tap" data-act="aggItem" data-code="' + esc(tp.c) + '" data-from="' + esc(from) + '"><div class="main"><div class="t" style="font-size:16px">' + esc(from) + ' → ' + esc(tp.c) + '</div><div class="s">' + esc(shortName(fp)) + ' → ' + esc(shortName(tp)) + '</div></div>' + CHEV + '</div>';
      });
      h += '</div></div>';
    }

    // Sendung
    h += trackingBlock(o, 'order');

    h += '<div class="sec"><div class="card"><div class="row tap" data-act="deleteOrder"><div class="main"><div class="t red" style="text-align:center">Bestellung löschen</div></div></div></div></div>';
    h += '<div class="spacer"></div>';
    return h;
  }

  /* ---------- DHL Sendungsstatus ---------- */
  var trackBusy = {};
  function trackIdOf(v) {
    v = String(v || '').trim(); if (!v) return '';
    var m = v.match(/[?&](?:tracking-id|piececode|idc|AWB|trackingNumber)=([^&#\s]+)/i);
    if (m) return decodeURIComponent(m[1]).split(',')[0].replace(/\s+/g, '');
    if (/^https?:/i.test(v)) { var m2 = v.match(/([A-Z0-9]{10,})\b(?!.*[A-Z0-9]{10,})/i); return m2 ? m2[1] : ''; }
    return v.replace(/\s+/g, '');
  }
  function fetchTrack(target, force) {
    if (!target || !target.tracking) return;
    var id = trackIdOf(target.tracking), key = (db.settings.dhlKey || '').trim();
    if (!id || trackBusy[id]) return;
    if (!key && !(A && A.trackWeb)) return;
    var ti = target.trackInfo;
    if (!force && ti && ti.id === id && Date.now() - ti.at < 45000) return;
    trackBusy[id] = true; updateTrackSpin();
    setTimeout(function () { if (trackBusy[id]) { trackBusy[id] = false; updateTrackSpin(); } }, 60000);
    if (!key) { A.trackWeb(id); return; }
    if (A && A.trackDhl) { A.trackDhl(id, key); return; }
    fetch('https://api-eu.dhl.com/track/shipments?trackingNumber=' + encodeURIComponent(id) + '&language=de', { headers: { 'DHL-API-Key': key } })
      .then(function (r) { return r.text().then(function (t) { window.onTrack(id, r.status, t); }); })
      .catch(function () { window.onTrack(id, -1, ''); });
  }
  function updateTrackSpin() {
    document.querySelectorAll('[data-trkspin]').forEach(function (e) { e.classList.toggle('spin', !!trackBusy[e.dataset.trkspin]); });
  }
  function addrOf(loc) { var a = loc && loc.address; return a ? (a.addressLocality || a.countryCode || '') : ''; }
  function ccOf(loc) { var a = loc && loc.address; return a ? String(a.countryCode || '').toUpperCase() : ''; }
  /* Antwort von dhl.de (Paket Deutschland) ins gleiche Format bringen */
  function parseDhlDe(body, info) {
    var j = JSON.parse(body), sd = j.sendungen && j.sendungen[0] && j.sendungen[0].sendungsdetails;
    if (!sd) { info.err = (j.sendungen && j.sendungen[0] && j.sendungen[0].sendungsinfo && j.sendungen[0].sendungsinfo.sendungsrichtung) ? 'Noch keine Daten' : 'DHL kennt diese Nummer (noch) nicht'; return; }
    var sv = sd.sendungsverlauf || {};
    var evs = (sv.events || []).map(function (e) { return { ts: e.datum || '', text: e.status || e.ruecksendung || '', place: e.ort || '', code: '' }; });
    evs.sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
    info.ok = true;
    info.text = sv.aktuellerStatus || sv.kurzStatus || (evs[0] && evs[0].text) || '';
    info.ts = sv.datumAktuellerStatus || (evs[0] && evs[0].ts) || '';
    info.place = evs[0] ? evs[0].place : '';
    var f = Number(sv.fortschritt) || 0, max = Number(sv.maximalFortschritt) || 5;
    info.code = sd.istZugestellt || (max && f >= max) ? 'delivered' : (sv.farbe === 'red' || /problem|fehl|nicht zugestellt/i.test(info.text)) ? 'failure' : f > 0 ? 'transit' : 'pre-transit';
    var zu = sd.zustellung || {};
    info.eta = zu.zustellzeitfensterBis || zu.zustellzeitfensterVon || '';
    info.events = evs.slice(0, 20);
    info.src = 'dhl.de';
  }
  window.onTrack = function (id, code, body, src) {
    trackBusy[id] = false;
    var info = { id: id, at: Date.now(), ok: false };
    if (code === 200 && src === 'de') {
      try { parseDhlDe(body, info); } catch (e) { info.err = 'Antwort von DHL nicht lesbar'; }
    } else if (code === 200) {
      try {
        var j = JSON.parse(body), sh = j.shipments && j.shipments[0];
        if (sh) {
          var st = sh.status || {};
          info.ok = true;
          info.code = st.statusCode || 'unknown';
          info.text = st.description || st.status || '';
          info.place = addrOf(st.location);
          info.ts = st.timestamp || '';
          info.eta = sh.estimatedTimeOfDelivery || '';
          info.service = sh.service || '';
          info.dest = ccOf(sh.destination); info.origin = ccOf(sh.origin);
          info.cc = ccOf(st.location);
          info.events = (sh.events || []).slice(0, 20).map(function (e) { return { ts: e.timestamp || '', text: e.description || e.status || '', place: addrOf(e.location), cc: ccOf(e.location), code: e.statusCode || '' }; });
        } else info.err = 'Keine Daten zu dieser Nummer';
      } catch (e) { info.err = 'Antwort von DHL nicht lesbar'; }
    } else if (code === 401 || code === 403) info.err = 'DHL-Schlüssel ungültig – bitte in den Einstellungen prüfen';
    else if (code === 404) info.err = 'DHL kennt diese Nummer (noch) nicht';
    else if (code === 429) info.err = 'Zu viele Abfragen – bitte später nochmal';
    else if (code === -3) info.err = 'Status konnte nicht von der DHL-Seite gelesen werden';
    else info.err = code === -1 ? 'Keine Verbindung zu DHL' : 'DHL antwortet nicht (Fehler ' + code + ')';
    db.orders.forEach(function (o) {
      [o].concat(o.persons).forEach(function (t) {
        if (t.tracking && trackIdOf(t.tracking) === id) {
          if (!info.ok && t.trackInfo && t.trackInfo.ok && t.trackInfo.id === id) { t.trackInfo.err = info.err; t.trackInfo.errAt = info.at; }
          else t.trackInfo = info;
        }
      });
    });
    save();
    var ae = document.activeElement;
    if (state.tab === 'orders' && !sheetOpen && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) render(true);
    else updateTrackSpin();
  };
  var TRK = {
    'pre-transit': { label: 'Angekündigt', step: 0, color: 'var(--sub)' },
    'transit': { label: 'Unterwegs', step: 1, color: 'var(--blue)' },
    'delivered': { label: 'Zugestellt', step: 4, color: 'var(--green)' },
    'failure': { label: 'Problem', step: 1, color: 'var(--red)' },
    'unknown': { label: 'Unbekannt', step: 0, color: 'var(--sub)' }
  };
  var TRK_LABS = ['Angekündigt', 'Unterwegs', 'Zielland', 'Zustellung', 'Zugestellt'];
  var RX_HOME = /austria|österreich|oesterreich|\bAT\b|wien|vienna|graz|linz|salzburg|innsbruck|klagenfurt|st\.? ?pölten|wels|villach/i;
  var RX_ARRIVE = /zielland|bestimmungsland|destination country|country of destination|arrived at (?:the )?destination|eingang im ziel|im ziel(?:land|gebiet)? eingetroffen|import/i;
  var RX_CUSTOMS = /zoll|customs|clearance|verzoll|einfuhr/i;
  var RX_CLEARED = /freigegeben|abgeschlossen|cleared|released|complete/i;
  var RX_OUT = /in zustellung|zustellfahrzeug|zur zustellung|out for delivery|with delivery courier|delivery vehicle|wird heute zugestellt/i;
  var RX_PICK = /abgeholt|picked up|eingeliefert|übernommen|processed at .*(origin)/i;
  var RX_ANN = /angekündigt|ankündigung|elektronisch (?:an|über)|announced|information received|sendungsinformation|data (?:received|transmitted)|daten\b.*(?:übermittelt|erhalten)|auftragsdaten|sendungsdaten|label (?:created|printed)|awaiting (?:collection|pickup)|wird vorbereitet/i;
  /* Liegt dieses Ereignis schon im Zielland? */
  function evArrived(ti, e) {
    var dest = ti.dest || 'AT';
    if (e.cc) return e.cc === dest && ti.origin !== dest;
    if (RX_ARRIVE.test(e.text)) return true;
    return dest === 'AT' && RX_HOME.test(e.place || '');
  }
  function trkState(ti) {
    var m = TRK[ti.code] || TRK.unknown, step = m.step, label = m.label;
    if (ti.code === 'delivered' || ti.code === 'failure') return { step: step, label: label, color: m.color };
    var evs = (ti.events && ti.events.length) ? ti.events : [{ text: ti.text || '', place: ti.place || '', cc: ti.cc || '' }];
    var last = evs[0], lastTxt = ti.text || last.text || '';
    var arrived = evs.some(function (e) { return evArrived(ti, e); });
    if (RX_OUT.test(lastTxt)) { step = 3; label = 'In Zustellung'; }
    else if (RX_ANN.test(lastTxt) && !arrived) { return { step: 0, label: 'Angekündigt', color: 'var(--sub)' }; }
    else if (arrived) {
      step = 2; label = 'Im Zielland eingetroffen';
      if (RX_CUSTOMS.test(lastTxt)) label = RX_CLEARED.test(lastTxt) ? 'Verzollt' : 'Beim Zoll';
    } else if (ti.code === 'transit' || evs.length > 1) {
      step = Math.max(step, 1);
      label = RX_CUSTOMS.test(lastTxt) ? 'Beim Zoll (Ausfuhr)' : RX_PICK.test(lastTxt) && evs.length <= 2 ? 'Abgeholt' : 'Unterwegs';
    }
    return { step: step, label: label, color: m.color === 'var(--sub)' && step > 0 ? 'var(--blue)' : m.color };
  }
  function tsFmt(ts) {
    if (!ts) return '';
    var d = new Date(ts); if (isNaN(d)) return '';
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '. ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function agoFmt(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? 'vor ' + m + ' Min.' : m < 1440 ? 'vor ' + Math.round(m / 60) + ' Std.' : 'vor ' + Math.round(m / 1440) + ' Tagen'; }
  function trackShort(t) {
    var ti = t && t.trackInfo;
    if (!t || !t.tracking) return '';
    if (!ti || !ti.ok || ti.id !== trackIdOf(t.tracking)) return 'Versendet';
    var l = trkState(ti).label;
    return { 'Im Zielland eingetroffen': 'Im Zielland', 'Beim Zoll (Ausfuhr)': 'Beim Zoll' }[l] || l;
  }
  function trackStatusHtml(target, scope) {
    var id = trackIdOf(target.tracking), ti = target.trackInfo, key = (db.settings.dhlKey || '').trim();
    if (!id) return '';
    if (!key && !(A && A.trackWeb)) return '<div class="trk-hint tap" data-act="tab" data-tab="settings"><span class="ti-s">' + ICON_TRUCK + '</span><div><b>Sendungsstatus in der App anzeigen</b><small>Dafür einmal den kostenlosen DHL-Schlüssel in den Einstellungen eintragen.</small></div>' + CHEV + '</div>';
    if (!ti || ti.id !== id) return '<div class="trk-hint"><span class="ti-s"><span data-trkspin="' + esc(id) + '" class="' + (trackBusy[id] ? 'spin' : '') + '" style="display:flex">' + ICON_REFRESH_S + '</span></span><div><b>Status wird geladen …</b><small>' + esc(id) + '</small></div></div>';
    if (!ti.ok) return '<div class="trk-hint"><span class="ti-s" style="background:var(--tintO);color:var(--orange)">!</span><div><b>Kein Status</b><small>' + esc(ti.err || '') + '</small></div>' +
      '<button class="blue" data-act="trackRefresh" data-scope="' + scope + '" style="display:flex;flex:none;padding:6px"><span data-trkspin="' + esc(id) + '" class="' + (trackBusy[id] ? 'spin' : '') + '" style="display:flex">' + ICON_REFRESH + '</span></button></div>';
    var S = trkState(ti);
    var h = '<div class="trk">' +
      '<div class="trk-top"><div class="trk-st" style="color:' + S.color + '">' + esc(S.label) + '</div>' +
      '<button class="blue" data-act="trackRefresh" data-scope="' + scope + '" style="display:flex;padding:4px" aria-label="Aktualisieren"><span data-trkspin="' + esc(id) + '" class="' + (trackBusy[id] ? 'spin' : '') + '" style="display:flex">' + ICON_REFRESH + '</span></button></div>' +
      '<div class="trk-txt">' + esc(ti.text || '') + '</div>' +
      '<div class="trk-meta">' + esc([ti.place, tsFmt(ti.ts)].filter(Boolean).join(' · ')) + '</div>';
    if (ti.code !== 'failure') {
      h += '<div class="trk-bar">';
      TRK_LABS.forEach(function (lab, i) {
        h += '<div class="seg' + (i <= S.step ? ' on' : '') + '" style="' + (i <= S.step ? 'background:' + S.color : '') + '"></div>';
      });
      h += '</div><div class="trk-labs">' + TRK_LABS.map(function (l, i) { return '<span' + (i === S.step ? ' class="cur"' : '') + '>' + l + '</span>'; }).join('') + '</div>';
    }
    if (ti.eta && ti.code !== 'delivered') h += '<div class="trk-meta" style="margin-top:8px">Voraussichtlich: ' + esc(tsFmt(ti.eta) || ti.eta) + '</div>';
    if (ti.events && ti.events.length > 1) {
      h += '<details class="trk-ev"><summary>Verlauf (' + ti.events.length + ')</summary>';
      ti.events.forEach(function (e, i) {
        h += '<div class="ev' + (i === 0 ? ' first' : '') + '"><span class="dot2"></span><div><b>' + esc(e.text) + '</b><small>' + esc([e.place, tsFmt(e.ts)].filter(Boolean).join(' · ')) + '</small></div></div>';
      });
      h += '</details>';
    }
    h += '<div class="trk-foot">Aktualisiert ' + esc(agoFmt(ti.at)) + (ti.err ? ' · <span class="warnc">' + esc(ti.err) + '</span>' : '') + '</div></div>';
    return h;
  }
  function trackingBlock(target, scope) {
    var val = target ? target.tracking : '';
    var has = !!(val && String(val).trim());
    return '<div class="sec"><div class="sh">Sendung</div><div class="card">' + (has ? trackStatusHtml(target, scope) : '') + '<div class="row">' +
      '<input class="inp" data-inp="tracking" data-scope="' + scope + '" placeholder="DHL-Trackingnummer oder Link" value="' + esc(val || '') + '" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<button class="blue" data-act="pasteTracking" data-scope="' + scope + '" style="font-size:15px;font-weight:500;flex:none' + (has ? ';display:none' : '') + '">Einfügen</button>' +
      '</div><div class="row tap" data-act="openDhl" data-scope="' + scope + '" style="' + (has ? '' : 'opacity:.4;pointer-events:none') + '" data-dhlrow="' + scope + '">' +
      '<div class="main"><div class="t blue">Bei DHL öffnen</div></div>' + CHEV + '</div></div></div>';
  }

  /* Eine Person */
  function vPerson(t) {
    var o = findOrder(t.oid), p = findPerson(o, t.pid);
    if (!p) { state.stack.pop(); return vOrder(top()); }
    var h = navBar(dMid(o.date), p.name, '<button class="act" data-act="renamePerson">Name</button>');
    h += '<div class="lt tap" data-act="renamePerson">' + esc(p.name) + '</div>';
    h += '<div class="lsub">Bestellung vom ' + esc(dShort(o.date)) + '</div>';
    h += '<div class="tiles"><button class="tile" data-act="pasteText"><span class="ti">' + ICON_PASTE + '</span><b>Text einfügen</b><small>Aus WhatsApp & Co.</small></button>' +
      '<button class="tile" data-act="openShop"><span class="ti">' + ICON_BAG + '</span><b>Shop öffnen</b><small>Person sucht selbst aus</small></button></div>';
    h += '<div class="sec" style="margin-top:22px"><div class="sh"><span>Bestelltext</span></div>' +
      '<div class="card"><textarea class="ta" id="ptext" data-inp="ptext" placeholder="Bestellung hier einfügen, z. B.&#10;2x Reta 10mg&#10;BPC 157 5mg 3 Kits&#10;Anavar 10mg 2 Dosen" spellcheck="false" autocapitalize="none">' + esc(p.text || '') + '</textarea></div></div>';
    h += '<div id="poffer">' + offerBlock(o, p) + '</div>';
    h += '<div id="pres">' + personResult(o, p) + '</div>';
    h += '<div id="ppay">' + payBlock(o, p) + '</div>';
    h += trackingBlock(p, 'person');
    h += '<div class="sec"><div class="card"><div class="row tap" data-act="deletePerson"><div class="main"><div class="t red" style="text-align:center">Person entfernen</div></div></div></div></div>';
    h += '<div class="spacer"></div>';
    return h;
  }

  function offerBlock(o, p) {
    var c = personCalc(p, o), open = c.tierOpen;
    var h = '';
    if (open.length) {
      var sv = 0; open.forEach(function (f) { sv += f.old - f.neu; });
      h += '<div class="offer"><div class="of-h"><span class="of-i">%</span><div><b>10+ Rabatt verfügbar</b><small>Zusammen mit den anderen Personen wird der 10+ Preis erreicht.</small></div></div>';
      open.forEach(function (f) {
        h += '<div class="of-r"><span class="c">' + esc(f.code) + '</span><span class="q">' + esc(L.fmtQ(f.qty) + ' ' + L.unitLabel(f.unit, f.qty)) + ' · zusammen ' + esc(L.fmtQ(f.total)) + '</span>' +
          '<span class="p"><s>' + usd(f.old) + '</s> ' + usd(f.neu) + '</span></div>';
      });
      h += '<div class="of-s">Ersparnis für ' + esc(p.name) + ': <b>' + usd(L.round2(sv)) + '</b></div>' +
        '<div class="of-b"><button class="btn plain" data-act="tierNo">Nein</button><button class="btn primary" data-act="tierYes">Rabatt anwenden</button></div></div>';
    } else if (c.offers.some(function (f) { return f.dec; })) {
      var yes = c.offers.filter(function (f) { return f.dec === 'yes'; }).length;
      h += '<div class="sf tap" data-act="tierReset" style="padding-top:14px">' + (yes ? '<span class="okc">✓ 10+ Rabatt angewendet</span>' : '10+ Rabatt nicht angewendet') + ' · <span class="blue">ändern</span></div>';
    }
    return h;
  }

  function payBlock(o, p) {
    var c = personCalc(p, o), pi = c.pay, r = pi.rate;
    if (c.end <= 0 && !(p.pays || []).length) return '';
    var h = '<div class="sec"><div class="sh"><span>Zahlung</span><button class="hbtn" data-act="payNew">' + ICON_PLUS_S + '</button></div><div class="card">';
    h += '<div class="sumline" style="padding-top:13px"><span class="k tx">Zu zahlen</span><span class="v">' + eurFmt(pi.totalEur) + '</span></div>';
    if (p.paid && !(p.pays || []).length) {
      h += '<div class="sumline tap" data-act="payLegacy"><span class="k tx"><span class="sgn subc">−</span>Als bezahlt markiert</span><span class="v okc">' + eurFmt(pi.totalEur) + '</span></div>';
    }
    (p.pays || []).forEach(function (x) {
      var eur = x.cur === 'USD' ? (Number(x.amt) || 0) * r : Number(x.amt) || 0;
      if (x.kind === 'refund') {
        h += '<div class="sumline tap" data-act="refundEdit" data-id="' + x.id + '"><span class="k tx"><span class="sgn subc">+</span>Zurückgegeben' + (x.date ? ' <span class="subc">' + esc(dMid(x.date)) + '</span>' : '') + '</span><span class="v blue">' + eurFmt(eur) + '</span></div>';
        return;
      }
      h += '<div class="sumline tap" data-act="payEdit" data-id="' + x.id + '"><span class="k tx"><span class="sgn subc">−</span>Bezahlt' + (x.date ? ' <span class="subc">' + esc(dMid(x.date)) + '</span>' : '') + (x.note ? ' <span class="subc">· ' + esc(x.note) + '</span>' : '') + '</span>' +
        '<span class="v">' + (x.cur === 'USD' ? usd(Number(x.amt)) + ' <span class="subc" style="font-weight:400">(' + eurFmt(eur) + ')</span>' : eurFmt(eur)) + '</span></div>';
    });
    if (pi.over) h += '<div class="sumline big"><span class="k">Bekommt zurück</span><span class="v blue">' + eurFmt(pi.back) + (r ? ' <span class="subc" style="font-size:15px;font-weight:500">(' + usd(L.round2(pi.back / r)) + ')</span>' : '') + '</span></div>';
    else if (pi.state === 'paid') h += '<div class="sumline big"><span class="k">Offen</span><span class="v okc">✓ ' + (pi.settled ? 'beglichen' : 'bezahlt') + '</span></div>';
    else h += '<div class="sumline big"><span class="k">Offen</span><span class="v warnc">' + eurFmt(pi.open) + '</span></div>';
    h += '</div>';
    if (pi.over) h += '<div class="sf">Die Bestellung wurde günstiger – durch Rabatt oder weil etwas nicht vorhanden war. Sobald du das Geld zurückgegeben hast, tippe auf „Zurückgegeben“.</div>' +
      '<div class="btnrow"><button class="btn" data-act="refundDone">✓ Zurückgegeben – ' + eurFmt(pi.back) + '</button></div>';
    if (pi.state !== 'paid' && !pi.over) h += '<div class="btnrow"><button class="btn" data-act="payNew">Zahlung eintragen</button><button class="btn" data-act="payAll">Alles bezahlt</button></div>';
    return h + '</div>';
  }

  function personResult(o, p) {
    var c = personCalc(p, o), r = curRate(o), h = '';
    var cart = (p.cart || []).filter(function (x) { return L.byCode(x.c) && x.q > 0; });
    if (cart.length) {
      h += '<div class="sec"><div class="sh"><span>Warenkorb</span><button class="hbtn" data-act="openShop">Shop</button></div><div class="card">';
      c.items.filter(function (i) { return i.cart; }).forEach(function (i) {
        if (i.status === 'ok' && !i.isRep && !i.origCode) h += cartRow({ c: i.code, q: i.qty, u: i.unit }, i.key);
        else h += itemRow(i);
      });
      h += '</div></div>';
    }
    var parsedOnly = c.items.filter(function (i) { return !i.cart; });
    if (!parsedOnly.length && cart.length) {
      if (c.priced.lines.length) {
        h += summaryBlock('person', 'Summe', c.priced.lines, c.priced.total, null, p.adj, c.end, r, 0, c.removed);
        h += '<div class="btnrow"><button class="btn" data-act="copyPerson">' + ICON_COPY + 'Kopieren</button><button class="btn" data-act="sharePerson">' + ICON_SHARE + 'Teilen</button></div>';
      }
      return h;
    }
    if (!c.items.length) {
      return '<div class="sf" style="padding-top:10px">Füge den Text ein, den dir die Person geschickt hat. Codes (RT10), Namen (Reta 10mg), Mengen (2x, 3 Kits, 5 mal) werden automatisch erkannt.</div>';
    }
    h += '<div class="sec"><div class="sh"><span>Erkannt</span><span class="r">' + c.items.filter(function (i) { return !i.cart && i.status === 'ok'; }).length + ' von ' + c.items.filter(function (i) { return !i.cart && i.status !== 'text' && i.status !== 'ignored'; }).length + '</span></div><div class="card">';
    c.items.forEach(function (it) { if (!it.cart) h += itemRow(it); });
    h += '</div><div class="sf">Antippen zum Ändern. Gedrückt halten, wenn etwas nicht vorhanden ist – dann entfernen oder ersetzen.</div></div>';

    // Summe (so wie sie kopiert wird)
    if (c.priced.lines.length) {
      h += summaryBlock('person', 'Summe', c.priced.lines, c.priced.total, null, p.adj, c.end, r, 0, c.removed);
      if (c.priced.missing.length) h += '<div class="sf orange">Ohne Preis in der Liste: ' + esc(c.priced.missing.join(', ')) + '</div>';
      h += '<div class="btnrow"><button class="btn" data-act="copyPerson">' + ICON_COPY + 'Kopieren</button><button class="btn" data-act="sharePerson">' + ICON_SHARE + 'Teilen</button></div>';
    }
    return h;
  }

  var ICON_PLUS_S = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_X = '<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M8 12h8" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function summaryBlock(scope, title, lines, base, ship, list, end, r, saved, removed) {
    var h = '<div class="sec"><div class="sh"><span>' + esc(title) + '</span>' +
      '<button class="hbtn" data-act="adjNew" data-scope="' + scope + '" aria-label="Plus oder Minus hinzufügen">' + ICON_PLUS_S + '</button></div><div class="card">';
    h += '<div class="rcpt">';
    lines.forEach(function (l) {
      h += '<div class="rc' + (scope === 'order' ? ' tap" data-act="aggItem" data-code="' + esc(l.p.c) + '" style="margin:0 -16px;padding:5px 16px' : '') + '"><span class="c">' + esc(l.p.c) + '</span><span class="q">' + esc(L.fmtQ(l.qty) + ' ' + L.unitLabel(l.unit, l.qty)) + (l.forced ? ' <span class="okc" style="font-size:13px">Rabatt</span>' : '') + '</span><span class="p">' + (l.forced ? '<s>' + usd(l.orig) + '</s> ' : '') + (l.total != null ? usd(l.total) : '–') + '</span></div>';
    });
    (removed || []).forEach(function (l) {
      h += '<div class="rc rm"><span class="c strike subc">' + esc(l.p.c) + '</span><span class="q"><span class="strike">' + esc(L.fmtQ(l.qty) + ' ' + L.unitLabel(l.unit, l.qty)) + '</span> <span class="red" style="font-size:13px">' + (l.repTo ? 'nicht da → ' + esc(l.repTo) : (l.unav ? 'nicht verfügbar' : 'nicht vorhanden')) + '</span></span><span class="p strike subc">' + (l.total != null ? usd(l.total) : '') + '</span></div>';
    });
    h += '</div>';
    h += '<div class="sumline"><span class="k">Zwischensumme</span><span class="v">' + usd(base) + '</span></div>';
    if (ship != null && ship) {
      h += '<div class="sumline tap" data-act="adjEdit" data-scope="' + scope + '" data-id="__ship"><span class="k tx"><span class="sgn subc">+</span>Shipping</span><span class="v">' + usd(ship) + '</span></div>';
    }
    (list || []).forEach(function (a) {
      if (!Number(a.amt)) return;
      var neg = a.sign < 0;
      h += '<div class="sumline tap" data-act="adjEdit" data-scope="' + scope + '" data-id="' + a.id + '"><span class="k tx"><span class="sgn subc">' + (neg ? '−' : '+') + '</span>' + esc(a.label || (neg ? 'Abzug' : 'Zuschlag')) + '</span><span class="v' + (neg ? ' green' : '') + '">' + (neg ? '−' : '') + usd(Number(a.amt)) + '</span></div>';
    });
    h += '<div class="sumline big"><span class="k">Total</span><span class="v">' + usd(end) + '</span></div>';
    h += '<div class="sumline"><span class="k">in Euro</span><span class="v">' + (r ? eurFmt(end * r) : '–') + '</span></div>';
    h += '</div>';
    if (saved) h += '<div class="sf">Durch die 10+ Preise gespart: ' + usd(saved) + '</div>';
    return h + '</div>';
  }

  function adjSheet(scope, id) {
    var isShip = id === '__ship';
    var tg = scope === 'person' ? ctxPerson() : ctxOrder(); if (!tg) return;
    tg.adj = tg.adj || [];
    var a = null;
    if (!isShip && id) for (var i = 0; i < tg.adj.length; i++) if (tg.adj[i].id === id) a = tg.adj[i];
    var st = { sign: a ? a.sign : 1 };
    var presetsP = ['Shipping', 'Zoll', 'Gebühr', 'Verpackung'], presetsM = ['Rabatt', 'Gutschrift', 'Anzahlung'];
    function chips() {
      return (st.sign < 0 ? presetsM : presetsP).map(function (n) { return '<button class="qchip" data-act="adjName" data-n="' + esc(n) + '">' + esc(n) + '</button>'; }).join('');
    }
    var amt0 = isShip ? numOut(shipOf(tg)) : (a ? numOut(a.amt) : '');
    var body = (isShip ? '<div class="shero" style="padding-bottom:0"><div class="sh-t">Shipping</div></div>' :
      '<div style="margin:6px 16px 0"><div class="segc big"><button data-act="adjSet" data-s="1" class="' + (st.sign >= 0 ? 'on' : '') + '">+ Dazu</button><button data-act="adjSet" data-s="-1" class="' + (st.sign < 0 ? 'on' : '') + '">− Abziehen</button></div></div>') +
      '<div class="amtbox"><span class="cur" id="a_sign">' + (isShip ? '+' : (st.sign < 0 ? '−' : '+')) + ' $</span><input id="f_aamt" inputmode="decimal" placeholder="0" value="' + esc(amt0) + '" autocomplete="off"></div>';
    if (!isShip) {
      body += '<div class="qchips center" id="a_chips">' + chips() + '</div>' +
        '<div class="sec" style="margin-top:18px"><div class="card"><div class="row"><input class="inp" id="f_aname" placeholder="Bezeichnung" value="' + esc(a ? a.label : '') + '" autocomplete="off"></div></div></div>';
    }
    if (a || isShip) body += '<div class="btnrow" style="margin-top:18px"><button class="btn danger" data-act="adjRemove">Entfernen</button></div>';
    openSheet(isShip ? 'Shipping' : (a ? 'Bearbeiten' : 'Plus / Minus'), body, null, function (el) {
      var amt = Math.abs(numIn(el.querySelector('#f_aamt').value));
      if (isShip) { tg.shipping = amt; }
      else {
        var nm = el.querySelector('#f_aname').value.trim();
        if (!amt) { toast('Bitte einen Betrag eingeben'); return; }
        if (a) { a.label = nm; a.amt = amt; a.sign = st.sign; }
        else tg.adj.push({ id: uid(), label: nm, amt: amt, sign: st.sign });
      }
      save(); closeSheet(); render(true);
    }, function (el) { var f = el.querySelector('#f_aamt'); if (f && !a) f.focus(); }, a || isShip ? 'Speichern' : 'Hinzufügen');
    sheetCtx.adj = {
      set: function (sg, btn) {
        st.sign = sg;
        btn.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === btn); });
        document.getElementById('a_sign').textContent = (sg < 0 ? '−' : '+') + ' $';
        var c = document.getElementById('a_chips'); if (c) c.innerHTML = chips();
      },
      name: function (n, btn) {
        document.getElementById('f_aname').value = n;
        document.querySelectorAll('#a_chips .qchip').forEach(function (b) { b.classList.toggle('on', b === btn); });
      },
      remove: function () {
        if (isShip) tg.shipping = 0;
        else tg.adj = tg.adj.filter(function (x) { return x !== a; });
        save(); closeSheet(); render(true);
      }
    };
  }

  function updateTotals() {
    var t = top(), o = ctxOrder(); if (!o) return;
    var end, r = curRate(o);
    if (t.v === 'person') { var p = ctxPerson(); if (!p) return; end = personCalc(p, o).end; }
    else end = orderCalc(o).end;
    document.querySelectorAll('[data-tot="endUsd"],[data-tot="endUsdB"]').forEach(function (e) { e.textContent = usd(end); });
    document.querySelectorAll('[data-tot="endEur"]').forEach(function (e) { e.textContent = r ? eurFmt(end * r) : '–'; });
    document.querySelectorAll('[data-tot="endEurA"]').forEach(function (e) { e.textContent = '≈ ' + (r ? eurFmt(end * r) : '– €'); });
  }
  function adjList(scope) { var tg = scope === 'person' ? ctxPerson() : ctxOrder(); if (!tg) return null; tg.adj = tg.adj || []; return tg.adj; }
  function findAdj(scope, id) { var l = adjList(scope) || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }

  function itemRow(it) {
    var key = esc(L.lineKey(it.line));
    var open = '<div class="it tap" data-act="' + (it.cart ? 'itemAct' : 'editItem') + '" data-key="' + key + '"' + (it.key ? ' data-lp="' + esc(it.key) + '"' : '') + '>';
    var quote = '„' + esc(it.line) + '“';
    if (it.status === 'text') {
      return '<div class="it textline tap" data-act="editItem" data-key="' + key + '"><div class="orig">' + esc(it.line) + '<span class="sepd">·</span>ignoriert</div></div>';
    }
    if (it.status === 'ignored') {
      return '<div class="it ign tap" data-act="editItem" data-key="' + key + '"><div class="top"><div class="nm">' + esc(it.line) + '</div><div class="q">ignoriert</div></div></div>';
    }
    if (it.status === 'removed') {
      var rp = L.byCode(it.code);
      return open + '<div class="top"><div class="nm strike subc">' + esc(rp.n.replace(/\s*Cartridge$/i, '')) + ' <small>' + esc(rp.d) + '</small></div><div class="q strike subc">' + esc(L.fmtQ(it.qty) + ' ' + L.unitLabel(it.unit, it.qty)) + '</div></div>' +
        '<div class="orig"><span class="red">nicht vorhanden</span><span class="sepd">·</span>' + (it.repTo ? 'ersetzt durch ' + esc(it.repTo) : 'entfernt') + '<span class="sepd">·</span>' + esc(rp.c) + '</div></div>';
    }
    if (it.status === 'unavail') {
      var up = L.byCode(it.code);
      return open + '<div class="top"><div class="nm strike">' + esc(up.n.replace(/\s*Cartridge$/i, '')) + ' <small>' + esc(up.d) + '</small></div><div class="q strike subc">' + esc(L.fmtQ(it.qty) + ' ' + L.unitLabel(it.unit, it.qty)) + '</div></div>' +
        '<div class="orig"><span class="red">nicht verfügbar</span><span class="sepd">·</span>' + esc(up.c) + '<span class="sepd">·</span>' + (it.cart ? 'Warenkorb' : quote) + '</div></div>';
    }
    if (it.status === 'ok') {
      var p = L.byCode(it.code);
      var meta = (it.isRep ? '<span class="blue">Ersatz für ' + esc(it.repOf) + '</span><span class="sepd">·</span>' : '') + esc(p.c) + (p.s === 'cart' ? '<span class="sepd">·</span>Cartridge' : '') + (it.origCode ? '<span class="sepd">·</span><span class="blue">ersetzt ' + esc(it.origCode) + '</span>' : '') + '<span class="sepd">·</span>' + quote + (it.manual ? '<span class="sepd">·</span>manuell' : '');
      var h = (it.isRep ? open.replace('class="it tap"', 'class="it tap repl"') : open) + '<div class="top"><div class="nm">' + (it.isRep ? '<span class="blue">↳ </span>' : '') + esc(p.n.replace(/\s*Cartridge$/i, '')) + ' <small>' + esc(p.d) + '</small></div>' +
        '<div class="q">' + esc(L.fmtQ(it.qty) + ' ' + L.unitLabel(it.unit, it.qty)) + '</div></div><div class="orig">' + meta + '</div>';
      if (it.alts && it.alts.length && !it.manual && !it.isRep) {
        h += '<div class="chips">';
        it.alts.forEach(function (c) {
          var ap = L.byCode(c);
          if (ap) h += '<button class="chip" data-act="pickAlt" data-key="' + key + '" data-code="' + esc(c) + '">' + esc(shortName(ap)) + (ap.s === 'cart' ? ' · Cartridge' : '') + '</button>';
        });
        h += '</div>';
      }
      return h + '</div>';
    }
    if (it.status === 'askqty') {
      var qp = L.byCode(it.code);
      var opts = [1, 2, 3, 5, 10];
      if (it.qty && opts.indexOf(it.qty) < 0 && it.qty <= 100) opts.push(it.qty);
      var hq = open + '<div class="top"><div class="nm">' + esc(qp.n.replace(/\s*Cartridge$/i, '')) + ' <small>' + esc(qp.d) + '</small></div><div class="q warnc">?</div></div>' +
        '<div class="orig">' + esc(qp.c) + '<span class="sepd">·</span>' + quote + '</div>' +
        '<div class="flabel">Wie viele ' + esc(L.unitLabel(it.unit, 2)) + '? „' + esc(L.fmtQ(it.qty)) + '“ könnte ein Preis sein.</div><div class="chips">';
      opts.forEach(function (n) {
        hq += '<button class="chip warn" data-act="pickQty" data-key="' + key + '" data-code="' + esc(qp.c) + '" data-q="' + n + '">' + n + ' ' + esc(L.unitLabel(it.unit, n)) + '</button>';
      });
      return hq + '</div></div>';
    }
    if (it.status === 'confirm' || it.status === 'choose' || (it.status === 'unknown' && it.alts && it.alts.length)) {
      var label = it.status === 'confirm' ? 'Meinst du das?' : it.status === 'choose' ? 'Welches Produkt?' : 'Nicht sicher erkannt. Meinst du eines davon?';
      var hc = open + '<div class="top"><div class="nm">' + esc(it.line) + '</div><div class="q warnc">' + esc(L.fmtQ(it.qty)) + '×</div></div>' +
        '<div class="flabel">' + label + '</div><div class="chips">';
      it.alts.forEach(function (c) {
        var ap = L.byCode(c);
        if (ap) hc += '<button class="chip warn" data-act="pickAlt" data-key="' + key + '" data-code="' + esc(c) + '">' + esc(shortName(ap)) + (ap.s === 'cart' ? ' · Cartridge' : ap.s === 'oral' ? ' · Tabletten' : ap.s === 'oil' ? ' · Öl' : '') + '</button>';
      });
      hc += '<button class="chip" data-act="editItem" data-key="' + key + '">Suchen …</button>';
      return hc + '</div></div>';
    }
    if (it.status === 'askform') {
      var vp = L.byCode(it.alts[0]), cp = L.byCode(it.alts[1]);
      return open + '<div class="top"><div class="nm">' + esc(vp.n) + ' <small>' + esc(vp.d) + '</small></div><div class="q warnc">' + esc(L.fmtQ(it.qty)) + '×</div></div>' +
        '<div class="orig">' + quote + '</div><div class="flabel">Vials oder Cartridge?</div><div class="chips">' +
        '<button class="chip warn" data-act="pickAlt" data-key="' + key + '" data-code="' + esc(vp.c) + '">Vials · ' + usd(vp.p[0]) + '</button>' +
        '<button class="chip warn" data-act="pickAlt" data-key="' + key + '" data-code="' + esc(cp.c) + '">Cartridge · ' + usd(cp.p[0]) + '</button>' +
        '</div></div>';
    }
    if (it.status === 'needdose' || it.status === 'nodose') {
      var first = L.byCode(it.alts[0]);
      var h2 = open + '<div class="top"><div class="nm">' + esc(first ? first.n : it.line) + '</div><div class="q warnc">' + esc(L.fmtQ(it.qty)) + '×</div></div>' +
        '<div class="orig">' + quote + '</div><div class="flabel">' + (it.status === 'nodose' ? 'Diese Dosis gibt es nicht. Welche?' : 'Welche Dosis?') + '</div><div class="chips">';
      it.alts.forEach(function (c) {
        var ap = L.byCode(c);
        if (ap) h2 += '<button class="chip warn" data-act="pickAlt" data-key="' + key + '" data-code="' + esc(c) + '">' + esc(ap.d || c) + '</button>';
      });
      return h2 + '</div></div>';
    }
    return open + '<div class="top"><div class="nm">' + esc(it.line) + '</div><div class="q blue" style="font-weight:500">Zuordnen</div></div><div class="flabel" style="color:var(--red)">Nicht erkannt</div></div>';
  }
  function shortName(p) {
    var n = p.n.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s*Cartridge$/i, '').trim();
    if (n.length > 22) n = n.slice(0, 21) + '…';
    return n + (p.d ? ' ' + p.d : '') + (p.s === 'cart' ? '' : '');
  }

  /* ---------- Shop (Person sucht selbst aus) ---------- */
  var ICON_PASTE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5.5" y="4.5" width="13" height="17" rx="2.5"/><path d="M9 4.5V3.8A1.3 1.3 0 0 1 10.3 2.5h3.4A1.3 1.3 0 0 1 15 3.8v.7"/><path d="M9 11h6M9 15h4"/></svg>';
  var ICON_BAG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 8h13l-1 12.5a1.5 1.5 0 0 1-1.5 1.4H8a1.5 1.5 0 0 1-1.5-1.4z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/></svg>';
  function cartItems(p) {
    return (p.cart || []).filter(function (x) { return L.byCode(x.c) && x.q > 0; }).map(function (x) {
      return { status: 'ok', code: x.c, qty: x.q, unit: x.u, line: 'Warenkorb', cart: true };
    });
  }
  function cartFind(p, code, unit) {
    p.cart = p.cart || [];
    for (var i = 0; i < p.cart.length; i++) if (p.cart[i].c === code && (!unit || p.cart[i].u === unit)) return p.cart[i];
    return null;
  }
  function cartQty(p, code) { var t = 0; (p.cart || []).forEach(function (x) { if (x.c === code) t += x.q; }); return t; }
  function cartSet(p, code, unit, q) {
    var np = L.byCode(code); if (!np) return;
    var x = cartFind(p, code, unit);
    if (q <= 0) { if (x) p.cart.splice(p.cart.indexOf(x), 1); }
    else if (x) x.q = q;
    else p.cart.push({ c: code, q: q, u: unit });
    save();
  }
  function stepOf(p) { return p.s === 'raw' ? 100 : 1; }
  function cartTotals(p) {
    var pr = L.priceItems(cartItems(p)), n = 0;
    (p.cart || []).forEach(function (x) { n += L.byCode(x.c) && L.byCode(x.c).s === 'raw' ? 1 : x.q; });
    return { total: pr.total, count: n };
  }
  function unitPriceShown(pp, unit) {
    if (pp.s === 'raw') return pp.p[0] != null ? pp.p[0] : (pp.p[1] != null ? pp.p[1] / 5 : null);
    if (pp.s === 'oil') return unit === 'vial' ? pp.p[0] : pp.p[1];
    return pp.p[0];
  }
  function cartRow(x, key) {
    var pp = L.byCode(x.c);
    var tot = L.priceItems([{ status: 'ok', code: x.c, qty: x.q, unit: x.u }]).total;
    return '<div class="row tap" data-act="shopProduct" data-code="' + esc(x.c) + '" data-unit="' + esc(x.u) + '"' + (key ? ' data-lp="' + esc(key) + '"' : '') + '>' +
      '<div class="main"><div class="t">' + esc(pp.n.replace(/\s*Cartridge$/i, '')) + ' <span class="subc" style="font-size:15px">' + esc(pp.d) + '</span></div>' +
      '<div class="s">' + esc(pp.c) + (pp.s === 'cart' ? ' · Cartridge' : '') + ' · ' + esc(L.fmtQ(x.q) + ' ' + L.unitLabel(x.u, x.q)) + '</div></div>' +
      '<div class="right"><div class="t">' + usd(tot) + '</div></div>' + CHEV + '</div>';
  }
  function vShop(t) {
    var o = findOrder(t.oid), p = findPerson(o, t.pid);
    if (!p) { state.stack.pop(); return vOrder(top()); }
    var h = navBar('', 'Shop', '<button class="act" data-act="back" style="font-weight:600">Fertig</button>');
    h += '<div class="lt">Shop</div><div class="lsub">Auswahl für ' + esc(p.name) + '</div>';
    h += '<div class="search">' + ICON_SEARCH + '<input id="sq" data-inp="shopQ" placeholder="Suchen, z. B. Reta, BPC …" value="' + esc(state.shopQ) + '" autocomplete="off" spellcheck="false"></div>';
    var secs = [['pep', 'Peptide'], ['oral', 'Tabletten'], ['oil', 'Öle'], ['cart', 'Cartridges'], ['raw', 'Raws']];
    h += '<div class="seg">' + secs.map(function (sx) { return '<button class="' + (state.shopSec === sx[0] ? 'on' : '') + '" data-act="shopSec" data-sec="' + sx[0] + '">' + sx[1] + '</button>'; }).join('') + '</div>';
    h += '<div id="slist">' + shopList(p) + '</div>';
    h += '<div id="cartbar">' + cartBar(p) + '</div>';
    return h;
  }
  function shopStepper(p, x) {
    var u = L.defaultUnit(x), it = cartFind(p, x.c, u), q = it ? it.q : 0;
    var shown = x.s === 'raw' ? L.fmtQ(q) : L.fmtQ(q);
    return '<div class="qs' + (q ? ' on' : '') + '"><button data-act="shopDec" data-code="' + esc(x.c) + '" aria-label="Weniger"' + (q ? '' : ' disabled') + '>−</button>' +
      '<span>' + esc(shown) + '</span><button data-act="shopInc" data-code="' + esc(x.c) + '" aria-label="Mehr">+</button></div>';
  }
  function colHeads(sec) {
    if (sec === 'oral') return ['Bottle', '10+'];
    if (sec === 'oil') return ['Kit', 'Vial'];
    if (sec === 'cart') return ['Kit', ''];
    if (sec === 'raw') return ['100 g', '500 g'];
    return ['Kit', '10+'];
  }
  function colVals(x) {
    var p1 = x.p[0], p2 = x.p[1];
    if (x.s === 'oil') return [x.p[1], x.p[0]];
    if (x.s === 'cart') return [x.p[0], null];
    if (x.s === 'raw') return [x.p[0], x.p[1]];
    return [p1, p2 != null && p2 !== p1 ? p2 : null];
  }
  function shopList(p) {
    var q = state.shopQ.trim();
    var list = L.search(q, q ? 'all' : state.shopSec).filter(function (x) { return unitPriceShown(x, L.defaultUnit(x)) != null; });
    if (!list.length) return '<div class="empty" style="padding-top:44px"><b>Nichts gefunden</b>Versuche einen anderen Namen.</div>';
    var groups = [], cur = null;
    list.slice(0, 300).forEach(function (x) {
      if (!cur || cur.s !== x.s) { cur = { s: x.s, items: [] }; groups.push(cur); }
      cur.items.push(x);
    });
    if (q) { // bei Suche nach Bereich ordnen
      var order = ['pep', 'oral', 'oil', 'cart', 'raw'], m = {};
      groups.forEach(function (g) { m[g.s] = (m[g.s] || []).concat(g.items); });
      groups = order.filter(function (k) { return m[k]; }).map(function (k) { return { s: k, items: m[k] }; });
    }
    var h = '';
    groups.forEach(function (g, gi) {
      var hd = colHeads(g.s);
      h += '<div class="sec" style="margin-top:' + (gi ? 26 : 16) + 'px">' + (q ? '<div class="sh">' + esc(L.SEC_LABEL[g.s]) + '</div>' : '');
      byName(g.items).forEach(function (grp) {
        h += '<div class="gcard"><div class="ghead"><div class="gn">' + esc(grp.name) + '</div>' +
          '<div class="sp lab">' + hd[0] + '</div><div class="sp2 lab">' + hd[1] + '</div><div class="stc lab">Menge</div></div>';
        grp.items.forEach(function (x) {
          var v = colVals(x);
          h += '<div class="srow">' +
            '<div class="sn tap" data-act="shopProduct" data-code="' + esc(x.c) + '"><div class="t">' + esc(x.d || x.c) + '</div><div class="d">' + esc(x.c + (x.k ? ' · ' + x.k : '')) + '</div></div>' +
            '<div class="sp">' + (v[0] != null ? usd(v[0]) : '–') + '</div>' +
            '<div class="sp2">' + (v[1] != null ? usd(v[1]) : '') + '</div>' +
            '<div class="stc" data-stc="' + esc(x.c) + '">' + shopStepper(p, x) + '</div></div>';
        });
        h += '</div>';
      });
      h += '</div>';
    });
    return h + '<div style="height:96px"></div>';
  }
  // Produkte nach Wirkstoff gruppieren (Reihenfolge bleibt)
  function byName(list) {
    var map = {}, out = [];
    list.forEach(function (x) {
      var k = x.n;
      if (!map[k]) { map[k] = { name: x.n, items: [] }; out.push(map[k]); }
      map[k].items.push(x);
    });
    return out;
  }
  function shopUpdateRow(p, code) {
    var x = L.byCode(code);
    document.querySelectorAll('[data-stc="' + code + '"]').forEach(function (e) { e.innerHTML = shopStepper(p, x); });
    var cb = document.getElementById('cartbar');
    if (cb) {
      var had = !!cb.querySelector('.cartbtn');
      cb.innerHTML = cartBar(p);
      var nb = cb.querySelector('.cartbtn');
      if (nb && had) { nb.style.animation = 'none'; void nb.offsetWidth; nb.style.animation = ''; nb.classList.add('bump'); }
    }
  }
  function cartBar(p) {
    var ct = cartTotals(p), r = curRate(ctxOrder());
    if (!ct.count) return '';
    return '<button class="cartbtn" data-act="openCart"><span class="cb-l">' + ICON_BAG + '<span>Warenkorb</span><span class="cb-n">' + ct.count + '</span></span>' +
      '<span class="cb-r">' + usd(ct.total) + (r ? '<small>' + eurFmt(ct.total * r) + '</small>' : '') + '</span></button>';
  }
  function refreshShop() {
    var p = ctxPerson(); if (!p) return;
    var sl = document.getElementById('slist'); if (sl) sl.innerHTML = shopList(p);
    var cb = document.getElementById('cartbar'); if (cb) cb.innerHTML = cartBar(p);
  }
  function productSheet(code, unitPref) {
    var p = ctxPerson(), pp = L.byCode(code); if (!p || !pp) return;
    var unit = unitPref || (cartFind(p, code) ? cartFind(p, code).u : L.defaultUnit(pp));
    var existing = cartFind(p, code, unit);
    var st = { q: existing ? existing.q : stepOf(pp), u: unit };
    var r = curRate(ctxOrder());
    function lineTotal() { return L.priceItems([{ status: 'ok', code: code, qty: st.q, unit: st.u }]).total; }
    function body() {
      var h = '<div style="text-align:center;padding:6px 24px 18px">' +
        '<div style="font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2">' + esc(pp.n.replace(/\s*Cartridge$/i, '')) + '</div>' +
        '<div class="subc" style="margin-top:6px;font-size:15px">' + esc([pp.d, pp.s === 'cart' ? 'Cartridge' : '', pp.k].filter(Boolean).join(' · ')) + '</div></div>';
      if (pp.s === 'oil' && pp.p[0] != null && pp.p[1] != null) {
        h += '<div style="margin:0 16px 14px"><div class="segc"><button data-act="shopUnit" data-u="kit" class="' + (st.u === 'kit' ? 'on' : '') + '">Kit · ' + usd(pp.p[1]) + '</button><button data-act="shopUnit" data-u="vial" class="' + (st.u === 'vial' ? 'on' : '') + '">Vial · ' + usd(pp.p[0]) + '</button></div></div>';
      }
      var lab = pp.s === 'raw' ? 'Gramm' : L.unitLabel(st.u, 2);
      h += '<div class="card"><div class="row"><div class="main"><div class="t">' + esc(lab) + '</div>' +
        ((pp.s === 'pep' || pp.s === 'oral') && pp.p[1] != null && pp.p[1] !== pp.p[0] ? '<div class="s">ab 10 Stück ' + usd(pp.p[1]) + ' pro ' + (pp.s === 'oral' ? 'Bottle' : 'Kit') + '</div>' : '') + '</div>' +
        '<div class="stepper big"><button data-act="shopStep" data-d="-1" aria-label="Weniger">−</button><span id="pq_v" class="num">' + esc(L.fmtQ(st.q)) + '</span><button data-act="shopStep" data-d="1" aria-label="Mehr">+</button></div></div></div>';
      h += '<div class="btnrow" style="margin-top:18px"><button class="btn primary" data-act="sheetOk" id="pq_btn">' + ICON_BAG + '<span>' + (existing ? 'Aktualisieren' : 'In den Warenkorb') + ' · ' + usd(lineTotal()) + '</span></button></div>';
      if (r) h += '<div class="sf" style="text-align:center" id="pq_eur">≈ ' + eurFmt(lineTotal() * r) + '</div>';
      if (existing) h += '<div class="btnrow" style="margin-top:10px"><button class="btn danger" data-act="shopRemove">Aus dem Warenkorb entfernen</button></div>';
      return h;
    }
    function update() {
      var el = document.getElementById('pq_v'); if (el) el.textContent = L.fmtQ(st.q);
      var b = document.querySelector('#pq_btn span'); if (b) b.textContent = (existing ? 'Aktualisieren' : 'In den Warenkorb') + ' · ' + usd(lineTotal());
      var e = document.getElementById('pq_eur'); if (e && r) e.textContent = '≈ ' + eurFmt(lineTotal() * r);
    }
    openSheet(pp.c, body(), null, function () {
      if (existing && existing.u !== st.u) cartSet(p, code, existing.u, 0);
      cartSet(p, code, st.u, st.q);
      closeSheet(); toast(existing ? 'Aktualisiert' : 'Im Warenkorb');
      if (top().v === 'shop') refreshShop(); else refreshPerson();
    });
    sheetCtx.shop = {
      step: function (d) { var stp = stepOf(pp); st.q = Math.max(stp, L.round2(st.q + d * stp)); update(); },
      unit: function (u) { st.u = u; existing = cartFind(p, code, u); document.querySelector('#sheet .sbody').innerHTML = body(); },
      remove: function () { cartSet(p, code, st.u, 0); closeSheet(); toast('Entfernt'); if (top().v === 'shop') refreshShop(); else refreshPerson(); }
    };
  }
  function cartSheet() {
    var p = ctxPerson(); if (!p) return;
    var r = curRate(ctxOrder());
    function body() {
      var ct = cartTotals(p);
      if (!ct.count) return '<div class="empty" style="padding:30px 30px 10px"><b>Warenkorb ist leer</b></div>';
      var h = '<div class="card" style="margin-top:8px">';
      (p.cart || []).forEach(function (x, i) {
        var pp = L.byCode(x.c); if (!pp) return;
        var tot = L.priceItems([{ status: 'ok', code: x.c, qty: x.q, unit: x.u }]).total;
        h += '<div class="row"><div class="main"><div class="t" style="font-size:16px">' + esc(pp.n.replace(/\s*Cartridge$/i, '')) + ' <span class="subc" style="font-size:14px">' + esc(pp.d) + '</span></div>' +
          '<div class="s">' + esc(pp.c + (pp.s === 'cart' ? ' · Cartridge' : '') + ' · ' + usd(tot)) + '</div></div>' +
          '<div class="stepper"><button data-act="cartStep" data-i="' + i + '" data-d="-1">−</button><span class="num" style="min-width:44px;text-align:center;font-weight:600">' + esc(L.fmtQ(x.q)) + '</span><button data-act="cartStep" data-i="' + i + '" data-d="1">+</button></div></div>';
      });
      h += '<div class="sumline big"><span class="k">Summe</span><span class="v">' + usd(ct.total) + '</span></div>';
      if (r) h += '<div class="sumline"><span class="k">in Euro</span><span class="v">' + eurFmt(ct.total * r) + '</span></div>';
      return h + '</div><div class="sf" style="text-align:center">Shipping und der 10+ Preis kommen in der Gesamtbestellung dazu.</div>';
    }
    openSheet('Warenkorb', body(), 'Fertig', function () { closeSheet(); if (top().v === 'shop') refreshShop(); else refreshPerson(); });
    sheetCtx.cart = {
      step: function (i, d) {
        var x = p.cart[i]; if (!x) return;
        var stp = stepOf(L.byCode(x.c));
        x.q = L.round2(x.q + d * stp);
        if (x.q <= 0) p.cart.splice(i, 1);
        save();
        document.querySelector('#sheet .sbody').innerHTML = body();
        if (top().v === 'shop') refreshShop();
      }
    };
  }

  /* ---------- Abgleich mit Lieferanten-Rechnung ---------- */
  var ICON_TRUCK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3v3h-7z"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/></svg>';
  var ICON_SCALE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v18M7 21h10M5 7h14"/><path d="M5 7l-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/></svg>';
  function parseMoney(str) {
    str = String(str).replace(/\s/g, '');
    if (/^\d{1,3}([.,]\d{3})+$/.test(str)) return parseFloat(str.replace(/[.,]/g, ''));
    if (/^\d{1,3}([.,]\d{3})+[.,]\d{1,2}$/.test(str)) { var dec = str.slice(-3).replace(',', '.'); return parseFloat(str.slice(0, -3).replace(/[.,]/g, '') + dec); }
    return parseFloat(str.replace(',', '.'));
  }
  function findPrice(line) {
    var re = /\$\s*(\d[\d.,]*)|(\d[\d.,]*)\s?(?:\$(?!\s*\d)|usd\b|dollar)/gi, m, last = null;
    while ((m = re.exec(line))) last = { v: parseMoney(m[1] || m[2]), raw: m[0] };
    if (!last) { // "Total: 1485" ohne $-Zeichen
      var m2 = line.match(/(?:total|gesamt|summe|sum|shipping|versand|freight)\s*[:=]?\s*(\d[\d.,]*)\s*$/i);
      if (m2) last = { v: parseMoney(m2[1]), raw: m2[1] };
    }
    return last && !isNaN(last.v) ? last : null;
  }
  function parseSupplier(text) {
    var res = { items: {}, order: [], ship: null, total: null, other: [], unknown: [] };
    String(text || '').split(/\r?\n/).forEach(function (raw) {
      var line = raw.trim(); if (!line) return;
      var pr = findPrice(line);
      var low = line.toLowerCase();
      if (/ship|versand|fracht|freight|delivery|porto/.test(low) && pr) { res.ship = (res.ship || 0) + pr.v; return; }
      if (/\b(total|gesamt|summe|sum|grand)\b/.test(low) && pr) {
        // z. B. "Total: $4385-$400=$3985" -> Rabatt vom Lieferanten erkennen
        var all = [], mm, re2 = /\$\s*(\d[\d.,]*)|(\d[\d.,]*)\s?\$(?!\s*\d)/g;
        while ((mm = re2.exec(line))) all.push({ v: parseMoney(mm[1] || mm[2]), i: mm.index });
        if (all.length >= 2 && /-|−/.test(line.slice(all[0].i, all[1].i + 1))) {
          res.other.push({ label: 'Rabatt (Lieferant)', v: -all[1].v });
          res.subtotal = all[0].v;
          res.total = all.length >= 3 ? all[all.length - 1].v : L.round2(all[0].v - all[1].v);
        } else res.total = pr.v;
        return;
      }
      var rest = pr ? line.replace(pr.raw, ' ') : line;
      var r = L.parseLine(rest);
      var code = r.code || (r.status === 'askform' || r.status === 'confirm' || r.status === 'askqty' ? (r.code || r.alts[0]) : null);
      if (r.status === 'askform') code = r.alts[0];
      if (code && L.byCode(code)) {
        var q = r.qty;
        if (!res.items[code]) { res.items[code] = { qty: 0, total: 0, hasPrice: false, unit: r.unit }; res.order.push(code); }
        res.items[code].qty = L.round2(res.items[code].qty + q);
        if (pr) { res.items[code].total = L.round2(res.items[code].total + pr.v); res.items[code].hasPrice = true; }
        return;
      }
      if (pr) res.other.push({ label: line.replace(pr.raw, '').replace(/[:=\-–]+\s*$/, '').trim() || 'Sonstiges', v: /discount|rabatt|-\s*\$/i.test(line) ? -pr.v : pr.v });
      else if (/\d/.test(line)) res.unknown.push(line);
    });
    return res;
  }
  function reconCalc(o) {
    var c = orderCalc(o), sp = parseSupplier(o.supplierText), rows = [], diffs = 0, codes = [];
    var ours = {};
    c.agg.lines.forEach(function (l) { if (!ours[l.p.c]) { ours[l.p.c] = { qty: 0, total: 0, unit: l.unit }; codes.push(l.p.c); } ours[l.p.c].qty += l.qty; ours[l.p.c].total = L.round2(ours[l.p.c].total + (l.total || 0)); });
    sp.order.forEach(function (cd) { if (codes.indexOf(cd) < 0) codes.push(cd); });
    var catBad = 0;
    codes.forEach(function (cd) {
      var a = ours[cd] || null, b = sp.items[cd] || null, st = 'ok';
      if (b && b.hasPrice) {
        var pp = L.byCode(cd), u = b.unit || (a && a.unit) || L.defaultUnit(pp);
        var cat = L.priceItems([{ status: 'ok', code: cd, qty: b.qty, unit: u }]).total;
        b.cat = cat; b.catOk = Math.abs(cat - b.total) < 0.005;
        if (!b.catOk) catBad++;
      }
      if (!a) st = 'extra'; else if (!b) st = 'missing';
      else if (Math.abs(a.qty - b.qty) > 0.001) st = 'qty';
      else if (b.hasPrice && Math.abs(a.total - b.total) > 0.005) st = 'price';
      if (st !== 'ok') diffs++;
      rows.push({ code: cd, a: a, b: b, st: st, diff: L.round2((b && b.hasPrice ? b.total : 0) - (a ? a.total : 0)) });
    });
    var otherSum = 0; sp.other.forEach(function (x) { otherSum += x.v; });
    var theirsSum = 0; sp.order.forEach(function (cd) { theirsSum += sp.items[cd].total; });
    var theirTotal = sp.total != null ? sp.total : L.round2(theirsSum + (sp.ship || 0) + otherSum);
    var shipDiff = sp.ship != null && Math.abs(sp.ship - c.ship) > 0.005;
    var totDiff = Math.abs(theirTotal - c.end) > 0.005;
    if (shipDiff) diffs++;
    if (totDiff && !diffs) diffs++;
    return { c: c, sp: sp, rows: rows, diffs: diffs, catBad: catBad, theirTotal: L.round2(theirTotal), shipDiff: shipDiff, totDiff: totDiff, otherSum: L.round2(otherSum) };
  }
  function vRecon(t) {
    var o = findOrder(t.id);
    if (!o) { state.stack.pop(); return vOrders(); }
    var h = navBar('Zurück', 'Abgleich', '');
    h += '<div class="lt">Abgleich</div><div class="lsub">Deine Berechnung neben der Rechnung vom Lieferanten</div>';
    h += '<div class="sec" style="margin-top:18px"><div class="sh"><span>Rechnung vom Lieferanten</span><button class="hbtn" data-act="reconPaste">Einfügen</button></div>' +
      '<div class="card"><textarea class="ta" id="rtext" data-inp="rtext" placeholder="Rechnung hier einfügen, z. B.&#10;RT10 = 10kit $550&#10;BP5 = 2kit $60&#10;Shipping: $50&#10;Total: $660" spellcheck="false" autocapitalize="none" style="min-height:96px">' + esc(o.supplierText || '') + '</textarea></div></div>';
    h += '<div id="rres">' + reconResult(o) + '</div>';
    h += '<div class="spacer"></div>';
    return h;
  }
  function reconResult(o) {
    if (!o.supplierText || !o.supplierText.trim()) return '<div class="sf" style="padding-top:10px">Füge die Rechnung oder Liste ein, die du vom Lieferanten bekommen hast. Codes, Mengen und Preise werden automatisch erkannt und mit deiner Bestellung verglichen.</div>';
    var R = reconCalc(o), h = '';
    var delta = L.round2(R.theirTotal - R.c.end);
    h += '<div class="sec" style="margin-top:18px"><div class="card"><div class="hero" style="padding:18px 20px 16px">' +
      (R.diffs ? '<div class="rc-badge warn">' + R.diffs + (R.diffs === 1 ? ' Unterschied' : ' Unterschiede') + '</div>' : '<div class="rc-badge ok">✓ Alles stimmt</div>') +
      '<div class="cmp2"><div><span class="l">Deine Berechnung</span><span class="v">' + usd(R.c.end) + '</span></div><div><span class="l">Lieferant</span><span class="v">' + usd(R.theirTotal) + '</span></div></div>' +
      (Math.abs(delta) > 0.005 ? '<div class="meta" style="font-weight:600;color:var(' + (delta > 0 ? '--orange' : '--green') + ')">Lieferant verlangt ' + usd(Math.abs(delta)) + (delta > 0 ? ' mehr' : ' weniger') + '</div>' : '') +
      '</div>' +
      '<div class="chkrow"><span class="ck ' + (R.catBad ? 'bad' : 'ok') + '">' + (R.catBad ? '!' : '✓') + '</span><div><b>Preise laut Katalog</b><small>' + (R.catBad ? R.catBad + (R.catBad === 1 ? ' Preis weicht' : ' Preise weichen') + ' von der Preisliste ab' : 'Alle Preise auf der Rechnung stimmen mit der Preisliste') + '</small></div></div>' +
      '<div class="chkrow"><span class="ck ' + (R.rows.some(function (x) { return x.st !== 'ok'; }) ? 'bad' : 'ok') + '">' + (R.rows.some(function (x) { return x.st !== 'ok'; }) ? '!' : '✓') + '</span><div><b>Mit deiner Bestellung</b><small>' +
      (function () { var m = R.rows.filter(function (x) { return x.st === 'missing'; }).length, e = R.rows.filter(function (x) { return x.st === 'extra'; }).length, q = R.rows.filter(function (x) { return x.st === 'qty' || x.st === 'price'; }).length; var parts = []; if (m) parts.push(m + ' fehlt'); if (e) parts.push(e + ' extra'); if (q) parts.push(q + ' anders'); return parts.length ? parts.join(' · ') : 'Alle Produkte und Mengen stimmen'; })() +
      '</small></div></div></div></div>';
    h += '<div class="sec"><div class="card"><div class="rtab head"><div class="rc1">Produkt</div><div class="rc2">Du</div><div class="rc2">Lieferant</div><div class="rc3">±</div></div>';
    R.rows.forEach(function (r) {
      var cls = r.st === 'ok' ? '' : ' bad';
      var lab = { ok: '<span class="okc">✓</span>', qty: '<span class="warnc">Menge</span>', price: '<span class="warnc">' + (r.diff > 0 ? '+' : '−') + usd(Math.abs(r.diff)) + '</span>', missing: '<span class="red">fehlt</span>', extra: '<span class="red">extra</span>' }[r.st];
      var cell = function (x, u, sup) {
        if (!x) return '<b class="subc">–</b><small>&nbsp;</small>';
        var catLine = '';
        if (sup && x.hasPrice) {
          if (!x.catOk) catLine = '<small class="catl" style="color:var(--orange)">Liste ' + usd(x.cat) + '</small>';
          else if (r.st !== 'ok') catLine = '<small class="catl" style="color:var(--green)">Liste ✓</small>';
        }
        return '<b>' + (x.hasPrice === false ? '–' : usd(x.total)) + '</b><small>' + esc(L.fmtQ(x.qty) + ' ' + L.unitLabel(u || x.unit || 'kit', x.qty)) + '</small>' + catLine;
      };
      h += '<div class="rtab' + cls + '"><div class="rc1"><b>' + esc(r.code) + '</b><small>' + esc(shortName(L.byCode(r.code))) + '</small></div>' +
        '<div class="rc2">' + cell(r.a, r.a && r.a.unit) + '</div><div class="rc2' + (r.st === 'qty' || r.st === 'price' || (r.b && r.b.hasPrice && !r.b.catOk) ? ' hl' : '') + '">' + cell(r.b, r.a && r.a.unit, true) + '</div><div class="rc3">' + lab + '</div></div>';
    });
    // Shipping, Sonstiges, Total
    h += '<div class="rtab sum"><div class="rc1"><b>Shipping</b></div><div class="rc2"><b>' + usd(R.c.ship) + '</b></div><div class="rc2' + (R.shipDiff ? ' hl' : '') + '"><b>' + (R.sp.ship != null ? usd(R.sp.ship) : '–') + '</b></div><div class="rc3">' + (R.sp.ship == null ? '' : R.shipDiff ? '<span class="warnc">' + (R.sp.ship > R.c.ship ? '+' : '−') + usd(Math.abs(L.round2(R.sp.ship - R.c.ship))) + '</span>' : '<span class="okc">✓</span>') + '</div></div>';
    if (R.c.adj || R.sp.other.length) {
      h += '<div class="rtab sum"><div class="rc1"><b>Sonstiges</b><small>' + esc(R.sp.other.length ? R.sp.other.map(function (x) { return x.label; }).join(', ') : 'Rabatt, Zoll …') + '</small></div><div class="rc2"><b>' + (R.c.adj ? (R.c.adj < 0 ? '−' : '') + usd(Math.abs(R.c.adj)) : '–') + '</b></div><div class="rc2"><b>' + (R.sp.other.length ? (R.otherSum < 0 ? '−' : '') + usd(Math.abs(R.otherSum)) : '–') + '</b></div><div class="rc3"></div></div>';
    }
    h += '<div class="rtab sum total"><div class="rc1"><b>Total</b></div><div class="rc2"><b>' + usd(R.c.end) + '</b></div><div class="rc2' + (R.totDiff ? ' hl' : '') + '"><b>' + usd(R.theirTotal) + '</b>' + (R.sp.total == null ? '<small>berechnet</small>' : '') + '</div><div class="rc3">' + (R.totDiff ? '<span class="warnc">' + (delta > 0 ? '+' : '−') + usd(Math.abs(delta)) + '</span>' : '<span class="okc">✓</span>') + '</div></div>';
    h += '</div>';
    h += '<div class="sf">„fehlt“ = bei dir bestellt, auf der Rechnung nicht. „extra“ = auf der Rechnung, aber nicht bestellt. „Liste“ = Preis laut Preisliste für diese Menge. Gelb = Menge oder Preis anders.</div></div>';
    if (R.sp.unknown.length) {
      h += '<div class="sec"><div class="sh">Nicht erkannt</div><div class="card">';
      R.sp.unknown.forEach(function (u) { h += '<div class="row"><div class="main"><div class="t subc" style="font-size:15px">' + esc(u) + '</div></div></div>'; });
      h += '</div></div>';
    }
    return h;
  }

  /* Preisliste */
  function vPrices() {
    var h = navBar('', 'Preisliste', '');
    var pc = catById(state.priceCat);
    h += '<div class="lt">Preisliste</div><div class="lsub"><button class="catpill" data-act="catSheet">' + esc(pc.name) + CHEV_DOWN + '</button><span>' + esc((pc.sub ? pc.sub + ' · ' : '') + L.PRODUCTS.length + ' Produkte') + '</span></div>';
    h += '<div class="search">' + ICON_SEARCH + '<input id="pq" data-inp="priceQ" placeholder="Suchen: Reta, RT10, BPC …" value="' + esc(state.priceQ) + '" autocomplete="off" spellcheck="false"></div>';
    var secs = [['all', 'Alle'], ['pep', 'Peptide'], ['oral', 'Orals'], ['oil', 'Öle'], ['cart', 'Cartridges'], ['raw', 'Raws']];
    h += '<div class="seg">' + secs.map(function (s) { return '<button class="' + (state.priceSec === s[0] ? 'on' : '') + '" data-act="priceSec" data-sec="' + s[0] + '">' + s[1] + '</button>'; }).join('') + '</div>';
    h += '<div id="plist">' + priceList() + '</div>';
    return h;
  }
  function priceHead(p) {
    if (p.s === 'pep') return ['Kit', 'ab 10 Kits'];
    if (p.s === 'oral') return ['Bottle', 'ab 10'];
    if (p.s === 'oil') return ['Vial', 'Kit'];
    if (p.s === 'cart') return ['Kit', ''];
    return ['100 g', '500 g', '1 kg'];
  }
  function priceList() {
    var list = L.search(state.priceQ, state.priceSec);
    if (!list.length) return '<div class="empty" style="padding-top:40px"><b>Nichts gefunden</b>Versuche es mit dem Code oder einem Teil des Namens.</div>';
    var secs = {}, order = [];
    list.slice(0, 400).forEach(function (p) { if (!secs[p.s]) { secs[p.s] = []; order.push(p.s); } secs[p.s].push(p); });
    if (state.priceQ) order.sort(function (a, b) { return L.SEC_ORDER[a] - L.SEC_ORDER[b]; });
    var h = '';
    order.forEach(function (sk, si) {
      var hd = colHeads(sk);
      h += '<div class="sec" style="margin-top:' + (si ? 30 : 18) + 'px"><div class="sh">' + L.SEC_LABEL[sk] + '</div>';
      byName(secs[sk]).forEach(function (grp) {
        h += '<div class="gcard"><div class="ghead"><div class="gn">' + esc(grp.name) + '</div><div class="sp lab">' + hd[0] + '</div><div class="sp2 lab" style="width:52px">' + hd[1] + '</div></div>';
        grp.items.forEach(function (p) { h += priceRow(p); });
        h += '</div>';
      });
      h += '</div>';
    });
    h += '<div class="spacer"></div>';
    return h;
  }
  function priceRow(p) {
    var v = colVals(p);
    return '<div class="srow tap" data-act="priceDetail" data-code="' + esc(p.c) + '">' +
      '<div class="sn"><div class="t">' + esc(p.d || p.c) + '</div><div class="d">' + esc(p.c + (p.k ? ' · ' + p.k : '')) + '</div></div>' +
      '<div class="sp">' + (v[0] != null ? usd(v[0]) : '–') + '</div>' +
      '<div class="sp2" style="width:52px">' + (v[1] != null ? usd(v[1]) : '') + '</div></div>';
  }



  /* Einstellungen */
  function vSettings() {
    var h = navBar('', 'Einstellungen', '');
    h += '<div class="lt">Einstellungen</div>';
    h += '<div class="sec" style="margin-top:18px"><div class="sh">Wechselkurs Dollar → Euro</div>' + rateCard() + '</div>';
    h += '<div class="sec"><div class="card"><div class="row"><div class="main"><div class="t">Eigener Kurs</div><div class="s">Leer lassen = Live-Kurs</div></div>' +
      '<input class="inp" data-inp="manualRate" inputmode="decimal" placeholder="z. B. 0,92" value="' + (db.settings.manual ? esc(String(db.settings.manual).replace('.', ',')) : '') + '" style="text-align:right;width:110px;flex:none"></div></div>' +
      '<div class="sf">Der Live-Kurs ist der offizielle Tageskurs der Europäischen Zentralbank. Er wird beim Öffnen der App und alle 10 Minuten neu geladen. Ohne Internet gilt der zuletzt geladene Kurs.</div></div>' +
      '<div class="sec"><div class="sh">DHL-Sendungsstatus</div><div class="card"><div class="row"><div class="main"><div class="t">DHL-Schlüssel</div></div>' +
      '<input class="inp" data-inp="dhlKey" type="password" placeholder="optional" value="' + esc(db.settings.dhlKey || '') + '" autocomplete="off" spellcheck="false" style="text-align:right;width:58%;flex:none"></div>' +
      '<div class="row tap" data-act="dhlPasteKey"><div class="main"><div class="t blue">Aus Zwischenablage einfügen</div></div></div>' +
      '<div class="row tap" data-act="dhlPortal"><div class="main"><div class="t blue">Kostenlosen Schlüssel holen</div><div class="s">developer.dhl.com</div></div>' + CHEV + '</div></div>' +
      '<div class="sf">Freiwillig. Ohne Schlüssel liest die App den Status im Hintergrund von der DHL-Website. Mit Schlüssel geht es über die offizielle DHL-Schnittstelle – das ist zuverlässiger. So bekommst du ihn: auf developer.dhl.com kostenlos registrieren → „Shipment Tracking – Unified“ → „Get Access“ → App anlegen → „API Key“ kopieren und hier einfügen.</div></div>' +
      '<div class="sec"><div class="sh">Versand</div><div class="card"><div class="row"><div class="main"><div class="t">Versand pro Bestellung</div><div class="s">Für neue Bestellungen</div></div>' +
      '<span class="subc" style="font-size:17px;flex:none">$</span><input class="inp" data-inp="defShip" inputmode="decimal" value="' + esc(numOut(defShip())) + '" placeholder="0" style="text-align:right;width:56px;flex:none"></div></div>' +
      '<div class="sf">In jeder Bestellung kannst du Shipping antippen und einzeln ändern.</div></div>';
    h += '<div class="sec"><div class="sh">Daten</div><div class="card">' +
      '<div class="row tap" data-act="exportData"><div class="main"><div class="t blue">Backup teilen</div><div class="s">Alle Bestellungen als Text sichern</div></div></div>' +
      '<div class="row tap" data-act="importData"><div class="main"><div class="t blue">Backup wiederherstellen</div><div class="s">Gesicherten Text einfügen</div></div></div>' +
      '</div></div>';
    h += '<div class="sec"><div class="sh">App-Update</div><div class="card">' +
      '<div class="row"><div class="main"><div class="t">Version</div></div><div class="right subc">' + esc(appVersion()) + '</div></div>' +
      (upd.available ? '<div class="row tap" data-act="showUpdate"><div class="main"><div class="t blue">Update installieren</div><div class="s">Build ' + upd.latest + ' ist verfügbar</div></div><span style="min-width:22px;height:22px;border-radius:11px;background:var(--red);color:#fff;font-size:13px;font-weight:600;display:flex;align-items:center;justify-content:center">1</span></div>' : '') +
      '<div class="row tap" data-act="checkUpdate"><div class="main"><div class="t blue">Nach Updates suchen</div><div class="s" id="updState">' + esc(upd.state || 'Prüft automatisch beim Start der App') + '</div></div>' +
      '<span class="blue' + (upd.checking ? ' spin' : '') + '" id="updIcon" style="display:flex">' + ICON_REFRESH + '</span></div>' +
      '</div></div>';
    h += '<div class="sec"><div class="sh">Info</div><div class="card">' +
      '<div class="row"><div class="main"><div class="t">Preisliste</div></div><div class="right subc">WWB China 11-23</div></div>' +
      '<div class="row"><div class="main"><div class="t">Bestellungen</div></div><div class="right subc">' + db.orders.length + '</div></div>' +
      '</div></div>';
    h += '<div class="spacer"></div>';
    return h;
  }

  /* ---------- Texte zum Kopieren ---------- */
  /* Kurzform: "RT10 = 2kit $120" – eine Zeile pro Code, gleiche Codes zusammengezählt */
  function plainQ(q) { return String(L.round2(q)); }
  function plainUsd(x) { var r = L.round2(Math.abs(x)); return (x < 0 ? '-' : '') + '$' + (r % 1 === 0 ? String(r) : r.toFixed(2)); }
  function qtyUnit(l) {
    var q = plainQ(l.qty);
    if (l.unit === 'kit') return q + 'kit';
    if (l.unit === 'bottle') return q + (l.qty === 1 ? ' bottle' : ' bottles');
    if (l.unit === 'vial') return q + (l.qty === 1 ? ' vial' : ' vials');
    if (l.unit === 'g') return q + 'g';
    return q + ' ' + l.unit;
  }
  function shortLines(lines) {
    return lines.map(function (l) { return l.p.c + ' = ' + qtyUnit(l) + ' ' + (l.total != null ? plainUsd(l.total) : 'no price'); }).join('\n');
  }
  function adjLines(list) {
    return (list || []).filter(function (a) { return Number(a.amt); }).map(function (a) {
      return (a.label || (a.sign < 0 ? 'Discount' : 'Extra')) + ':' + plainUsd((a.sign < 0 ? -1 : 1) * Number(a.amt));
    });
  }
  function orderText(o) {
    var c = orderCalc(o), t = shortLines(c.agg.lines);
    if (c.ship) t += '\nShipping:' + plainUsd(c.ship);
    adjLines(o.adj).forEach(function (x) { t += '\n' + x; });
    return t + '\nTotal: ' + plainUsd(c.end);
  }
  function personText(o, p) {
    var c = personCalc(p, o), t = shortLines(c.priced.lines), extra = adjLines(p.adj);
    (c.removed || []).forEach(function (l) { t += '\n' + l.p.c + ' = ' + qtyUnit(l) + ' – nicht vorhanden' + (l.repTo ? ', ersetzt durch ' + l.repTo : ''); });
    if (c.removed && c.removed.length && !extra.length) t += '\nTotal: ' + plainUsd(c.end);
    if (extra.length) { extra.forEach(function (x) { t += '\n' + x; }); t += '\nTotal: ' + plainUsd(c.end); }
    return t;
  }

  /* ---------- Kataloge verwalten & importieren ---------- */
  var ICON_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19"/><path d="M9 7.5h6"/></svg>';
  var ICON_TICK = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_MORE = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="6" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="18" cy="12" r="1.7"/></svg>';
  var ICON_PDF = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>';
  var CHEV_DOWN = '<svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg>';
  function dateDe(t) { var d = new Date(t); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function catSheet() {
    var cur = catById(state.priceCat).id;
    var body = '<div class="sec" style="margin-top:8px"><div class="card">' + catList().map(function (c) {
      return '<div class="row tap" data-act="catPick" data-id="' + esc(c.id) + '"><span class="caticon">' + ICON_BOOK + '</span>' +
        '<div class="main"><div class="t">' + esc(c.name) + '</div><div class="s">' + catCount(c) + ' Produkte' + (c.builtin ? ' · ' + esc(c.sub) : c.at ? ' · hinzugefügt ' + dateDe(c.at) : '') + '</div></div>' +
        (cur === c.id ? '<span class="tick">' + ICON_TICK + '</span>' : '') +
        (c.builtin ? '' : '<button class="blue morebtn" data-act="catEdit" data-id="' + esc(c.id) + '" aria-label="Bearbeiten">' + ICON_MORE + '</button>') + '</div>';
    }).join('') + '</div></div>' +
      '<div class="sec"><div class="card"><div class="row tap" data-act="catImport"><span class="caticon add">' + ICON_PLUS_S + '</span><div class="main"><div class="t blue">Katalog aus PDF hinzufügen</div></div></div></div>' +
      '<div class="sf">Wähle die Preisliste eines Lieferanten als PDF. Die App liest Codes, Namen, Dosierungen und Preise heraus – vor dem Speichern kannst du alles prüfen.</div></div>';
    openSheet('Kataloge', body, null, null);
  }
  function catEditSheet(c) {
    if (!c || c.builtin) return;
    var used = db.orders.filter(function (o) { return o.cat === c.id; }).length;
    var body = '<div class="shero"><div class="caticon big">' + ICON_BOOK + '</div></div>' +
      '<div class="sec" style="margin-top:14px"><div class="sh">Name</div><div class="card"><div class="row"><input class="inp" id="f_cname" value="' + esc(c.name) + '" autocomplete="off" autocapitalize="words"></div></div>' +
      '<div class="sf">' + catCount(c) + ' Produkte' + (c.file ? ' · aus ' + esc(c.file) : '') + (used ? ' · in ' + used + (used === 1 ? ' Bestellung' : ' Bestellungen') + ' verwendet' : '') + '</div></div>' +
      '<div class="sec"><div class="card"><div class="row tap" data-act="catDel" data-id="' + esc(c.id) + '"><div class="main"><div class="t red" style="text-align:center">Katalog löschen</div></div></div></div></div>';
    openSheet('Katalog', body, null, function (el) {
      var v = el.querySelector('#f_cname').value.trim();
      if (!v) { toast('Bitte einen Namen eingeben'); return; }
      c.name = v; save(); closeSheet(); render(true);
    }, null, 'Speichern');
  }
  function catDel(el) {
    var c = catById(el.dataset.id); if (c.builtin) return;
    var used = db.orders.filter(function (o) { return o.cat === c.id; });
    confirmSheet('„' + c.name + '“ löschen?', used.length ? used.length + (used.length === 1 ? ' Bestellung verwendet' : ' Bestellungen verwenden') + ' diesen Katalog. Sie rechnen danach mit „' + CAT_WWB.name + '“.' : 'Der Katalog wird aus der App entfernt.', 'Löschen', function () {
      used.forEach(function (o) { o.cat = 'wwb'; });
      db.catalogs = db.catalogs.filter(function (x) { return x !== c; });
      L.dropCatalog(c.id);
      if (state.priceCat === c.id) state.priceCat = 'wwb';
      if (db.settings.lastCat === c.id) db.settings.lastCat = 'wwb';
      save(); closeSheet(); render(true); toast('Katalog gelöscht');
    });
  }

  var pdfLib = null;
  function loadPdfLib(cb) {
    if (window.pdfjsLib) { cb(); return; }
    var files = ['pdfjs/pdf.worker.js', 'pdfjs/pdf.js'], i = 0;
    (function next() {
      if (i >= files.length) { cb(); return; }
      var sc = document.createElement('script'); sc.src = files[i++];
      sc.onload = next; sc.onerror = function () { cb(new Error('load')); };
      document.head.appendChild(sc);
    })();
  }
  function catImport() {
    var inp = document.getElementById('pdfin');
    if (!inp) {
      inp = document.createElement('input');
      inp.type = 'file'; inp.accept = 'application/pdf,.pdf'; inp.id = 'pdfin'; inp.style.display = 'none';
      document.body.appendChild(inp);
      inp.addEventListener('change', function () { var f = inp.files && inp.files[0]; inp.value = ''; if (f) readPdf(f); });
    }
    inp.click();
  }
  function importBusy(msg) {
    var body = '<div class="impwait"><div class="sp-big">' + ptrSpinner() + '</div><b>' + esc(msg) + '</b><small>Das dauert nur einen Moment.</small></div>';
    if (sheetOpen) { var sb = document.querySelector('#sheet .sbody'); if (sb) { sb.innerHTML = body; var tt = document.querySelector('#sheet .tt'); if (tt) tt.textContent = 'Katalog'; var r = document.querySelector('#sheet .shead .r'); if (r) r.remove(); var f = document.querySelector('#sheet .sfoot'); if (f) f.remove(); return; } }
    openSheet('Katalog', body, null, null);
  }
  function importFail(title, text) {
    var body = '<div class="impwait"><span class="ck bad" style="width:44px;height:44px;font-size:22px">!</span><b>' + esc(title) + '</b><small>' + esc(text) + '</small></div>' +
      '<div class="btnrow" style="margin-top:6px"><button class="btn plain" data-act="catImport">Andere PDF wählen</button></div>';
    var sb = sheetOpen && document.querySelector('#sheet .sbody');
    if (sb) sb.innerHTML = body; else openSheet('Katalog', body, null, null);
  }
  function readPdf(file) {
    importBusy('PDF wird gelesen …');
    var fr = new FileReader();
    fr.onerror = function () { importFail('Datei nicht lesbar', 'Die Datei konnte nicht geöffnet werden.'); };
    fr.onload = function () {
      loadPdfLib(function (err) {
        if (err || !window.pdfjsLib) { importFail('PDF-Leser fehlt', 'Bitte die App neu starten und nochmal versuchen.'); return; }
        var data = new Uint8Array(fr.result);
        window.pdfjsLib.getDocument({ data: data, isEvalSupported: false, useSystemFonts: true, disableFontFace: true }).promise.then(function (doc) {
          var pages = [], n = doc.numPages, k = 0;
          (function page() {
            if (k >= n) return done();
            doc.getPage(++k).then(function (pg) { return pg.getTextContent(); }).then(function (tc) {
              pages.push(tc.items.filter(function (i) { return i.str && i.str.trim(); }).map(function (i) {
                return { s: i.str, x: i.transform[4], y: i.transform[5], w: i.width, h: i.height || Math.abs(i.transform[3]) };
              }));
              page();
            }).catch(function () { page(); });
          })();
          function done() {
            var res;
            try { res = window.CatParse.parse(pages); } catch (e) { res = { products: [] }; }
            if (!res.products.length) {
              var txt = pages.reduce(function (a, p) { return a + p.length; }, 0);
              importFail('Keine Preise gefunden', txt ? 'In dieser PDF wurde keine Preistabelle erkannt.' : 'Die PDF enthält keinen Text – vermutlich ist sie eingescannt oder ein Bild.');
              return;
            }
            catReviewSheet(res, file.name || 'Preisliste.pdf');
          }
        }).catch(function (e) {
          importFail('PDF nicht lesbar', /password/i.test(String(e && e.name)) ? 'Die PDF ist mit einem Passwort geschützt.' : 'Die Datei ist beschädigt oder keine PDF.');
        });
      });
    };
    fr.readAsArrayBuffer(file);
  }
  function catReviewSheet(res, fname) {
    var list = res.products, off = {};
    var guess = (res.title || '').replace(/[^0-9A-Za-zÄÖÜäöüß&.\- ]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (!guess || guess.length > 40) guess = fname.replace(/\.pdf$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
    var counts = {}; list.forEach(function (p) { counts[p.s] = (counts[p.s] || 0) + 1; });
    var noName = list.filter(function (p) { return p.n === p.c; }).length;
    function heads(sec) { return colHeads(sec); }
    function row(p, i) {
      var v = colVals(p);
      return '<div class="srow tap improw" data-act="impToggle" data-i="' + i + '">' +
        '<div class="sn"><div class="t">' + esc(p.n) + '</div><div class="d">' + esc([p.c, p.d, p.k].filter(Boolean).join(' · ')) + '</div></div>' +
        '<div class="sp">' + (v[0] != null ? usd(v[0]) : '–') + '</div><div class="sp2" style="width:52px">' + (v[1] != null ? usd(v[1]) : '') + '</div></div>';
    }
    var h = '<div class="shero"><div class="pdficon">' + ICON_PDF + '</div><div class="sh-t" id="imp_n">' + list.length + ' Produkte erkannt</div>' +
      '<div class="subc" style="margin-top:3px">' + esc(fname) + '</div></div>' +
      '<div class="qchips center" style="margin-top:10px">' + Object.keys(counts).sort(function (a, b) { return L.SEC_ORDER[a] - L.SEC_ORDER[b]; }).map(function (k) { return '<span class="qchip static">' + L.SEC_LABEL[k] + ' ' + counts[k] + '</span>'; }).join('') + '</div>' +
      '<div class="sec" style="margin-top:20px"><div class="sh">Name des Katalogs</div><div class="card"><div class="row"><input class="inp" id="f_cname" value="' + esc(guess) + '" autocomplete="off" autocapitalize="words" placeholder="z. B. Lieferant B"></div></div>' +
      '<div class="sf">Preise in Dollar. Tippe auf ein Produkt, das nicht übernommen werden soll.' + (noName ? ' Bei ' + noName + ' Produkten wurde kein Name erkannt.' : '') + '</div></div>';
    var secs = {}, order = [];
    list.forEach(function (p, i) { if (!secs[p.s]) { secs[p.s] = []; order.push(p.s); } secs[p.s].push(i); });
    order.forEach(function (sk) {
      var hd = heads(sk);
      h += '<div class="sec" style="margin-top:22px"><div class="sh">' + L.SEC_LABEL[sk] + '</div><div class="gcard"><div class="ghead"><div class="gn">Produkt</div><div class="sp lab">' + hd[0] + '</div><div class="sp2 lab" style="width:52px">' + hd[1] + '</div></div>';
      secs[sk].forEach(function (i) { h += row(list[i], i); });
      h += '</div></div>';
    });
    h += '<div style="height:12px"></div>';
    var mk = function () {
      openSheet('Neuer Katalog', h, null, function (el) {
        var name = el.querySelector('#f_cname').value.trim();
        if (!name) { toast('Bitte einen Namen eingeben'); el.querySelector('#f_cname').focus(); return; }
        var prods = list.filter(function (p, i) { return !off[i]; });
        if (!prods.length) { toast('Keine Produkte ausgewählt'); return; }
        var c = { id: 'c' + uid(), name: name, products: prods, at: Date.now(), file: fname };
        db.catalogs.push(c); state.priceCat = c.id; save(); closeSheet();
        if (state.tab !== 'prices') setTab('prices'); else { render(); window.scrollTo(0, 0); }
        toast('Katalog „' + name + '“ gespeichert');
      }, null, 'Katalog speichern (' + list.length + ')');
      sheetCtx.imp = {
        toggle: function (el) {
          var i = +el.dataset.i; off[i] = !off[i]; el.classList.toggle('off', off[i]);
          var n = list.length - Object.keys(off).filter(function (k) { return off[k]; }).length;
          var b = document.getElementById('sheetMain'); if (b) b.textContent = 'Katalog speichern (' + n + ')';
        }
      };
    };
    if (sheetOpen) { closeSheet(); setTimeout(mk, 320); } else mk();
  }

  /* ---------- Sheets ---------- */
  var sheetOpen = false, sheetCtx = null;
  function openSheet(title, body, okLabel, onOk, onMount, bottomLabel) {
    var el = document.getElementById('sheet');
    el.innerHTML = '<div class="sheet-bd" data-act="closeSheet"></div><div class="sheet"><div class="grab"></div>' +
      '<div class="shead"><button data-act="closeSheet">Abbrechen</button><div class="tt">' + esc(title) + '</div>' +
      (okLabel ? '<button class="r" data-act="sheetOk">' + esc(okLabel) + '</button>' : '<span style="min-width:96px"></span>') + '</div>' +
      '<div class="sbody">' + body + '</div>' +
      (bottomLabel ? '<div class="sfoot"><button class="btn primary" data-act="sheetOk" id="sheetMain">' + esc(bottomLabel) + '</button></div>' : '') + '</div>';
    el.classList.add('open');
    sheetOpen = true;
    sheetCtx = { onOk: onOk };
    el.querySelectorAll('.amtbox input').forEach(sizeAmt);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('show'); if (onMount) onMount(el); }); });
  }
  function sizeAmt(i) { var n = Math.max(1, (i.value || i.placeholder || '0').length); i.style.width = (n * 0.62 + 0.25) + 'em'; }
  function closeSheet() {
    var el = document.getElementById('sheet');
    el.classList.remove('show');
    sheetOpen = false; sheetCtx = null;
    if (document.activeElement) document.activeElement.blur();
    setTimeout(function () { if (!sheetOpen) { el.classList.remove('open'); el.innerHTML = ''; } }, 300);
  }
  function confirmSheet(title, text, label, fn) {
    openSheet(title, '<div class="sf" style="padding:6px 24px 4px;font-size:15px;text-align:center">' + esc(text) + '</div>' +
      '<div class="btnrow" style="margin-top:16px"><button class="btn danger" data-act="sheetOk">' + esc(label) + '</button></div>', null, fn);
  }

  function orderSheet(o) {
    var isNew = !o;
    var st = { date: o ? o.date : todayIso(), cat: o ? (o.cat || 'wwb') : catById(db.settings.lastCat).id };
    function catRows() {
      return catList().map(function (c) {
        return '<div class="row tap" data-act="odCat" data-id="' + esc(c.id) + '"><span class="caticon">' + ICON_BOOK + '</span><div class="main"><div class="t">' + esc(c.name) + '</div><div class="s">' + catCount(c) + ' Produkte</div></div>' +
          (st.cat === c.id ? '<span class="tick">' + ICON_TICK + '</span>' : '') + '</div>';
      }).join('');
    }
    function yIso() { var d = new Date(); d.setDate(d.getDate() - 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function tile() { var d = dObj(st.date); return '<div class="bigtile"><span>' + WDS[d.getDay()] + '</span><b>' + d.getDate() + '</b></div>'; }
    function chips() {
      var t = todayIso(), y = yIso();
      return '<button class="qchip' + (st.date === t ? ' on' : '') + '" data-act="odDate" data-d="' + t + '">Heute</button>' +
        '<button class="qchip' + (st.date === y ? ' on' : '') + '" data-act="odDate" data-d="' + y + '">Gestern</button>' +
        '<label class="qchip' + (st.date !== t && st.date !== y ? ' on' : '') + '" style="position:relative">Anderes Datum<input type="date" id="f_date" value="' + esc(st.date) + '" class="dpick"></label>';
    }
    var body = '<div class="shero"><div id="od_tile">' + tile() + '</div>' +
      '<div class="sh-t" id="od_long">' + esc(wd(st.date) + ', ' + dLong(st.date)) + '</div></div>' +
      '<div class="qchips center" id="od_chips">' + chips() + '</div>' +
      '<div class="sec" style="margin-top:22px"><div class="sh">Name der Bestellung</div><div class="card"><div class="row">' +
      '<input class="inp" id="f_title" placeholder="Optional, z. B. China Dezember" value="' + esc(o ? o.title || '' : '') + '" autocomplete="off"></div></div>' +
      '<div class="sf">Ohne Namen wird das Datum angezeigt.' + (isNew ? ' Shipping ' + usd(defShip()) + ' wird automatisch hinzugefügt.' : '') + '</div></div>' +
      (db.catalogs.length ? '<div class="sec"><div class="sh">Katalog</div><div class="card" id="od_cats">' + catRows() + '</div><div class="sf">Die Preise dieser Bestellung kommen aus diesem Katalog.</div></div>' : '');
    openSheet(isNew ? 'Neue Bestellung' : 'Bestellung', body, null, function (el) {
      var ti = el.querySelector('#f_title').value.trim();
      if (isNew) {
        var no = { id: uid(), date: st.date, title: ti, tracking: '', fixRate: null, persons: [], adj: [], shipping: defShip(), created: Date.now(), cat: st.cat };
        db.settings.lastCat = st.cat;
        db.orders.push(no); save(); closeSheet();
        push({ v: 'order', id: no.id });
      } else { o.date = st.date; o.title = ti; if ((o.cat || 'wwb') !== st.cat) { o.cat = st.cat; db.settings.lastCat = st.cat; } save(); closeSheet(); render(true); }
    }, function (el) {
      el.addEventListener('change', function (e) { if (e.target.id === 'f_date' && e.target.value) sheetCtx.od.set(e.target.value); });
    }, isNew ? 'Bestellung anlegen' : 'Speichern');
    sheetCtx.od = {
      cat: function (id) { st.cat = id; var b = document.getElementById('od_cats'); if (b) b.innerHTML = catRows(); },
      set: function (d) {
        st.date = d;
        document.getElementById('od_tile').innerHTML = tile();
        document.getElementById('od_long').textContent = wd(d) + ', ' + dLong(d);
        document.getElementById('od_chips').innerHTML = chips();
      }
    };
  }

  function recentNames(exclude) {
    var seen = {}, out = [];
    (exclude || []).forEach(function (n) { seen[n.toLowerCase()] = 1; });
    db.orders.slice().sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); }).forEach(function (o) {
      o.persons.forEach(function (p) { var k = (p.name || '').toLowerCase(); if (k && !seen[k]) { seen[k] = 1; out.push(p.name); } });
    });
    return out.slice(0, 10);
  }
  function nameSheet(title, value, okLabel, fn, suggestions) {
    var body = '<div class="shero"><div class="avatar big" id="nm_av">' + esc(value ? initials(value) : '') + '</div></div>' +
      '<div class="card" style="margin-top:18px"><div class="row"><input class="inp center" id="f_name" placeholder="Name" value="' + esc(value || '') + '" autocomplete="off" autocapitalize="words" enterkeyhint="done" style="font-size:20px;font-weight:600"></div></div>';
    if (suggestions && suggestions.length) {
      body += '<div class="sec" style="margin-top:22px"><div class="sh">Zuletzt</div><div class="qchips" style="padding:0 16px">' +
        suggestions.map(function (n) { return '<button class="qchip person" data-act="nmPick" data-n="' + esc(n) + '"><span class="avatar tiny">' + esc(initials(n)) + '</span>' + esc(n) + '</button>'; }).join('') + '</div></div>';
    }
    openSheet(title, body, null, function (el) {
      var v = el.querySelector('#f_name').value.trim();
      if (!v) { toast('Bitte einen Namen eingeben'); return; }
      fn(v);
    }, function (el) {
      var i = el.querySelector('#f_name');
      i.addEventListener('input', function () { document.getElementById('nm_av').textContent = i.value.trim() ? initials(i.value) : ''; });
      i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (sheetCtx && sheetCtx.onOk) sheetCtx.onOk(el); } });
      if (!value) i.focus(); else { i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
    }, okLabel);
    sheetCtx.nm = { pick: function (n) { var el = document.getElementById('sheet'); el.querySelector('#f_name').value = n; if (sheetCtx.onOk) sheetCtx.onOk(el); } };
  }

  /* Position bearbeiten */
  function itemSheet(o, p, key) {
    var items = L.parseText(p.text || '', p.ov);
    var it = null;
    for (var i = 0; i < items.length; i++) if (L.lineKey(items[i].line) === key) { it = items[i]; break; }
    if (!it) return;
    var sel = { code: it.status === 'ok' ? it.code : (it.alts && it.alts[0]) || null, qty: it.qty || 1, unit: it.unit };
    var guess = it.line.replace(/\d+\s*(x|mal|kits?|stk)\b/gi, '').replace(/\b(x|mal)\s*\d+/gi, '').trim();
    function selProduct() { return L.byCode(sel.code); }
    function body() {
      var sp = selProduct();
      var h = '<div class="sf" style="padding:2px 24px 0;text-align:center">„' + esc(it.line) + '“</div>';
      h += '<div class="sec" style="margin-top:14px"><div class="sh">Produkt</div><div class="card">';
      if (sp) h += '<div class="row"><span class="code">' + esc(sp.c) + '</span><div class="main"><div class="t" style="font-size:16px">' + esc(sp.n) + '</div><div class="s">' + esc([sp.d, sp.k, L.SEC_LABEL[sp.s]].filter(Boolean).join(' · ')) + '</div></div></div>';
      else h += '<div class="row"><div class="main"><div class="t subc">Noch kein Produkt gewählt</div></div></div>';
      h += '</div></div>';
      if (sp) {
        var isRaw = sp.s === 'raw';
        h += '<div class="sec"><div class="sh">Menge</div><div class="card"><div class="row"><div class="main"><div class="t">' + (isRaw ? 'Gramm' : L.unitLabel(sel.unit, 2)) + '</div></div>' +
          '<div class="stepper"><button data-act="qty" data-d="' + (isRaw ? -100 : -1) + '">−</button><input id="f_qty" inputmode="decimal" value="' + esc(L.fmtQ(sel.qty)) + '"><button data-act="qty" data-d="' + (isRaw ? 100 : 1) + '">+</button></div></div>';
        if (sp.s === 'oil') {
          h += '<div class="row"><div class="segc" style="flex:1"><button data-act="unit" data-u="kit" class="' + (sel.unit === 'kit' ? 'on' : '') + '"' + (sp.p[1] == null ? ' disabled style="opacity:.35"' : '') + '>Kit ' + (sp.p[1] != null ? usd(sp.p[1]) : '') + '</button>' +
            '<button data-act="unit" data-u="vial" class="' + (sel.unit === 'vial' ? 'on' : '') + '"' + (sp.p[0] == null ? ' disabled style="opacity:.35"' : '') + '>Vial ' + (sp.p[0] != null ? usd(sp.p[0]) : '') + '</button></div></div>';
        }
        h += '</div></div>';
      }
      h += '<div class="sec"><div class="sh">Anderes Produkt suchen</div></div>';
      h += '<div class="search" style="margin-top:0">' + ICON_SEARCH + '<input id="f_q" placeholder="Name oder Code" value="' + esc(guess) + '" autocomplete="off" spellcheck="false"></div>';
      h += '<div id="f_res"></div>';
      h += '<div class="btnrow" style="margin-top:22px"><button class="btn danger" data-act="ignoreItem">Zeile ignorieren</button>' +
        (it.manual ? '<button class="btn" data-act="resetItem">Automatisch</button>' : '') + '</div>';
      return h;
    }
    function results(el) {
      var q = el.querySelector('#f_q').value;
      var list = L.search(q, 'all').slice(0, 25);
      var h = '<div class="card" style="margin-top:10px">';
      if (!list.length) h += '<div class="row"><div class="main"><div class="t subc">Nichts gefunden</div></div></div>';
      list.forEach(function (x) {
        h += '<div class="row tap' + (x.c === sel.code ? ' sel' : '') + '" data-act="selProd" data-code="' + esc(x.c) + '"><span class="code">' + esc(x.c) + '</span>' +
          '<div class="main"><div class="t" style="font-size:16px">' + esc(x.n) + '</div><div class="s">' + esc([x.d, L.SEC_LABEL[x.s]].filter(Boolean).join(' · ')) + '</div></div>' +
          '<div class="right subc" style="font-size:15px">' + esc(x.s === 'oil' ? (x.p[1] != null ? usd(x.p[1]) : usd(x.p[0])) : (x.p[0] != null ? usd(x.p[0]) : '–')) + '</div></div>';
      });
      el.querySelector('#f_res').innerHTML = h + '</div>';
    }
    function readQty(el) {
      var q = el.querySelector('#f_qty');
      if (q) { var v = parseFloat(String(q.value).replace(/\./g, '').replace(',', '.')); if (v > 0) sel.qty = v; }
    }
    function remount(el) {
      var qv = el.querySelector('#f_q') ? el.querySelector('#f_q').value : guess;
      el.querySelector('.sbody').innerHTML = body();
      el.querySelector('#f_q').value = qv;
      results(el);
      el.querySelector('#f_q').addEventListener('input', function () { results(el); });
    }
    openSheet('Position', body(), 'Fertig', function (el) {
      readQty(el);
      if (!sel.code) { toast('Bitte ein Produkt wählen'); return; }
      var sp = selProduct();
      p.ov[key] = { c: sel.code, q: sel.qty, u: sp.s === 'raw' ? 'g' : (sel.unit || L.defaultUnit(sp)) };
      save(); closeSheet(); refreshPerson();
    }, function (el) {
      results(el);
      el.querySelector('#f_q').addEventListener('input', function () { results(el); });
    });
    sheetCtx.item = {
      sel: function (code) {
        var el = document.getElementById('sheet');
        readQty(el);
        var np = L.byCode(code), old = selProduct();
        if (np && np.s === 'raw' && (!old || old.s !== 'raw')) sel.qty = it.grams || 100;
        if (np && np.s !== 'raw' && old && old.s === 'raw') sel.qty = 1;
        sel.code = code; sel.unit = L.defaultUnit(np, sel.unit === 'vial' ? 'vial' : null);
        remount(el);
      },
      qty: function (d) {
        var el = document.getElementById('sheet'); readQty(el);
        sel.qty = Math.max(selProduct() && selProduct().s === 'raw' ? 1 : 1, L.round2(sel.qty + d));
        el.querySelector('#f_qty').value = L.fmtQ(sel.qty);
      },
      unit: function (u) { var el = document.getElementById('sheet'); readQty(el); sel.unit = u; remount(el); },
      ignore: function () { p.ov[key] = { ignore: true }; save(); closeSheet(); refreshPerson(); },
      reset: function () { delete p.ov[key]; save(); closeSheet(); refreshPerson(); }
    };
  }

  function priceSheet(p) {
    var r = curRate();
    var hd = priceHead(p), boxes = '';
    var vals = p.s === 'raw' ? p.p : p.p;
    hd.forEach(function (lab, i) {
      if (!lab) return;
      var v = vals[i];
      boxes += '<div><div class="l">' + esc(lab) + '</div><div class="v">' + (v != null ? usd(v) : '–') + '</div><div class="e">' + (v != null && r ? eurFmt(v * r) : '&nbsp;') + '</div></div>';
    });
    var body = '<div style="text-align:center;padding:4px 20px 14px"><span class="code" style="height:28px;font-size:15px">' + esc(p.c) + '</span>' +
      '<div style="font-size:22px;font-weight:700;margin-top:10px;letter-spacing:-.3px">' + esc(p.n) + '</div>' +
      '<div class="subc" style="margin-top:4px">' + esc([p.d, p.k, L.SEC_LABEL[p.s]].filter(Boolean).join(' · ')) + '</div></div>' +
      '<div class="pricebox">' + boxes + '</div>' +
      '<div class="btnrow" style="margin-top:16px"><button class="btn" data-act="copyCode" data-code="' + esc(p.c) + '">' + ICON_COPY + 'Code kopieren</button></div>';
    openSheet(p.c, body, null, null);
  }

  function importSheet() {
    openSheet('Backup wiederherstellen', '<div class="sec" style="margin-top:10px"><div class="card"><textarea class="ta" id="f_imp" placeholder="Backup-Text hier einfügen" spellcheck="false"></textarea></div>' +
      '<div class="sf">Achtung: Die aktuellen Bestellungen werden durch das Backup ersetzt.</div></div>', 'Laden', function (el) {
        try {
          var d = JSON.parse(el.querySelector('#f_imp').value.trim());
          if (!d || !Array.isArray(d.orders)) throw 0;
          d.settings = d.settings || { manual: null };
          d.orders.forEach(function (o) { o.persons = o.persons || []; o.persons.forEach(function (p) { p.ov = p.ov || {}; }); });
          db = d; if (d.rate) rate = d.rate; save(); closeSheet(); toast('Backup geladen'); render();
        } catch (e) { toast('Ungültiger Backup-Text'); }
      });
  }

  /* Gedrückt halten: nicht vorhanden -> entfernen / ersetzen */
  function itemActionSheet(key) {
    var p = ctxPerson(), o = ctxOrder(); if (!p) return;
    var items = personCalc(p, o).items, it = null;
    for (var i = 0; i < items.length; i++) if (items[i].key === key && !items[i].isRep) { it = items[i]; break; }
    if (!it) return;
    p.chg = p.chg || {};
    var ch = p.chg[key];
    var pp = it.code ? L.byCode(it.code) : null;
    if (!pp) { if (!it.cart) itemSheet(o, p, L.lineKey(it.line)); return; }
    var body = '<div style="text-align:center;padding:4px 24px 16px"><div style="font-size:22px;font-weight:700;letter-spacing:-.02em">' + esc(pp.n.replace(/\s*Cartridge$/i, '')) + ' ' + esc(pp.d) + '</div>' +
      '<div class="subc" style="margin-top:4px;font-size:15px">' + esc(pp.c + ' · ' + L.fmtQ(it.qty) + ' ' + L.unitLabel(it.unit, it.qty)) + (it.cart ? ' · Warenkorb' : '') + '</div></div>';
    if (ch) {
      body += '<div class="sec" style="margin-top:0"><div class="card"><div class="row"><div class="main"><div class="t">' + (ch.type === 'rep' ? 'Ersetzt durch ' + esc(ch.to) : 'Als nicht vorhanden entfernt') + '</div></div></div>' +
        '<div class="row tap" data-act="chgUndo"><div class="main"><div class="t blue">Änderung rückgängig machen</div></div></div></div></div>';
    } else {
      body += '<div class="sec" style="margin-top:0"><div class="sh">Nicht vorhanden?</div><div class="card">' +
        '<div class="row tap" data-act="chgDel"><div class="main"><div class="t red">Entfernen</div><div class="s">Bleibt durchgestrichen sichtbar, wird nicht berechnet</div></div></div>' +
        '<div class="row tap" data-act="chgRep"><div class="main"><div class="t blue">Ersetzen durch …</div><div class="s">Anderes Produkt, Preis wird neu berechnet</div></div>' + CHEV + '</div></div></div>' +
        '<div class="sec"><div class="card"><div class="row tap" data-act="chgEdit"><div class="main"><div class="t blue">Menge oder Produkt ändern</div></div>' + CHEV + '</div></div></div>';
    }
    body += '<div id="f_crep"></div>';
    openSheet(pp.c, body, null, null);
    var pick = { code: null, q: it.qty, draw: null };
    sheetCtx.chg = {
      del: function () { p.chg[key] = { type: 'del' }; save(); closeSheet(); refreshPerson(); toast('Als nicht vorhanden markiert'); },
      undo: function () { delete p.chg[key]; save(); closeSheet(); refreshPerson(); toast('Rückgängig gemacht'); },
      edit: function () { closeSheet(); setTimeout(function () { if (it.cart) productSheet(it.code, it.unit); else itemSheet(o, p, L.lineKey(it.line)); }, 320); },
      rep: function () {
        var box = document.getElementById('f_crep');
        box.innerHTML = '<div class="sec"><div class="sh">Ersetzen durch</div></div><div class="search" style="margin-top:0">' + ICON_SEARCH + '<input id="f_cq" placeholder="Name oder Code" autocomplete="off" spellcheck="false" value="' + esc(pp.n.split(/[\s(]/)[0]) + '"></div><div id="f_cres"></div>';
        var inp = document.getElementById('f_cq');
        var draw = function () {
          var list = L.search(inp.value, 'all').filter(function (x) { return x.c !== pp.c; }).slice(0, 20);
          var hh = '<div class="card" style="margin-top:10px">';
          list.forEach(function (x) {
            var pr = x.s === 'oil' && x.p[1] != null ? x.p[1] : x.p[0];
            hh += '<div class="row tap" data-act="chgPick" data-code="' + esc(x.c) + '"><div class="main"><div class="t" style="font-size:16px">' + esc(x.n.replace(/\s*Cartridge$/i, '')) + ' <span class="subc" style="font-size:14px">' + esc(x.d) + '</span></div><div class="s">' + esc(x.c + (x.s === 'cart' ? ' · Cartridge' : '') + ' · ' + L.SEC_LABEL[x.s]) + '</div></div><div class="right subc" style="font-size:15px">' + (pr != null ? usd(pr) : '') + '</div></div>';
          });
          document.getElementById('f_cres').innerHTML = hh + '</div>';
        };
        inp.addEventListener('input', draw); draw();
        setTimeout(function () { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      },
      pick: function (code) {
        var np = L.byCode(code); pick.code = code;
        pick.q = np.s === 'raw' ? (pp.s === 'raw' ? it.qty : 100) : (pp.s === 'raw' ? 1 : it.qty);
        var box = document.getElementById('f_crep');
        pick.draw = function () {
          var tot = L.priceItems([{ status: 'ok', code: code, qty: pick.q, unit: L.defaultUnit(np) }]).total;
          var old = L.priceItems([{ status: 'ok', code: pp.c, qty: it.qty, unit: it.unit }]).total;
          var diff = L.round2(tot - old);
          box.innerHTML = '<div class="sec"><div class="sh">Ersatz</div><div class="card">' +
            '<div class="row"><div class="main"><div class="t subc strike" style="font-size:16px">' + esc(pp.c + ' · ' + L.fmtQ(it.qty) + ' ' + L.unitLabel(it.unit, it.qty)) + '</div></div><div class="right subc strike">' + usd(old) + '</div></div>' +
            '<div class="row"><div class="main"><div class="t" style="font-size:16px"><span class="blue">↳</span> ' + esc(np.n.replace(/\s*Cartridge$/i, '') + ' ' + np.d) + '</div><div class="s">' + esc(np.c) + '</div></div>' +
            '<div class="qs on" style="width:100px"><button data-act="chgStep" data-d="-1">−</button><span>' + esc(L.fmtQ(pick.q)) + '</span><button data-act="chgStep" data-d="1">+</button></div></div>' +
            '<div class="sumline"><span class="k">Neuer Preis</span><span class="v">' + usd(tot) + ' <span class="subc" style="font-weight:400">(' + (diff >= 0 ? '+' : '−') + usd(Math.abs(diff)) + ')</span></span></div></div></div>' +
            '<div class="btnrow" style="margin-top:14px"><button class="btn primary" data-act="chgConfirm">Ersetzen</button></div>';
        };
        pick.draw();
        setTimeout(function () { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      },
      step: function (d) { var np = L.byCode(pick.code); var stp = np.s === 'raw' ? 100 : 1; pick.q = Math.max(stp, L.round2(pick.q + d * stp)); pick.draw(); },
      confirm: function () {
        var np = L.byCode(pick.code);
        p.chg[key] = { type: 'rep', to: np.c, q: pick.q, u: L.defaultUnit(np) };
        save(); closeSheet(); refreshPerson(); toast(pp.c + ' ersetzt durch ' + np.c);
      }
    };
  }

  /* Zahlung eintragen / bearbeiten */
  function paySheet(id, presetAll) {
    var p = ctxPerson(), o = ctxOrder(); if (!p) return;
    p.pays = p.pays || [];
    var x = null; if (id) for (var i = 0; i < p.pays.length; i++) if (p.pays[i].id === id) x = p.pays[i];
    var pi = personCalc(p, o).pay;
    var st = { cur: x ? x.cur : 'EUR' };
    var amt0 = x ? numOut(x.amt) : (presetAll ? numOut(pi.open) : '');
    var body = '<div style="margin:6px 16px 0"><div class="segc big"><button data-act="payCur" data-c="EUR" class="' + (st.cur === 'EUR' ? 'on' : '') + '">Euro</button><button data-act="payCur" data-c="USD" class="' + (st.cur === 'USD' ? 'on' : '') + '">Dollar</button></div></div>' +
      '<div class="amtbox"><span class="cur" id="f_pcur">' + (st.cur === 'USD' ? '$' : '€') + '</span><input id="f_pamt" inputmode="decimal" placeholder="0" value="' + esc(amt0) + '" autocomplete="off"></div>' +
      '<div class="qchips center">' + (pi.open > 0.005 ? '<button class="qchip" data-act="payFill">Offen: ' + eurFmt(pi.open) + '</button>' : '') +
      '<button class="qchip" data-act="payNote" data-n="bar">Bar</button><button class="qchip" data-act="payNote" data-n="Überweisung">Überweisung</button></div>' +
      '<div class="sec" style="margin-top:18px"><div class="card">' +
      '<div class="row"><div class="main"><div class="t">Datum</div></div><input type="date" class="inp" id="f_pdate" value="' + esc(x && x.date ? x.date : todayIso()) + '" style="width:auto;text-align:right;flex:none;color:var(--blue)"></div>' +
      '<div class="row"><input class="inp" id="f_pnote" placeholder="Notiz (optional)" value="' + esc(x ? x.note || '' : '') + '"></div></div></div>' +
      (x ? '<div class="btnrow" style="margin-top:18px"><button class="btn danger" data-act="payRemove">Zahlung löschen</button></div>' : '');
    openSheet(x ? 'Zahlung' : 'Zahlung eintragen', body, null, function (el) {
      var a = Math.abs(numIn(el.querySelector('#f_pamt').value));
      if (!a) { toast('Bitte einen Betrag eingeben'); return; }
      var rec = x || { id: uid() };
      rec.amt = a; rec.cur = st.cur; rec.date = el.querySelector('#f_pdate').value || todayIso(); rec.note = el.querySelector('#f_pnote').value.trim();
      if (!x) p.pays.push(rec);
      p.paid = false;
      save(); closeSheet(); render(true);
    }, function (el) { if (!x && !presetAll) el.querySelector('#f_pamt').focus(); }, x ? 'Speichern' : 'Eintragen');
    sheetCtx.pay = {
      cur: function (c, btn) { st.cur = c; btn.parentNode.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === btn); }); document.getElementById('f_pcur').textContent = c === 'USD' ? '$' : '€'; },
      fill: function () { var f = document.getElementById('f_pamt'); var v = st.cur === 'USD' && pi.rate ? pi.open / pi.rate : pi.open; f.value = numOut(L.round2(v)); sizeAmt(f); },
      note: function (n) { document.getElementById('f_pnote').value = n; },
      remove: function () { p.pays = p.pays.filter(function (y) { return y !== x; }); save(); closeSheet(); render(true); }
    };
  }

  /* Produkt in der Gesamtbestellung: nicht verfügbar / ersetzen */
  function aggSheet(code, fromCode) {
    var o = ctxOrder(); if (!o) return;
    o.unavail = o.unavail || {}; o.subst = o.subst || {};
    var pp = L.byCode(code); if (!pp) return;
    var origFrom = fromCode || null;
    if (!origFrom) Object.keys(o.subst).forEach(function (k) { if (o.subst[k] === code) origFrom = k; });
    // wer hat das bestellt?
    var who = [];
    o.persons.forEach(function (p) {
      var q = 0, u = '';
      personCalc(p, o).items.forEach(function (i) { if (i.code === code && (i.status === 'ok' || i.status === 'unavail')) { q += i.qty; u = i.unit; } });
      if (q) who.push({ n: p.name, q: q, u: u });
    });
    var isUn = !!o.unavail[code];
    var body = '<div style="text-align:center;padding:4px 24px 16px"><div style="font-size:22px;font-weight:700;letter-spacing:-.02em">' + esc(pp.n.replace(/\s*Cartridge$/i, '')) + ' ' + esc(pp.d) + '</div>' +
      '<div class="subc" style="margin-top:4px;font-size:15px">' + esc(pp.c) + (pp.s === 'cart' ? ' · Cartridge' : '') + (origFrom ? ' · ersetzt ' + esc(origFrom) : '') + (isUn ? ' · <span class="red">nicht verfügbar</span>' : '') + '</div></div>';
    if (who.length) {
      body += '<div class="sec" style="margin-top:0"><div class="sh">Bestellt von</div><div class="card">';
      who.forEach(function (w) { body += '<div class="row"><div class="main"><div class="t" style="font-size:16px">' + esc(w.n) + '</div></div><div class="right subc">' + esc(L.fmtQ(w.q) + ' ' + L.unitLabel(w.u, w.q)) + '</div></div>'; });
      body += '</div></div>';
    }
    body += '<div class="sec"><div class="card">' +
      '<div class="row tap" data-act="aggUnavail"><div class="main"><div class="t ' + (isUn ? 'blue' : 'red') + '">' + (isUn ? 'Wieder verfügbar' : 'Nicht verfügbar') + '</div><div class="s">' + (isUn ? 'Wird wieder bei allen berechnet' : 'Wird bei allen Personen nicht berechnet') + '</div></div></div>' +
      '<div class="row tap" data-act="aggReplace"><div class="main"><div class="t blue">Durch anderes Produkt ersetzen</div><div class="s">Gilt für alle Personen dieser Bestellung</div></div>' + CHEV + '</div>' +
      (origFrom ? '<div class="row tap" data-act="aggUnreplace"><div class="main"><div class="t blue">Ersetzung aufheben</div><div class="s">Zurück zu ' + esc(origFrom) + '</div></div></div>' : '') +
      '</div></div><div id="f_rep"></div>';
    openSheet(pp.c, body, null, null);
    sheetCtx.agg = {
      unavail: function () { if (o.unavail[code]) delete o.unavail[code]; else o.unavail[code] = true; save(); closeSheet(); render(true); toast(o.unavail[code] ? 'Als nicht verfügbar markiert' : 'Wieder verfügbar'); },
      unreplace: function () { delete o.subst[origFrom]; save(); closeSheet(); render(true); toast('Ersetzung aufgehoben'); },
      replace: function () {
        var box = document.getElementById('f_rep');
        box.innerHTML = '<div class="sec"><div class="sh">Ersetzen durch</div></div><div class="search" style="margin-top:0">' + ICON_SEARCH + '<input id="f_rq" placeholder="Name oder Code" autocomplete="off" spellcheck="false" value="' + esc(pp.n.split(/[\s(]/)[0]) + '"></div><div id="f_rres"></div>';
        var inp = document.getElementById('f_rq');
        var draw = function () {
          var list = L.search(inp.value, 'all').filter(function (x) { return x.c !== code; }).slice(0, 20);
          var hh = '<div class="card" style="margin-top:10px">';
          list.forEach(function (x) {
            hh += '<div class="row tap" data-act="aggPick" data-code="' + esc(x.c) + '"><div class="main"><div class="t" style="font-size:16px">' + esc(x.n.replace(/\s*Cartridge$/i, '')) + ' <span class="subc" style="font-size:14px">' + esc(x.d) + '</span></div><div class="s">' + esc(x.c + (x.s === 'cart' ? ' · Cartridge' : '') + ' · ' + L.SEC_LABEL[x.s]) + '</div></div><div class="right subc" style="font-size:15px">' + esc(x.p[0] != null ? usd(x.s === 'oil' && x.p[1] != null ? x.p[1] : x.p[0]) : '') + '</div></div>';
          });
          document.getElementById('f_rres').innerHTML = hh + '</div>';
        };
        inp.addEventListener('input', draw); draw();
        setTimeout(function () { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 50);
      },
      pick: function (to) {
        var from = origFrom || code;
        delete o.unavail[code];
        if (to === from) delete o.subst[from]; else o.subst[from] = to;
        save(); closeSheet(); render(true); toast(from + ' ersetzt durch ' + to);
      }
    };
  }

  /* ---------- Aktionen ---------- */
  function ctxOrder() { var t = top(); return findOrder(t.v === 'person' || t.v === 'shop' ? t.oid : t.id); }
  function ctxPerson() { var t = top(); return t.v === 'person' || t.v === 'shop' ? findPerson(findOrder(t.oid), t.pid) : null; }
  function refreshPerson() {
    var t = top();
    if (t.v !== 'person' || state.tab !== 'orders') { render(true); return; }
    var o = findOrder(t.oid), p = findPerson(o, t.pid), box = document.getElementById('pres');
    if (box && p) { box.innerHTML = personResult(o, p); var pb = document.getElementById('ppay'); if (pb) pb.innerHTML = payBlock(o, p); var po = document.getElementById('poffer'); if (po) po.innerHTML = offerBlock(o, p); } else render(true);
  }

  var actions = {
    tab: function (el) { if (state.tab === el.dataset.tab && el.dataset.tab === 'orders' && state.stack.length > 1) { state.stack = [{ v: 'orders' }]; state.anim = 'pop'; render(); return; } setTab(el.dataset.tab); },
    back: function () { pop(); },
    refreshRate: function () { if (db.settings.manual) { setTab('settings'); return; } fetchRate(); },
    newOrder: function () { orderSheet(null); },
    odCat: function (el) { if (sheetCtx && sheetCtx.od) sheetCtx.od.cat(el.dataset.id); },
    catSheet: function () { catSheet(); },
    catPick: function (el) { state.priceCat = el.dataset.id; closeSheet(); render(); window.scrollTo(0, 0); },
    catEdit: function (el, e) { if (e) e.stopPropagation(); catEditSheet(catById(el.dataset.id)); },
    catImport: function () { catImport(); },
    catDel: function (el) { catDel(el); },
    impToggle: function (el) { if (sheetCtx && sheetCtx.imp) sheetCtx.imp.toggle(el); },
    editOrder: function () { orderSheet(ctxOrder()); },
    openOrder: function (el) { push({ v: 'order', id: el.dataset.id }); },
    openPerson: function (el) { push({ v: 'person', oid: top().id, pid: el.dataset.id }); },
    addPerson: function () {
      var o = ctxOrder();
      nameSheet('Person hinzufügen', '', 'Hinzufügen', function (n) {
        var p = { id: uid(), name: n, text: '', ov: {}, paid: false, tracking: '' };
        o.persons.push(p); save(); closeSheet();
        push({ v: 'person', oid: o.id, pid: p.id });
      }, recentNames(o.persons.map(function (x) { return x.name; })));
    },
    renamePerson: function () {
      var p = ctxPerson(); if (!p) return;
      nameSheet('Name ändern', p.name, 'Speichern', function (n) { p.name = n; save(); closeSheet(); render(true); });
    },
    toggleFix: function () {
      var o = ctxOrder();
      if (o.fixRate) o.fixRate = null;
      else { var r = db.settings.manual || (rate && rate.v); if (!r) { toast('Noch kein Kurs geladen'); return; } o.fixRate = r; }
      save(); render(true);
    },
    togglePaid: function (el) { var p = ctxPerson(); p.paid = !p.paid; save(); el.classList.toggle('on', p.paid); },
    deleteOrder: function () {
      var o = ctxOrder();
      confirmSheet('Bestellung löschen?', 'Die Bestellung vom ' + dShort(o.date) + ' mit ' + o.persons.length + ' Personen wird endgültig gelöscht.', 'Löschen', function () {
        db.orders = db.orders.filter(function (x) { return x !== o; }); save(); closeSheet(); state.stack = [{ v: 'orders' }]; state.anim = 'pop'; render();
      });
    },
    deletePerson: function () {
      var o = ctxOrder(), p = ctxPerson();
      confirmSheet(p.name + ' entfernen?', 'Die Person und ihr Bestelltext werden aus dieser Bestellung entfernt.', 'Entfernen', function () {
        o.persons = o.persons.filter(function (x) { return x !== p; }); save(); closeSheet(); state.stack.pop(); state.anim = 'pop'; render();
      });
    },
    copyOrder: function () { copy(orderText(ctxOrder())); },
    shareOrder: function () { share(orderText(ctxOrder())); },
    copyPerson: function () { copy(personText(ctxOrder(), ctxPerson())); },
    sharePerson: function () { share(personText(ctxOrder(), ctxPerson())); },
    pasteText: function () {
      var p = ctxPerson(); if (!p) return;
      var clip = A && A.paste ? A.paste() : '';
      var apply = function (txt) {
        if (!txt) { toast('Zwischenablage ist leer'); return; }
        p.text = p.text ? p.text.replace(/\s+$/, '') + '\n' + txt : txt; save();
        var ta = document.getElementById('ptext'); if (ta) { ta.value = p.text; autosize(ta); }
        refreshPerson();
      };
      if (A) apply(clip);
      else if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(apply).catch(function () { toast('Einfügen nicht möglich'); });
    },
    pasteTracking: function (el) {
      var clip = A && A.paste ? A.paste() : '';
      if (!clip) { toast('Zwischenablage ist leer'); return; }
      var target = el.dataset.scope === 'person' ? ctxPerson() : ctxOrder();
      target.tracking = clip.trim(); save(); render(true); fetchTrack(target, true);
    },
    trackRefresh: function (el) { var target = el.dataset.scope === 'person' ? ctxPerson() : ctxOrder(); fetchTrack(target, true); },
    openDhl: function (el) {
      var target = el.dataset.scope === 'person' ? ctxPerson() : ctxOrder();
      var u = L.dhlUrl(target && target.tracking); if (u) openUrl(u);
    },
    editItem: function (el) {
      if (el.dataset.lp) {
        var p = ctxPerson(), its = personCalc(p, ctxOrder()).items;
        for (var i = 0; i < its.length; i++) if (its[i].key === el.dataset.lp && (its[i].status === 'removed' || its[i].isRep)) { itemActionSheet(el.dataset.lp); return; }
      }
      itemSheet(ctxOrder(), ctxPerson(), el.dataset.key);
    },
    pickAlt: function (el, e) {
      e.stopPropagation();
      var p = ctxPerson(), key = el.dataset.key;
      var items = L.parseText(p.text || '', p.ov), it = null;
      for (var i = 0; i < items.length; i++) if (L.lineKey(items[i].line) === key) { it = items[i]; break; }
      var np = L.byCode(el.dataset.code);
      var q = it ? it.qty : 1;
      if (np.s === 'raw') q = (it && it.grams) || 100;
      p.ov[key] = { c: np.c, q: q, u: L.defaultUnit(np, it && it.unit === 'vial' ? 'vial' : null) };
      save(); refreshPerson();
    },
    adjNew: function (el) { adjSheet(el.dataset.scope, null); },
    adjEdit: function (el) { adjSheet(el.dataset.scope, el.dataset.id); },
    adjSet: function (el) { if (sheetCtx && sheetCtx.adj) sheetCtx.adj.set(parseFloat(el.dataset.s), el); },
    adjRemove: function () { if (sheetCtx && sheetCtx.adj) sheetCtx.adj.remove(); },
    openShop: function () {
      var t = top(); if (t.v !== 'person') return;
      state.shopQ = '';
      push({ v: 'shop', oid: t.oid, pid: t.pid });
    },
    shopSec: function (el) { state.shopSec = el.dataset.sec; state.shopQ = ''; var i = document.getElementById('sq'); if (i) i.value = ''; document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b === el); }); refreshShop(); window.scrollTo(0, 0); },
    shopProduct: function (el, e) { if (e) e.stopPropagation(); productSheet(el.dataset.code, el.dataset.unit || null); },
    shopInc: function (el, e) {
      e.stopPropagation();
      var p = ctxPerson(), pp = L.byCode(el.dataset.code); if (!p || !pp) return;
      var u = L.defaultUnit(pp), x = cartFind(p, pp.c, u);
      cartSet(p, pp.c, u, L.round2((x ? x.q : 0) + stepOf(pp)));
      shopUpdateRow(p, pp.c);
    },
    shopDec: function (el, e) {
      e.stopPropagation();
      var p = ctxPerson(), pp = L.byCode(el.dataset.code); if (!p || !pp) return;
      var u = L.defaultUnit(pp), x = cartFind(p, pp.c, u); if (!x) return;
      cartSet(p, pp.c, u, L.round2(x.q - stepOf(pp)));
      shopUpdateRow(p, pp.c);
    },
    shopStep: function (el) { if (sheetCtx && sheetCtx.shop) sheetCtx.shop.step(parseFloat(el.dataset.d)); },
    shopUnit: function (el) { if (sheetCtx && sheetCtx.shop) sheetCtx.shop.unit(el.dataset.u); },
    shopRemove: function () { if (sheetCtx && sheetCtx.shop) sheetCtx.shop.remove(); },
    openCart: function () { cartSheet(); },
    cartStep: function (el) { if (sheetCtx && sheetCtx.cart) sheetCtx.cart.step(parseInt(el.dataset.i, 10), parseFloat(el.dataset.d)); },
    itemAct: function (el) { itemActionSheet(el.dataset.lp); },
    chgDel: function () { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.del(); },
    chgUndo: function () { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.undo(); },
    chgEdit: function () { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.edit(); },
    chgRep: function () { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.rep(); },
    chgPick: function (el) { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.pick(el.dataset.code); },
    chgStep: function (el) { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.step(parseFloat(el.dataset.d)); },
    chgConfirm: function () { if (sheetCtx && sheetCtx.chg) sheetCtx.chg.confirm(); },
    odDate: function (el) { if (sheetCtx && sheetCtx.od) sheetCtx.od.set(el.dataset.d); },
    nmPick: function (el) { if (sheetCtx && sheetCtx.nm) sheetCtx.nm.pick(el.dataset.n); },
    adjName: function (el) { if (sheetCtx && sheetCtx.adj) sheetCtx.adj.name(el.dataset.n, el); },
    payFill: function () { if (sheetCtx && sheetCtx.pay) sheetCtx.pay.fill(); },
    payNote: function (el) { if (sheetCtx && sheetCtx.pay) sheetCtx.pay.note(el.dataset.n); },
    tierYes: function () { var p = ctxPerson(), o = ctxOrder(); p.tierDec = p.tierDec || {}; personCalc(p, o).tierOpen.forEach(function (f) { p.tierDec[f.code] = 'yes'; }); save(); render(true); toast('Rabatt angewendet'); },
    tierNo: function () { var p = ctxPerson(), o = ctxOrder(); p.tierDec = p.tierDec || {}; personCalc(p, o).tierOpen.forEach(function (f) { p.tierDec[f.code] = 'no'; }); save(); render(true); },
    tierReset: function () { var p = ctxPerson(); p.tierDec = {}; save(); render(true); },
    openRecon: function () { var o = ctxOrder(); if (o) push({ v: 'recon', id: o.id }); },
    reconPaste: function () {
      var o = ctxOrder(); if (!o) return;
      var apply = function (txt) {
        if (!txt) { toast('Zwischenablage ist leer'); return; }
        o.supplierText = txt; save();
        var ta = document.getElementById('rtext'); if (ta) { ta.value = txt; autosize(ta); }
        var box = document.getElementById('rres'); if (box) box.innerHTML = reconResult(o);
      };
      if (A && A.paste) apply(A.paste());
      else if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(apply).catch(function () { toast('Einfügen nicht möglich'); });
    },
    dhlPortal: function () { openUrl('https://developer.dhl.com/api-reference/shipment-tracking'); },
    dhlPasteKey: function () {
      var clip = A && A.paste ? A.paste() : '';
      if (!clip) { toast('Zwischenablage ist leer'); return; }
      db.settings.dhlKey = clip.trim(); save(); render(true); toast('Schlüssel gespeichert');
    },
    payNew: function () { paySheet(null, false); },
    payAll: function () { paySheet(null, true); },
    refundDone: function () {
      var p = ctxPerson(), o = ctxOrder(); if (!p) return;
      var pi = personCalc(p, o).pay; if (!pi.over) return;
      p.pays = p.pays || [];
      p.pays.push({ id: uid(), kind: 'refund', amt: pi.back, cur: 'EUR', date: todayIso(), note: '' });
      save(); render(true); toast('Als zurückgegeben eingetragen');
    },
    refundEdit: function (el) {
      var p = ctxPerson(), o = ctxOrder(); if (!p) return;
      confirmSheet('Rückgabe löschen?', 'Die Person bekommt dann wieder Geld zurück.', 'Löschen', function () {
        p.pays = (p.pays || []).filter(function (x) { return x.id !== el.dataset.id; });
        save(); closeSheet(); render(true);
      });
    },
    payEdit: function (el) { paySheet(el.dataset.id, false); },
    payLegacy: function () { var p = ctxPerson(); if (p) { p.paid = false; save(); render(true); toast('Markierung entfernt'); } },
    payCur: function (el) { if (sheetCtx && sheetCtx.pay) sheetCtx.pay.cur(el.dataset.c, el); },
    payRemove: function () { if (sheetCtx && sheetCtx.pay) sheetCtx.pay.remove(); },
    aggItem: function (el) { aggSheet(el.dataset.code, el.dataset.from || null); },
    aggUnavail: function () { if (sheetCtx && sheetCtx.agg) sheetCtx.agg.unavail(); },
    aggReplace: function () { if (sheetCtx && sheetCtx.agg) sheetCtx.agg.replace(); },
    aggUnreplace: function () { if (sheetCtx && sheetCtx.agg) sheetCtx.agg.unreplace(); },
    aggPick: function (el) { if (sheetCtx && sheetCtx.agg) sheetCtx.agg.pick(el.dataset.code); },
    pickQty: function (el, e) {
      e.stopPropagation();
      var p = ctxPerson(), np = L.byCode(el.dataset.code);
      p.ov[el.dataset.key] = { c: np.c, q: parseFloat(el.dataset.q), u: L.defaultUnit(np) };
      save(); refreshPerson();
    },
    selProd: function (el) { if (sheetCtx && sheetCtx.item) sheetCtx.item.sel(el.dataset.code); },
    qty: function (el) { if (sheetCtx && sheetCtx.item) sheetCtx.item.qty(parseFloat(el.dataset.d)); },
    unit: function (el) { if (sheetCtx && sheetCtx.item) sheetCtx.item.unit(el.dataset.u); },
    ignoreItem: function () { if (sheetCtx && sheetCtx.item) sheetCtx.item.ignore(); },
    resetItem: function () { if (sheetCtx && sheetCtx.item) sheetCtx.item.reset(); },
    closeSheet: function () { closeSheet(); },
    sheetOk: function () { if (sheetCtx && sheetCtx.onOk) sheetCtx.onOk(document.getElementById('sheet')); },
    priceSec: function (el) { state.priceSec = el.dataset.sec; render(true); },
    priceDetail: function (el) { priceSheet(L.byCode(el.dataset.code)); },
    copyCode: function (el) { copy(el.dataset.code); },
    exportData: function () { share(JSON.stringify(db)); },
    importData: function () { importSheet(); }
  };

  /* Gedrückt halten */
  var lp = { t: null, x: 0, y: 0, fired: false, el: null };
  function lpCancel() { clearTimeout(lp.t); lp.t = null; if (lp.el) lp.el.classList.remove('pressing'); }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest('[data-lp]');
    lp.fired = false;
    if (!t || e.target.closest('button')) return;
    lp.x = e.clientX; lp.y = e.clientY; lp.el = t;
    t.classList.add('pressing');
    lp.t = setTimeout(function () {
      lp.fired = true; t.classList.remove('pressing');
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) { }
      itemActionSheet(t.dataset.lp);
    }, 480);
  }, true);
  document.addEventListener('pointermove', function (e) { if (lp.t && (Math.abs(e.clientX - lp.x) > 8 || Math.abs(e.clientY - lp.y) > 8)) lpCancel(); }, true);
  document.addEventListener('pointerup', lpCancel, true);
  document.addEventListener('pointercancel', lpCancel, true);
  window.addEventListener('scroll', function () { if (lp.t) lpCancel(); }, { passive: true });
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('[data-lp]')) e.preventDefault(); });
  document.addEventListener('click', function (e) {
    if (lp.fired) { lp.fired = false; e.stopPropagation(); e.preventDefault(); }
  }, true);

  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t || t.disabled) return;
    var fn = actions[t.dataset.act];
    if (fn) fn(t, e);
  });

  var inpT = null;
  document.addEventListener('input', function (e) {
    if (e.target.closest && e.target.closest('.amtbox')) sizeAmt(e.target);
    var el = e.target, k = el.dataset ? el.dataset.inp : null;
    if (!k) return;
    if (k === 'ptext') {
      var p = ctxPerson(); if (!p) return;
      p.text = el.value; autosize(el); save(true);
      clearTimeout(inpT); inpT = setTimeout(refreshPerson, 250);
    } else if (k === 'tracking') {
      var target = el.dataset.scope === 'person' ? ctxPerson() : ctxOrder();
      if (!target) return;
      target.tracking = el.value; save(true);
      var btn = document.querySelector('[data-dhlrow="' + el.dataset.scope + '"]');
      if (btn) { btn.style.opacity = el.value.trim() ? '' : '.4'; btn.style.pointerEvents = el.value.trim() ? '' : 'none'; }
      var pb = document.querySelector('[data-act="pasteTracking"][data-scope="' + el.dataset.scope + '"]');
      if (pb) pb.style.display = el.value.trim() ? 'none' : '';
      clearTimeout(window.__trkT); window.__trkT = setTimeout(function () { if (trackIdOf(target.tracking).length >= 8) fetchTrack(target, true); }, 1200);

    } else if (k === 'ship') {
      var o2 = ctxOrder(); if (!o2) return;
      o2.shipping = numIn(el.value); save(true); updateTotals();
    } else if (k === 'adjLabel' || k === 'adjAmt') {
      var a = findAdj(el.dataset.scope, el.dataset.id); if (!a) return;
      if (k === 'adjLabel') a.label = el.value; else a.amt = Math.abs(numIn(el.value));
      save(true); updateTotals();
    } else if (k === 'dhlKey') {
      db.settings.dhlKey = el.value.trim(); save(true);
    } else if (k === 'defShip') {
      db.settings.shipping = el.value.trim() === '' ? 50 : numIn(el.value); save(true);
    } else if (k === 'rtext') {
      var ro = ctxOrder(); if (!ro) return;
      ro.supplierText = el.value; autosize(el); save(true);
      clearTimeout(inpT); inpT = setTimeout(function () { var box = document.getElementById('rres'); if (box) box.innerHTML = reconResult(ro); }, 300);
    } else if (k === 'shopQ') {
      state.shopQ = el.value;
      clearTimeout(inpT); inpT = setTimeout(refreshShop, 120);
    } else if (k === 'priceQ') {
      state.priceQ = el.value;
      clearTimeout(inpT); inpT = setTimeout(function () { document.getElementById('plist').innerHTML = priceList(); }, 120);
    } else if (k === 'manualRate') {
      var v = parseFloat(el.value.replace(',', '.'));
      db.settings.manual = v > 0 ? v : null; save(true);
      var age = document.querySelector('[data-rate-age]');
      document.querySelectorAll('[data-rate-v]').forEach(function (e) { e.textContent = '1 $ = ' + rateFmt(curRate()) + ' €'; });
      var age = document.querySelector('[data-rate-age]');
      if (age) age.textContent = db.settings.manual ? 'Eigener Kurs' : rateAge();
    }
  });

  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.max(120, ta.scrollHeight + 2) + 'px'; }
  function afterRender() {
    if (state.tab === 'orders') {
      var tt = top();
      if (tt.v === 'order') fetchTrack(findOrder(tt.id));
      if (tt.v === 'person') { var po = findOrder(tt.oid); fetchTrack(findPerson(po, tt.pid)); }
    }
    var ta = document.getElementById('ptext'); if (ta) autosize(ta);
    var rt = document.getElementById('rtext'); if (rt) autosize(rt);
  }
  /* ---------- Zum Aktualisieren herunterziehen (Hauptbildschirm) ---------- */
  var ptr = { dist: 0, busy: false, y0: -1, armed: false, t0: 0 };
  var PTR_MAX = 64;
  function ptrSpinner() {
    var h = '<svg class="ptr-sp" viewBox="0 0 28 28" width="28" height="28">';
    for (var i = 0; i < 8; i++) h += '<rect x="12.75" y="2.5" width="2.5" height="7" rx="1.25" fill="currentColor" transform="rotate(' + (i * 45) + ' 14 14)" data-k="' + i + '"/>';
    return h + '</svg>';
  }
  function ptrHtml() {
    var hgt = ptr.busy ? 52 : ptr.dist;
    return '<div id="ptr" class="' + (ptr.busy ? 'busy' : '') + '" style="height:' + hgt + 'px"><div class="ptr-in">' + ptrSpinner() + '</div></div>';
  }
  function ptrPaint() {
    var el = document.getElementById('ptr'); if (!el) return;
    el.classList.toggle('busy', ptr.busy);
    el.classList.toggle('drag', !ptr.busy && ptr.y0 >= 0);
    el.style.height = (ptr.busy ? 52 : ptr.dist) + 'px';
    var prog = Math.min(1, ptr.dist / PTR_MAX);
    el.querySelectorAll('rect').forEach(function (r) {
      var k = +r.getAttribute('data-k');
      r.style.opacity = ptr.busy ? '' : (prog * 8 > k ? (0.25 + 0.6 * (k / 8)) : 0);
    });
  }
  function ptrOn() { return state.tab === 'orders' && top().v === 'orders' && !sheetOpen; }
  function ptrRefresh() {
    ptr.busy = true; ptr.t0 = Date.now(); ptrPaint();
    try { if (navigator.vibrate) navigator.vibrate(10); } catch (e) { }
    if (!db.settings.manual) fetchRate();
    var seen = {};
    db.orders.forEach(function (o) {
      [o].concat(o.persons || []).forEach(function (t) {
        var id = t.tracking && trackIdOf(t.tracking);
        if (id && !seen[id]) { seen[id] = 1; fetchTrack(t, true); }
      });
    });
    (function wait() {
      var busy = rateLoading || Object.keys(trackBusy).some(function (k) { return trackBusy[k]; });
      var el = Date.now() - ptr.t0;
      if ((busy && el < 20000) || el < 700) { setTimeout(wait, 250); return; }
      ptr.busy = false; ptr.dist = 0;
      var p = document.getElementById('ptr');
      if (p) { p.classList.remove('busy'); p.style.height = '0px'; }
      if (ptrOn()) setTimeout(function () { if (!ptr.busy && ptr.y0 < 0 && ptrOn()) render(true); }, 320);
    })();
  }
  document.addEventListener('touchstart', function (e) {
    if (ptr.busy || !ptrOn() || window.scrollY > 0 || e.touches.length !== 1) { ptr.y0 = -1; return; }
    ptr.y0 = e.touches[0].clientY; ptr.dist = 0; ptr.armed = false;
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (ptr.y0 < 0 || ptr.busy) return;
    var dy = e.touches[0].clientY - ptr.y0;
    if (dy <= 0 || window.scrollY > 0) { if (ptr.dist) { ptr.dist = 0; ptrPaint(); } if (dy < -6) ptr.y0 = -1; return; }
    if (e.cancelable) e.preventDefault();
    ptr.dist = Math.round(130 * (1 - Math.exp(-dy / 190)));
    var arm = ptr.dist >= PTR_MAX;
    if (arm && !ptr.armed) { try { if (navigator.vibrate) navigator.vibrate(8); } catch (err) { } }
    ptr.armed = arm;
    ptrPaint();
  }, { passive: false });
  function ptrEnd() {
    if (ptr.y0 < 0) return;
    ptr.y0 = -1;
    if (ptr.busy) return;
    if (ptr.armed) { ptr.armed = false; ptrRefresh(); }
    else { ptr.dist = 0; ptrPaint(); }
  }
  document.addEventListener('touchend', ptrEnd, { passive: true });
  document.addEventListener('touchcancel', ptrEnd, { passive: true });

  function onScroll() {
    var n = document.getElementById('nav');
    if (n) n.classList.toggle('scrolled', window.scrollY > 30);
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- In-App-Update ---------- */
  var upd = { available: false, latest: 0, url: '', notes: '', checking: false, state: '', busy: false, shownAuto: false };
  function appVersion() {
    var b = A && A.buildNumber ? A.buildNumber() : 0;
    return VERSION + (b ? '.' + b + ' (Build ' + b + ')' : '');
  }
  function checkUpdate(manual) {
    if (!A || !A.checkUpdate) { if (manual) toast('Updates nur in der App verfügbar'); return; }
    upd.checking = true; setUpdState('Suche nach Updates …');
    A.checkUpdate(!!manual);
  }
  function setUpdState(t) {
    upd.state = t;
    var s = document.getElementById('updState'); if (s) s.textContent = t;
    var i = document.getElementById('updIcon'); if (i) i.classList.toggle('spin', upd.checking);
  }
  window.onUpdateInfo = function (latest, url, notes, current, manual) {
    upd.checking = false;
    if (latest < 0) { setUpdState('Prüfung fehlgeschlagen – kein Internet?'); if (manual) toast('Update-Prüfung fehlgeschlagen'); return; }
    if (latest > current && url) {
      upd.available = true; upd.latest = latest; upd.url = url; upd.notes = notes || '';
      setUpdState('Build ' + latest + ' verfügbar');
      if (state.tab === 'settings' && !sheetOpen) render(true);
      if (manual || !upd.shownAuto) { upd.shownAuto = true; if (!sheetOpen) updateSheet(); }
    } else {
      upd.available = false;
      setUpdState('Du hast die neueste Version');
      if (manual) toast('Du hast die neueste Version');
    }
  };
  function updateSheet() {
    var notes = upd.notes && upd.notes.trim() ? '<div class="sec" style="margin-top:18px"><div class="sh">Neu in dieser Version</div><div class="card"><div style="padding:13px 16px;font-size:15px;line-height:1.5;white-space:pre-wrap;word-break:break-word">' + esc(upd.notes.trim()) + '</div></div></div>' : '';
    var cur = A && A.buildNumber ? A.buildNumber() : 0;
    var body = '<div style="text-align:center;padding:8px 24px 0">' +
      '<div style="width:72px;height:72px;border-radius:18px;margin:0 auto;background:linear-gradient(180deg,#3D9BFF,#0062E0);display:flex;align-items:center;justify-content:center;color:#fff">' +
      '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/></svg></div>' +
      '<div style="font-size:22px;font-weight:700;margin-top:14px;letter-spacing:-.3px">Neue Version verfügbar</div>' +
      '<div class="subc" style="margin-top:4px">Build ' + upd.latest + (cur ? ' · installiert: Build ' + cur : '') + '</div></div>' + notes +
      '<div id="updProg" style="display:none;margin:22px 16px 0"><div style="height:6px;border-radius:3px;background:var(--fill);overflow:hidden"><div id="updBar" style="height:100%;width:0;background:var(--blue);border-radius:3px;transition:width .2s"></div></div>' +
      '<div class="sf" id="updMsg" style="text-align:center;padding:8px 0 0">Wird geladen …</div></div>' +
      '<div class="btnrow" style="margin-top:20px"><button class="btn primary" id="updBtn" data-act="installUpdate">Jetzt installieren</button></div>' +
      '<div class="sf" style="text-align:center;padding:10px 30px 0">Deine Bestellungen bleiben beim Update erhalten.</div>';
    openSheet('Update', body, null, null);
  }
  function updMsg(t, pct) {
    var pr = document.getElementById('updProg'); if (pr) pr.style.display = 'block';
    var m = document.getElementById('updMsg'); if (m) m.textContent = t;
    if (pct != null) { var b = document.getElementById('updBar'); if (b) b.style.width = pct + '%'; }
  }
  function updBtn(label, disabled) {
    var b = document.getElementById('updBtn'); if (!b) return;
    b.textContent = label; b.disabled = !!disabled;
  }
  window.onUpdateProgress = function (p) {
    upd.busy = true; updBtn('Lädt … ' + p + ' %', true); updMsg(p >= 100 ? 'Download fertig' : 'Wird geladen … ' + p + ' %', p);
  };
  window.onUpdateInstalling = function () { updBtn('Wird installiert …', true); updMsg('Bitte im nächsten Fenster auf „Aktualisieren“ tippen', 100); };
  window.onUpdateNeedsPermission = function () {
    upd.busy = false; updBtn('Jetzt installieren', false);
    updMsg('Erlaube „Unbekannte Apps installieren“ für Bestell-Kalkulator, komm zurück und tippe nochmal auf Installieren.', 0);
  };
  window.onUpdateError = function (msg) { upd.busy = false; updBtn('Erneut versuchen', false); updMsg(msg || 'Fehler', 0); toast(msg || 'Update fehlgeschlagen'); };
  actions.checkUpdate = function () { checkUpdate(true); };
  actions.showUpdate = function () { updateSheet(); };
  actions.installUpdate = function () {
    if (!upd.url || !A || !A.installUpdate) return;
    upd.busy = true; updBtn('Lädt …', true); updMsg('Wird geladen …', 0);
    A.installUpdate(upd.url);
  };

  /* ---------- Start ---------- */
  render();
  fetchRate();
  setTimeout(function () { checkUpdate(false); }, 1500);
  setInterval(function () { if (!document.hidden) fetchRate(); }, 10 * 60 * 1000);
  setInterval(function () { var a = document.querySelector('[data-rate-age]'); if (a && !db.settings.manual) a.textContent = rateAge(); }, 30000);
})();
