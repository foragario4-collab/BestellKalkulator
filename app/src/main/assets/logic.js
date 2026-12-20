/* Bestell-Kalkulator – Erkennung & Preisberechnung (ohne UI) */
(function (root) {
  'use strict';
  var PRODUCTS = root.PRODUCTS || (typeof require !== 'undefined' ? require('./products.js') : []);

  var SEC_ORDER = { pep: 0, oral: 1, oil: 2, cart: 3, raw: 4 };
  var SEC_LABEL = { pep: 'Peptide', oral: 'Orals', oil: 'Öle', cart: 'Cartridges', raw: 'Raws' };

  // Zusätzliche Suchbegriffe (Deutsch, Kurzformen, Markennamen)
  var ALIAS = [
    ['retatrutide', ['reta', 'ret', 'retatrutid', 'retatrutida', 'retatrutid', 'retatrutie', 'retatrutin']],
    ['tirzepatide', ['tirz', 'tirze', 'tzp', 'tirzepatid', 'tirzepatida', 'tirzeptide', 'mounjaro', 'zepbound']],
    ['semaglutide', ['sema', 'sem', 'semaglutid', 'semaglutida', 'ozempic', 'wegovy', 'rybelsus']],
    ['cagrilintide', ['cagri', 'cagrilintid', 'cagrilinitide']],
    ['bpc', ['bpc157', 'bpc']],
    ['tb500', ['tb500', 'tb', 'tb4', 'thymosin beta']],
    ['ghkcu', ['ghkcu', 'ghk', 'kupferpeptid', 'copper']],
    ['somatropin', ['hgh', 'somatropin', 'gh', 'wachstumshormon']],
    ['ipamorelin', ['ipa', 'ipamorelin', 'ipamorellin']],
    ['cjc1295 without dac', ['cjc', 'cjc1295', 'nodac', 'modgrf', 'mod grf']],
    ['cjc1295 with dac', ['cjc', 'cjc1295', 'dac']],
    ['nad+', ['nad']],
    ['motsc', ['motsc', 'mots']],
    ['tesamorelin', ['tesa', 'tesamorellin']],
    ['mt2', ['mt2', 'melanotan', 'melanotan2']],
    ['mt1', ['mt1', 'melanotan1']],
    ['pt141', ['pt141', 'bremelanotide']],
    ['aod9604', ['aod', 'aod9604']],
    ['epithalon', ['epitalon', 'epithalon', 'epitalone']],
    ['epitalon amidate', ['epitalon', 'epithalon']],
    ['ss31', ['ss31', 'elamipretide']],
    ['mazdutide', ['mazdu', 'mazdutid']],
    ['survodutide', ['survo', 'survodutid']],
    ['liraglutide', ['lira', 'liraglutid', 'saxenda']],
    ['eloralintide', ['elora', 'eloralintid']],
    ['igf1lr3', ['igf', 'igf1', 'igf1lr3', 'lr3']],
    ['kisspeptin', ['kiss', 'kisspeptin10']],
    ['oxytocin', ['oxytocin', 'oxytocine']],
    ['cerebrolysin', ['cerebro']],
    ['glutathione', ['glutathion', 'gluta']],
    ['5amino1mq', ['5amino1mq', '5amino', 'amino1mq', '1mq']],
    ['hyaluronic', ['hyaluron', 'hyaluronsaeure', 'hyaluronsäure']],
    ['botulinum', ['botox']],
    ['bac water', ['bac', 'bacwater', 'bakteriostatisch', 'wasser']],
    ['aa water', ['aa', 'aawater']],
    ['anavar', ['var', 'oxandrolone', 'oxandrolon']],
    ['anadrol', ['oxymetholone', 'oxymetholon', 'drol']],
    ['dianabol', ['dbol', 'methandrostenolone']],
    ['winstrol', ['winni', 'winny', 'stanozolol', 'winstrol']],
    ['stanozolol', ['winni', 'winny', 'winstrol']],
    ['turinabol', ['tbol', 'turinabol']],
    ['clenbuterol', ['clen']],
    ['letrozole', ['letro', 'letrozol', 'letrazole']],
    ['tamoxifen', ['tamox', 'nolva', 'nolvadex']],
    ['aromasin', ['aromasin', 'exemestan']],
    ['arimidex', ['adex', 'anastrozol', 'anastrozole']],
    ['sildenafil', ['viagra']],
    ['tadalafil', ['cialis', 'tadalafil', 'tadanafil']],
    ['mk677', ['mk677', 'ibutamoren']],
    ['lgd4033', ['lgd', 'ligandrol']],
    ['ostarine', ['osta', 'ostarin', 'mk2866']],
    ['cardarine', ['cardarin', 'gw501516', 'gw']],
    ['rad140', ['rad140', 'testolone']],
    ['enclomiphene', ['enclomifen', 'androxal']],
    ['methylene blue', ['methylenblau', 'mb']],
    ['test cypionate', ['testc', 'testcyp', 'cyp', 'cypionat']],
    ['testosterone cypionate', ['testc', 'testcyp', 'cyp', 'cypionat']],
    ['testosterone enanthate', ['teste', 'testenanthat', 'enanthat', 'enantat']],
    ['testosterone propionate', ['testp', 'propionat', 'testprop']],
    ['trenbolone acetate', ['trena', 'trenacetat']],
    ['trenbolone enanthate', ['trene', 'trenenanthat']],
    ['test enanthate', ['teste', 'testenanthat', 'enanthat', 'enantat']],
    ['test p', ['testp', 'propionat', 'testprop']],
    ['tren a', ['trena', 'trenacetat']],
    ['tren e', ['trene', 'trenenanthat']],
    ['deca', ['deca', 'nandrolon']],
    ['primobolan', ['primo']],
    ['equipoise', ['eq', 'boldenon', 'boldenone']],
    ['mast p', ['mastp', 'masteron']],
    ['mast e', ['maste', 'masteron']],
    ['sustanon', ['sust', 'sustanon']],
    ['cartridge', ['cartridge', 'cartridges', 'pen', 'patrone', 'patronen', 'kartusche']]
  ];

  var NAME_STOP = { blend: 1, and: 1, with: 1, without: 1, no: 1, the: 1, of: 1 };
  var QUERY_STOP = {
    x: 1, mal: 1, stk: 1, stück: 1, stueck: 1, st: 1, pcs: 1, pc: 1, kit: 1, kits: 1, bottle: 1, bottles: 1, flasche: 1,
    flaschen: 1, dose: 1, dosen: 1, packung: 1, packungen: 1, box: 1, mg: 1, mcg: 1, iu: 1, ie: 1, ml: 1, g: 1, kg: 1,
    je: 1, à: 1, a: 1, á: 1, bitte: 1, und: 1, plus: 1, vial: 1, vials: 1, fläschchen: 1, flaeschchen: 1, ampulle: 1,
    ampullen: 1, tabs: 1, tab: 1, tabletten: 1, tablets: 1, tablet: 1, caps: 1, kapseln: 1, capsules: 1, capsule: 1,
    oral: 1, orals: 1, raw: 1, raws: 1, pulver: 1, powder: 1, öl: 1, oel: 1, oil: 1, inj: 1, injectable: 1, von: 1,
    für: 1, fuer: 1, mit: 1, ich: 1, hätte: 1, haette: 1, gerne: 1, gern: 1, brauche: 1, will: 1, möchte: 1,
    moechte: 1, noch: 1, auch: 1, dazu: 1, stuck: 1, the: 1, for: 1, me: 1, pls: 1, please: 1, usd: 1, eur: 1,
    euro: 1, dollar: 1, k: 1
  };

  function collapse(s) {
    var prev;
    do { prev = s; s = s.replace(/([a-z0-9äöü])[\-‐–_\/]([a-z0-9äöü])/g, '$1$2'); } while (s !== prev);
    return s;
  }

  function parseDose(d) {
    if (!d) return null;
    var m = String(d).toLowerCase().match(/(\d+(?:\.\d+)?)\s*(mg|mcg|iu|ml|g)/);
    if (!m) return null;
    var v = parseFloat(m[1]), u = m[2];
    if (u === 'mcg') return { v: v / 1000, u: 'mg', raw: v, ru: 'mcg' };
    if (u === 'g') return { v: v * 1000, u: 'mg', raw: v, ru: 'g' };
    return { v: v, u: u, raw: v, ru: u };
  }

  var CODEMAP = {}, KEYSET = {}, KEYCOUNT = {};
  var ALL_KEYS = [];

  function prep(p) {
    p.so = SEC_ORDER[p.s];
    p.dv = parseDose(p.d);
    var nm = p.n.toLowerCase().replace(/[（(）)\[\],]/g, ' ');
    p.blend = /blend|\s\+\s/.test(nm);
    var cn = collapse(nm);
    var clean = cn.replace(/\d+(\.\d+)?\s*(mg|mcg|iu|ml|g)\b/g, ' ');
    var keys = {};
    clean.split(/[^a-z0-9äöü+]+/).forEach(function (w) {
      w = w.replace(/\+/g, '');
      if (w.length >= 2 && !NAME_STOP[w]) keys[w] = 1;
      if (w.length === 1 && /[a-z]/.test(w)) keys['_' + w] = 1;
    });
    // "bpc 157" -> "bpc157", "tren a" -> "trena", "test e" -> "teste"
    cn.replace(/([a-z]+)\s+([a-z]|\d+[a-z]*)(?=\s|$)/g, function (m, a, b) { keys[a + b] = 1; return m; });
    ALIAS.forEach(function (al) {
      var k = collapse(al[0]);
      if (cn.indexOf(k) >= 0 || nm.indexOf(al[0]) >= 0) al[1].forEach(function (a) { keys[collapse(a)] = 1; });
    });
    // Blends: nur der Mischungsname zählt als eigener Schlüssel
    p.keys = Object.keys(keys);
    p.base = clean.replace(/\s+/g, ' ').trim();
    var m = p.c.toLowerCase().match(/^([a-z]{2,})(\d+(?:\.\d+)?)$/);
    p.cpre = m ? m[1] : null;
    CODEMAP[p.c.toLowerCase()] = p;
    p.keys.forEach(function (k) { if (!KEYSET[k]) { KEYSET[k] = 1; ALL_KEYS.push(k); } });
    var bk = p.base + '|' + p.s;
    p.keys.forEach(function (k) { KEYCOUNT[k] = KEYCOUNT[k] || {}; KEYCOUNT[k][bk] = 1; });
  }
  PRODUCTS.forEach(prep);
  Object.keys(KEYCOUNT).forEach(function (k) { KEYCOUNT[k] = Object.keys(KEYCOUNT[k]).length; });

  /* Mehrere Kataloge: jeder bekommt seinen eigenen Suchindex */
  var CATS = { wwb: { src: PRODUCTS, P: PRODUCTS, C: CODEMAP, K: KEYSET, KC: KEYCOUNT, A: ALL_KEYS } }, curCat = 'wwb';
  function useCatalog(id, list) {
    id = id || 'wwb';
    var st = CATS[id];
    if (!st || (list && st.src !== list)) {
      if (!list) { id = 'wwb'; st = CATS.wwb; }
      else {
        PRODUCTS = list.map(function (p) { return { c: String(p.c), n: String(p.n || p.c), s: SEC_ORDER[p.s] != null ? p.s : 'pep', d: p.d || '', k: p.k || '', p: (p.p || []).slice() }; });
        CODEMAP = {}; KEYSET = {}; KEYCOUNT = {}; ALL_KEYS = [];
        PRODUCTS.forEach(prep);
        Object.keys(KEYCOUNT).forEach(function (k) { KEYCOUNT[k] = Object.keys(KEYCOUNT[k]).length; });
        st = CATS[id] = { src: list, P: PRODUCTS, C: CODEMAP, K: KEYSET, KC: KEYCOUNT, A: ALL_KEYS };
      }
    }
    PRODUCTS = st.P; CODEMAP = st.C; KEYSET = st.K; KEYCOUNT = st.KC; ALL_KEYS = st.A;
    curCat = id; api.PRODUCTS = PRODUCTS;
    return id;
  }
  function dropCatalog(id) { if (id !== 'wwb') delete CATS[id]; }

  function byCode(c) { return c ? CODEMAP[String(c).toLowerCase()] || null : null; }

  function lev1(a, b) { // true, wenn Abstand <= 1
    if (a === b) return true;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, diff = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++diff > 1) return false;
      if (la > lb) i++; else if (lb > la) j++; else { i++; j++; }
    }
    return diff + (la - i) + (lb - j) <= 1;
  }

  function wordScore(w, keys) {
    var best = 0;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i], s = 0;
      if (k.charAt(0) === '_') { if (w.length === 1 && k === '_' + w) s = 1; continue; }
      if (w === k) s = 3;
      else if (w.length >= 3 && k.indexOf(w) === 0) s = 2;
      else if (k.length >= 5 && w.indexOf(k) === 0 && w.length - k.length <= 3) s = 2;
      else if (w.length >= 5 && k.length >= 5 && lev1(w, k)) s = 1.5;
      if (s > best) best = s;
    }
    return best;
  }

  function splitLines(text) {
    return String(text || '')
      .split(/\r?\n|;|,(?!\d)|\s+und\s+|\s+&\s+/i)
      .map(function (x) { return x.replace(/^[\s\-–•*·>]+/, '').trim(); })
      .filter(function (x) { return x && /[a-z0-9äöü]/i.test(x); });
  }

  function lineKey(line) { return String(line).toLowerCase().replace(/\s+/g, ' ').trim(); }

  function startsWithKey(s) {
    if (s.length < 4) return false;
    for (var i = 0; i < ALL_KEYS.length; i++) if (ALL_KEYS[i].indexOf(s) === 0) return true;
    return false;
  }

  function doseEq(p, dose) {
    if (!p.dv || !dose) return false;
    var e = function (a, b) { return Math.abs(a - b) < 1e-9; };
    if (dose.u === '?') return e(p.dv.raw, dose.v) || e(p.dv.v, dose.v);
    if (dose.u === 'mg') return p.dv.u === 'mg' && e(p.dv.v, dose.v);
    return p.dv.u === dose.u && e(p.dv.v, dose.v);
  }

  /* Eine Zeile erkennen -> {code, qty, unit, alts, status, dose, line} */
  function parseLine(raw) {
    var res = { line: raw, code: null, qty: 1, unit: null, alts: [], status: 'unknown', dose: null, grams: null };
    var s = ' ' + raw.toLowerCase() + ' ';
    s = s.replace(/[×✕✖]/g, 'x').replace(/(\d),(\d)/g, '$1.$2').replace(/µg|μg/g, 'mcg')
      .replace(/i\.\s?e\./g, 'iu').replace(/\$\s*\d+(\.\d+)?/g, ' ').replace(/\d+(\.\d+)?\s*(\$|usd|€|eur|euro)/g, ' ')
      .replace(/\*\s*\d+\s*vials?/g, ' ').replace(/(\s|^)(à|á|@|preis|price)\s*\d+(\.\d+)?(?=\s|$)/g, ' ').replace(/=/g, ' ')
      .replace(/x\s*\d+\s*(tablets?|tabletten|tabs?|capsules?|caps|kapseln)/g, ' ')
      .replace(/[（(）)\[\]:=!?"'„“]/g, ' ');
    s = collapse(s).replace(/5\s+amino/g, '5amino');
    s = ' ' + s.replace(/\s+/g, ' ').trim() + ' ';

    // Code am Zeilenanfang ist immer ein Code: "36G=2", "RET10 = 2kit", "375 = 1kit", "50G 2"
    var leadP = null, leadExact = false;
    var lead = raw.trim().toLowerCase().match(/^([0-9a-z+]+)\s*([=:]|\s|$)/);
    if (lead && CODEMAP[lead[1]]) {
      var lt = lead[1], hasEq = lead[2] === '=' || lead[2] === ':';
      if (hasEq || (/^\d/.test(lt) && !/^\d+$/.test(lt) && !/\b(raw|raws|pulver|powder)\b/.test(s))) {
        leadP = CODEMAP[lt]; leadExact = hasEq;
        s = s.replace(' ' + lt + ' ', ' ');
      }
    }

    // Hinweise auf Bereich/Einheit
    var hint = null, unitHint = null;
    if (/\b(tabs?|tabletten|tablets?|caps|kapseln|capsules?|oral)\b/.test(s)) hint = 'oral';
    if (/\b(cartridges?|patronen?|pen|kartusche)\b/.test(s)) hint = 'cart';
    if (/\b(öl|oel|oil|inj|injectable)\b/.test(s)) hint = 'oil';
    if (/\b(raw|raws|pulver|powder)\b/.test(s)) hint = 'raw';

    // Gramm (Raws)
    var gm = s.match(/(\d+(?:\.\d+)?)\s*(kg|g|gr|gramm)(?=\s)/);
    if (gm) { res.grams = parseFloat(gm[1]) * (gm[2] === 'kg' ? 1000 : 1); s = s.replace(gm[0], ' '); if (!hint) hint = 'raw'; }

    // Vials (Öle): "3 vials test e"
    var vm = s.match(/(\d+)\s*(vials?|fläschchen|flaeschchen|ampullen?)(?=\s)/);
    if (vm) { res.qty = parseInt(vm[1], 10); res._q = 1; unitHint = 'vial'; s = s.replace(vm[0], ' '); }
    else if (/\b(vials?|fläschchen|ampullen?)\b/.test(s)) unitHint = 'vial';
    if (/\bkits?\b/.test(s)) unitHint = unitHint || 'kit';

    // Menge mit Mengenwort: "2x", "2 x", "5 mal", "3 kits", "2 stk"
    var qm = s.match(/(\d+)\s*(x|mal|stk\.?|stück|stueck|st\.|pcs|pc|kits?|bottles?|flaschen?|dosen?|packungen?|pkg|boxen?|box)(?=\s)/);
    if (qm && !res._q) { res.qty = parseInt(qm[1], 10); res._q = 1; s = s.replace(qm[0], ' '); }
    if (!res._q) {
      var qm2 = s.match(/\s(x|mal)\s*(\d+)(?=\s)/);
      if (qm2) {
        // "x10" allein kann auch der Code X10 (Anavar) sein
        var rest = s.replace(qm2[0], ' ');
        if (/[a-z]{2,}/.test(rest.replace(/\b(mg|mcg|iu|ml|kits?)\b/g, ''))) { res.qty = parseInt(qm2[2], 10); res._q = 1; s = rest; }
      }
    }

    // Name + Zahl zusammenziehen: "bpc 157" -> "bpc157", "ghrp 6" -> "ghrp6"
    s = s.replace(/(\s)([a-z]{2,})\s(\d+[a-z]*)(?=\s)/g, function (m, sp, a, b) {
      var j = a + b;
      if (/^\d+(mg|mcg|iu|ml|g)$/.test(b)) return m;
      return (KEYSET[j] || startsWithKey(j)) && !CODEMAP[j] ? sp + j : m;
    });

    // Zwei Wörter zusammenziehen: "ghk cu" -> "ghkcu", "test e" -> "teste", "tren a" -> "trena"
    s = s.replace(/(\s)([a-z]{2,})\s([a-z]{1,3})(?=\s)/g, function (m, sp, a, b) {
      return KEYSET[a + b] && !QUERY_STOP[b] ? sp + a + b : m;
    });

    // Zusammengeschriebenes trennen: "reta10" -> "reta 10", "tirz30mg" -> "tirz 30mg"
    s = s.replace(/(\s)([a-z]{2,})(\d+(?:\.\d+)?)(mg|mcg|iu|ml)?(?=\s)/g, function (m, sp, a, n, u) {
      var tn = a + n;
      if (KEYSET[tn + (u || '')] || KEYSET[tn]) return m;
      var cp = CODEMAP[tn];
      if (cp && !(cp.s === 'cart' && hint !== 'cart')) return m;
      if (!(KEYSET[a] || (a.length >= 3 && startsWithKey(a)))) return m;
      return sp + a + ' ' + n + (u || '');
    });
    var codeOk = function (p) { return p && !(p.s === 'cart' && hint !== 'cart'); };

    // Code direkt erkennen ("RT10", "rt 10")
    var codeP = leadP;
    var toks = s.trim().split(' ');
    for (var i = 0; i < toks.length && !codeP; i++) {
      var t = toks[i];
      if (!t || /^\d+(\.\d+)?$/.test(t)) continue;               // reine Zahlen nie als Code
      if (/^\d+(mg|mcg|iu|ml|g|kg)$/.test(t)) continue;
      if (codeOk(CODEMAP[t]) && !(KEYSET[t] && (!/\d/.test(t) || KEYCOUNT[t] > 1))) { codeP = CODEMAP[t]; toks.splice(i, 1); break; }
      if (/^[a-z]{2,}$/.test(t) && toks[i + 1] && /^\d+$/.test(toks[i + 1]) && codeOk(CODEMAP[t + toks[i + 1]]) && !KEYSET[t]) {
        codeP = CODEMAP[t + toks[i + 1]]; toks.splice(i, 2); break;
      }
    }
    if (codeP) s = ' ' + toks.join(' ') + ' ';

    // Dosis
    var doses = [], dm, dre = /(\d+(?:\.\d+)?)\s*(mg|mcg|ug|iu|ie|ml)(?=\s|\+)/g;
    while ((dm = dre.exec(s))) {
      var dv = parseFloat(dm[1]), du = dm[2];
      if (du === 'mcg' || du === 'ug') { dv = dv / 1000; du = 'mg'; }
      if (du === 'ie') du = 'iu';
      doses.push({ v: dv, u: du });
    }
    var km = s.match(/(\d+(?:\.\d+)?)\s*k(?:\s*(iu|ie))?(?=\s)/);
    if (!doses.length && km) { doses.push({ v: parseFloat(km[1]) * 1000, u: 'iu' }); s = s.replace(km[0], ' '); }
    s = s.replace(dre, ' ');
    if (doses.length > 1 && /\+/.test(raw)) {
      var sum = 0; doses.forEach(function (d) { sum += d.v; });
      res.dose = { v: sum, u: doses[0].u };
    } else if (doses.length) res.dose = doses[0];

    // Restliche reine Zahlen
    s = s.replace(/\+/g, ' ');
    toks = s.trim().split(/\s+/).filter(Boolean);
    var nums = [];
    toks.forEach(function (t, idx) { if (/^\d+(\.\d+)?$/.test(t)) nums.push({ v: parseFloat(t), idx: idx }); });
    if (nums.length && !res._q && nums[0].idx === 0 && toks.length > 1 && /[a-z]/.test(toks[1])) {
      res.qty = nums[0].v; res._q = 1; nums.shift();
    }
    if (nums.length && !res.dose && !codeP) { res.dose = { v: nums[0].v, u: '?' }; nums.shift(); }
    if (nums.length && !res._q) { res.qty = nums[0].v; res._q = 1; res._bare = true; nums.shift(); }

    var words = toks.filter(function (t) { return /[a-zäöü]/.test(t) && !QUERY_STOP[t] && (!/^\d/.test(t) || KEYSET[t] || startsWithKey(t)); });
    var wantsBlend = /blend|\+/.test(raw.toLowerCase()) || /\bglow\b|\bklow\b/.test(s);

    if (!(res.qty > 0)) res.qty = 1;
    res.qty = Math.round(res.qty * 100) / 100;

    var codeTyped = null;
    var finish = function (p) {
      // Vials oder Cartridge? Wenn beides existiert und nichts dazu im Text steht: nachfragen
      var twin = formTwin(p);
      var explicit = hint === 'cart' || unitHint === 'vial' || /\b(vials?|fläschchen|flaeschchen|ampullen?)\b/.test(raw.toLowerCase()) ||
        (codeTyped && codeTyped.s === 'pep') || leadExact;
      if (twin && !explicit) {
        var vialP = p.s === 'pep' ? p : twin, cartP = p.s === 'cart' ? p : twin;
        res.code = null; res.status = 'askform'; res.alts = [vialP.c, cartP.c];
        res.unit = 'kit';
        return res;
      }
      res.code = p.c;
      res.status = 'ok';
      if (p.s === 'raw') { res.unit = 'g'; res.qty = res.grams || (res._q ? res.qty * 100 : 100); }
      else res.unit = defaultUnit(p, unitHint);
      return res;
    };

    // Unsichere Menge: Zahl ohne „x/mal/kit“ und größer als 10 -> nachfragen (könnte ein Preis sein)
    var checkQty = function (r) {
      if (r.status === 'ok' && r._bare && r.qty > 10 && r.unit !== 'g') { r.status = 'askqty'; r.alts = []; }
      return r;
    };

    if (codeP) {
      // Wurde zusätzlich eine andere Dosis genannt, als der Code hat? Code gewinnt.
      codeTyped = codeP;
      return checkQty(finish(codeP));
    }

    if (!words.length) { res.status = /\d/.test(raw) ? 'unknown' : 'text'; return res; }

    // Namens-Punkte für alle Produkte
    var scored = [];
    for (var pi = 0; pi < PRODUCTS.length; pi++) {
      var p = PRODUCTS[pi], sc = 0, hits = 0;
      for (var wi = 0; wi < words.length; wi++) {
        var ws = wordScore(words[wi], p.keys);
        if (ws > 0) hits++;
        sc += ws;
      }
      if (sc <= 0) continue;
      if (p.blend && !wantsBlend) sc -= 2.5;
      if (hint && p.s === hint) sc += 2;
      if (hint && hint !== 'raw' && p.s === 'raw') sc -= 3;
      if (!hint && p.s === 'raw') sc -= 3;
      if (!hint && p.s === 'cart') sc -= 0.5;
      scored.push({ p: p, sc: sc, hits: hits });
    }
    if (!scored.length) {
      res.status = /\d/.test(raw) ? 'unknown' : 'text';
      if (res.status === 'unknown') res.alts = fuzzySuggest(words, res.dose);
      return res;
    }
    var exactFor = function (p) {
      for (var wi2 = 0; wi2 < words.length; wi2++) if (wordScore(words[wi2], p.keys) >= 3) return true;
      return false;
    };
    scored.sort(function (a, b) { return b.sc - a.sc || a.p.so - b.p.so || (a.p.dv ? a.p.dv.v : 0) - (b.p.dv ? b.p.dv.v : 0); });
    var best = scored[0].sc;
    if (best < 1.5) {
      res.status = /\d/.test(raw) ? 'unknown' : 'text';
      if (res.status === 'unknown') { res.alts = suggest(scored); if (!res.alts.length) res.alts = fuzzySuggest(words, res.dose); }
      return res;
    }
    var pool = scored.filter(function (x) { return x.sc >= best - 0.6; }).map(function (x) { return x.p; });
    var wide = scored.filter(function (x) { return x.sc >= best - 3 && x.sc > 0.5; }).map(function (x) { return x.p; });

    if (res.dose) {
      var match = pool.filter(function (p) { return doseEq(p, res.dose); });
      if (!match.length) match = wide.filter(function (p) { return doseEq(p, res.dose); }).slice(0, 4);
      if (match.length) {
        // Zwei verschiedene Produkte passen gleich gut -> fragen
        var bases = {}, distinct = [];
        match.forEach(function (p) {
          var tw = formTwin(p), b = (p.s === 'cart' && tw) ? tw.base + '|pep' : p.base + '|' + p.s;
          if (!bases[b]) { bases[b] = 1; distinct.push(p); }
        });
        var inPool = pool.filter(function (p) { return doseEq(p, res.dose); });
        if (inPool.length && distinct.length > 1 && distinct.every(function (p) { return inPool.indexOf(p) >= 0 || formTwin(p); }) && inPool.length > 1 && !sameFamily(inPool)) {
          res.status = 'choose'; res.code = null;
          res.alts = distinct.filter(function (p) { return p.s !== 'cart' || !formTwin(p); }).slice(0, 4).map(function (p) { return p.c; });
          return res;
        }
        finish(match[0]);
        if (res.status === 'askform') return res;
        if (!exactFor(match[0])) {
          res.status = 'confirm';
          res.alts = [match[0].c].concat(uniq(match.slice(1)).slice(0, 2).map(function (p) { return p.c; }));
          res.code = null;
          return res;
        }
        res.alts = uniq(match.slice(1).concat(wide.filter(function (p) { return doseEq(p, res.dose) && p !== match[0]; }))).slice(0, 3).map(function (p) { return p.c; });
        return checkQty(res);
      }
      res.status = 'nodose';
      res.alts = sameName(pool[0]).map(function (p) { return p.c; });
      return res;
    }
    var group = pool.filter(function (p) { return p.base === pool[0].base && p.s === pool[0].s; });
    if (group.length === 1 || pool[0].s === 'raw') {
      finish(pool[0]);
      if (res.status === 'askform') return res;
      if (!exactFor(pool[0])) {
        res.status = 'confirm'; res.code = null;
        res.alts = [pool[0].c].concat(uniq(pool.slice(1)).slice(0, 2).map(function (p) { return p.c; }));
        return res;
      }
      res.alts = uniq(pool.slice(1)).slice(0, 4).map(function (p) { return p.c; });
      return checkQty(res);
    }
    res.status = 'needdose';
    res.alts = group.map(function (p) { return p.c; });
    return res;
  }

  // Gegenstück Vials <-> Cartridge (gleicher Wirkstoff, gleiche Dosis)
  function formTwin(p) {
    if (!p || (p.s !== 'pep' && p.s !== 'cart')) return null;
    var base = p.s === 'cart' ? p.n.replace(/\s*Cartridge$/i, '') : p.n;
    for (var i = 0; i < PRODUCTS.length; i++) {
      var q = PRODUCTS[i];
      if (q === p || q.s === p.s || (q.s !== 'pep' && q.s !== 'cart')) continue;
      var qb = q.s === 'cart' ? q.n.replace(/\s*Cartridge$/i, '') : q.n;
      if (qb === base && q.dv && p.dv && Math.abs(q.dv.v - p.dv.v) < 1e-9 && q.dv.u === p.dv.u) return q;
    }
    return null;
  }

  function sameFamily(arr) {
    // nur Vials/Cartridge desselben Wirkstoffs -> keine Produktfrage nötig
    var b = null;
    for (var i = 0; i < arr.length; i++) {
      var p = arr[i], tw = formTwin(p);
      var key = p.s === 'cart' && tw ? tw.base : p.base;
      if (b === null) b = key; else if (b !== key) return false;
    }
    return true;
  }
  // Vorschläge bei Tippfehlern: Wortanfang (3–4 Buchstaben) vergleichen
  function fuzzySuggest(words, dose) {
    var out = [];
    words.forEach(function (w) {
      if (w.length < 3) return;
      var pre = w.slice(0, Math.min(4, w.length - 1));
      if (pre.length < 3) pre = w.slice(0, 3);
      PRODUCTS.forEach(function (p) {
        if (p.s === 'raw' || out.indexOf(p) >= 0) return;
        for (var i = 0; i < p.keys.length; i++) if (p.keys[i].indexOf(pre) === 0) { out.push(p); break; }
      });
    });
    if (dose) {
      var d = out.filter(function (p) { return doseEq(p, dose); });
      if (d.length) out = d;
    }
    out.sort(function (a, b) { return (a.blend ? 1 : 0) - (b.blend ? 1 : 0) || a.so - b.so; });
    return uniq(out).slice(0, 3).map(function (p) { return p.c; });
  }
  function suggest(scored) {
    return uniq(scored.slice(0, 6).map(function (x) { return x.p; })).filter(function (p) { return !p.blend; }).slice(0, 3).map(function (p) { return p.c; });
  }

  function uniq(arr) { var seen = {}; return arr.filter(function (p) { if (seen[p.c]) return false; seen[p.c] = 1; return true; }); }
  function sameName(p) { return PRODUCTS.filter(function (x) { return x.base === p.base && x.s === p.s; }); }

  function defaultUnit(p, unitHint) {
    if (p.s === 'pep' || p.s === 'cart') return 'kit';
    if (p.s === 'oral') return 'bottle';
    if (p.s === 'raw') return 'g';
    if (p.s === 'oil') {
      if (unitHint === 'vial' && p.p[0] != null) return 'vial';
      if (p.p[1] == null && p.p[0] != null) return 'vial';
      return 'kit';
    }
    return 'kit';
  }

  /* Text einer Person auswerten (mit manuellen Korrekturen) */
  function parseText(text, ov) {
    ov = ov || {};
    return splitLines(text).map(function (line) {
      var r = parseLine(line);
      var o = ov[lineKey(line)];
      if (o) {
        if (o.ignore) { r.status = 'ignored'; r.manual = true; return r; }
        var p = byCode(o.c);
        if (p) {
          r.code = p.c; r.status = 'ok'; r.manual = true;
          r.unit = o.u || defaultUnit(p);
          if (p.s === 'raw') r.unit = 'g';
          if (o.q != null) r.qty = o.q;
          else if (p.s === 'raw' && !r.grams) r.qty = 100;
        }
      }
      return r;
    });
  }

  /* Preise */
  function unitPrice(p, unit, totalQty) {
    if (p.s === 'pep' || p.s === 'oral') {
      if (p.p[0] == null) return null;
      return totalQty >= 10 && p.p[1] != null ? p.p[1] : p.p[0];
    }
    if (p.s === 'oil') return unit === 'vial' ? p.p[0] : p.p[1];
    if (p.s === 'cart') return p.p[0];
    return null;
  }
  function rawPrice(p, grams) {
    var tiers = [[1000, p.p[2], '1kg'], [500, p.p[1], '500g'], [100, p.p[0], '100g']];
    var t = null;
    for (var i = 0; i < tiers.length; i++) if (grams >= tiers[i][0] && tiers[i][1] != null) { t = tiers[i]; break; }
    if (!t) for (var k = tiers.length - 1; k >= 0; k--) if (tiers[k][1] != null) { t = tiers[k]; break; }
    if (!t) return null;
    var rate = t[1] / t[0];
    return { total: round2(grams * rate), rate: rate, label: t[2], tierPrice: t[1] };
  }
  function round2(x) { return Math.round(x * 100) / 100; }

  function unitLabel(unit, q) {
    var one = q === 1;
    if (unit === 'kit') return one ? 'Kit' : 'Kits';
    if (unit === 'bottle') return one ? 'Bottle' : 'Bottles';
    if (unit === 'vial') return one ? 'Vial' : 'Vials';
    if (unit === 'g') return 'g';
    return unit || '';
  }
  function unitLabelEn(unit, q) {
    var one = q === 1;
    if (unit === 'kit') return one ? 'kit' : 'kits';
    if (unit === 'bottle') return one ? 'bottle' : 'bottles';
    if (unit === 'vial') return one ? 'vial' : 'vials';
    return unit;
  }

  function usd(x) {
    if (x == null || isNaN(x)) return '–';
    var r = Math.round(x * 100) / 100;
    var s = (r % 1 === 0) ? r.toLocaleString('de-DE') : r.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return '$' + s;
  }

  /* Positionen zusammenfassen und berechnen. items: [{code, qty, unit}] */
  function priceItems(items, opts) {
    var force = (opts && opts.forceTier) || {};
    var map = {}, order = [];
    items.forEach(function (it) {
      if (!it || it.status !== 'ok' || !it.code) return;
      var p = byCode(it.code); if (!p) return;
      var key = p.c + '|' + it.unit;
      if (!map[key]) { map[key] = { p: p, unit: it.unit, qty: 0 }; order.push(key); }
      map[key].qty = round2(map[key].qty + (Number(it.qty) || 0));
    });
    var lines = [], total = 0, missing = [];
    order.forEach(function (key) {
      var L = map[key], p = L.p;
      if (p.s === 'raw') {
        var rp = rawPrice(p, L.qty);
        if (!rp) { missing.push(p.c); lines.push({ p: p, unit: 'g', qty: L.qty, price: null, total: null, formula: p.c + ' × ' + L.qty + ' g = kein Preis' }); return; }
        total += rp.total;
        lines.push({ p: p, unit: 'g', qty: L.qty, price: rp.rate, total: rp.total, tier: rp.label,
          formula: p.c + ' × ' + fmtQ(L.qty) + ' g (' + rp.label + '-Preis ' + usd(rp.tierPrice) + ') = ' + usd(rp.total) });
        return;
      }
      var forced = !!force[p.c] && (p.s === 'pep' || p.s === 'oral') && p.p[1] != null && L.qty < 10;
      var up = forced ? p.p[1] : unitPrice(p, L.unit, L.qty);
      if (up == null) { missing.push(p.c); lines.push({ p: p, unit: L.unit, qty: L.qty, price: null, total: null, formula: p.c + ' × ' + fmtQ(L.qty) + ' ' + unitLabel(L.unit, L.qty) + ' = kein Preis' }); return; }
      var t = round2(up * L.qty);
      var tier10 = (p.s === 'pep' || p.s === 'oral') && (L.qty >= 10 || forced) && p.p[1] != null && p.p[1] !== p.p[0];
      total += t;
      lines.push({ p: p, unit: L.unit, qty: L.qty, price: up, total: t, tier10: tier10,
        forced: forced, orig: forced ? round2(p.p[0] * L.qty) : null,
        formula: p.c + ' × ' + fmtQ(L.qty) + ' ' + unitLabel(L.unit, L.qty) + ' à ' + usd(up) + (tier10 ? ' (10+)' : '') + ' = ' + usd(t) });
    });
    return { lines: lines, total: round2(total), missing: missing };
  }
  function fmtQ(q) { return (Math.round(q * 100) / 100).toLocaleString('de-DE'); }

  function productLabel(p) {
    return p.n + (p.d ? ' ' + p.d : '');
  }

  function search(q, sec) {
    q = collapse(String(q || '').toLowerCase().trim());
    var list = PRODUCTS.filter(function (p) { return !sec || sec === 'all' || p.s === sec; });
    if (!q) return list;
    var words = q.split(/\s+/).filter(Boolean);
    var res = [];
    list.forEach(function (p) {
      var hay = (p.c + ' ' + collapse(p.n.toLowerCase()) + ' ' + p.d + ' ' + p.keys.join(' ')).toLowerCase();
      var sc = 0, all = true;
      words.forEach(function (w) {
        if (p.c.toLowerCase() === w) sc += 10;
        else if (p.c.toLowerCase().indexOf(w) === 0) sc += 4;
        if (hay.indexOf(w) >= 0) sc += 2; else all = false;
      });
      if (all && sc > 0) res.push({ p: p, sc: sc });
    });
    res.sort(function (a, b) { return b.sc - a.sc || a.p.so - b.p.so; });
    return res.map(function (x) { return x.p; });
  }

  function dhlUrl(tr) {
    tr = String(tr || '').trim();
    if (!tr) return null;
    if (/^https?:\/\//i.test(tr)) return tr;
    var m = tr.match(/https?:\/\/\S+/i);
    if (m) return m[0];
    var id = tr.replace(/\s+/g, '');
    return 'https://www.dhl.com/at-de/home/tracking/tracking-parcel.html?submit=1&tracking-id=' + encodeURIComponent(id);
  }

  var api = {
    PRODUCTS: PRODUCTS, SEC_LABEL: SEC_LABEL, SEC_ORDER: SEC_ORDER,
    parseLine: parseLine, parseText: parseText, splitLines: splitLines, lineKey: lineKey,
    priceItems: priceItems, unitPrice: unitPrice, rawPrice: rawPrice, byCode: byCode, defaultUnit: defaultUnit,
    unitLabel: unitLabel, unitLabelEn: unitLabelEn, usd: usd, fmtQ: fmtQ, productLabel: productLabel,
    search: search, dhlUrl: dhlUrl, round2: round2,
    useCatalog: useCatalog, dropCatalog: dropCatalog, catalog: function () { return curCat; }
  };
  root.Logic = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
