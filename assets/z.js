/* Shared: SVG icon sprite, the quiet dropdown menu, owner-name safety and the shared ownership-change footer. */
(function () {
  'use strict';
  var cs = document.currentScript;
  var BASE = (cs && cs.src ? cs.src : location.href).replace(/assets\/z\.js(\?.*)?$/, '');
  var ICONS = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    odds: '<path d="M4 20V11M10 20V5M16 20v-6M2.5 20h19"/>',
    sliders: '<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/>',
    book: '<path d="M5 4.5h11a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
    target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5v1A4 4 0 0 0 8 11M16 6h3.5v1A4 4 0 0 1 16 11M12 13v4M8 20h8M9.5 17h5"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9 6.8 19.7l1-5.9L3.5 9.7l5.9-.8z"/>',
    up: '<path d="M4 17l6-6 4 4 6-7M15 8h5v5"/>',
    down: '<path d="M4 7l6 6 4-4 6 7M15 16h5v-5"/>',
    users: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.5 14.2c2.8 0 4.5 2.2 4.5 5.8"/>',
    swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.7 9.2c-.4-1-1.4-1.6-2.7-1.6-1.5 0-2.6.8-2.6 2 0 2.9 5.3 1.4 5.3 4.1 0 1.2-1.1 2.1-2.7 2.1-1.4 0-2.4-.6-2.8-1.7M12 6v1.6M12 16.9v1.6"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    reset: '<path d="M4 4.5V9h4.5"/><path d="M4.6 9A8 8 0 1 1 4 13"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.8h.01"/>',
    flame: '<path d="M12 3c1 3.5 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 1.5.8 2.2 1.5 2.2C10 8.5 11 5.5 12 3z"/>',
    flag: '<path d="M5 21V4M5 5h11l-2 3.5 2 3.5H5"/>',
    scale: '<path d="M12 4v16M6 20h12M5 8h14"/><path d="M5 8l-2.5 6a3 3 0 0 0 5 0zM19 8l-2.5 6a3 3 0 0 0 5 0z"/>',
    hourglass: '<path d="M7 3.5h10M7 20.5h10M8 3.5v3.2c0 1.5 1 2.5 4 5.3 3-2.8 4-3.8 4-5.3V3.5M8 20.5v-3.2c0-1.5 1-2.5 4-5.3 3 2.8 4 3.8 4 5.3v3.2"/>',
    qb: '<path d="M3.5 12h13M12.5 7.5l5 4.5-5 4.5"/><circle cx="20" cy="12" r="1"/>',
    rb: '<path d="M4 18l4.5-9 3.5 4 3-6.5L20 7.5"/><circle cx="4" cy="18" r="1.2"/>',
    wr: '<path d="M5 19l9-9M14 10v5M14 10H9"/><path d="M5 19c2-6 6-10 14-12"/>',
    te: '<rect x="5" y="4.5" width="14" height="15" rx="3"/><path d="M9 9h6M9 13h6"/>',
    k: '<path d="M7 3.5v7.5a5 5 0 0 0 10 0V3.5M12 16v4.5M9 20.5h6"/>',
    dst: '<path d="M12 3l7.5 2.8v5.7c0 4.6-3.2 7.9-7.5 9.5-4.3-1.6-7.5-4.9-7.5-9.5V5.8z"/>',
    chev: '<path d="M6 9l6 6 6-6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bolt: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    pennant: '<path d="M6 3v18"/><path d="M6 4.5h13l-3 4 3 4H6z"/>',
    whistle: '<path d="M3.5 9.5h9l7-2v4.2a5 5 0 1 1-8.6 3.3H6.5a3 3 0 0 1-3-3z"/><circle cx="14" cy="14.6" r="1.6"/><path d="M8 5.5V8"/>',
    gavel: '<path d="M13.5 3.5l7 7-2.5 2.5-7-7z"/><path d="M12 8l-8.5 8.5a1.8 1.8 0 0 0 2.5 2.5L14.5 10.5"/><path d="M3 21h8"/>',
    board: '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M7 9.5h4M13 9.5h4M7 13.5h4M13 13.5h4M9 18v2.5M15 18v2.5"/>',
    helmet: '<path d="M4 13.5a8 8 0 0 1 16-.5v3.5h-6l-1.5 3H6.5A2.5 2.5 0 0 1 4 17z"/><path d="M14 16.5h6M8 12.5h.01"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    dollar: '<circle cx="12" cy="12" r="9"/><path d="M14.7 9.2c-.4-1-1.4-1.6-2.7-1.6-1.5 0-2.6.8-2.6 2 0 2.9 5.3 1.4 5.3 4.1 0 1.2-1.1 2.1-2.7 2.1-1.4 0-2.4-.6-2.8-1.7M12 6v1.6M12 16.9v1.6"/>',
    boom: '<path d="M12 3l2 5 5-2-2 5 5 2-5 2 2 5-5-2-2 5-2-5-5 2 2-5-5-2 5-2-2-5 5 2z"/>',
    rise: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>',
    draft: '<path d="M6 3.5h9l3 3V20.5H6z"/><path d="M9 11h6M9 15h6M9 7.5h3"/>',
    shuffle: '<path d="M3 7h3.5c5 0 5 10 10 10H21M3 17h3.5c1.6 0 2.7-.8 3.6-1.9M21 7h-4.5c-1.6 0-2.7.8-3.6 1.9M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"/>',
    prev: '<path d="M15 5l-7 7 7 7"/>',
    next: '<path d="M9 5l7 7-7 7"/>',
    chevup: '<path d="M6 14.5l6-6 6 6"/>',
    chevdn: '<path d="M6 9.5l6 6 6-6"/>'
  };
  function sprite() {
    if (document.getElementById('z-sprite')) return;
    var s = '<svg id="z-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">';
    for (var k in ICONS) s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + '</symbol>';
    document.body.insertAdjacentHTML('afterbegin', s + '</svg>');
  }
  function icon(n, cls) { return '<svg class="zi' + (cls ? ' ' + cls : '') + '" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; }

  var PAGES = [
    { href: '', icon: 'trophy', t: '2026 Playoffs', s: 'Power rankings, odds, poll & trivia' },
    { href: 'what-if/', icon: 'sliders', t: 'Scoring What-Ifs', s: 'Tweak the rules, rescore the NFL' },
    { href: 'almanac/', icon: 'book', t: '20-Year League Almanac', s: '2007\u20132026 records and timeline' },
    { href: 'scouting/', icon: 'target', t: 'Draft & FAB Scouting', s: 'How each owner drafts and bids' },
    { sec: 'Archive' },
    { href: 'archive/odds.html', icon: 'odds', t: 'Playoff Odds Race', s: 'Final board + last-spot poll (Week 14)' }
  ];
  function norm(p) { return p.replace(/index\.html$/, '').replace(/\/+$/, '') + '/'; }
  function buildMenu() {
    var host = document.querySelector('.wrap') || document.body;
    if (host.querySelector('.zm-row')) return;
    var here = norm(location.pathname), h = '';
    PAGES.forEach(function (p) {
      if (p.sec) { h += '<div class="zm-sec" role="presentation">' + p.sec + '</div>'; return; }
      var url = new URL(BASE + p.href, location.href), cur = norm(url.pathname) === here;
      h += '<a class="zm-item" role="menuitem" href="' + BASE + p.href + '"' + (cur ? ' aria-current="page"' : '') + '>' + icon(p.icon) + '<span>' + p.t + '<small>' + p.s + '</small></span></a>';
    });
    var row = document.createElement('div');
    row.className = 'zm-row';
    row.innerHTML = '<nav class="zm" aria-label="Sections"><button type="button" class="zm-btn" id="zm-btn" aria-label="Menu" aria-haspopup="true" aria-expanded="false" aria-controls="zm-panel">' + icon('menu') + '</button><div class="zm-panel" id="zm-panel" role="menu" hidden>' + h + '</div></nav>';
    host.insertBefore(row, host.firstChild);
    var btn = row.querySelector('#zm-btn'), pan = row.querySelector('#zm-panel');
    function close(focus) { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); }
    function open() { pan.hidden = false; btn.setAttribute('aria-expanded', 'true'); var f = pan.querySelector('[aria-current]') || pan.querySelector('a'); if (f) f.focus(); }
    btn.addEventListener('click', function (e) { e.stopPropagation(); pan.hidden ? open() : close(false); });
    document.addEventListener('click', function (e) { if (!pan.hidden && !row.contains(e.target)) close(false); });
    document.addEventListener('keydown', function (e) {
      if (pan.hidden) return;
      if (e.key === 'Escape') { close(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var items = [].slice.call(pan.querySelectorAll('a')), i = items.indexOf(document.activeElement);
        i = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        items[i].focus(); e.preventDefault();
      }
    });
  }

  /* Owner names on the public site: "Coleman Coolers" in full, everyone else by initials only. */
  function ownerLabel(label) {
    label = String(label == null ? '' : label).trim();
    if (!label) return '?';
    if (label === 'Coleman Coolers') return label;
    if (/^([A-Z]\.\s?){1,3}$/.test(label)) return label.replace(/\s+$/, '');
    if (/^[A-Z]{1,3}$/.test(label)) return label.split('').join('. ') + '.';
    return label.split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0).toUpperCase() + '.'; }).join(' ');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Shared ownership-change footnote footer: identical markup on Almanac and Scouting. */
  var Foot = {
    notes: [],
    ref: function (id) { var n = Foot.index(id); return n ? '<sup class="zfn-ref"><a href="#fn-' + esc(id) + '" aria-label="Footnote ' + n + '">' + n + '</a></sup>' : ''; },
    index: function (id) { for (var i = 0; i < Foot.notes.length; i++) if (String(Foot.notes[i].id) === String(id)) return i + 1; return 0; },
    render: function (el, notes) {
      Foot.notes = (notes || []).slice();
      var h = '<footer class="zfn" aria-labelledby="zfn-h"><h2 id="zfn-h">' + icon('flag') + ' Ownership changes</h2>' +
        '<p class="zfn-sub">Franchises that changed hands over the years. Superscript numbers in the charts point here.</p>';
      if (!Foot.notes.length) h += '<div class="zfn-empty">No ownership changes recorded yet. They will list here once the 2007\u20132026 league archive is loaded.</div>';
      else {
        h += '<ol>';
        Foot.notes.forEach(function (n, i) {
          h += '<li id="fn-' + esc(n.id) + '"><span class="zfn-n">' + (i + 1) + '</span><span>' + (n.season ? '<span class="zfn-yr">' + esc(n.season) + '</span>' : '') + esc(n.text) + '</span></li>';
        });
        h += '</ol>';
      }
      el.innerHTML = h + '</footer>';
    },
    load: function (el, pageNotes) {
      return fetch(BASE + 'data/ownership.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }).then(function (j) {
        var a = (j && j.footnotes) || [], b = pageNotes || [], seen = {}, all = [];
        a.concat(b).forEach(function (n) { if (n && n.id != null && !seen[n.id]) { seen[n.id] = 1; all.push(n); } });
        Foot.render(el, all); return all;
      });
    }
  };

  window.Z = { BASE: BASE, icon: icon, esc: esc, ownerLabel: ownerLabel, Foot: Foot, sprite: sprite };
  function init() { sprite(); buildMenu(); document.dispatchEvent(new Event('z-ready')); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
