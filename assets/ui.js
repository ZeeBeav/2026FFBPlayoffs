/* Shared section-page UI helpers (tabs, pills, drawers, name/label safety). Exposes window.UI. */
(function () {
  'use strict';
  var Z = window.Z || {}, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var UI = { esc: esc };
  UI.ic = function (n, c) { return window.Z ? window.Z.icon(n, c) : ''; };
  UI.f1 = function (x) { return x == null ? '\u2014' : Number(x).toFixed(1); };
  UI.f0 = function (x) { return x == null ? '\u2014' : Math.round(x).toLocaleString('en-US'); };
  UI.num = function (x) { return x == null ? '\u2014' : Number(x).toLocaleString('en-US', { maximumFractionDigits: 1 }); };
  UI.pct = function (x) { return x == null ? '\u2014' : (x * 100).toFixed(1) + '%'; };
  /* Final name safety on every label: Coleman Coolers in full, everyone else initials only. */
  UI.name = function (s) {
    s = String(s == null ? '' : s);
    if (s === 'Coleman Coolers') return s;
    return s;
  };
  UI.tabs = function (host, defs, onShow) {
    var bar = document.createElement('div'); bar.className = 'tabs'; bar.setAttribute('role', 'tablist');
    var panels = {};
    defs.forEach(function (d, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tab'; b.id = 'tab-' + d.id; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'pn-' + d.id);
      b.innerHTML = UI.ic(d.icon) + '<span>' + esc(d.label) + '</span>'; b.dataset.id = d.id; bar.appendChild(b);
      var p = document.getElementById('pn-' + d.id); panels[d.id] = p; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id);
    });
    host.appendChild(bar);
    function show(id, focus) {
      defs.forEach(function (d) {
        var on = d.id === id; var b = document.getElementById('tab-' + d.id);
        b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; panels[d.id].hidden = !on;
      });
      if (focus) document.getElementById('tab-' + id).focus();
      if (onShow) onShow(id);
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) show(b.dataset.id); });
    bar.addEventListener('keydown', function (e) {
      var ids = defs.map(function (d) { return d.id; }), cur = ids.indexOf(document.querySelector('.tab[aria-selected=true]').dataset.id);
      if (e.key === 'ArrowRight') { show(ids[(cur + 1) % ids.length], true); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { show(ids[(cur - 1 + ids.length) % ids.length], true); e.preventDefault(); }
    });
    var h = (location.hash || '').slice(1);
    show(ids(defs).indexOf(h) >= 0 ? h : defs[0].id);
    function ids(d) { return d.map(function (x) { return x.id; }); }
    return { show: show };
  };
  /* pills: items [{id,label,icon}] -> calls cb(id); returns element */
  UI.pills = function (items, cur, cb, label) {
    var d = document.createElement('div'); d.className = 'pills'; d.setAttribute('role', 'group'); if (label) d.setAttribute('aria-label', label);
    items.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'pill-b'; b.dataset.id = it.id;
      b.setAttribute('aria-pressed', it.id === cur ? 'true' : 'false'); b.innerHTML = (it.icon ? UI.ic(it.icon) : '') + esc(it.label); d.appendChild(b);
    });
    d.addEventListener('click', function (e) {
      var b = e.target.closest('.pill-b'); if (!b) return;
      [].forEach.call(d.children, function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); }); cb(b.dataset.id);
    });
    return d;
  };
  var lastFocus = null;
  UI.open = function (title, html, onMount, opts) {
    opts = opts || {};
    var sw = opts.sw && opts.sw.items && opts.sw.items.length > 1 ? opts.sw : null;
    UI.close();
    lastFocus = document.activeElement;
    var m = document.createElement('div'); m.className = 'mask'; m.id = 'dlg-mask';
    m.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" tabindex="-1"><div class="dlg-h"><h3 id="dlg-t">' + (sw ? '<button type="button" class="osw-b" id="osw-b" aria-haspopup="listbox" aria-expanded="false" aria-controls="osw-m" aria-label="' + esc(sw.label || 'Switch owner') + '"><span class="osw-t">' + title + '</span><span class="osw-c" aria-hidden="true">\u25be</span></button>' : title) + '</h3><button type="button" class="x" aria-label="Close">' + UI.ic('x') + '</button></div><div id="dlg-b">' + html + '</div></div>';
    document.body.appendChild(m);
    document.body.style.overflow = 'hidden';
    var dlg = m.querySelector('.dlg'); dlg.focus();
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.x')) UI.close(); });
    m.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { UI.close(); return; }
      if (e.key === 'Tab') {
        var f = [].slice.call(dlg.querySelectorAll('button,select,input,a[href],[tabindex="0"]')).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return; var a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); }
      }
    });
    if (sw) UI.switcher(m, sw);
    if (onMount) onMount(m.querySelector('#dlg-b'));
    if (sw && UI._refocusSwitch) { UI._refocusSwitch = false; var sb = m.querySelector('#osw-b'); if (sb) sb.focus(); }
    return m;
  };
  /* ---------- owner switcher in the modal header (upper-left name) ---------- */
  UI.switcher = function (m, sw) {
    var btn = m.querySelector('#osw-b'), dlg = m.querySelector('.dlg'), menu = null;
    function isOpen() { return !!menu; }
    function place() {
      if (!menu) return;
      var r = btn.getBoundingClientRect(), d = dlg.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var left = Math.max(8, Math.min(r.left, vw - 8 - Math.min(300, vw - 16)));
      menu.style.left = left + 'px';
      menu.style.minWidth = Math.min(Math.max(r.width, 220), vw - 16) + 'px';
      menu.style.maxWidth = (vw - 16) + 'px';
      var below = Math.min(vh, d.bottom) - r.bottom - 12, above = r.top - Math.max(0, d.top) - 12;
      if (below >= 180 || below >= above) { menu.style.top = (r.bottom + 4) + 'px'; menu.style.bottom = 'auto'; menu.style.maxHeight = Math.max(120, below) + 'px'; }
      else { menu.style.bottom = (vh - r.top + 4) + 'px'; menu.style.top = 'auto'; menu.style.maxHeight = Math.max(120, above) + 'px'; }
    }
    function closeMenu(refocus) {
      if (!menu) return; menu.remove(); menu = null; btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus();
    }
    function opts() { return [].slice.call(menu.querySelectorAll('[role=option]')); }
    function openMenu() {
      menu = document.createElement('div'); menu.className = 'osw-m'; menu.id = 'osw-m'; menu.setAttribute('role', 'listbox'); menu.setAttribute('aria-label', sw.label || 'Switch owner');
      menu.innerHTML = sw.items.map(function (it) {
        var on = it.id === sw.cur;
        return '<button type="button" class="osw-o' + (on ? ' cur' : '') + '" role="option" tabindex="-1" data-id="' + esc(it.id) + '" aria-selected="' + (on ? 'true' : 'false') + '">' + it.html + (it.sub ? '<small class="osw-s">' + esc(it.sub) + '</small>' : '') + '<span class="osw-k" aria-hidden="true">' + (on ? '\u2713' : '') + '</span></button>';
      }).join('');
      m.appendChild(menu); btn.setAttribute('aria-expanded', 'true'); place();
      var c = menu.querySelector('.cur'); if (c) c.scrollIntoView({ block: 'nearest' });
      (c || opts()[0]).focus();
    }
    function pick(id) {
      closeMenu(false);
      if (id === sw.cur) { btn.focus(); return; }
      UI._refocusSwitch = true;
      sw.pick(id);
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); isOpen() ? closeMenu(true) : openMenu(); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!isOpen()) openMenu(); }
    });
    m.addEventListener('click', function (e) {
      if (!isOpen()) return;
      var o = e.target.closest('.osw-o');
      if (o) { e.stopPropagation(); pick(o.dataset.id); return; }
      if (!e.target.closest('.osw-m') && !e.target.closest('.osw-b')) { closeMenu(false); if (e.target === m || e.target.closest('.x')) e.stopPropagation(); }
    }, true);
    m.addEventListener('keydown', function (e) {
      if (!isOpen()) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); return; }
      if (e.key === 'Tab') { closeMenu(false); return; }
      var os = opts(), i = os.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); os[Math.min(os.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); os[Math.max(0, i - 1)].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); os[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); os[os.length - 1].focus(); }
      else if ((e.key === 'Enter' || e.key === ' ') && i >= 0) { e.preventDefault(); pick(os[i].dataset.id); }
    }, true);
    /* Escape closes the open menu first, wherever focus is (the dialog's own Escape then closes the modal) */
    var docEsc = function (e) {
      if (e.key !== 'Escape' || !isOpen() || !document.body.contains(m)) return;
      e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      closeMenu(true);
    };
    document.addEventListener('keydown', docEsc, true);
    /* a footnote link inside the header button must not navigate away; the button toggles the menu */
    btn.addEventListener('click', function (e) { if (e.target.closest('a')) e.preventDefault(); }, true);
    dlg.addEventListener('scroll', function () { if (isOpen()) place(); });
    window.addEventListener('resize', function () { if (isOpen() && document.body.contains(m)) place(); });
  };
  UI.close = function () {
    var m = document.getElementById('dlg-mask'); if (m) m.remove(); document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} } lastFocus = null;
  };
  UI.table = function (head, rowsHtml, opts) {
    opts = opts || {};
    return '<div class="tw"><table class="t"' + (opts.label ? ' aria-label="' + esc(opts.label) + '"' : '') + '><thead><tr>' + head.map(function (h) { return '<th' + (h.n ? ' class="n"' : '') + (h.t ? ' title="' + esc(h.t) + '"' : '') + '>' + esc(h.l) + '</th>'; }).join('') + '</tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
  };
  UI.note = function (t) { return '<p class="note">' + UI.ic('info') + '<span>' + esc(t) + '</span></p>'; };
  UI.fetchJSON = function (url) { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); }); };
  window.UI = UI;

  /* ---------- sortable column headers (every data table built by UI.table) ---------- */
  (function () {
    var DASH = /^(|\u2014|-|\u2013|never|n\/a|tbd)$/i;
    var NUM = /^[+\-\u2212]?\$?\d[\d,]*(\.\d+)?\s*%?$/;
    var REC = /^(\d+)\s*[-\u2013]\s*(\d+)(\s*[-\u2013]\s*(\d+))?$/;
    var YRS = /^(\d{4})\s*[-\u2013]\s*(\d{2,4}|now)$/i;
    var FRAC = /^(\d+)\s*\/\s*(\d+)$/;
    var LEAD = /^[+\-\u2212]?\$?\d[\d,]*(\.\d+)?/;
    function num(s) { return parseFloat(String(s).replace(/[\u2212]/g, '-').replace(/[$,%\s]/g, '')); }
    function cellText(td) {
      if (!td) return '';
      var c = td.cloneNode(true);
      [].forEach.call(c.querySelectorAll('.tlogo, sup, .zfn-ref'), function (n) { n.parentNode.removeChild(n); });
      var t = c.textContent.replace(/\s+/g, ' ').trim();
      if (!t) { var bar = td.querySelector('.bar i, .bar > *'); if (bar) { var w = (bar.getAttribute('style') || '').match(/width:\s*([\d.]+)/); if (w) return w[1]; } }
      return t;
    }
    /* -> {empty:true} | {k:[numbers...]} | {s:text} */
    function parse(t) {
      if (DASH.test(t)) return { empty: true };
      var m;
      if (NUM.test(t)) return { k: [num(t)] };
      if ((m = REC.exec(t))) { var w = +m[1], l = +m[2], ti = m[4] ? +m[4] : 0, g = w + l + ti; return { k: [w + ti / 2, g ? (w + ti / 2) / g : 0, -l] }; }
      if ((m = YRS.exec(t))) { var e = /^now$/i.test(m[2]) ? 9999 : +m[2]; if (e < 100) e += Math.floor(+m[1] / 100) * 100; return { k: [+m[1], e] }; }
      if ((m = FRAC.exec(t))) return { k: [+m[2] ? +m[1] / +m[2] : 0, +m[1]] };
      if (/^wk\s/i.test(t)) { var all = t.match(/[+\-\u2212]?\d+(\.\d+)?/g) || []; if (all.length > 1) return { k: [Math.abs(num(all[all.length - 1]))] }; }
      if ((m = LEAD.exec(t))) return { k: [num(m[0])] };
      return { s: t.toLowerCase() };
    }
    function rowsOf(tb) { return [].slice.call(tb.rows); }
    function prepare(table) {
      if (table.__sortReady) return; table.__sortReady = true;
      var ths = table.tHead ? [].slice.call(table.tHead.rows[0].cells) : [];
      ths.forEach(function (th, i) {
        var label = th.textContent.trim();
        var probe = rowsOf(table.tBodies[0] || table).map(function (r) { return cellText(r.cells[i]); });
        var barCol = !label && probe.some(function (x) { return x !== ''; });
        if (!label && !barCol) return;
        if (table.tBodies[0] && table.tBodies[0].rows.length < 2) return;
        th.classList.add('srt'); th.tabIndex = 0; th.setAttribute('role', 'button'); th.setAttribute('aria-sort', 'none');
        th.dataset.col = i;
        var nm = label || 'rating bar';
        th.setAttribute('aria-label', nm + ', sort'); th.title = (th.title ? th.title + ' \u00b7 ' : '') + 'Click to sort by ' + nm;
        var a = document.createElement('span'); a.className = 'srt-a'; a.setAttribute('aria-hidden', 'true'); th.appendChild(a);
      });
    }
    function sortTable(table, th) {
      var tb = table.tBodies[0]; if (!tb) return;
      var col = +th.dataset.col, rows = rowsOf(tb);
      rows.forEach(function (r, i) { if (r.dataset.oi == null) r.dataset.oi = i; });
      var vals = rows.map(function (r) { return parse(cellText(r.cells[col])); });
      var filled = vals.filter(function (v) { return !v.empty; });
      var numeric = filled.length > 0 && filled.filter(function (v) { return v.k; }).length >= filled.length / 2;
      var cur = th.getAttribute('aria-sort');
      var dir = cur === 'none' || !cur ? (numeric ? 'descending' : 'ascending') : (cur === 'descending' ? 'ascending' : 'descending');
      var sign = dir === 'ascending' ? 1 : -1;
      var idx = rows.map(function (r, i) { return i; });
      idx.sort(function (a, b) {
        var x = vals[a], y = vals[b];
        if (x.empty || y.empty) { if (x.empty && y.empty) return rows[a].dataset.oi - rows[b].dataset.oi; return x.empty ? 1 : -1; }
        var c = 0;
        if (x.k && y.k) { for (var j = 0; j < Math.max(x.k.length, y.k.length) && !c; j++) c = (x.k[j] || 0) - (y.k[j] || 0); }
        else { var sx = x.s != null ? x.s : String(x.k[0]), sy = y.s != null ? y.s : String(y.k[0]); c = sx.localeCompare(sy, 'en', { sensitivity: 'base', numeric: true }); }
        return c * sign || rows[a].dataset.oi - rows[b].dataset.oi;
      });
      idx.forEach(function (i) { tb.appendChild(rows[i]); });
      [].forEach.call(table.tHead.rows[0].cells, function (h) { if (h.classList.contains('srt')) { h.setAttribute('aria-sort', 'none'); h.querySelector('.srt-a').textContent = ''; } });
      th.setAttribute('aria-sort', dir); th.querySelector('.srt-a').textContent = dir === 'ascending' ? '\u25b2' : '\u25bc';
    }
    function target(e) { var th = e.target.closest && e.target.closest('table.t th.srt'); return th; }
    document.addEventListener('click', function (e) { var th = target(e); if (!th) return; e.preventDefault(); sortTable(th.closest('table'), th); });
    document.addEventListener('keydown', function (e) { if (e.key !== 'Enter' && e.key !== ' ') return; var th = target(e); if (!th) return; e.preventDefault(); sortTable(th.closest('table'), th); });
    function scan(root) { (root.querySelectorAll ? root.querySelectorAll('table.t') : []).forEach(prepare); }
    function start() { scan(document); new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { if (n.matches && n.matches('table.t')) prepare(n); scan(n); } }); }); }).observe(document.body, { childList: true, subtree: true }); }
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
  })();
})();
