(function () {
  'use strict';
  var E = window.WhatIfEngine, Z = window.Z;
  var $ = function (id) { return document.getElementById(id); };
  function ic(n) { return '<svg class="zi" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function esc(s) { return Z.esc(s); }
  /* Name rule: a player with the surname Coleman shows as "<first initial>. C." (e.g. J. C.). */
  function pname(n) {
    var s = String(n == null ? '' : n).trim(), w = s.split(/\s+/).filter(function (x) { return !/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(x); });
    if (w.length > 1 && /^coleman\.?$/i.test(w[w.length - 1])) { var f = w[0].replace(/[^A-Za-z]/g, ''); if (f) return f.charAt(0).toUpperCase() + '. C.'; }
    return s;
  }
  var POSICON = { QB: 'qb', RB: 'rb', WR: 'wr', TE: 'te', K: 'k', DEF: 'dst' };
  var POSNAME = { QB: 'QB', RB: 'RB', WR: 'WR', TE: 'TE', K: 'K', DEF: 'DST' };
  var SKILL = ['QB', 'RB', 'WR', 'TE'];
  var STARTERS = { QB: 12, RB: 24, WR: 36, TE: 12 };   /* 12-team league: 1 QB, 2 RB, 3 WR/TE, 1 flex */

  var DATA = null, META = null, PLAYERS = [];
  var cfg = E.league(), presetId = 'league';
  var SCOPES = [
    { id: 's26a', y: 'y26', from: 1, to: 13, label: '2026 \u00b7 Wks 1\u201313 (completed)' },
    { id: 's26b', y: 'y26', from: 1, to: 14, label: '2026 \u00b7 Wks 1\u201314 (Wk 14 in progress)' },
    { id: 's25a', y: 'y25', from: 1, to: 17, label: '2025 \u00b7 Weeks 1\u201317' },
    { id: 'wk', label: 'Single week\u2026' }
  ];
  var scopeId = 's26a', posFilter = 'ALL', query = '', shown = 25, metric = 'tot';
  window.WhatIfPerf = { last: 0, samples: [] };

  /* ---------- controls ---------- */
  var MAIN = [
    { p: 'passYd', t: 'yd', n: 'Passing yards', i: 'qb', min: 0, max: 0.1, step: 0.005, u: 'pts / yd' },
    { p: 'passTd', t: 'num', n: 'Passing TD', i: 'qb', min: 0, max: 8, step: 0.5 },
    { p: 'int', t: 'num', n: 'Interception', i: 'qb', min: -6, max: 0, step: 0.5 },
    { p: 'rushYd', t: 'yd', n: 'Rushing yards', i: 'rb', min: 0, max: 0.3, step: 0.01, u: 'pts / yd' },
    { p: 'rushTd', t: 'num', n: 'Rushing TD', i: 'rb', min: 0, max: 10, step: 0.5 },
    { p: 'rec', t: 'num', n: 'Reception (PPR)', i: 'wr', min: 0, max: 3, step: 0.25 },
    { p: 'teRec', t: 'num', n: 'TE reception bonus', i: 'te', min: 0, max: 2, step: 0.25 },
    { p: 'recYd', t: 'yd', n: 'Receiving yards', i: 'wr', min: 0, max: 0.3, step: 0.01, u: 'pts / yd' },
    { p: 'recTd', t: 'num', n: 'Receiving TD', i: 'wr', min: 0, max: 10, step: 0.5 },
    { p: 'fl', t: 'num', n: 'Fumble lost', i: 'bolt', min: -6, max: 0, step: 0.5 },
    { p: 'twoPt', t: 'num', n: '2-point conversion', i: 'check', min: 0, max: 4, step: 1 },
    { p: 'volTiers', t: 'tg', n: 'Volume bonuses', i: 'list', sub: 'Completions and carries' },
    { p: 'effTiers', t: 'tg', n: 'Efficiency bonuses', i: 'bolt', sub: 'Cmp %, yds per catch, yds per carry' }
  ];
  var KD = [
    { p: 'k.fg', t: 'num', n: 'Field goal', i: 'k', min: 0, max: 6, step: 0.5 },
    { p: 'k.bonus', t: 'num', n: 'FG distance bonus \u00d7', i: 'k', min: 0, max: 2, step: 0.25, fmt: 'x' },
    { p: 'k.mfg', t: 'num', n: 'Missed FG', i: 'k', min: -5, max: 0, step: 0.5 },
    { p: 'k.xp', t: 'num', n: 'Extra point', i: 'k', min: 0, max: 3, step: 0.5 },
    { p: 'k.mxp', t: 'num', n: 'Missed extra point', i: 'k', min: -3, max: 0, step: 0.5 },
    { p: 'd.sack', t: 'num', n: 'Sack', i: 'dst', min: 0, max: 4, step: 0.5 },
    { p: 'd.int', t: 'num', n: 'Interception (DST)', i: 'dst', min: 0, max: 6, step: 0.5 },
    { p: 'd.ff', t: 'num', n: 'Forced fumble', i: 'dst', min: 0, max: 4, step: 0.5 },
    { p: 'd.td', t: 'num', n: 'Defensive TD', i: 'dst', min: 0, max: 10, step: 0.5 },
    { p: 'd.safe', t: 'num', n: 'Safety', i: 'dst', min: 0, max: 8, step: 0.5 },
    { p: 'd.tiers', t: 'tg', n: 'Points / yards allowed tiers', i: 'dst', sub: 'League scale, 0\u201313 and 0\u201330 pts' }
  ];
  var QUICK = [
    { host: 'qt-ppr', p: 'rec', opts: [[0, '0'], [0.5, '0.5'], [1, '1'], [2, '2']] },
    { host: 'qt-ptd', p: 'passTd', opts: [[4, '4'], [6, '6']] },
    { host: 'qt-te', p: 'teRec', opts: [[0, '0'], [0.5, '+0.5'], [1, '+1']] }
  ];
  function get(o, path) { var a = path.split('.'); for (var i = 0; i < a.length; i++) o = o[a[i]]; return o; }
  function set(o, path, v) { var a = path.split('.'); for (var i = 0; i < a.length - 1; i++) o = o[a[i]]; o[a[a.length - 1]] = v; }
  var LG = E.league();
  function isChanged(c) {
    var a = get(cfg, c.p), b = get(LG, c.p);
    if (c.t === 'yd') return a.tier !== b.tier || (!a.tier && Math.abs(a.rate - b.rate) > 1e-9);
    if (c.t === 'tg') return a !== b;
    return Math.abs(a - b) > 1e-9;
  }
  function changedCount() { var n = 0; MAIN.concat(KD).forEach(function (c) { if (isChanged(c)) n++; }); return n; }
  function dec(c) { return c.step < 0.01 ? 3 : c.step < 0.1 ? 2 : c.step < 1 ? 2 : 0; }
  function fnum(v, c) { var s = (+v).toFixed(dec(c)); return s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''); }
  function lgText(c) {
    var b = get(LG, c.p);
    if (c.t === 'yd') return b.tier ? 'league: tiers' : 'league: ' + fnum(b.rate, c);
    if (c.t === 'tg') return 'league: ' + (b ? 'on' : 'off');
    return 'league: ' + fnum(b, c) + (c.fmt === 'x' ? '\u00d7' : '');
  }
  function buildCtl(list, host) {
    var h = '';
    list.forEach(function (c) {
      var id = 'c-' + c.p.replace('.', '-');
      h += '<div class="ctl" id="' + id + '-w"><div class="ctl-h">' + ic(c.i) + '<span class="nm">' + esc(c.n) + '</span><span class="lg">' + esc(lgText(c)) + '</span></div>';
      if (c.t === 'tg') h += '<div class="tg"><span class="mute small">' + esc(c.sub || '') + '</span><button type="button" class="sw" id="' + id + '" aria-pressed="false" aria-label="' + esc(c.n) + '"></button></div>';
      else {
        if (c.t === 'yd') h += '<div class="tier-t" role="group" aria-label="' + esc(c.n) + ' mode"><button type="button" data-m="tier" aria-pressed="true">League tiers</button><button type="button" data-m="lin" aria-pressed="false">Per yard</button></div>';
        h += '<div class="ctl-b"><input type="range" id="' + id + '-r" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" aria-label="' + esc(c.n) + ' slider"><input class="num" type="number" id="' + id + '-n" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" inputmode="decimal" aria-label="' + esc(c.n) + ' value"></div>';
      }
      h += '</div>';
    });
    host.innerHTML = h;
  }
  function syncCtl(list) {
    list.forEach(function (c) {
      var id = 'c-' + c.p.replace('.', '-'), w = $(id + '-w'), v = get(cfg, c.p);
      w.classList.toggle('chg', isChanged(c));
      if (c.t === 'tg') { $(id).setAttribute('aria-pressed', v ? 'true' : 'false'); return; }
      var val = c.t === 'yd' ? v.rate : v;
      var r = $(id + '-r'), n = $(id + '-n');
      if (document.activeElement !== n) n.value = fnum(val, c);
      r.value = val;
      if (c.t === 'yd') {
        w.classList.toggle('off', !!v.tier);
        [].forEach.call(w.querySelectorAll('.tier-t button'), function (b) { b.setAttribute('aria-pressed', ((b.getAttribute('data-m') === 'tier') === !!v.tier) ? 'true' : 'false'); });
      }
    });
  }
  function wireCtl(list) {
    list.forEach(function (c) {
      var id = 'c-' + c.p.replace('.', '-'), w = $(id + '-w');
      function apply(val) {
        val = Math.min(c.max, Math.max(c.min, val)); if (isNaN(val)) return;
        if (c.t === 'yd') { var o = get(cfg, c.p); o.rate = val; }
        else set(cfg, c.p, val);
        presetId = matchPreset(); update();
      }
      if (c.t === 'tg') { $(id).addEventListener('click', function () { set(cfg, c.p, !get(cfg, c.p)); presetId = matchPreset(); update(); }); return; }
      $(id + '-r').addEventListener('input', function (e) { apply(parseFloat(e.target.value)); });
      $(id + '-n').addEventListener('input', function (e) { var v = parseFloat(e.target.value); if (!isNaN(v)) apply(v); });
      $(id + '-n').addEventListener('blur', function () { syncAll(); });
      if (c.t === 'yd') [].forEach.call(w.querySelectorAll('.tier-t button'), function (b) {
        b.addEventListener('click', function () { get(cfg, c.p).tier = b.getAttribute('data-m') === 'tier'; presetId = matchPreset(); update(); });
      });
    });
  }
  function buildQuick() {
    QUICK.forEach(function (q) {
      $(q.host).innerHTML = q.opts.map(function (o) { return '<button type="button" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('');
      [].forEach.call($(q.host).querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () { cfg[q.p] = parseFloat(b.getAttribute('data-v')); presetId = matchPreset(); update(); });
      });
    });
    [].forEach.call($('metric').querySelectorAll('button'), function (b) {
      b.addEventListener('click', function () { metric = b.getAttribute('data-m'); syncMetric(); renderBoard(); });
    });
  }
  function syncMetric() { [].forEach.call($('metric').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-m') === metric ? 'true' : 'false'); }); }
  function syncQuick() {
    QUICK.forEach(function (q) {
      [].forEach.call($(q.host).querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', Math.abs(parseFloat(b.getAttribute('data-v')) - cfg[q.p]) < 1e-9 ? 'true' : 'false'); });
    });
  }
  function same(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  function matchPreset() { for (var i = 0; i < E.PRESETS.length; i++) if (same(E.PRESETS[i].make(), cfg)) return E.PRESETS[i].id; return 'custom'; }
  function syncAll() { syncCtl(MAIN); syncCtl(KD); renderPresets(); syncQuick(); }
  function renderPresets() {
    var host = $('presets');
    if (!host.children.length) {
      host.innerHTML = E.PRESETS.map(function (p) { return '<button type="button" class="chip" data-p="' + p.id + '">' + esc(p.name) + '</button>'; }).join('');
      [].forEach.call(host.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () {
          var p = E.PRESETS.filter(function (x) { return x.id === b.getAttribute('data-p'); })[0];
          cfg = p.make(); presetId = p.id; update();
        });
      });
    }
    [].forEach.call(host.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-p') === presetId ? 'true' : 'false'); });
    var cur = E.PRESETS.filter(function (p) { return p.id === presetId; })[0];
    $('preset-sub').textContent = cur ? cur.sub + '.' : 'Custom rules.';
    var n = changedCount();
    $('changed').textContent = n ? n + (n === 1 ? ' rule differs' : ' rules differ') + ' from the league\u2019s real rules (gold outline).' : 'Matches the league\u2019s real rules.';
  }

  /* ---------- scope ---------- */
  function curScope() {
    var s = SCOPES.filter(function (x) { return x.id === scopeId; })[0];
    if (s.id === 'wk') { var y = $('wk-season').value, w = parseInt($('wk-week').value, 10) || 1; return { y: y, from: w, to: w, label: (y === 'y26' ? '2026' : '2025') + ' \u00b7 Week ' + w }; }
    return s;
  }
  function fillWeeks() {
    var y = $('wk-season').value, n = y === 'y26' ? 14 : 18, cur = $('wk-week').value, h = '';
    for (var w = 1; w <= n; w++) h += '<option value="' + w + '">Week ' + w + (y === 'y26' && w === 14 ? ' (in progress)' : '') + '</option>';
    $('wk-week').innerHTML = h; $('wk-week').value = cur && +cur <= n ? cur : String(y === 'y26' ? 13 : 1);
  }

  /* ---------- compute + render ---------- */
  function rankMap(list, key) {
    var s = list.slice().sort(function (a, b) { return b[key] - a[key] || (a.p.n < b.p.n ? -1 : 1); }), m = {};
    s.forEach(function (r, i) { m[r.p.id] = i + 1; });
    return { sorted: s, rank: m };
  }
  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function sgn(n, d) { var v = Math.round(n * 10) / 10; return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(d == null ? 1 : d); }
  function cls(n) { return Math.round(n * 10) / 10 > 0 ? 'up' : Math.round(n * 10) / 10 < 0 ? 'dn' : 'flat'; }
  function chip(dr) { return dr ? '<span class="mvchip ' + (dr > 0 ? 'up' : 'dn') + '">' + (dr > 0 ? '\u25b2 +' : '\u25bc \u2212') + Math.abs(dr) + '</span>' : '<span class="mvchip flat">\u2013</span>'; }
  function pill(pos) { return '<span class="pill p-' + pos + '">' + ic(POSICON[pos]) + POSNAME[pos] + '</span>'; }
  var R = null;
  function compute() {
    var sc = curScope(), base = E.compute(PLAYERS, sc, E.league()), wi = E.compute(PLAYERS, sc, cfg), bm = {};
    base.forEach(function (r) { bm[r.p.id] = r.pts; });
    var rows = wi.map(function (r) { return { p: r.p, pts: r.pts, bpts: bm[r.p.id] || 0, gp: r.gp }; });
    rows.forEach(function (r) { r.d = r.pts - r.bpts; });
    R = { sc: sc, rows: rows };
  }
  function ctxRanks(list) {
    var a = rankMap(list, 'pts'), b = rankMap(list, 'bpts');
    list.forEach(function (r) { r.rank = a.rank[r.p.id]; r.brank = b.rank[r.p.id]; r.dr = r.brank - r.rank; });
    return { cur: a.sorted, base: b.sorted };
  }
  function bars(sorted, n) {
    var c = { QB: 0, RB: 0, WR: 0, TE: 0 }; sorted.slice(0, n).forEach(function (r) { c[r.p.p]++; }); return c;
  }
  function stk(c, tot) {
    var h = '<div class="stk">'; SKILL.forEach(function (p) { if (c[p]) h += '<i class="s-' + p + '" style="width:' + (c[p] / tot * 100) + '%" title="' + p + ' ' + c[p] + '">' + (c[p] / tot > 0.07 ? c[p] : '') + '</i>'; }); return h + '</div>';
  }
  function avgTop(sorted, pos, n, key) {
    var l = sorted.filter(function (r) { return r.p.p === pos; }).slice(0, n); if (!l.length) return null;
    return l.reduce(function (s, r) { return s + r[key]; }, 0) / l.length;
  }

  /* ---------- Stats & Info factoids (auto-computed from the real data) ---------- */
  function bestWeek() {
    var sc = R.sc, best = null;
    PLAYERS.forEach(function (p) {
      var ys = p[sc.y]; if (!ys) return;
      for (var i = sc.from - 1; i < sc.to; i++) {
        var v = E.scoreWeek(ys, i, p.p, cfg);
        if (v !== null && (!best || v > best.v)) best = { v: v, p: p, wk: i + 1 };
      }
    });
    return best;
  }
  function fact(icon, label, big, text) {
    return '<div class="fact"><div class="fact-l">' + ic(icon) + esc(label) + '</div><div class="fact-b">' + big + '</div><div class="fact-t">' + text + '</div></div>';
  }
  function renderFacts(skill, rk) {
    var changed = changedCount() > 0, h = '';
    var lim = R.sc.from === R.sc.to ? 60 : 100;
    var pool = skill.filter(function (r) { return Math.min(r.rank, r.brank) <= lim; });
    var up = null, dn = null;
    pool.forEach(function (r) { if (r.dr > 0 && (!up || r.dr > up.dr)) up = r; if (r.dr < 0 && (!dn || r.dr < dn.dr)) dn = r; });
    if (changed && (up || dn)) {
      h += fact('up', 'Biggest rank jump', up ? '<span class="up">\u25b2 +' + up.dr + '</span> ' + esc(pname(up.p.n)) : '\u2013', up ? pill(up.p.p) + ' #' + up.brank + ' \u2192 #' + up.rank + ' \u00b7 ' + sgn(up.d) + ' pts' : '');
      h += fact('down', 'Biggest rank drop', dn ? '<span class="dn">\u25bc \u2212' + Math.abs(dn.dr) + '</span> ' + esc(pname(dn.p.n)) : '\u2013', dn ? pill(dn.p.p) + ' #' + dn.brank + ' \u2192 #' + dn.rank + ' \u00b7 ' + sgn(dn.d) + ' pts' : '');
    } else {
      var top = rk.cur[0], second = rk.cur[1];
      if (top && second) h += fact('trophy', 'Top scorer', esc(pname(top.p.n)), pill(top.p.p) + ' ' + fmt(top.pts) + ' pts, <b>' + fmt(top.pts - second.pts) + '</b> ahead of ' + esc(pname(second.p.n)));
      var q = rk.cur.filter(function (r) { return r.p.p === 'QB'; }).sort(function (a, b) { return a.rank - b.rank; });
      var q25 = rk.cur.slice(0, 25).filter(function (r) { return r.p.p === 'QB'; }).length;
      h += fact('qb', 'QB watch', q25 + ' <small>of top 25</small>', 'Quarterbacks in the overall top 25 under these rules.');
    }
    var b50 = bars(rk.base, 50), w50 = bars(rk.cur, 50);
    var tilt = changed ? 'RB ' + b50.RB + '\u2192' + w50.RB + ' \u00b7 WR ' + b50.WR + '\u2192' + w50.WR : 'RB ' + w50.RB + ' \u00b7 WR ' + w50.WR;
    h += fact('scale', 'Position tilt, top 50', tilt, 'QB ' + w50.QB + ' \u00b7 TE ' + w50.TE + (changed ? ' (league rules \u2192 what-if)' : ' under the league rules'));
    var bw = bestWeek();
    if (bw) h += fact('bolt', 'Biggest single week', fmt(bw.v) + ' <small>pts</small>', esc(pname(bw.p.n)) + ' ' + pill(bw.p.p) + ' ' + esc(bw.p.t) + ', ' + (R.sc.y === 'y26' ? '2026' : '2025') + ' Week ' + bw.wk);
    $('facts').innerHTML = '<div class="facts-h"><span class="tag live">' + ic('board') + ' Stats &amp; Info</span><span class="mute small">Updates with every rule or scope change</span></div><div class="facts-g">' + h + '</div>';
    $('facts-sec').hidden = false;
  }

  function renderBalance(skill, rk) {
    var tot50 = Math.min(50, skill.length), tot100 = Math.min(100, skill.length);
    var b50 = bars(rk.base, 50), w50 = bars(rk.cur, 50), b100 = bars(rk.base, 100), w100 = bars(rk.cur, 100);
    var h = '<div class="card bal-card"><h3>' + ic('users') + ' Share of the top players</h3><div class="bars">';
    h += '<div class="brow"><span class="t">Top 50<br>league</span>' + stk(b50, tot50) + '</div><div class="brow"><span class="t">Top 50<br>what-if</span>' + stk(w50, tot50) + '</div>';
    h += '<div class="brow"><span class="t">Top 100<br>league</span>' + stk(b100, tot100) + '</div><div class="brow"><span class="t">Top 100<br>what-if</span>' + stk(w100, tot100) + '</div></div>';
    h += '<div class="legend">' + SKILL.map(function (p) { return '<span><em style="background:var(--' + p.toLowerCase() + ')"></em>' + p + ' ' + b50[p] + (b50[p] !== w50[p] ? ' \u2192 ' + w50[p] : '') + ' <span class="mute">(top 50)</span></span>'; }).join('') + '</div></div>';
    h += '<div class="card"><h3>' + ic('target') + ' Average starter points</h3><table class="avg"><thead><tr><th>Position</th><th>League</th><th>What-if</th><th>Change</th></tr></thead><tbody>';
    SKILL.forEach(function (p) {
      var a = avgTop(rk.base, p, STARTERS[p], 'bpts'), b = avgTop(rk.cur, p, STARTERS[p], 'pts');
      if (a == null || b == null) { h += '<tr><td>' + pill(p) + '</td><td>\u2013</td><td>\u2013</td><td>\u2013</td></tr>'; return; }
      var pc = a ? (b - a) / a * 100 : 0;
      h += '<tr><td>' + pill(p) + ' <small class="mute">top ' + STARTERS[p] + '</small></td><td>' + fmt(a) + '</td><td><b>' + fmt(b) + '</b></td><td class="' + cls(b - a) + '">' + sgn(b - a) + ' <small>(' + sgn(pc, 0) + '%)</small></td></tr>';
    });
    h += '</tbody></table><p class="mute small" style="margin-top:6px">Starter depth for a 12-team league: 12 QB, 24 RB, 36 WR and 12 TE. Averages are points over the selected scope.</p></div>';
    $('bal').innerHTML = h;
  }
  function moverHtml(list, up) {
    if (!list.length) return '<p class="mute small">' + (up ? 'Nobody has moved up yet.' : 'Nobody has moved down yet.') + '</p>';
    return '<ul class="mv-list">' + list.map(function (r) {
      return '<li class="mv"><span class="nm">' + esc(pname(r.p.n)) + '</span><span class="d">' + chip(r.dr) + '<small>#' + r.brank + ' \u2192 #' + r.rank + '</small></span><span class="sm">' + pill(r.p.p) + ' ' + esc(r.p.t) + ' \u00b7 ' + sgn(r.d) + ' pts</span></li>';
    }).join('') + '</ul>';
  }
  var MOVERS = { up: null, dn: null };
  function renderMovers(skill) {
    var lim = R.sc.from === R.sc.to ? 60 : 100;
    /* Default (What-If rules = league rules): show how the league's rules move players versus Standard (0 PPR) */
    var vsStd = changedCount() === 0, list = skill, cap;
    if (vsStd) {
      var std = {}, lg = {};
      E.compute(PLAYERS, R.sc, E.PRESETS.filter(function (p) { return p.id === 'std'; })[0].make()).forEach(function (r) { std[r.p.id] = r.pts; });
      skill.forEach(function (r) { lg[r.p.id] = r.bpts; });
      list = skill.map(function (r) { return { p: r.p, pts: lg[r.p.id] || 0, bpts: std[r.p.id] || 0 }; });
      list.forEach(function (r) { r.d = r.pts - r.bpts; });
      var A = rankMap(list, 'pts'), Bs = rankMap(list, 'bpts');
      list.forEach(function (r) { r.rank = A.rank[r.p.id]; r.brank = Bs.rank[r.p.id]; r.dr = r.brank - r.rank; });
      cap = 'Overall rank among QB, RB, WR and TE: your league\u2019s rules vs. Standard (0 PPR). Change any rule above to compare against league rules.';
    } else cap = 'Overall rank among QB, RB, WR and TE, league rules versus your rules (top ' + lim + ' by either).';
    var pool = list.filter(function (r) { return Math.min(r.rank, r.brank) <= lim; });
    var ups = pool.filter(function (r) { return r.dr > 0; }).sort(function (a, b) { return b.dr - a.dr || b.d - a.d; }).slice(0, 8);
    var dns = pool.filter(function (r) { return r.dr < 0; }).sort(function (a, b) { return a.dr - b.dr || a.d - b.d; }).slice(0, 8);
    MOVERS.up = ups[0] || null; MOVERS.dn = dns[0] || null;
    $('mov').innerHTML = '<div class="card"><h3 class="up">' + ic('up') + ' Risers</h3>' + moverHtml(ups, true) + '</div><div class="card"><h3 class="dn">' + ic('down') + ' Fallers</h3>' + moverHtml(dns, false) + '</div>' +
      '<p class="mute small" style="grid-column:1/-1">' + cap + '</p>';
  }
  function renderPosFilter() {
    var items = [['ALL', 'All skill', 'list'], ['QB', 'QB', 'qb'], ['RB', 'RB', 'rb'], ['WR', 'WR', 'wr'], ['TE', 'TE', 'te'], ['K', 'K', 'k'], ['DEF', 'DST', 'dst']];
    $('posf').innerHTML = items.map(function (x) { return '<button type="button" class="chip" data-f="' + x[0] + '" aria-pressed="' + (posFilter === x[0]) + '">' + ic(x[2]) + x[1] + '</button>'; }).join('');
    [].forEach.call($('posf').querySelectorAll('button'), function (b) { b.addEventListener('click', function () { posFilter = b.getAttribute('data-f'); shown = 25; renderPosFilter(); renderBoard(); var nb = $('posf').querySelector('[data-f="' + posFilter + '"]'); if (nb) nb.focus(); }); });
  }
  function renderBoard() {
    var list = R.rows.filter(function (r) { return posFilter === 'ALL' ? SKILL.indexOf(r.p.p) >= 0 : r.p.p === posFilter; });
    list.forEach(function (r) { r.mv = metric === 'pg' ? r.pts / r.gp : r.pts; r.bv = metric === 'pg' ? r.bpts / r.gp : r.bpts; });
    var a = rankMap(list, 'mv'), b = rankMap(list, 'bv');
    list.forEach(function (r) { r.mrank = a.rank[r.p.id]; r.mbrank = b.rank[r.p.id]; r.mdr = r.mbrank - r.mrank; });
    var rk = { cur: a.sorted }, q = query.trim().toLowerCase();
    var vis = rk.cur.filter(function (r) { return !q || pname(r.p.n).toLowerCase().indexOf(q) >= 0 || r.p.t.toLowerCase().indexOf(q) >= 0; });
    var h = '<div class="lb-h" role="row"><span>#</span><span>Player</span><span>League</span><span>What-if</span><span>Change</span><span class="c4">Move</span></div>';
    vis.slice(0, shown).forEach(function (r) {
      h += '<div class="lb-r" role="row" data-id="' + esc(r.p.id) + '" tabindex="0" aria-label="' + esc(pname(r.p.n)) + ': open week-by-week"><div class="rk">' + r.mrank + '</div>' +
        '<div class="who"><b>' + esc(pname(r.p.n)) + '</b><small>' + pill(r.p.p) + '<span>' + esc(r.p.t) + '</span><span>' + r.gp + ' g</span><span class="mv-s">' + (r.mdr ? chip(r.mdr) : '') + '</span></small></div>' +
        '<div class="n">' + fmt(r.bv) + '<small>#' + r.mbrank + '</small></div><div class="n">' + fmt(r.mv) + '</div><div class="n ' + cls(r.mv - r.bv) + '">' + sgn(r.mv - r.bv) + '</div><div class="n c4">' + chip(r.mdr) + '</div></div>';
    });
    if (!vis.length) h += '<p class="mute">No players match.</p>';
    $('lb').innerHTML = h;
    var more = $('more'); more.hidden = vis.length <= shown; more.textContent = 'Show more (' + Math.min(25, vis.length - shown) + ' of ' + (vis.length - shown) + ' left)';
    $('foot-note').textContent = (metric === 'pg' ? 'Points per game. ' : '') + (posFilter === 'ALL' ? 'Rank is overall among QB, RB, WR and TE.' : 'Rank is within the position.') + ' "League" is the league\u2019s real rules; "What-if" uses your settings. ' + R.rows.length + ' players with a game in scope, from the ' + PLAYERS.length + '-player fantasy pool. Return TDs and fumble-recovery TDs are not in the stat feed, so they are not scored; kicker distance bonuses are estimated except on single-FG games.';
  }
  function renderScopeNote() {
    var n = $('scope-note'), sc = R.sc, p14 = META.seasons['2026'];
    if (sc.y === 'y26' && sc.to >= 14) { n.hidden = false; n.textContent = p14.note + ' Totals will move as games finish.'; }
    else n.hidden = true;
  }

  /* ---------- sticky mini scoreboard ---------- */
  var scrolled = false;
  function ruleSummary() {
    var parts = [], pre = E.PRESETS.filter(function (p) { return p.id === presetId; })[0];
    parts.push(pre ? pre.name : 'Custom');
    parts.push('PPR ' + (+cfg.rec.toFixed(2)));
    parts.push('Pass TD ' + cfg.passTd);
    if (cfg.teRec) parts.push('TE +' + cfg.teRec);
    return parts.join(' \u00b7 ');
  }
  function renderMini() {
    var n = changedCount(), show = scrolled || n > 0;
    $('mini').hidden = !show;
    if (!show) return;
    $('mini-sum').innerHTML = ic('sliders') + '<span>' + esc(ruleSummary()) + '</span>';
    $('mini-rise').innerHTML = MOVERS.up ? '\u25b2 +' + MOVERS.up.dr + ' ' + esc(pname(MOVERS.up.p.n)) : '';
    $('mini-fall').innerHTML = MOVERS.dn ? '\u25bc \u2212' + Math.abs(MOVERS.dn.dr) + ' ' + esc(pname(MOVERS.dn.p.n)) : '';
    $('mini-reset').hidden = n === 0;
  }
  function onScroll() { var s = window.scrollY > 260; if (s !== scrolled) { scrolled = s; renderMini(); } }
  window.addEventListener('scroll', onScroll, { passive: true });

  function update() {
    var t0 = performance.now();
    syncAll(); compute();
    var skill = R.rows.filter(function (r) { return SKILL.indexOf(r.p.p) >= 0; });
    var rk = ctxRanks(skill);
    renderFacts(skill, rk); renderBalance(skill, rk); renderMovers(skill); renderBoard(); renderScopeNote(); renderMini();
    var ms = performance.now() - t0; window.WhatIfPerf.last = ms; window.WhatIfPerf.samples.push(ms);
  }
  function doReset() { cfg = E.league(); presetId = 'league'; update(); }
  function init() {
    var st = $('status');
    st.hidden = false; st.innerHTML = ic('hourglass') + '<div><b>Loading 2025\u20132026 NFL stats\u2026</b><span>One small file; everything recalculates in your browser.</span></div>';
    fetch('../data/whatif_nfl.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (j) {
      DATA = j; META = j.meta; PLAYERS = j.players;
      $('scope').innerHTML = SCOPES.map(function (s) { return '<option value="' + s.id + '">' + esc(s.label) + '</option>'; }).join('');
      $('scope').value = scopeId; fillWeeks();
      $('rd').open = false; buildCtl(MAIN, $('ctl')); buildCtl(KD, $('ctl-kd')); wireCtl(MAIN); wireCtl(KD); buildQuick();
      renderPosFilter();
      $('scope').addEventListener('change', function (e) { scopeId = e.target.value; var wk = scopeId === 'wk'; $('wk-fld').hidden = !wk; $('wk-fld2').hidden = !wk; shown = 25; update(); });
      $('wk-season').addEventListener('change', function () { fillWeeks(); update(); });
      $('wk-week').addEventListener('change', update);
      $('reset').addEventListener('click', doReset);
      $('mini-reset').addEventListener('click', doReset);
      $('q').addEventListener('input', function (e) { query = e.target.value; shown = 25; renderBoard(); });
      $('more').addEventListener('click', function () { shown += 25; renderBoard(); });
      st.hidden = true;
      ['balance', 'movers', 'board'].forEach(function (id) { $(id).hidden = false; });
      update(); onScroll();
    }).catch(function (e) {
      st.className = 'err'; st.innerHTML = 'Could not load the NFL stats file (' + esc(e.message) + '). Try refreshing.';
    });
  }
  if (window.Z && window.WhatIfEngine) init(); else document.addEventListener('DOMContentLoaded', init);

  window.WI = { weekly: function (id) {
    var p = PLAYERS.filter(function (x) { return String(x.id) === String(id); })[0]; if (!p || !R) return null;
    var sc = R.sc, rows = [], tl = 0, tw = 0;
    for (var w = sc.from; w <= sc.to; w++) {
      var s1 = { y: sc.y, from: w, to: w }, a = E.compute([p], s1, E.league()), b = E.compute([p], s1, cfg);
      var lg = a[0] ? a[0].pts : null, wi = b[0] ? b[0].pts : null;
      if (lg !== null) tl += lg; if (wi !== null) tw += wi;
      rows.push({ w: w, lg: lg, wi: wi });
    }
    return { p: p, season: sc.y === 'y26' ? 2026 : 2025, label: sc.label, rows: rows, tl: tl, tw: tw, name: pname(p.n) };
  } };
})();
