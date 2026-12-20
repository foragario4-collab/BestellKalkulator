/* Bestell-Kalkulator – Preisliste (PDF-Text) in Produkte umwandeln.
   Eingabe: pages = [[{s, x, y, w, h}, …], …]  (Textstücke einer PDF-Seite, y nach oben)
   Ausgabe: { products: [{c, n, s, d, k, p}], sections: [...], warnings: [...] } */
(function (root) {
  'use strict';

  var RX_PRICE = /^(?:(?:\$|€)\s*\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*\$|(?:usd|us\$)\s*\d[\d,]*(?:\.\d+)?|\d[\d,]*(?:\.\d+)?\s*(?:usd|€|eur))$/i;
  var RX_DOSE = /(\d+(?:[.,]\d+)?)\s*(mg|mcg|μg|ug|iu|ml|g)\b/i;
  var RX_CODE = /^[A-Za-z0-9][A-Za-z0-9.\-+/]{0,9}$/;
  var RX_HEAD = /\b(code|usd|price|preis|dosage|specification|spec|item|product)\b/i;

  function norm(s) {
    return String(s).replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，]/g, ',').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
  }
  function money(s) {
    var m = String(s).replace(/,/g, '').match(/\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : null;
  }
  function median(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.floor(b.length / 2)]; }

  /* Textstücke einer Seite zu Zeilen zusammenfassen */
  function toLines(items) {
    var it = items.map(function (i) { return { s: norm(i.s).trim(), x: i.x, y: i.y, w: i.w || i.s.length * 5, h: i.h || 10 }; })
      .filter(function (i) { return i.s; });
    it.sort(function (a, b) { return b.y - a.y || a.x - b.x; });
    var lines = [];
    it.forEach(function (i) {
      var tol = Math.max(2, i.h * 0.3), L = null;
      for (var k = lines.length - 1; k >= 0 && k >= lines.length - 3; k--) if (Math.abs(lines[k].y - i.y) <= tol) { L = lines[k]; break; }
      if (!L) { L = { y: i.y, items: [], h: i.h }; lines.push(L); }
      L.items.push(i);
    });
    lines.forEach(function (L) {
      L.items.sort(function (a, b) { return a.x - b.x; });
      // aneinanderklebende Stücke (z. B. "(", "USD", ")") zusammenfügen
      var out = [];
      L.items.forEach(function (i) {
        var p = out[out.length - 1];
        if (p && i.x - (p.x + p.w) < Math.max(2.5, i.h * 0.35) && !RX_PRICE.test(i.s) && !RX_PRICE.test(p.s) && !/^\*$/.test(i.s)) {
          p.s = (p.s + (/[(]$/.test(p.s) || /^[),]/.test(i.s) ? '' : ' ') + i.s).replace(/\s+/g, ' ');
          p.w = i.x + i.w - p.x;
        } else out.push({ s: i.s, x: i.x, y: i.y, w: i.w, h: i.h });
      });
      L.items = out;
      L.text = out.map(function (i) { return i.s; }).join(' ');
    });
    return lines;
  }

  function isPrice(i) { return RX_PRICE.test(i.s); }
  function isHeader(L) {
    if (L.items.some(isPrice)) return false;
    return RX_HEAD.test(L.text) && (/\bcode\b/i.test(L.text) || /\busd\b|price|preis/i.test(L.text));
  }

  function guessSection(head, samples) {
    var t = (head || '').toLowerCase();
    if (/raw|powder|pulver/.test(t)) return 'raw';
    if (/cartridge|pen\b/.test(t)) return 'cart';
    if (/oral|tablet|capsule|tabletten|kapsel/.test(t)) return 'oral';
    if (/inject|oil|öl|\boile?\b/.test(t)) return 'oil';
    if (/peptide/.test(t)) return 'pep';
    if (/\b(100g|500g|kg)\b/.test(t)) return 'raw';
    if (/bottle/.test(t)) return 'oral';
    var s = (samples || '').toLowerCase();
    if (/tablet|capsule|caps\b|tabs\b/.test(s)) return 'oral';
    if (/cartridge/.test(s)) return 'cart';
    if (/vial/.test(s)) return 'pep';
    if (/\d\s*ml\b/.test(s)) return 'oil';
    return 'pep';
  }

  function titleCase(n) {
    return n.replace(/\b([A-Z][A-Z]{4,})\b/g, function (w) { return w.charAt(0) + w.slice(1).toLowerCase(); })
      .replace(/\s*\(\s*/g, ' (').replace(/\s*\)\s*/g, ') ').replace(/\s*\+\s*/g, ' + ').replace(/\s*,\s*/g, ', ')
      .replace(/\s+/g, ' ').replace(/\s+\)/g, ')').trim();
  }

  function packOf(spec, sec, headTxt) {
    var s = (spec || '').toLowerCase();
    var m = s.match(/(\d+)\s*(vials?|tablets?|tabs?|capsules?|caps?|cartridges?|pcs|bottles?)/);
    if (m) {
      var n = m[1], w = m[2];
      if (/^vial/.test(w)) return n + ' Vials';
      if (/^tab/.test(w)) return n + ' Tabletten';
      if (/^cap/.test(w)) return n + ' Kapseln';
      if (/^cart/.test(w)) return n + ' Cartridges';
      return n + ' ' + w;
    }
    if (sec === 'oil') { var h = String(headTxt || '').match(/(\d+)\s*ml/i); return h ? h[1] + 'ml' : '10ml'; }
    if (sec === 'pep' || sec === 'cart') return '10 Vials';
    return '';
  }

  /* Einen Abschnitt (zwischen zwei Tabellenköpfen) auswerten */
  function parseChunk(lines, ctx, out) {
    var anchors = lines.filter(function (L) { return L.items.some(isPrice); });
    if (!anchors.length && !ctx.priceX) return;
    var px0 = anchors.length ? Math.min.apply(null, anchors.map(function (L) { var f = L.items.filter(isPrice)[0]; return f.x; })) : ctx.priceX;
    // Zeilen nur mit "*" (derzeit kein Preis) gehören auch dazu
    anchors = lines.filter(function (L) {
      return L.items.some(isPrice) || (L.items.some(function (i) { return i.s === '*' && i.x > px0 - 40; }) && L.items.some(function (i) { return i.x < px0 - 40; }));
    });
    if (!anchors.length) return;
    // Preis-Spalten
    var px = [];
    anchors.forEach(function (L) { L.items.forEach(function (i) { if (isPrice(i)) px.push(i.x + i.w / 2); }); });
    if (px.length) {
      px.sort(function (a, b) { return a - b; });
      var cols = [[px[0]]];
      for (var q = 1; q < px.length; q++) { if (px[q] - px[q - 1] > 35) cols.push([]); cols[cols.length - 1].push(px[q]); }
      var centers = cols.filter(function (c) { return c.length >= Math.max(1, px.length * 0.04); }).map(median);
      if (!ctx.cols || anchors.length >= 3) ctx.cols = centers;
      ctx.priceX = px0;
    }
    var priceX = ctx.priceX - 12;
    // Code-Spalte: erstes Stück jeder Zeile
    var firsts = anchors.map(function (L) { return L.items[0]; }).filter(function (i) { return i.x < priceX; });
    var codeLike = firsts.filter(function (i) { return RX_CODE.test(i.s) && /\d/.test(i.s) && i.s.length <= 9; });
    if (codeLike.length >= Math.max(2, firsts.length * 0.6)) {
      var cx = median(codeLike.map(function (i) { return i.x; }));
      ctx.codeMax = Math.max.apply(null, codeLike.filter(function (i) { return Math.abs(i.x - cx) < 25; }).map(function (i) { return i.x + i.w; })) + 4;
      ctx.codeX = cx;
    } else if (anchors.length >= 3) { ctx.codeMax = null; }
    // Dosis-Spalte
    var dx = [];
    anchors.forEach(function (L) {
      L.items.forEach(function (i) {
        if (i.x < priceX && (!ctx.codeMax || i.x > ctx.codeMax) && /^\d+(?:[.,]\d+)?\s*(mg|mcg|iu|ml|g)\b/i.test(i.s)) dx.push(i.x);
      });
    });
    if (dx.length >= Math.max(2, anchors.length * 0.4)) {
      var md = median(dx);
      ctx.specX = Math.min.apply(null, dx.filter(function (x) { return x >= md - 30; })) - 8;
    } else if (anchors.length >= 3) ctx.specX = null;
    var codeMax = ctx.codeMax || 0, specX = ctx.specX || priceX;

    function region(i) {
      if (isPrice(i) || i.s === '*') return 'price';
      if (i.x >= priceX) return 'price';
      if (ctx.codeMax && i.x < codeMax - 2 && RX_CODE.test(i.s)) return 'code';
      if (i.x >= specX) return 'spec';
      return 'name';
    }

    // Namens-Blöcke (auch über mehrere Zeilen, zusammengehörige Zelle)
    var blocks = [];
    lines.forEach(function (L) {
      var frags = L.items.filter(function (i) { return region(i) === 'name'; });
      if (!frags.length) return;
      var x0 = Math.min.apply(null, frags.map(function (i) { return i.x; })), x1 = Math.max.apply(null, frags.map(function (i) { return i.x + i.w; }));
      var txt = frags.map(function (i) { return i.s; }).join(' '), fy = frags[0].y;
      var thr = Math.max(8, L.h * 1.25), best = null, isA = anchors.indexOf(L) >= 0;
      blocks.forEach(function (b) {
        if (b.closed) return;
        if (b.lastY - fy > thr) { b.closed = true; return; }
        var open = (b.parts.join(' ').match(/\(/g) || []).length > (b.parts.join(' ').match(/\)/g) || []).length;
        if (isA && b.hasA && !open) return;
        if (x0 <= b.x1 + 4 && x1 >= b.x0 - 4) best = b;
      });
      if (best) { best.parts.push(txt); best.lastY = fy; best.x0 = Math.min(best.x0, x0); best.x1 = Math.max(best.x1, x1); best.lines.push(L); best.hasA = best.hasA || isA; }
      else blocks.push({ parts: [txt], firstY: fy, lastY: fy, x0: x0, x1: x1, lines: [L], hasA: isA });
    });
    blocks.forEach(function (b) {
      b.c = (b.firstY + b.lastY) / 2;
      b.own = -1;
      b.lines.forEach(function (L) { var k = anchors.indexOf(L); if (k >= 0 && b.own < 0) b.own = k; });
      b.text = b.parts.join(' ');
    });
    blocks.sort(function (a, b) { return b.c - a.c; });
    var ownBy = anchors.map(function () { return null; });
    blocks.forEach(function (b) { if (b.own >= 0 && !ownBy[b.own]) ownBy[b.own] = b; });

    var names = anchors.map(function () { return ''; }), nextA = 0;
    function nextOwned(from) { for (var k = from; k < anchors.length; k++) if (ownBy[k]) return k; return anchors.length; }
    blocks.forEach(function (b) {
      var s = nextA;
      if (s >= anchors.length) return;
      var isOwn = b.own >= 0 && ownBy[b.own] === b;
      if (!isOwn && ownBy[s]) return; // freistehender Text, aber die nächste Zeile hat einen eigenen Namen
      if (isOwn && b.own < s) return;
      var lim = isOwn ? nextOwned(b.own + 1) : nextOwned(s);
      if (!isOwn) {
        // liegt ein anderer freistehender Text näher an dieser Zeile? Dann gehört sie dem.
        var bi = blocks.indexOf(b);
        for (var j = bi + 1; j < blocks.length; j++) {
          var o = blocks[j];
          if (lim < anchors.length && o.c < anchors[lim].y) break;
          if (o.own >= 0 && ownBy[o.own] === o) break;
          if (Math.abs(o.c - anchors[s].y) < Math.abs(b.c - anchors[s].y)) return;
        }
      }
      var from = isOwn ? b.own : s, best = -1, bd = 1e9;
      for (var e = from; e < lim; e++) {
        var d = Math.abs((anchors[s].y + anchors[e].y) / 2 - b.c);
        if (d < bd - 0.5) { bd = d; best = e; }
      }
      if (best < 0) return;
      if (!isOwn && bd > 60) return;
      for (var k = s; k <= best; k++) names[k] = b.text;
      nextA = best + 1;
    });

    anchors.forEach(function (L, k) {
      var code = '', spec = [], prices = [];
      L.items.forEach(function (i) {
        var r = region(i);
        if (r === 'code' && !code) code = i.s.replace(/\s+/g, '');
        else if (r === 'spec') spec.push(i.s);
        else if (r === 'price') {
          if (isPrice(i)) prices.push({ x: i.x + i.w / 2, v: money(i.s) });
          else if (i.s === '*') prices.push({ x: i.x + i.w / 2, v: null });
          else { var mm = i.s.match(/\$\s*\d[\d,]*/g); if (mm) mm.forEach(function (t, j) { prices.push({ x: i.x + j * 40, v: money(t) }); }); }
        }
      });
      var nm = names[k] || (ownBy[k] ? ownBy[k].text : '');
      if (!nm && !code) return;
      var cols = ctx.cols || [];
      var p = cols.map(function () { return null; });
      prices.forEach(function (pp) {
        var bi = 0, bd = 1e9;
        cols.forEach(function (c, ci) { var d = Math.abs(c - pp.x); if (d < bd) { bd = d; bi = ci; } });
        if (p[bi] == null) p[bi] = pp.v;
      });
      if (!p.some(function (v) { return v != null; }) && !prices.length) return;
      var specTxt = spec.join(' ');
      var RXD = ctx.sec === 'oil' ? /(\d+(?:[.,]\d+)?)\s*(mg|mcg|μg|ug|iu|g)\b/i : RX_DOSE;
      var dm = specTxt.match(RXD) || (ctx.sec !== 'raw' ? nm.match(RXD) : null);
      // Zahl im Code passt zu einer Dosis im Namen (z. B. B300 · "Blend 300mg")?
      var cn = code.match(/(\d+)$/);
      if (cn && (!dm || parseFloat(dm[1]) !== parseFloat(cn[1]))) {
        var all = (nm + ' ' + specTxt).match(new RegExp('(?:^|[^\\d.])(' + cn[1] + ')\\s*(mg|mcg|iu|ml|g)\\b', 'i'));
        if (all) dm = [all[0], all[1], all[2]];
      }
      out.push({ code: code, name: nm, spec: specTxt, dose: dm ? (dm[1].replace(',', '.') + dm[2].toLowerCase().replace(/μg|ug/, 'mcg')) : '', p: p, sec: ctx.sec, head: ctx.head });
    });
  }

  function parse(pages) {
    var rows = [], sections = [], warnings = [];
    var ctx = { sec: 'pep', head: '', cols: null, priceX: 0 };
    var allTxt = [];
    pages.forEach(function (items) {
      var lines = toLines(items), chunk = [];
      lines.forEach(function (L) {
        allTxt.push(L.text);
        if (isHeader(L)) {
          parseChunk(chunk, ctx, rows); chunk = [];
          var headTxt = L.text;
          ctx = { sec: guessSection(headTxt, ''), head: headTxt, cols: null, priceX: 0, explicit: true };
          sections.push({ head: headTxt, sec: ctx.sec });
          return;
        }
        chunk.push(L);
      });
      parseChunk(chunk, ctx, rows);
    });
    // Abschnitt ohne Kopf: Art aus dem Inhalt raten
    rows.forEach(function (r) { if (!r.head) r.sec = guessSection('', r.spec + ' ' + r.name); });

    var used = {}, products = [];
    rows.forEach(function (r) {
      var sec = r.sec, p = r.p.slice();
      // Preise auf die Spalten-Logik der App abbilden
      if (sec === 'raw') { while (p.length < 3) p.push(null); p = p.slice(0, 3); }
      else if (sec === 'cart') p = [p[0] != null ? p[0] : p[1]];
      else {
        if (p.length === 1) p = sec === 'oil' ? [p[0], null] : [p[0], p[0]];
        p = p.slice(0, 2);
      }
      var name = titleCase(r.name || '');
      var code = r.code;
      if (!code) {
        var base = (name.replace(/[^A-Za-z0-9]/g, '').slice(0, 3) || 'P').toUpperCase() + (r.dose ? r.dose.replace(/[^0-9.]/g, '') : '');
        code = base; var n = 2; while (used[code.toLowerCase()]) code = base + '-' + (n++);
      } else if (used[code.toLowerCase()]) { var n2 = 2, b2 = code; while (used[code.toLowerCase()]) code = b2 + '-' + (n2++); }
      used[code.toLowerCase()] = 1;
      if (!name) { name = code; warnings.push(code + ': kein Name erkannt'); }
      products.push({ c: code, n: name, s: sec, d: sec === 'raw' ? '' : r.dose, k: sec === 'raw' ? '' : packOf(r.spec, sec, r.head), p: p });
    });
    var title = '';
    for (var t = 0; t < Math.min(allTxt.length, 4); t++) {
      var tx = allTxt[t];
      if (tx.length > 3 && !/\bcode\b|\busd\b|\$\s*\d/i.test(tx)) { title = tx; break; }
    }
    return { products: products, sections: sections, warnings: warnings, title: title.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim() };
  }

  var api = { parse: parse };
  root.CatParse = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
