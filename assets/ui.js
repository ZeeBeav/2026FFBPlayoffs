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
  UI.open = function (title, html, onMount) {
    UI.close();
    lastFocus = document.activeElement;
    var m = document.createElement('div'); m.className = 'mask'; m.id = 'dlg-mask';
    m.innerHTML = '<div class="dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" tabindex="-1"><div class="dlg-h"><h3 id="dlg-t">' + title + '</h3><button type="button" class="x" aria-label="Close">' + UI.ic('x') + '</button></div><div id="dlg-b">' + html + '</div></div>';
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
    if (onMount) onMount(m.querySelector('#dlg-b'));
    return m;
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
})();
