(function () {
  'use strict';
  var Z, UI, esc, D, O = {}, OL = [], ic;
  var CYC = null, curYear = 'all', charOwner = null;
  function run(fn) { if (window.Z && window.UI) fn(); else document.addEventListener('z-ready', function () { setTimeout(function () { run(fn); }, 0); }, { once: true }); }
  /* ---------- labels ---------- */
  function lab(id, season) {
    var o = O[id]; if (!o) return '?';
    if (season && o.runs) for (var i = 0; i < o.runs.length; i++) if (season >= o.runs[i].frm && season <= o.runs[i].to) return o.runs[i].who;
    return o.label;
  }
  var LOGO = { f2: 'EBris.png', f3: 'Franco.png', f5: 'Camp.png', f6: 'Achane.png', f7: 'Cajun.png', f10: 'Twitchy.png', f14: 'Easy.png', f15: 'Whole.png', f20: 'Bijan.png', f21: 'Coolers.gif', f23: 'Calmer.png', f24: 'Kayvon.png' };
  function logo(id) {
    var o = O[id]; if (!o) return '';
    if (LOGO[id]) return '<img class="tlogo" src="../assets/logos/' + LOGO[id] + '" alt="" width="22" height="22" decoding="async">';
    var mono = o.label.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
    return '<span class="tlogo mono" aria-hidden="true">' + esc(mono) + '</span>';
  }
  function wl(id, html) { return '<span class="who">' + logo(id) + html + '</span>'; }
  function me(s) { return s === 'Pete'; }
  function nm(id, season, fnref) {
    var l = lab(id, season), r = '';
    if (fnref && O[id] && O[id].fn) r = Z.Foot.ref(O[id].fn);
    return '<span class="own' + (me(l) ? ' me' : '') + '">' + esc(l) + '</span>' + r;
  }
  function fl(id) { return wl(id, nm(id, null, true)); }
  function short(id) {
    var l = O[id].label;
    return l.replace(/[^A-Za-z]/g, '').slice(0, 6);
  }
  function ws(w, wk) { return w + ' Wk ' + wk; }
  function rec(w, l, t) { return w + '\u2013' + l + (t ? '\u2013' + t : ''); }
  function kv(icon, k, v, s, extra) { return '<div class="kv"' + (extra || '') + '><div class="k">' + ic(icon) + esc(k) + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>'; }
  function yearLbl(y) { var s = D.seasons[y]; return s && s.name ? y + ' \u00b7 ' + esc(s.name) : String(y); }


  /* ---------- wave 2 helpers ---------- */
  function hiCard(y) {
    var rs = (D.w2 && D.w2.season_high[y]) || []; if (!rs.length) return '';
    var r0 = rs[0];
    return kv('flame', 'Highest single-game team score that season', rs.map(function (r) { return wl(r.owner, nm(r.owner, y)); }).join(' &amp; '),
      esc(UI.f1(r0.pts)) + ' pts \u00b7 ' + rs.map(function (r) { return 'Week ' + r.week + (r.post ? ' (playoffs)' : '') + ' vs ' + nm(r.opp, y) + ' (' + esc(UI.f1(r.opp_pts)) + ')'; }).join('; '));
  }
  function plCards(y) {
    if (y !== 2026 || !D.w2 || !D.w2.player_2026) return '';
    var p = D.w2.player_2026, g = p.top_game, s = p.top_season[0];
    return '<div class="sumline s2">' +
      kv('helmet', 'Highest-scoring individual player, one game (2026)', g.map(function (r) { return esc(r.player) + ' <span class="mini">' + esc(r.nfl) + '</span>'; }).join(' &amp; '), esc(UI.f1(g[0].pts)) + ' pts \u00b7 ' + g.map(function (r) { return 'Week ' + r.week + ' starter for ' + nm(r.owner, 2026); }).join('; ')) +
      kv('star', 'Most points by a player as a starter (2026 season)', esc(s.player) + ' <span class="mini">' + esc(s.nfl) + '</span>', esc(UI.f1(s.pts)) + ' pts in ' + s.starts + ' starts \u00b7 ' + nm(s.owner, 2026)) +
      '</div><p class="sub-note">' + esc(p.note) + '</p>';
  }
  function pctTxt(w, l, t) { var n = w + l + t; return n ? (w + t / 2) / n : null; }
  function nemCards(id) {
    var r = D.w2 && D.w2.nemesis.rows[id]; if (!r) return '';
    var rp = pctTxt(r.reg[0], r.reg[1], r.reg[2]), pp = pctTxt(r.po[0], r.po[1], r.po[2]);
    var d = pp == null ? null : Math.round((pp - rp) * 100);
    return '<h3 style="margin-top:12px">' + ic('flame') + 'Nemesis, punching bag and playoff clutch</h3><div class="lead">' +
      kv('up', 'Owns (punching bag): best record against', r.bag ? fl(r.bag.opp) : '\u2014', r.bag ? rec(r.bag.w, r.bag.l, r.bag.t) + ' \u00b7 ' + UI.pct(pctTxt(r.bag.w, r.bag.l, r.bag.t)) + ' over ' + r.bag.n + ' games' : 'No opponent with 5+ games') +
      kv('down', 'Owned by (nemesis): worst record against', r.nem ? fl(r.nem.opp) : '\u2014', r.nem ? rec(r.nem.w, r.nem.l, r.nem.t) + ' \u00b7 ' + UI.pct(pctTxt(r.nem.w, r.nem.l, r.nem.t)) + ' over ' + r.nem.n + ' games' : 'No opponent with 5+ games') +
      kv('trophy', 'Playoff clutch or choke', pp == null ? 'No playoff games' : (d > 0 ? '+' : d < 0 ? '\u2212' : '\u00b1') + Math.abs(d) + '% in playoffs', 'Regular season ' + UI.pct(rp) + ' (' + rec(r.reg[0], r.reg[1], r.reg[2]) + ')' + (pp == null ? '' : ' \u00b7 playoffs ' + UI.pct(pp) + ' (' + rec(r.po[0], r.po[1], r.po[2]) + ')')) +
      '</div>';
  }
  function nemView() {
    var rows = OL.map(function (o) { return o.id; }).filter(function (id) { return D.w2.nemesis.rows[id] && ogPass(id); });
    return '<div class="card"><h3>' + ic('flame') + 'Nemesis, punching bag and playoff clutch for every franchise</h3>' + UI.table([{ l: 'Franchise' }, { l: 'Owns (punching bag)' }, { l: 'Owned by (nemesis)' }, { l: 'Regular-season win %', n: 1 }, { l: 'Playoff record', n: 1 }, { l: 'Playoff vs regular season', n: 1 }], rows.map(function (id) {
      var r = D.w2.nemesis.rows[id], rp = pctTxt(r.reg[0], r.reg[1], r.reg[2]), pp = pctTxt(r.po[0], r.po[1], r.po[2]), d = pp == null ? null : Math.round((pp - rp) * 100);
      return '<tr class="row' + (me(O[id].label) ? ' me' : '') + '" data-id="' + id + '" tabindex="0"><td>' + flo(id) + '</td><td>' + (r.bag ? wl(r.bag.opp, nm(r.bag.opp) + ogb(r.bag.opp)) + ' <span class="mini">' + rec(r.bag.w, r.bag.l, r.bag.t) + '</span>' : '\u2014') + '</td><td>' + (r.nem ? wl(r.nem.opp, nm(r.nem.opp) + ogb(r.nem.opp)) + ' <span class="mini">' + rec(r.nem.w, r.nem.l, r.nem.t) + '</span>' : '\u2014') + '</td><td class="n">' + UI.pct(rp) + '</td><td class="n">' + (pp == null ? 'No playoff games' : rec(r.po[0], r.po[1], r.po[2])) + '</td><td class="n">' + (d == null ? '\u2014' : '<b class="' + (d > 0 ? 'pos' : d < 0 ? 'neg' : '') + '">' + (d > 0 ? '+' : d < 0 ? '\u2212' : '\u00b1') + Math.abs(d) + '%</b>') + '</td></tr>';
    }).join('')) + UI.note(D.w2.nemesis.note + ' Tap a franchise for its full deep-dive.') + '</div>';
  }
  var RC = null;
  function receipt(a, b) {
    if (!RC) { RC = {}; D.w2.receipts.forEach(function (r) { RC[r.a + '|' + r.b] = r; }); }
    var r = RC[a + '|' + b], flip = false; if (!r) { r = RC[b + '|' + a]; flip = true; } if (!r) return null;
    var la = flip ? r.lb : r.la, lb = flip ? r.la : r.lb, po = flip ? [r.po[1], r.po[0], r.po[2]] : r.po;
    return { n: r.n, first: r.first, po: po, la: la, lb: lb };
  }
  function ringOf(id) { var x = D.records.filter(function (r) { return r.owner === id; })[0]; return x ? x.titles : 0; }
  function lastLine(win, los, l) {
    if (!l) return 'Last time ' + win + ' beat ' + los + ': never';
    return 'Last time ' + win + ' beat ' + los + ': ' + l.season + ' Week ' + l.week + (l.post ? ' (playoffs)' : '') + ', ' + UI.f1(l.pts) + '\u2013' + UI.f1(l.opp_pts) + (l.since === 0 ? ' (their most recent meeting)' : ' (' + l.since + ' meeting' + (l.since === 1 ? '' : 's') + ' ago)');
  }
  function receiptCard(A, B, p, aw, bw) {
    var r = receipt(A, B); if (!r) return '';
    var an = lab(A), bn = lab(B), bl = p.blow, ra = ringOf(A), rb = ringOf(B);
    var lines = ['RECEIPTS: ' + an + ' vs ' + bn,
      'All-time head-to-head: ' + an + ' ' + aw + '\u2013' + bw + (p.t ? '\u2013' + p.t : '') + ' (' + r.n + ' games since ' + r.first + ')',
      'Playoffs head-to-head: ' + (r.po[0] + r.po[1] + r.po[2] ? an + ' ' + r.po[0] + '\u2013' + r.po[1] + (r.po[2] ? '\u2013' + r.po[2] : '') : 'never met in the playoffs'),
      bl ? 'Biggest blowout: ' + lab(bl.w, bl.season) + ' ' + UI.f1(bl.pts) + '\u2013' + UI.f1(bl.opp_pts) + ' (by ' + UI.f1(bl.margin) + '), ' + bl.season + ' Week ' + bl.week : '',
      lastLine(bn, an, r.lb), lastLine(an, bn, r.la),
      'Championship rings: ' + an + ' ' + ra + ', ' + bn + ' ' + rb + (ra === rb ? ' (even)' : ' (' + (ra > rb ? an : bn) + ' +' + Math.abs(ra - rb) + ')'),
      'Source: league CBS archive 2007\u20132026 \u00b7 zeebeav.com'].filter(Boolean);
    return '<div class="card rcpt" style="margin-top:10px"><h3>' + ic('list') + 'Pull receipts: trash-talk card</h3><pre class="rc-txt" id="rc-txt">' + esc(lines.join('\n')) + '</pre>' +
      '<div class="rc-row"><button type="button" class="btn" id="rc-copy">' + ic('list') + ' Copy receipt for group chat</button><span class="rc-ok" id="rc-ok" role="status" aria-live="polite"></span></div>' +
      UI.note('Game dates are not in the archive, so receipts count by season and week and by meetings since. Head-to-head includes playoff games.') + '</div>';
  }
  function bindReceipt() {
    var b = document.getElementById('rc-copy'); if (!b) return;
    b.onclick = function () {
      var t = document.getElementById('rc-txt').textContent, ok = document.getElementById('rc-ok');
      function done() { ok.textContent = 'Copied!'; clearTimeout(bindReceipt.t); bindReceipt.t = setTimeout(function () { ok.textContent = ''; }, 2200); }
      function fb() { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } document.body.removeChild(ta); done(); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fb); else fb();
    };
  }
  var swF = null, swY = 2026;
  function swap() {
    var c = document.getElementById('swc'), S = D.w2.swap.seasons;
    var ys = Object.keys(S).map(Number).sort(function (a, b) { return b - a; });
    if (!S[swY]) swY = ys[0];
    var ids = OL.map(function (o) { return o.id; }).filter(function (i) { return S[swY][i]; });
    if (!swF || !S[swY][swF]) swF = ids.filter(function (i) { return me(O[i].label); })[0] || ids[0];
    var d = S[swY][swF], rows = d.rows.map(function (r) { return { b: r[0], w: r[1], l: r[2], t: r[3], miss: r[4] || 0 }; });
    var sc = function (r) { return r.w + r.t / 2; };
    var avgW = rows.reduce(function (s, r) { return s + r.w; }, 0) / rows.length, avgL = rows.reduce(function (s, r) { return s + r.l; }, 0) / rows.length, avgT = rows.reduce(function (s, r) { return s + r.t; }, 0) / rows.length;
    var mx = Math.max.apply(null, rows.map(sc)), mn = Math.min.apply(null, rows.map(sc));
    var best = rows.filter(function (r) { return sc(r) === mx; }), worst = rows.filter(function (r) { return sc(r) === mn; });
    var own = function (r) { return r.b === swF; };
    var who = function (rs) { return rs.map(function (r) { return wl(r.b, nm(r.b, swY)) + (own(r) ? ' <span class="mini">(own)</span>' : ''); }).join(' &amp; '); };
    var a = d.act, live = swY === 2026;
    rows.sort(function (x, y) { return sc(y) - sc(x) || (O[x.b].label < O[y.b].label ? -1 : 1); });
    c.innerHTML = '<h3>' + ic('cal') + 'Schedule swap: what if a franchise had played someone else\u2019s schedule?</h3><div class="sel"><label class="sel-lbl" for="swf">Franchise</label><select id="swf">' + ids.map(function (i) { return '<option value="' + i + '"' + (i === swF ? ' selected' : '') + '>' + esc(lab(i, swY)) + '</option>'; }).join('') + '</select><label class="sel-lbl" for="swy">Season</label><select id="swy">' + ys.map(function (y) { return '<option value="' + y + '"' + (y === swY ? ' selected' : '') + '>' + y + (y === 2026 ? ' (through Week 13)' : '') + '</option>'; }).join('') + '</select></div>' +
      '<div class="lead" style="margin-top:10px">' + kv('flag', 'Actual regular-season record', rec(a.w, a.l, a.t), nm(swF, swY) + ', ' + swY + (live ? ' through Week 13' : '')) +
      kv('scale', 'Average record across all ' + rows.length + ' schedules', UI.f1(avgW) + '\u2013' + UI.f1(avgL) + (avgT ? '\u2013' + UI.f1(avgT) : ''), 'Average wins and losses') +
      kv('up', 'Best possible schedule', who(best), rec(best[0].w, best[0].l, best[0].t)) + kv('down', 'Worst possible schedule', who(worst), rec(worst[0].w, worst[0].l, worst[0].t)) + '</div>' +
      UI.table([{ l: 'Whose schedule' }, { l: 'Record with that schedule', n: 1 }, { l: 'Wins vs actual', n: 1 }], rows.map(function (r) {
        var dw = r.w - a.w + (r.t - a.t) / 2;
        return '<tr' + (own(r) ? ' class="me"' : '') + '><td>' + wl(r.b, nm(r.b, swY)) + (own(r) ? ' <span class="mini">real schedule</span>' : '') + '</td><td class="n">' + rec(r.w, r.l, r.t) + (r.miss ? ' <span class="mini">' + r.miss + ' wk n/a</span>' : '') + '</td><td class="n"><b class="' + (dw > 0 ? 'pos' : dw < 0 ? 'neg' : '') + '">' + (dw > 0 ? '+' : dw < 0 ? '\u2212' : '\u00b1') + Math.abs(dw) + '</b></td></tr>';
      }).join('')) + UI.note(D.w2.swap.note);
    c.querySelector('#swf').onchange = function (e) { swF = e.target.value; swap(); };
    c.querySelector('#swy').onchange = function (e) { swY = +e.target.value; swap(); };
  }

  /* ---------- banners ---------- */
  function banners() {
    var h = '';
    for (var y = 2007; y <= 2026; y++) {
      var s = D.seasons[y], live = s.status !== 'complete';
      h += '<button type="button" class="ban' + (live ? ' live' : '') + '" data-y="' + y + '" aria-pressed="false" title="' + esc(s.name ? y + ' ' + s.name : String(y)) + '">' + ic(live ? 'flag' : 'trophy') + '<b>' + y + '</b>' + (live ? '' : logo(s.champion)) + '<span>' + (live ? 'LIVE' : esc(lab(s.champion, y))) + '</span></button>';
    }
    var el = document.getElementById('banners'); el.innerHTML = h;
    el.addEventListener('click', function (e) { var b = e.target.closest('.ban'); if (!b) return; setYear(+b.dataset.y, false); });
  }

  /* ---------- tab 1: timeline & headlines ---------- */
  function setYear(y, scroll) {
    var keepY = window.scrollY, keepX = window.scrollX;
    curYear = y; var sel = document.getElementById('yr'); if (sel) sel.value = y;
    [].forEach.call(document.querySelectorAll('.ban'), function (b) { b.setAttribute('aria-pressed', +b.dataset.y === y ? 'true' : 'false'); });
    var pv = document.getElementById('yprev'), nx = document.getElementById('ynext');
    if (pv) pv.disabled = (y === 2007); if (nx) nx.disabled = (y === 'all');
    renderYear();
    if (scroll) { var t = document.getElementById('ycard'); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'start' }); }
    else if (window.scrollY !== keepY || window.scrollX !== keepX) window.scrollTo(keepX, keepY);
  }
  function renderYear() {
    if (curYear === 'all') { renderAll(); return; }
    var y = curYear, s = D.seasons[y], el = document.getElementById('ycard'); if (!el) return;
    var live = s.status !== 'complete', f = s.final;
    var h = '<div class="sumline s5">' +
      kv('trophy', 'Season champion', live ? 'In progress' : wl(s.champion, nm(s.champion, y)), live ? 'No 2026 champion yet' : (f ? esc(UI.f1(f.cp)) + '\u2013' + esc(UI.f1(f.rp)) + ' final' : '')) +
      kv('flag', live ? 'Runner-up' : 'Championship game runner-up', live ? 'TBD' : wl(s.runner_up, nm(s.runner_up, y)), live ? '' : 'Title game, Week ' + (f ? f.week : '\u2014')) +
      kv('up', live ? 'Current standings leader' : 'Best regular-season record (top seed)', nm(s.top_seed.owner, y), esc(s.top_seed.rec) + (live ? ' through Week 13' : ' regular season')) +
      kv('bolt', 'Most points scored that season', nm(s.points_leader.owner, y), esc(UI.f0(s.points_leader.pf)) + ' pts \u00b7 ' + esc(UI.f1(s.points_leader.ppg)) + ' per game') + hiCard(y) + '</div>' + plCards(y);
    if (s.nfl) h += '<div class="nfl">' + ic('helmet') + '<span><b>NFL that year:</b> ' + esc(s.nfl) + '</span></div>';
    h += '<h3 style="margin-top:12px">' + ic('whistle') + 'Quarter-by-quarter season headlines</h3><div class="qgrid">';
    s.quarterly_headlines.forEach(function (q) {
      h += '<div class="q' + (q.headline ? ' qa' : '') + '"' + (q.headline ? ' role="button" tabindex="0" data-q="' + esc(q.q) + '" aria-label="Read the ' + y + ' ' + esc(q.q) + ' edition: ' + esc(q.headline) + '"' : '') + '><span class="qn">' + esc(q.q) + '</span>' + (q.headline ? '<h4>' + esc(q.headline) + '</h4><p>' + esc(q.summary) + '</p><div class="ng">' + esc(q.nugget) + '</div><span class="qread"><svg class="zi" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 8h7M7 11h7M7 14h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>Read the edition \u2192</span>' : '<h4>Coming when the weeks are played</h4>') + '</div>';
    });
    h += '</div><div style="margin-top:10px"><button type="button" class="btn" id="yfull">' + ic('list') + ' The ' + y + ' season in full</button></div>';
    el.innerHTML = h;
    document.getElementById('yfull').onclick = function () { yearDrawer(y); };
    [].forEach.call(el.querySelectorAll('.q.qa'), function (c) {
      function go() { openPaper(y, c.dataset.q); }
      c.addEventListener('click', go);
      c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      c.addEventListener('pointerenter', function () { loadQ().catch(function () {}); }, { once: true });
      c.addEventListener('focus', function () { loadQ().catch(function () {}); }, { once: true });
    });
  }

  /* ---------- all-time view (default) ---------- */
  function topBy(R, f) {
    var m = -Infinity; R.forEach(function (r) { if (f(r) > m) m = f(r); });
    return { v: m, rows: R.filter(function (r) { return f(r) === m; }) };
  }
  function namesOf(rows) { return rows.map(function (r) { return wl(r.owner, nm(r.owner, null, false)); }).join(' &amp; '); }
  function renderAll() {
    var el = document.getElementById('ycard'); if (!el) return;
    var R = D.records, g = function (r) { return r.w + r.l + r.t; };
    var t1 = topBy(R, function (r) { return r.titles; });
    var rest = R.filter(function (r) { return r.titles < t1.v; }), t2 = topBy(rest, function (r) { return r.titles; });
    var ru = topBy(R, function (r) { return r.runner_ups; });
    var wn = topBy(R, function (r) { return r.w; });
    var pf = topBy(R, function (r) { return r.pf; });
    var champs = {}; D.trophies.forEach(function (t) { champs[t.champion] = 1; });
    var h = '<div class="sumline">' +
      kv('trophy', 'Most championships', namesOf(t1.rows), t1.v + ' titles' + (t2.rows.length ? ' \u00b7 next: ' + t2.rows.map(function (r) { return esc(O[r.owner].label); }).join(' &amp; ') + ', ' + t2.v : '')) +
      kv('flag', 'Most title-game losses', namesOf(ru.rows), ru.v + (ru.rows.length > 1 ? ' each' : '') + ' runner-up finishes') +
      kv('up', 'Most regular-season wins', namesOf(wn.rows), wn.v + ' wins, 2007\u20132026') +
      kv('bolt', 'Most points scored, career', namesOf(pf.rows), esc(UI.f0(pf.v)) + ' pts, 2007\u20132026') + '</div>';
    h += '<p class="mini" style="margin-top:10px">' + ic('cal') + ' ' + D.trophies.length + ' championship games so far, won by ' + Object.keys(champs).length + ' different franchises. ' + D.games.toLocaleString('en-US') + ' games played across ' + R.length + ' franchises. 2026 is in progress, through Week 13.</p>';
    var rs = R.slice().sort(function (a, b) { return b.titles - a.titles || (b.w - a.w); });
    h += '<h3 style="margin-top:12px">' + ic('users') + 'All-time franchise standings, 2007\u20132026</h3>' + UI.table([{ l: 'Franchise' }, { l: 'Years' }, { l: 'W\u2013L\u2013T', n: 1 }, { l: 'Win %', n: 1 }, { l: 'Points per game', t: 'Average points scored per game', n: 1 }, { l: 'Points allowed per game', n: 1 }, { l: 'Titles', n: 1, t: 'Championships won' }], rs.map(function (r) {
      var n = g(r); return '<tr class="row' + (me(O[r.owner].label) ? ' me' : '') + '" data-id="' + r.owner + '" tabindex="0"><td>' + fl(r.owner) + '</td><td>' + r.first + '\u2013' + (r.last === 2026 ? 'now' : r.last) + '</td><td class="n">' + rec(r.w, r.l, r.t) + '</td><td class="n">' + UI.pct((r.w + r.t / 2) / n) + '</td><td class="n">' + UI.f1(r.pf / n) + '</td><td class="n">' + UI.f1(r.pa / n) + '</td><td class="n">' + r.titles + '</td></tr>';
    }).join(''), { label: 'All-time franchise standings, 2007 to 2026' });
    h += UI.note('Tap a franchise for its deep-dive. Regular season, 2007\u20132026 (2026 through Week 13); totals follow each franchise through ownership changes, including Chuck\u2019s, which had no team in 2020. 2009\u20132014 count two games a week, so win totals run higher in those years. Pick a year above to see a single season.');
    el.innerHTML = h;
  }
  function yearDrawer(y) {
    var s = D.seasons[y], live = s.status !== 'complete';
    var h = '<div class="lead">' + kv('cal', 'Format', esc(s.format), s.name ? 'League name: ' + esc(s.name) : '') + kv('bolt', 'Highest single-game score that season', esc(UI.f1(s.top_week.pts)), nm(s.top_week.owner, y) + ' \u00b7 Week ' + s.top_week.week) +
      kv('draft', 'First overall draft pick that year', esc(s.draft.first.player), nm(s.draft.first.owner, y) + ' \u00b7 ' + s.draft.rounds + ' rounds') +
      (s.fab ? kv('dollar', 'Biggest single FAB bid that season', '$' + s.fab.biggest.amt, esc(s.fab.biggest.player) + ' \u00b7 ' + nm(s.fab.biggest.owner, y)) + kv('coin', 'Most FAB dollars spent that season', '$' + s.fab.top_spender.spent, nm(s.fab.top_spender.owner, y) + ' \u00b7 most active: ' + nm(s.fab.most_active.owner, y) + ' (' + s.fab.most_active.n + ')') : kv('coin', 'FAB', 'None', 'FAB dollars start in 2014')) + '</div>';
    var rows = s.standings.map(function (r) {
      
      return '<tr><td class="n">' + r.rank + '</td><td>' + nm(r.owner, y) + (r.owner === s.champion ? ' ' + ic('trophy', '') : '') + '</td><td class="n">' + esc(r.rec) + '</td><td class="n">' + UI.f1(r.pf) + '</td></tr>';
    }).join('');
    h += '<h3 style="margin-top:12px">' + ic('list') + (live ? 'Standings through Week 13' : 'Final standings') + '</h3>' + UI.table([{ l: '#', n: 1 }, { l: 'Team' }, { l: 'W\u2013L', n: 1 }, { l: 'Points scored', t: 'Total points scored', n: 1, t: live ? 'Regular-season points for' : 'Points for, including playoff games shown by CBS' }], rows);
    if (!live) h += UI.note('Order is the CBS final standing (champion first). W\u2013L is the regular season rebuilt from weekly results.');
    UI.open(esc(yearLbl(y)), h);
  }
  /* ---------- quarter editions: the newspaper modal behind each Q1-Q4 card ---------- */
  var QD = null, QP = null, paperCur = null;
  var QKEYS = ['Q1', 'Q2', 'Q3', 'Q4'], QWORD = { Q1: 'First', Q2: 'Second', Q3: 'Third', Q4: 'Fourth' };
  function loadQ() {
    if (QD) return Promise.resolve(QD);
    if (!QP) QP = UI.fetchJSON(Z.BASE + 'data/quarters.json').then(function (j) { QD = j; return j; }, function (e) { QP = null; throw e; });
    return QP;
  }
  function roman(n) { var m = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']], s = ''; m.forEach(function (p) { while (n >= p[0]) { s += p[1]; n -= p[0]; } }); return s; }
  function pwho(id, y) { return '<button type="button" class="pp-o" data-id="' + id + '">' + logo(id) + '<span>' + esc(lab(id, y)) + '</span></button>'; }
  function qHead(y, q) { var s = D.seasons[y]; return ((s && s.quarterly_headlines) || []).filter(function (h) { return h.q === q; })[0]; }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function pTitle(y, q) {
    var ks = Object.keys(QD[y]).sort(), i = ks.indexOf(q), pv = ks[i - 1], nx = ks[i + 1];
    return '<span class="pp-nav">' +
      (pv ? '<button type="button" class="pp-fl" data-d="-1" aria-label="Previous edition: ' + y + ' ' + pv + '">\u2190 ' + pv + '</button>' : '<span class="pp-fl off" aria-hidden="true">\u2190</span>') +
      '<span class="pp-cur">' + y + ' \u00b7 ' + q + ' edition</span>' +
      (nx ? '<button type="button" class="pp-fl" data-d="1" aria-label="Next edition: ' + y + ' ' + nx + '">' + nx + ' \u2192</button>' : '<span class="pp-fl off" aria-hidden="true">\u2192</span>') + '</span>';
  }
  function pTiles(y, d) {
    var s = d.st, sc = d.q === 'Q4' ? ' (regular season)' : '';
    function t(k, v, sub) { return '<div class="pp-t"><div class="pp-tk">' + k + '</div><div class="pp-tv">' + v + '</div><div class="pp-ts">' + sub + '</div></div>'; }
    function tie(n) { return n > 1 ? ' <span class="mute">(' + n + ' tied)</span>' : ''; }
    return '<div class="pp-tiles">' +
      t('Top score', UI.f1(s.hi[0]), pwho(s.hi[1], y) + ' \u00b7 <span class="nw">Wk ' + s.hi[2] + '</span>' + tie(s.hi[3])) +
      t('Low score', UI.f1(s.lo[0]), pwho(s.lo[1], y) + ' \u00b7 <span class="nw">Wk ' + s.lo[2] + '</span>' + tie(s.lo[3])) +
      t('Biggest margin', UI.f1(s.big[0]), pwho(s.big[1], y) + ' over ' + pwho(s.big[2], y) + ' \u00b7 <span class="nw">Wk ' + s.big[5] + '</span>' + tie(s.big[6])) +
      t('Closest finish', UI.f1(s.close[0]), pwho(s.close[1], y) + ' over ' + pwho(s.close[2], y) + ' \u00b7 <span class="nw">Wk ' + s.close[5] + '</span>' + tie(s.close[6])) +
      t('Average team score', UI.f1(s.avg), plural(s.games, 'matchup') + sc) + '</div>';
  }
  function pBadges(f) {
    var b = '';
    if (f.indexOf('T') > -1) b += '<span class="pp-bd ti">Championship</span>'; else if (f.indexOf('P') > -1) b += '<span class="pp-bd po">Playoffs</span>';
    if (f.indexOf('C') > -1) b += '<span class="pp-bd gq">Game of the quarter</span>'; else if (f.indexOf('c') > -1) b += '<span class="pp-bd gq" title="Several games finished with this same closest margin">Closest finish (tied)</span>';
    if (f.indexOf('B') > -1) b += '<span class="pp-bd bo">Biggest blowout</span>'; else if (f.indexOf('b') > -1) b += '<span class="pp-bd bo" title="Several games finished with this same biggest margin">Biggest blowout (tied)</span>';
    return b;
  }
  function pGame(y, g) {
    var f = g[4], b = pBadges(f);
    return '<div class="pp-g' + (/[Cc]/.test(f) ? ' gq' : '') + (/[Bb]/.test(f) ? ' bo' : '') + '">' + (b ? '<div class="pp-gb">' + b + '</div>' : '') +
      '<div class="pp-gr' + (g[1] > g[3] ? ' w' : '') + '">' + pwho(g[0], y) + '<b>' + UI.f1(g[1]) + '</b></div>' +
      '<div class="pp-gr' + (g[3] > g[1] ? ' w' : '') + '">' + pwho(g[2], y) + '<b>' + UI.f1(g[3]) + '</b></div></div>';
  }
  function pBoard(y, d) {
    var openW = null;
    d.sb.forEach(function (w) { if (openW === null && w.g.some(function (g) { return /[Cc]/.test(g[4]); })) openW = w.w; });
    if (openW === null) openW = d.sb[0].w;
    var h = '<section class="pp-sec"><div class="pp-sech"><h4>Quarter scoreboard</h4><button type="button" class="pp-ea" data-a="1">Expand all weeks</button></div>';
    d.sb.forEach(function (w) {
      var fl_ = w.g.map(function (g) { return g[4]; }).join('');
      var mk = '';
      if (/[Cc]/.test(fl_)) mk += '<span class="pp-bd gq">Game of the quarter</span>'; if (/[Bb]/.test(fl_)) mk += '<span class="pp-bd bo">Biggest blowout</span>'; if (/T/.test(fl_)) mk += '<span class="pp-bd ti">Championship</span>';
      h += '<details class="pp-wk"' + (w.w === openW ? ' open' : '') + '><summary><b>Week ' + w.w + '</b><span class="mute">' + (w.po ? 'Postseason \u00b7 ' : '') + plural(w.g.length, 'game') + '</span>' + mk + '</summary><div class="pp-gl">' + w.g.map(function (g) { return pGame(y, g); }).join('') + '</div>' +
        (w.miss ? '<p class="pp-miss">' + plural(w.miss, 'game') + ' from this week ' + (w.miss === 1 ? 'is' : 'are') + ' not in the CBS archive.</p>' : '') + '</details>';
    });
    if (d.gap) h += '<p class="pp-miss">CBS shows only two games in Weeks 15\u201316 of ' + y + '; later-week scores for the other teams are not in the archive.</p>';
    if (d.q === 'Q4' && !d.live) h += '<p class="pp-miss">Game of the quarter and biggest blowout are picked from regular-season weeks.</p>';
    return h + '</section>';
  }
  function pStand(y, d) {
    var s = D.seasons[y], ttl = d.live ? 'Standings through Week ' + d.wk[1] : d.q === 'Q4' ? 'Final regular-season standings' : 'Standings after Week ' + d.wk[1];
    var rows = d.tab.map(function (r, i) {
      var mv = r[8] == null ? '<span class="mute">\u2014</span>' : r[8] > 0 ? '<span class="up">\u25b2' + r[8] + '</span>' : r[8] < 0 ? '<span class="dn">\u25bc' + (-r[8]) + '</span>' : '<span class="mute">\u2013</span>';
      var tag = r[9] === 'C' ? ' <span class="pp-tg c">Champion</span>' : r[9] === 'R' ? ' <span class="pp-tg r">Runner-up</span>' : r[9] === 'P' ? ' <span class="pp-tg">Playoffs</span>' : '';
      return '<tr class="pp-r" data-id="' + r[0] + '"><td class="n">' + (i + 1) + '</td><td class="n pp-mv">' + mv + '</td><td>' + pwho(r[0], y) + tag + '</td><td class="n">' + rec(r[1], r[2], r[3]) + '</td><td class="n">' + rec(r[5], r[6], r[7]) + '</td><td class="n">' + UI.f1(r[4]) + '</td></tr>';
    }).join('');
    return '<section class="pp-sec"><h4>Standings &amp; movers</h4><p class="pp-cap">' + ttl + '</p><div class="tw"><table class="pp-st" aria-label="' + esc(ttl) + '"><thead><tr><th class="n">#</th><th class="n" title="Places gained or lost since the end of the previous quarter">Move</th><th>Team</th><th class="n">W\u2013L</th><th class="n" title="Record in this quarter\u2019s regular-season weeks">Qtr</th><th class="n">PF</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<p class="pp-cap">Tap a team for its franchise profile.' + (d.q === 'Q1' ? '' : ' Move compares with the end of the previous quarter.') + '</p></section>';
  }
  function pWire(y, d) {
    var t = d.tx, h = '<section class="pp-sec"><h4>Waiver wire &amp; trade ticker</h4>';
    function busy() { return t.busy && t.busy.length ? ' Busiest: ' + t.busy.map(function (b) { return pwho(b[0], y); }).join(' &amp; ') + ' (' + plural(t.busy[0][1], t.kind === 'fab' ? 'claim' : 'add') + ').' : ''; }
    function more(items, n, label) {
      if (items.length <= n) return '<ul class="pp-li">' + items.join('') + '</ul>';
      return '<ul class="pp-li">' + items.slice(0, n).join('') + '</ul><details class="pp-more"><summary>Show ' + (items.length - n) + ' more ' + label + '</summary><ul class="pp-li">' + items.slice(n).join('') + '</ul></details>';
    }
    if (t.kind === 'fab') {
      if (t.n) {
        h += '<p class="pp-cap">' + plural(t.n, 'FAB claim') + ' won for $' + t.spent + ' in all, with ' + plural(t.drops, 'drop') + '.' + busy() + '</p>';
        h += more(t.bids.map(function (b) { return '<li><span class="pp-amt">$' + b[3] + '</span><span class="pp-pl">' + esc(b[1]) + ' <span class="mute">' + esc(b[2]) + '</span></span><span class="pp-by">' + pwho(b[0], y) + ' \u00b7 <span class="nw">Wk ' + b[4] + '</span></span></li>'; }), 5, 'top bids');
        if (t.bids.length < t.n) h += '<p class="pp-cap">Showing the biggest bids of ' + t.n + '.</p>';
      } else h += '<p class="pp-cap">No FAB claims were recorded in these weeks.</p>';
    } else {
      if (t.n) {
        h += '<p class="pp-cap">' + plural(t.n, 'free-agent or waiver add') + ' and ' + plural(t.drops, 'drop') + '.' + busy() + '</p>';
        h += more(t.adds.map(function (a) { return '<li><span class="pp-pl">' + esc(a[1]) + ' <span class="mute">' + esc(a[2]) + (a[3] ? ' \u00b7 ' + esc(a[3]) : '') + '</span></span><span class="pp-by">' + pwho(a[0], y) + ' \u00b7 <span class="nw">Wk ' + a[4] + '</span>' + (a[5] ? ' \u00b7 waiver claim' : '') + '</span></li>'; }), 5, 'adds');
      } else h += '<p class="pp-cap">No adds or drops were recorded in these weeks.</p>';
    }
    if (t.trades && t.trades.length) {
      h += '<h5 class="pp-h5">Trades</h5><ul class="pp-li">' + t.trades.map(function (tr) {
        return '<li><span class="mute">Wk ' + tr.w + '</span><span class="pp-tr">' + tr.s.map(function (sd) { return pwho(sd[0], y) + ' got ' + sd[1].map(function (p) { return esc(p[0]) + ' <span class="mute">' + esc(p[1]) + '</span>'; }).join(', '); }).join(' <span class="mute">\u00b7</span> ') + '</span></li>';
      }).join('') + '</ul>';
    } else if (y >= 2014) h += '<p class="pp-cap">No trades in these weeks.</p>';
    else h += '<p class="pp-cap">The 2007\u20132013 transaction archive lists free-agent and waiver moves only.</p>';
    return h + '</section>';
  }
  function pSpot(y, d) {
    if (!d.spot || !d.spot.length) return '';
    var items = d.spot.map(function (r) { return '<li><span class="pp-amt">' + UI.f1(r[3]) + '</span><span class="pp-pl">' + esc(r[1]) + ' <span class="mute">' + esc(r[2]) + '</span></span><span class="pp-by">' + pwho(r[0], y) + ' \u00b7 <span class="nw">Wk ' + r[4] + '</span></span></li>'; });
    return '<section class="pp-sec"><h4>2026 box-score spotlight</h4><p class="pp-cap">Top starter performances of the quarter, actual fantasy points.</p><ul class="pp-li">' + items.slice(0, 5).join('') + '</ul>' +
      (items.length > 5 ? '<details class="pp-more"><summary>Show ' + (items.length - 5) + ' more</summary><ul class="pp-li">' + items.slice(5).join('') + '</ul></details>' : '') + '</section>';
  }
  function pFoot(y, q) {
    var ks = Object.keys(QD[y]).sort(), i = ks.indexOf(q), pv = ks[i - 1], nx = ks[i + 1];
    return '<div class="pp-foot">' + (pv ? '<button type="button" class="pp-fl" data-d="-1">\u2190 ' + pv + ' edition</button>' : '<span></span>') +
      '<button type="button" class="pp-fl" data-close="1">Close</button>' + (nx ? '<button type="button" class="pp-fl" data-d="1">' + nx + ' edition \u2192</button>' : '<span></span>') + '</div>';
  }
  function paperHTML(y, q) {
    var d = QD[y][q], s = D.seasons[y], hd = qHead(y, q), qi = QKEYS.indexOf(q) + 1;
    var wk = d.live ? 'Week ' + d.wk[0] + ' \u00b7 season in progress' : (d.wk[0] === d.wk[1] ? 'Week ' + d.wk[0] : 'Weeks ' + d.wk[0] + '\u2013' + d.wk[1]);
    return '<div class="pp" data-y="' + y + '" data-q="' + q + '"><header class="pp-mast"><div class="pp-dl"><span>Vol. ' + roman(y - 2006) + ' \u00b7 No. ' + qi + '</span><span>' + y + ' season \u00b7 ' + QWORD[q] + '-quarter edition</span><span>' + wk + '</span></div>' +
      '<div class="pp-name">The LEAGUE Sports Page</div><div class="pp-dl pp-dl2"><span>' + esc(s.format) + (s.name ? ' \u00b7 ' + esc(s.name) : '') + '</span></div></header>' +
      '<article><h2 class="pp-hl">' + esc(hd ? hd.headline : y + ' ' + q) + '</h2>' + (hd && hd.nugget ? '<p class="pp-sub">' + esc(hd.nugget) + '</p>' : '') +
      '<div class="pp-cols"><div class="pp-main"><div class="pp-lead"><p>' + d.lead.map(esc).join(' ') + '</p></div>' + pTiles(y, d) + pBoard(y, d) + '</div>' +
      '<aside class="pp-side">' + pStand(y, d) + pSpot(y, d) + pWire(y, d) + '</aside></div></article>' + pFoot(y, q) + '</div>';
  }
  function paperFill(m, y, q) {
    var dlg = m.querySelector('.dlg'); paperCur = { y: y, q: q };
    dlg.querySelector('#dlg-t').innerHTML = pTitle(y, q); dlg.querySelector('#dlg-b').innerHTML = paperHTML(y, q); dlg.scrollTop = 0;
  }
  function paperFlip(d) {
    var m = document.getElementById('dlg-mask'); if (!paperCur || !m || !m.querySelector('.pp')) return;
    var ks = Object.keys(QD[paperCur.y]).sort(), nq = ks[ks.indexOf(paperCur.q) + d]; if (!nq) return;
    paperFill(m, paperCur.y, nq);
    var dlg = m.querySelector('.dlg'), nb = dlg.querySelector('.dlg-h .pp-fl[data-d="' + d + '"]') || dlg; nb.focus();
  }
  function openPaper(y, q) {
    loadQ().then(function () {
      if (!QD[y] || !QD[y][q]) return;
      var m = document.getElementById('dlg-mask');
      if (m && m.querySelector('.pp')) { paperFill(m, y, q); return; }
      UI.open(pTitle(y, q), paperHTML(y, q), function () {
        var mk = document.getElementById('dlg-mask'); paperCur = { y: y, q: q };
        mk.classList.add('pp-mask'); mk.querySelector('.dlg').classList.add('pp-dlg');
        mk.addEventListener('click', function (e) {
          var f = e.target.closest('.pp-fl[data-d]'); if (f) { paperFlip(+f.dataset.d); return; }
          if (e.target.closest('[data-close]')) { UI.close(); return; }
          var ea = e.target.closest('.pp-ea');
          if (ea) { var ds = mk.querySelectorAll('.pp-wk'), open = ea.dataset.a === '1'; [].forEach.call(ds, function (x) { x.open = open; }); ea.dataset.a = open ? '0' : '1'; ea.textContent = open ? 'Collapse all weeks' : 'Expand all weeks'; return; }
          var o = e.target.closest('[data-id]'); if (o && mk.querySelector('.pp')) { var yy = paperCur.y, qq = paperCur.q; franchiseDrawer(o.dataset.id, { y: yy, q: qq }); }
        });
        mk.addEventListener('keydown', function (e) {
          if (e.target.closest('select,input,textarea') || e.altKey || e.ctrlKey || e.metaKey) return;
          if (e.key === 'ArrowLeft') { e.preventDefault(); paperFlip(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); paperFlip(1); }
        });
      });
    }).catch(function (e) { UI.open('Edition unavailable', '<p class="mute">The quarter edition could not be loaded. ' + esc(e.message || '') + '</p>'); });
  }
  function chart() {
    var el = document.getElementById('chartbox'); if (!el) return;
    var W = 640, H = 230, L = 26, R = 10, T = 12, B = 22, teams = 12, x = function (y) { return L + (y - 2007) * (W - L - R) / 19; }, yy = function (p) { return T + (p - 1) * (H - T - B) / (teams - 1); };
    var sv = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Finish by season for the selected franchise">';
    for (var p = 1; p <= teams; p += 1) sv += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy(p) + '" y2="' + yy(p) + '"/>' + ((p === 1 || p % 3 === 0) ? '<text x="' + (L - 5) + '" y="' + (yy(p) + 3) + '" text-anchor="end">' + p + '</text>' : '');
    for (var yr = 2007; yr <= 2026; yr += 3) sv += '<text x="' + x(yr) + '" y="' + (H - 6) + '" text-anchor="middle">' + yr + '</text>';
    var by = {}; D.season_rows.forEach(function (r) { (by[r.owner] = by[r.owner] || []).push(r); });
    function runsOf(rows) { var out = [], cur = []; rows.slice().sort(function (a, b) { return a.season - b.season; }).forEach(function (r) { if (cur.length && r.season !== cur[cur.length - 1].season + 1) { out.push(cur); cur = []; } cur.push(r); }); if (cur.length) out.push(cur); return out; }
    function lines(rows, cls, extra) { return runsOf(rows).map(function (seg) { var pts = seg.map(function (r) { return x(r.season) + ',' + yy(r.finish); }).join(' '); return seg.length > 1 ? '<polyline class="' + cls + '" ' + (extra || '') + 'points="' + pts + '"/>' : ''; }).join(''); }
    OL.forEach(function (o) { if (o.id === charOwner) return; sv += lines(by[o.id] || [], 'dim'); });
    var rs = by[charOwner] || [];
    sv += lines(rs, 'ln', 'stroke="#7cc4ff" ');
    runsOf(rs).slice(1).forEach(function (seg) { var gy = seg[0].season - 1; sv += '<text class="gaplbl" x="' + x(gy) + '" y="' + (T + 10) + '" text-anchor="middle">no ' + gy + '</text>'; });
    rs.forEach(function (r) {
      var c = r.champion ? '#ffb81c' : r.runner_up ? '#7cc4ff' : '#0b1730';
      sv += '<circle class="dot" data-y="' + r.season + '" cx="' + x(r.season) + '" cy="' + yy(r.finish) + '" r="' + (r.champion ? 6 : 4.2) + '" fill="' + c + '" stroke="#7cc4ff" stroke-width="1.5"><title>' + r.season + ': ' + (r.season === 2026 ? 'currently ' : '') + r.finish + (r.champion ? ' (champion)' : r.runner_up ? ' (runner-up)' : '') + '</title></circle>';
    });
    el.innerHTML = sv + '</svg><div class="lg"><span class="who">' + logo(charOwner) + '<b>' + esc(lab(charOwner)) + '</b>' + (O[charOwner].fn ? Z.Foot.ref(O[charOwner].fn) : '') + '</span><span>Gold dot = champion</span><span>Blue fill = runner-up</span><span>Lower is better; 2026 is the current standing</span></div>';
  }
  function tabTL(host) {
    var opts = '<option value="all">All-Time (2007\u20132026)</option>'; for (var y = 2026; y >= 2007; y--) opts += '<option value="' + y + '">' + (y === 2026 ? '2026 (Current)' : y) + (D.seasons[y].name ? ' \u00b7 ' + esc(D.seasons[y].name) : '') + '</option>';
    host.innerHTML = '<section aria-labelledby="h-ban" id="sec-ban"><h2 id="h-ban"><svg class="zi" aria-hidden="true"><use href="#i-pennant"/></svg> Championship banners</h2><div id="banners" class="strip" role="group" aria-label="Seasons and champions"></div></section>' + '<div class="card" id="ycard-wrap"><div class="ybar"><button type="button" class="btn" id="yprev" aria-label="Previous season">' + ic('prev') + '</button><label class="sel-lbl" for="yr">Season</label><select id="yr" aria-label="Season">' + opts + '</select><button type="button" class="btn" id="ynext" aria-label="Next season">' + ic('next') + '</button></div><div id="ycard"></div></div>' +
      '<div class="card" style="margin-top:10px"><h3>' + ic('rise') + 'Rise and fall: each franchise’s final standing by season</h3><div class="ybar"><label class="sel-lbl" for="co">Franchise</label><select id="co" aria-label="Franchise">' + OL.map(function (o) { return '<option value="' + o.id + '">' + esc(o.label) + ' (' + o.first + '\u2013' + (o.last === 2026 ? 'now' : o.last) + ')</option>'; }).join('') + '</select></div><div id="chartbox"></div></div>';
    document.getElementById('yr').onchange = function (e) { setYear(e.target.value === 'all' ? 'all' : +e.target.value, false); };
    var yc = document.getElementById('ycard');
    yc.addEventListener('click', function (e) { var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); });
    yc.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); } });
    document.getElementById('yprev').onclick = function () { setYear(curYear === 'all' ? 2026 : Math.max(2007, curYear - 1)); };
    document.getElementById('ynext').onclick = function () { if (curYear !== 'all') setYear(curYear === 2026 ? 'all' : curYear + 1); };
    var co = document.getElementById('co'); co.value = charOwner; co.onchange = function () { charOwner = co.value; chart(); };
    document.getElementById('chartbox').addEventListener('click', function (e) { var c = e.target.closest('.dot'); if (c) setYear(+c.dataset.y, false); });
    setYear(curYear); chart();
  }

  /* ---------- Founding Six: franchises that played every season since 2007 ---------- */
  var OG = {}, ogFilter = 'all';
  function ogInit() { D.records.forEach(function (r) { if (r.seasons === 20 && r.first === 2007) OG[r.owner] = 1; }); }
  var OG_TIP = 'Founding member \u00b7 all 20 seasons (2007\u20132026)';
  function ogb(id) { return OG[id] ? '<span class="ogb" title="' + OG_TIP + '" aria-label="' + OG_TIP + '">OG</span>' : ''; }
  function ogPass(id) { return ogFilter === 'all' || (ogFilter === 'og' ? !!OG[id] : !OG[id]); }
  /* name + logo with the OG badge, for Owners & Trophies */
  function flo(id) { return wl(id, nm(id, null, true) + ogb(id)); }
  function ogBanner() {
    var ids = Object.keys(OG).sort(function (a, b) { return ringOf(b) - ringOf(a) || O[a].label.localeCompare(O[b].label); });
    var rec = {}; D.records.forEach(function (r) { rec[r.owner] = r; });
    function agg(list) { var w = 0, l = 0, t = 0, ti = 0; list.forEach(function (id) { var r = rec[id]; w += r.w; l += r.l; t += r.t; ti += r.titles; }); return { w: w, l: l, t: t, ti: ti, pct: UI.pct((w + t / 2) / (w + l + t)) }; }
    var all = D.records.map(function (r) { return r.owner; });
    var A = agg(ids), B = agg(all.filter(function (id) { return !OG[id]; }));
    var hw = 0, hl = 0, ht = 0;
    D.h2h.forEach(function (p) { var ao = !!OG[p.a], bo = !!OG[p.b]; if (ao === bo) return; if (ao) { hw += p.aw; hl += p.bw; } else { hw += p.bw; hl += p.aw; } ht += p.t; });
    var nRest = all.length - ids.length;
    return '<div class="card f6" id="f6"><div class="f6-h"><span class="ogb big" aria-hidden="true">OG</span><h3>The Founding Six</h3></div>' +
      '<p class="f6-p">Six franchises have played every single season since Day 1, 2007\u20132026.</p>' +
      '<div class="f6-chips">' + ids.map(function (id) { var t = rec[id].titles; return '<button type="button" class="f6-c" data-og="' + id + '" title="' + esc(O[id].label) + ': ' + t + ' title' + (t === 1 ? '' : 's') + '">' + logo(id) + '<b>' + esc(O[id].label) + '</b><span class="f6-t">' + t + '\u00d7\u2605</span></button>'; }).join('') + '</div>' +
      '<div class="f6-stats">' +
        '<div class="f6-s"><div class="k">' + ic('trophy') + 'Championships</div><div class="v">' + A.ti + ' of ' + (A.ti + B.ti) + '</div><div class="s">won by the Founding Six \u00b7 ' + B.ti + ' by the other ' + nRest + ' franchises</div></div>' +
        '<div class="f6-s"><div class="k">' + ic('users') + 'Combined regular-season record</div><div class="v">' + rec2(A) + ' <small>' + A.pct + '</small></div><div class="s">Founding Six \u00b7 The Riff-Raff (' + nRest + '): ' + rec2(B) + ', ' + B.pct + '</div></div>' +
        '<div class="f6-s"><div class="k">' + ic('swap') + 'Head-to-head: Founding Six vs The Riff-Raff</div><div class="v">' + hw + '\u2013' + hl + (ht ? '\u2013' + ht : '') + '</div><div class="s">Founding Six wins\u2013losses' + (ht ? '\u2013ties' : '') + ' in games between the two groups</div></div>' +
      '</div></div>';
  }
  function rec2(x) { return x.w + '\u2013' + x.l + (x.t ? '\u2013' + x.t : ''); }
  function ogFilterBar() {
    var n = D.records.length, no = Object.keys(OG).length;
    return '<div class="ogf" role="group" aria-label="Show franchises">' + [['all', 'All ' + n], ['og', 'The ' + no + ' OGs (2007\u2013now)'], ['rest', 'The Riff-Raff (' + (n - no) + ')']].map(function (x) {
      return '<button type="button" class="ogf-b" data-ogf="' + x[0] + '" aria-pressed="' + (ogFilter === x[0] ? 'true' : 'false') + '">' + x[1] + '</button>'; }).join('') + '</div>';
  }

  /* ---------- tab 2: owners & trophies ---------- */
  /* owner switcher: every franchise in the Almanac, A\u2013Z by name */
  function swFor(id, back) {
    var list = OL.slice().sort(function (a, b) { return a.label.localeCompare(b.label); });
    return { sw: { cur: id, label: 'Switch franchise', pick: function (i) { franchiseDrawer(i, back); }, items: list.map(function (o) { return { id: o.id, html: fl(o.id), sub: o.first + '\u2013' + (o.last === 2026 ? 'now' : o.last) }; }) } };
  }
  function franchiseDrawer(id, back) {
    back = back && back.y && back.q ? back : null;
    var o = O[id], R = D.records.filter(function (r) { return r.owner === id; })[0], rk = D.rankings.rows.filter(function (r) { return r.owner === id; })[0];
    var rows = D.season_rows.filter(function (r) { return r.owner === id; }), bb = D.boom_bust.rows.filter(function (r) { return r.owner === id; })[0];
    var g = R.w + R.l + R.t;
    var h = '<div class="lead">' + kv('trophy', 'Championships won', R.titles, R.runner_ups + ' runner-up') + kv('flag', 'Playoff appearances', R.playoffs, 'of ' + R.seasons + ' seasons') + kv('up', 'Regular-season win percentage', UI.pct((R.w + R.t / 2) / g), rec(R.w, R.l, R.t) + ' regular season') +
      kv('star', 'All-time franchise ranking', rk ? '#' + rk.rank : '\u2014', rk ? 'Score ' + rk.score : 'Not ranked') + '</div>';
    h += nemCards(id);
    h += '<p class="note" style="margin-top:8px">' + ic('users') + '<span>Managers: ' + o.runs.map(function (r) { return esc(r.who) + ' (' + (r.frm === r.to ? r.frm : r.frm + '\u2013' + (r.to === 2026 ? 'now' : r.to)) + ')'; }).join(' \u2192 ') + '</span></p>';
    h += '<h3 style="margin-top:12px">' + ic('cal') + 'Year by year: final standing each season</h3><div class="fin">' + rows.map(function (r) {
      return '<div class="' + (r.champion ? 'ti' : r.runner_up ? 'ru' : '') + (r.season === 2026 ? ' live' : '') + '" title="' + esc(r.season + ': ' + rec(r.w, r.l, r.t) + ', ' + UI.f1(r.pf) + ' PF') + '"><b>' + r.finish + '' + '</b>' + r.season + (r.champion ? ' \u2605' : r.runner_up ? ' \u25cf' : '') + '</div>';
    }).join('') + '</div>' + UI.note('\u2605 champion, \u25cf runner-up. Finish is the CBS final standing; 2026 is the standing so far.');
    var pairs = D.h2h.filter(function (p) { return p.a === id || p.b === id; }).map(function (p) { var mineA = p.a === id; return { opp: mineA ? p.b : p.a, w: mineA ? p.aw : p.bw, l: mineA ? p.bw : p.aw, t: p.t, pf: mineA ? p.apf : p.bpf, pa: mineA ? p.bpf : p.apf }; });
    pairs.sort(function (a, b) { return (b.w + b.l + b.t) - (a.w + a.l + a.t) || a.opp.localeCompare(b.opp); });
    h += '<h3 style="margin-top:12px">' + ic('swap') + 'Head-to-head record against every opponent</h3>' + UI.table([{ l: 'Opponent' }, { l: 'W\u2013L', n: 1 }, { l: 'Win %', n: 1 }, { l: 'Points scored\u2013allowed per game', n: 1 }], pairs.map(function (p) {
      var n = p.w + p.l + p.t; return '<tr><td>' + fl(p.opp) + '</td><td class="n">' + rec(p.w, p.l, p.t) + '</td><td class="n">' + UI.pct((p.w + p.t / 2) / n) + '</td><td class="n">' + UI.f1(p.pf / n) + '\u2013' + UI.f1(p.pa / n) + '</td></tr>';
    }).join(''));
    if (bb) h += '<h3 style="margin-top:12px">' + ic('bolt') + 'Highest and lowest single-game scores</h3><div class="lead">' + kv('up', 'Highest single-game score', UI.f1(bb.ceil), bb.ceil_season + ' Wk ' + bb.ceil_week) + kv('down', 'Lowest single-game score', UI.f1(bb.floor), bb.floor_season + ' Wk ' + bb.floor_week) + kv('swap', 'Biggest jump between back-to-back games', bb.swing ? UI.f1(bb.swing.swing) : '\u2014', bb.swing ? bb.swing.season + ' Wk ' + bb.swing.from_week + '\u2192' + bb.swing.to_week : '') + '</div>';
    var fm = UI.open(fl(id) + ' <small class="mute">' + o.first + '\u2013' + (o.last === 2026 ? 'now' : o.last) + '</small>', h, null, swFor(id, back));
    if (back && fm) {
      var fb = fm.querySelector('#dlg-b'); fb.insertAdjacentHTML('afterbegin', '<p class="pp-backrow"><button type="button" class="btn" id="pp-back">\u2190 Back to the ' + back.y + ' ' + back.q + ' edition</button></p>');
      fb.querySelector('#pp-back').onclick = function () { openPaper(back.y, back.q); };
    }
  }
  function tabOWN(host) {
    var sub = 'rank', box = document.createElement('div'), top = document.createElement('div'), fbar = document.createElement('div');
    host.appendChild(top); host.appendChild(fbar);
    top.innerHTML = ogBanner();
    top.addEventListener('click', function (e) { var b = e.target.closest('.f6-c'); if (b) franchiseDrawer(b.dataset.og); });
    function drawFilter() { fbar.innerHTML = ogFilterBar(); }
    drawFilter();
    fbar.addEventListener('click', function (e) { var b = e.target.closest('.ogf-b'); if (!b) return; ogFilter = b.dataset.ogf; drawFilter(); draw(); fbar.querySelector('[data-ogf="' + ogFilter + '"]').focus(); });
    host.appendChild(UI.pills([{ id: 'rank', label: 'Historical rankings', icon: 'star' }, { id: 'case', label: 'Trophy case & droughts', icon: 'trophy' }, { id: 'all', label: 'All-time records', icon: 'users' }, { id: 'nem', label: 'Nemesis & playoff clutch', icon: 'flame' }], sub, function (id) { sub = id; draw(); }, 'Owner views'));
    host.appendChild(box);
    box.addEventListener('click', function (e) { var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); } });
    function row(id, cells) { return '<tr class="row' + (me(O[id].label) ? ' me' : '') + '" data-id="' + id + '" tabindex="0">' + cells + '</tr>'; }
    function draw() {
      var h = '';
      if (sub === 'nem') { box.innerHTML = nemView(); return; }
      if (sub === 'rank') {
        var rk = D.rankings;
        h += '<div class="card"><h3>' + ic('star') + 'Franchise historical rankings</h3>' + UI.table([{ l: '#', n: 1 }, { l: 'Franchise' }, { l: 'Rating', n: 1, t: rk.formula }, { l: '' }, { l: 'Titles', n: 1, t: 'Championships won' }, { l: 'Title games', n: 1, t: 'Championship games reached' }, { l: 'Playoffs', n: 1 }, { l: 'Win %', n: 1 }, { l: 'Seasons', n: 1 }], rk.rows.filter(function (r) { return ogPass(r.owner); }).map(function (r) {
          return row(r.owner, '<td class="n">' + r.rank + '</td><td>' + flo(r.owner) + '</td><td class="n"><b>' + r.score.toFixed(1) + '</b></td><td style="width:90px"><div class="bar"><i style="width:' + Math.max(2, r.score) + '%"></i></div></td><td class="n">' + r.titles + '</td><td class="n">' + r.finals + '</td><td class="n">' + r.playoffs + '</td><td class="n">' + UI.pct(r.win_pct) + '</td><td class="n">' + r.seasons + '</td>');
        }).join(''), { label: 'Franchise historical rankings: best all-time franchises, 2007\u20132025' }) +
          '<details style="margin-top:8px"><summary class="mini" style="cursor:pointer;min-height:36px;display:flex;align-items:center">How the score works</summary><p class="mini" style="margin-top:6px">' + esc(rk.formula) + '</p></details>' + UI.note('Tap a row for the franchise deep-dive. 2007\u20132025 completed seasons only; franchises with fewer seasons are ranked on the seasons they played, so read short tenures with care.') + '</div>';
      } else if (sub === 'case') {
        var dr = D.droughts, act = {}; dr.forEach(function (r) { act[r.owner] = r; });
        h += '<div class="card"><h3>' + ic('trophy') + 'Trophy case and championship drought tracker</h3>' + UI.table([{ l: 'Franchise' }, { l: 'Titles', n: 1, t: 'Championships won' }, { l: 'Runner-up', t: 'Lost in the championship game', n: 1 }, { l: 'Playoffs', n: 1 }, { l: 'Last title', n: 1 }, { l: 'Title drought', t: 'Completed seasons since the last championship', n: 1, t: 'Completed seasons since the last title (or since joining)' }, { l: 'Last playoff', n: 1 }], dr.filter(function (r) { return ogPass(r.owner); }).map(function (r) {
          return row(r.owner, '<td>' + flo(r.owner) + '</td><td class="n">' + r.titles + '</td><td class="n">' + r.runner_ups + '</td><td class="n">' + r.playoffs + '/' + r.seasons + '</td><td class="n">' + (r.last_title || 'Never') + '</td><td class="n"><b class="' + (r.never_title ? 'dn' : '') + '">' + r.title_drought + (r.never_title ? ' (never won)' : '') + '</b></td><td class="n">' + (r.last_playoff || 'None') + '</td>');
        }).join('')) + (function () { var rr = D.records.filter(function (r) { return !act[r.owner] && ogPass(r.owner); }); if (!rr.length) return ''; return '<h3 style="margin-top:14px">' + ic('users') + 'Retired franchises: titles and playoff appearances</h3>' + UI.table([{ l: 'Franchise' }, { l: 'Years' }, { l: 'Titles', n: 1, t: 'Championships won' }, { l: 'Runner-up', t: 'Lost in the championship game', n: 1 }, { l: 'Playoffs', n: 1 }], rr.map(function (r) {
          return row(r.owner, '<td>' + flo(r.owner) + '</td><td>' + r.first + '\u2013' + r.last + '</td><td class="n">' + r.titles + '</td><td class="n">' + r.runner_ups + '</td><td class="n">' + r.playoffs + '/' + r.seasons + '</td>');
        }).join('')); })() + UI.note('Drought counts completed seasons through 2025 (2026 is still being played). Playoff appearances are teams that appear in CBS playoff-week matchups.') + '</div>';
      } else {
        var rs = D.records.filter(function (r) { return ogPass(r.owner); }).sort(function (a, b) { return b.titles - a.titles || (b.w - a.w); });
        h += '<div class="card"><h3>' + ic('users') + 'All-time franchise records: wins, losses and points</h3>' + UI.table([{ l: 'Franchise' }, { l: 'Years' }, { l: 'W\u2013L\u2013T', n: 1 }, { l: 'Win %', n: 1 }, { l: 'Points per game', t: 'Average points scored per game', n: 1 }, { l: 'Points allowed per game', n: 1 }, { l: 'Titles', n: 1, t: 'Championships won' }], rs.map(function (r) {
          var g = r.w + r.l + r.t; return row(r.owner, '<td>' + flo(r.owner) + '</td><td>' + r.first + '\u2013' + (r.last === 2026 ? 'now' : r.last) + '</td><td class="n">' + rec(r.w, r.l, r.t) + '</td><td class="n">' + UI.pct((r.w + r.t / 2) / g) + '</td><td class="n">' + UI.f1(r.pf / g) + '</td><td class="n">' + UI.f1(r.pa / g) + '</td><td class="n">' + r.titles + '</td>');
        }).join('')) + UI.note('Regular season, 2007\u20132026 (2026 through Week 13). 2009\u20132014 count two games a week, so win totals run higher in those years.') + '</div>';
      }
      box.innerHTML = h;
    }
    draw();
  }

  /* ---------- tab 3: records & rivalries ---------- */
  function lbl(id, y) { return nm(id, y); }
  function gameLine(g, key) { return nm(g.owner, g.season) + ' ' + UI.f1(g.pts) + '\u2013' + UI.f1(g.opp_pts) + ' over ' + nm(g.opp, g.season); }
  function tabREC(host) {
    var sub = 'stats', box = document.createElement('div');
    host.appendChild(UI.pills([{ id: 'stats', label: 'Stats & info', icon: 'star' }, { id: 'book', label: 'Record book', icon: 'bolt' }, { id: 'h2h', label: 'Who owns whom', icon: 'swap' }, { id: 'swap', label: 'Schedule swap', icon: 'cal' }, { id: 'heart', label: 'Heartbreak', icon: 'scale' }, { id: 'ups', label: 'Upsets', icon: 'up' }, { id: 'boom', label: 'Boom / bust', icon: 'flame' }], sub, function (id) { sub = id; draw(); }, 'Records views'));
    host.appendChild(box);
    var f = D.factoids, rb = D.record_book;
    function draw() {
      var h = '';
      if (sub === 'stats') {
        var tm = f.narrowest_title_margin, ws_ = f.longest_win_streak, ls_ = f.longest_loss_streak, mp = f.most_points_missed_playoffs, hs = f.highest_scoring_loss, ta = f.biggest_turnaround;
        h = '<div class="lead">' +
          kv('scale', 'Highest score ever in a loss', UI.f1(hs.pts), nm(hs.owner, hs.season) + ' lost to ' + nm(hs.opp, hs.season) + ' (' + UI.f1(hs.opp_pts) + '), ' + ws(hs.season, hs.week)) +
          kv('down', 'Most points per game by a team that missed the playoffs', UI.f1(mp.ppg) + '<small class="mute"> / game</small>', nm(mp.owner, mp.season) + ', ' + mp.season + ' \u00b7 ' + mp.record + ' \u00b7 ' + UI.f0(mp.pf) + ' PF') +
          kv('flame', 'Longest win streak ever', ws_.length + ' games', ws_.ties.map(function (t) { return nm(t.owner, +t.from.slice(0, 4)) + ' ' + esc(t.from + ' to ' + t.to); }).join('<br>')) +
          kv('hourglass', 'Longest losing streak ever', ls_.length + ' games', ls_.ties.map(function (t) { return nm(t.owner, +t.from.slice(0, 4)) + ' ' + esc(t.from + ' to ' + t.to); }).join('<br>')) +
          kv('flag', 'Closest championship game ever', UI.f1(tm.margin) + ' pts', tm.ties.map(function (t) { return t.season + ': ' + nm(t.champion, t.season) + ' ' + esc(t.score) + ' over ' + nm(t.runner_up, t.season); }).join('<br>')) +
          kv('rise', 'Biggest one-year turnaround ever', esc(ta.label), nm(ta.owner, ta.to_season) + ': ' + esc(ta.from_rec) + ' (' + ta.from_season + ') to ' + esc(ta.to_rec) + ' (' + ta.to_season + ')') +
          f.extra.map(function (x) { return kv('star', x.label, esc(x.value), esc(x.text)); }).join('') + '</div>' +
          UI.note('Streaks count games across seasons, regular season and playoffs. 2009\u20132014 were two-games-a-week seasons. "Most points, missed playoffs" is per regular-season game, 2007\u20132020, where the playoff field is fully shown.');
      } else if (sub === 'book') {
        h = bookView();
      } else if (sub === 'h2h') {
        h = ''; box.innerHTML = '<div class="card" id="h2hc"></div>'; h2h(); return;
      } else if (sub === 'swap') {
        box.innerHTML = '<div class="card" id="swc"></div>'; swap(); return;
      } else if (sub === 'heart') {
        var hb = D.heartbreak, un = true;
        h = '<div class="grid2"><div class="card"><h3>' + ic('scale') + 'Highest scores ever by a team that lost the game</h3><ol class="lst">' + hb.highest_losing.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.loser, g.season) + ' lost to ' + nm(g.winner, g.season) + '<span class="sm">' + ws(g.season, g.week) + (g.post ? ' \u00b7 playoffs' : '') + ' \u00b7 by ' + UI.f1(g.margin) + '</span></span><span class="big">' + UI.f1(g.lp) + '</span></li>'; }).join('') + '</ol></div>' +
          '<div class="card"><h3>' + ic('hourglass') + 'Closest games ever (smallest margins of victory)</h3><ol class="lst">' + hb.closest.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.owner, g.season) + ' over ' + nm(g.opp, g.season) + '<span class="sm">' + ws(g.season, g.week) + (g.post ? ' \u00b7 playoffs' : '') + ' \u00b7 ' + UI.f1(g.pts) + '\u2013' + UI.f1(g.opp_pts) + '</span></span><span class="big">' + UI.f1(g.margin) + '</span></li>'; }).join('') + '</ol></div></div>' +
          '<div class="card" style="margin-top:10px"><h3>' + ic('down') + 'Unluckiest seasons: scored a lot of points but won few games</h3><ol class="lst">' + hb.unlucky.map(function (g, i) { return luck(g, i); }).join('') + '</ol><h3 style="margin-top:12px">' + ic('up') + 'Luckiest schedules</h3><ol class="lst">' + hb.lucky.map(function (g, i) { return luck(g, i); }).join('') + '</ol>' + UI.note(hb.note + ' Luck = actual wins minus expected wins; it is a record-versus-scoring measure, not a judgment of lineup moves.') + '</div>';
      } else if (sub === 'ups') {
        var u = D.upsets;
        h = '<div class="grid2"><div class="card"><h3>' + ic('up') + 'Biggest regular-season upsets ever (worst record beat best record)</h3><ol class="lst">' + u.season.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.winner, g.season) + ' (' + esc(g.w_rec) + ') beat ' + nm(g.loser, g.season) + ' (' + esc(g.l_rec) + ')<span class="sm">' + ws(g.season, g.week) + ' \u00b7 ' + UI.f1(g.wp) + '\u2013' + UI.f1(g.lp) + '</span></span><span class="big">+' + Math.round(g.gap * 100) + '</span></li>'; }).join('') + '</ol></div>' +
          '<div class="card"><h3>' + ic('trophy') + 'Biggest playoff upsets ever (lowest seed beat highest seed)</h3><ol class="lst">' + u.playoff.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.winner, g.season) + ' (seed ' + g.w_seed + ') beat ' + nm(g.loser, g.season) + ' (seed ' + g.l_seed + ')<span class="sm">' + ws(g.season, g.week) + ' \u00b7 ' + UI.f1(g.wp) + '\u2013' + UI.f1(g.lp) + '</span></span><span class="big">' + g.gap + '</span></li>'; }).join('') + '</ol></div></div>' + UI.note(u.note + ' The number on the right is the win-percentage gap in points (regular season) or the seed gap (playoffs).');
      } else {
        h = boomView(); box.innerHTML = h; bindBoom(); return;
      }
      box.innerHTML = h;
    }
    function luck(g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.owner, g.season) + ', ' + g.season + '<span class="sm">' + rec(g.w, g.l, g.t) + ' with the #' + g.pf_rank + ' scoring offense \u00b7 all-play expected ' + g.exp_w.toFixed(1) + ' wins</span></span><span class="big ' + (g.diff < 0 ? 'dn' : 'up') + '">' + (g.diff > 0 ? '+' : '') + g.diff.toFixed(1) + '</span></li>'; }
    var bookMode = 'ppg';
    function bookView() {
      var th = D.team_highs, wk = th.week, lo = D.weeks.lows;
      var s = (bookMode === 'ppg' ? th.season_ppg : th.season_total);
      return '<div class="lead">' + kv('bolt', 'Most points scored in a single game ever', UI.f1(rb.high.pts), nm(rb.high.owner, rb.high.season) + ' \u00b7 ' + ws(rb.high.season, rb.high.week)) + kv('down', 'Fewest points scored in a single game ever', UI.f1(rb.low.pts), nm(rb.low.owner, rb.low.season) + ' \u00b7 ' + ws(rb.low.season, rb.low.week)) +
        kv('boom', 'Biggest blowout ever (largest margin of victory)', UI.f1(rb.biggest_blowout.margin), nm(rb.biggest_blowout.owner, rb.biggest_blowout.season) + ' ' + UI.f1(rb.biggest_blowout.pts) + '\u2013' + UI.f1(rb.biggest_blowout.opp_pts) + ', ' + ws(rb.biggest_blowout.season, rb.biggest_blowout.week)) +
        kv('scale', 'Closest game ever (smallest margin)', UI.f1(rb.closest_finish.margin), nm(rb.closest_finish.owner, rb.closest_finish.season) + ' over ' + nm(rb.closest_finish.opp, rb.closest_finish.season) + ', ' + ws(rb.closest_finish.season, rb.closest_finish.week)) + '</div>' +
        '<div class="grid2" style="margin-top:10px"><div class="card"><h3>' + ic('bolt') + 'Most points scored by a team in a single game (all-time top list)</h3><ol class="lst">' + wk.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.owner, g.season) + '<span class="sm">' + ws(g.season, g.week) + ' vs ' + nm(g.opp, g.season) + ' (' + UI.f1(g.opp_pts) + ')</span></span><span class="big">' + UI.f1(g.pts) + '</span></li>'; }).join('') + '</ol></div>' +
        '<div class="card"><h3>' + ic('trophy') + 'Highest-scoring team seasons ever</h3><div class="pills" role="group" aria-label="Season measure"><button type="button" class="pill-b" data-bm="ppg" aria-pressed="' + (bookMode === 'ppg') + '">Per game</button><button type="button" class="pill-b" data-bm="tot" aria-pressed="' + (bookMode === 'tot') + '">Total points</button></div><ol class="lst">' + s.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.owner, g.season) + ', ' + g.season + (g.live ? ' (live)' : '') + '<span class="sm">' + g.rec + ' \u00b7 ' + g.g + ' games \u00b7 ' + (bookMode === 'ppg' ? UI.f0(g.pf) + ' total' : UI.f1(g.ppg) + ' per game') + '</span></span><span class="big">' + (bookMode === 'ppg' ? UI.f1(g.ppg) : UI.f0(g.pf)) + '</span></li>'; }).join('') + '</ol>' + UI.note(th.note) + '</div></div>' +
        '<div class="grid2" style="margin-top:10px"><div class="card"><h3>' + ic('down') + 'Fewest points scored by a team in a single game (all-time low list)</h3><ol class="lst">' + lo.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + nm(g.owner, g.season) + '<span class="sm">' + ws(g.season, g.week) + ' vs ' + nm(g.opp, g.season) + '</span></span><span class="big">' + UI.f1(g.pts) + '</span></li>'; }).join('') + '</ol>' + UI.note('Zero-point bye rows, such as the 2012 TBA 0.0 entries, are not counted.') + '</div>' +
        '<div class="card"><h3>' + ic('helmet') + 'Highest-scoring player in a single game (2026 starters only)</h3><ol class="lst">' + D.player_highs.rows.map(function (g, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + esc(g.player) + ' <span class="mini">' + esc(g.nfl) + '</span><span class="sm">' + nm(g.owner, 2026) + ' \u00b7 Week ' + g.week + ' starter</span></span><span class="big">' + UI.f1(g.pts) + '</span></li>'; }).join('') + '</ol>' + UI.note(D.player_highs.note) + '</div></div>';
    }
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-bm]'); if (b) { bookMode = b.dataset.bm; box.innerHTML = bookView(); } });
    var boomSort = 'ceil';
    function boomView() {
      var rows = D.boom_bust.rows.slice();
      var key = { ceil: function (r) { return -r.ceil; }, floor: function (r) { return -r.floor; }, sd: function (r) { return -r.sd; }, swing: function (r) { return r.swing ? -r.swing.swing : 0; } }[boomSort];
      rows.sort(function (a, b) { return key(a) - key(b); });
      return '<div class="card"><h3>' + ic('flame') + 'Boom or bust: each franchise’s highest and lowest single-game scores</h3><div class="pills" role="group" aria-label="Sort by">' + [['ceil', 'Highest single-game score'], ['floor', 'Highest lowest-game score (best floor)'], ['sd', 'Most up-and-down scoring'], ['swing', 'Biggest jump between back-to-back games']].map(function (x) { return '<button type="button" class="pill-b" data-bs="' + x[0] + '" aria-pressed="' + (boomSort === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        UI.table([{ l: 'Franchise' }, { l: 'Highest game', t: 'Highest single-game score', n: 1 }, { l: 'Lowest game', t: 'Lowest single-game score', n: 1 }, { l: 'Average', t: 'Average single-game score', n: 1 }, { l: 'Swing', t: 'Standard deviation of single-game scores: higher means more up-and-down', n: 1, t: 'Standard deviation of weekly scores' }, { l: 'Biggest week-to-week swing', n: 1 }], rows.map(function (r) {
          return '<tr class="row" data-id="' + r.owner + '" tabindex="0"><td>' + fl(r.owner) + '</td><td class="n">' + UI.f1(r.ceil) + ' <span class="mini">' + r.ceil_season + ' W' + r.ceil_week + '</span></td><td class="n">' + UI.f1(r.floor) + ' <span class="mini">' + r.floor_season + ' W' + r.floor_week + '</span></td><td class="n">' + UI.f1(r.avg) + '</td><td class="n">' + UI.f1(r.sd) + '</td><td class="n">' + (r.swing ? UI.f1(r.swing.swing) + ' <span class="mini">' + r.swing.season + ' W' + r.swing.from_week + '\u2192' + r.swing.to_week + '</span>' : '\u2014') + '</td></tr>';
        }).join('')) + UI.note(D.boom_bust.note) + '</div>';
    }
    function bindBoom() { /* delegated below */ }
    box.addEventListener('click', function (e) { var b = e.target.closest('[data-bs]'); if (b) { boomSort = b.dataset.bs; box.innerHTML = boomView(); return; } var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var r = e.target.closest('tr.row'); if (r) franchiseDrawer(r.dataset.id); } });
    /* H2H matrix */
    var pairMap = {}, A_ = null, B_ = null;
    D.h2h.forEach(function (p) { pairMap[p.a + '|' + p.b] = p; });
    function pair(a, b) { return pairMap[a + '|' + b] || pairMap[b + '|' + a] || null; }
    function h2h() {
      var c = document.getElementById('h2hc'), ids = OL.map(function (o) { return o.id; });
      if (!A_) { A_ = ids.filter(function (i) { return me(O[i].label); })[0] || ids[0]; B_ = ids.filter(function (i) { return i !== A_; })[0]; }
      var head = '<tr><th></th>' + ids.map(function (i) { return '<th title="' + esc(O[i].label) + '">' + esc(short(i)) + '</th>'; }).join('') + '</tr>';
      var body = ids.map(function (a) {
        return '<tr><th title="' + esc(O[a].label) + '">' + esc(short(a)) + '</th>' + ids.map(function (b) {
          if (a === b) return '<td class="diag"></td>';
          var p = pair(a, b); if (!p) return '<td><button type="button" disabled aria-label="No games">\u2013</button></td>';
          var w = p.a === a ? p.aw : p.bw, l = p.a === a ? p.bw : p.aw;
          return '<td><button type="button" data-a="' + a + '" data-b="' + b + '" class="' + (w > l ? 'w' : w < l ? 'l' : 'e') + ((a === A_ && b === B_) ? ' sel1' : '') + '" aria-label="' + esc(O[a].label + ' vs ' + O[b].label + ' ' + w + ' to ' + l) + '">' + w + '-' + l + '</button></td>';
        }).join('') + '</tr>';
      }).join('');
      var opts = function (v) { return ids.map(function (i) { return '<option value="' + i + '"' + (i === v ? ' selected' : '') + '>' + esc(O[i].label) + '</option>'; }).join(''); };
      c.innerHTML = '<h3>' + ic('swap') + 'Who owns whom: all-time head-to-head record between every pair of franchises</h3><div class="sel"><label class="sel-lbl" for="ha">Franchise</label><select id="ha">' + opts(A_) + '</select><span class="mini">vs</span><select id="hb" aria-label="Opponent">' + opts(B_) + '</select></div><div id="hd"></div>' +
        '<div class="tw" style="margin-top:10px"><table class="mx" aria-label="Head-to-head matrix: row franchise wins to column franchise wins">' + head + body + '</table></div>' + UI.note('Cell = row franchise\u2019s wins\u2013losses against the column franchise, 2007\u20132026, regular season and playoffs. Green = winning record, red = losing. A dash means the two never overlapped. 2009\u20132014 count two games a week.');
      detail();
      c.querySelector('.mx').addEventListener('click', function (e) { var b = e.target.closest('button[data-a]'); if (b) { A_ = b.dataset.a; B_ = b.dataset.b; h2h(); document.getElementById('hd').scrollIntoView({ block: 'nearest' }); } });
      c.querySelector('#ha').onchange = function (e) { A_ = e.target.value; if (A_ === B_) B_ = ids.filter(function (i) { return i !== A_; })[0]; h2h(); };
      c.querySelector('#hb').onchange = function (e) { B_ = e.target.value; if (A_ === B_) A_ = ids.filter(function (i) { return i !== B_; })[0]; h2h(); };
    }
    function detail() {
      var hd = document.getElementById('hd'), p = pair(A_, B_);
      if (!p) { hd.innerHTML = '<p class="mute">These two franchises never played each other.</p>'; return; }
      var f = p.a === A_, aw = f ? p.aw : p.bw, bw = f ? p.bw : p.aw, apf = f ? p.apf : p.bpf, bpf = f ? p.bpf : p.apf, sa = f ? p.sa : p.sb, sb = f ? p.sb : p.sa, n = aw + bw + p.t;
      var bl = p.blow, cl = p.close;
      hd.innerHTML = '<div class="card" style="background:#0b1730"><div class="vs"><div class="nm">' + fl(A_) + '</div><div class="big">' + aw + '\u2013' + bw + (p.t ? '\u2013' + p.t : '') + '</div><div class="nm">' + fl(B_) + '</div></div>' +
        '<div class="lead" style="margin-top:8px">' + kv('flame', 'Longest win streak ever', esc(UI.name(lab(A_))) + ' ' + sa + ' \u00b7 ' + esc(lab(B_)) + ' ' + sb, 'Consecutive games in the series') + kv('boom', 'Biggest blowout ever (largest margin of victory)', bl ? UI.f1(bl.margin) : '\u2014', bl ? nm(bl.w, bl.season) + ' ' + UI.f1(bl.pts) + '\u2013' + UI.f1(bl.opp_pts) + ', ' + ws(bl.season, bl.week) : '') + kv('scale', 'Closest game between these two', cl ? UI.f1(cl.margin) : '\u2014', cl ? nm(cl.w, cl.season) + ' ' + UI.f1(cl.pts) + '\u2013' + UI.f1(cl.opp_pts) + ', ' + ws(cl.season, cl.week) : '') + kv('bolt', 'Average points per game, head-to-head', UI.f1(apf / n) + ' to ' + UI.f1(bpf / n), n + ' meetings, points per game') + '</div></div>';
      hd.innerHTML += receiptCard(A_, B_, p, aw, bw); bindReceipt();
    }
    draw();
  }

  var TABS;
  function start() {
    Z = window.Z; UI = window.UI; esc = UI.esc; ic = UI.ic;
    UI.fetchJSON(Z.BASE + 'data/almanac.json').then(function (j) { D = j; return Z.Foot.load(document.getElementById('foot')); }).then(function () { init(); }).catch(function (e) {
      var s = document.getElementById('status'); s.hidden = false; s.className = 'err'; s.textContent = 'Could not load the almanac data. ' + e.message;
    });
  }
  function init() {
    if (D.status !== 'ready') { var s = document.getElementById('status'); s.hidden = false; s.className = 'wait'; s.innerHTML = UI.ic('hourglass') + '<div><b>Almanac loading from the archive</b><span>The 2007\u20132026 history is being added.</span></div>'; return; }
    var fnOwner = {}; (window.Z.Foot.notes || []).forEach(function (n) { fnOwner[n.owner] = n.id; });
    D.owners.forEach(function (o) { o.fn = fnOwner[o.id] || null; O[o.id] = o; });
    ogInit();
    OL = D.owners.slice().sort(function (a, b) { return a.first - b.first || a.id.localeCompare(b.id, 'en', { numeric: true }); });
    charOwner = (OL.filter(function (o) { return me(o.label); })[0] || OL[0]).id;
    var champs = D.trophies.length;
    document.getElementById('hero-stats').innerHTML = '<span><b>' + D.seasons_covered.replace('\u2013', '\u2013') + '</b> seasons</span><span><b>' + D.games.toLocaleString('en-US') + '</b> games</span><span><b>' + champs + '</b> champions crowned</span><span><b>' + D.owners.length + '</b> franchises</span>';
    TABS = UI.tabs(document.getElementById('tabhost'), [{ id: 'tl', label: 'Timeline & headlines', icon: 'cal' }, { id: 'own', label: 'Owners & trophies', icon: 'trophy' }, { id: 'rec', label: 'Records & rivalries', icon: 'swap' }]);
    tabTL(document.getElementById('pn-tl')); banners(); tabOWN(document.getElementById('pn-own')); tabREC(document.getElementById('pn-rec'));
    document.getElementById('notes-l').innerHTML = D.notes.map(function (n) { return '<li>' + esc(n.text) + '</li>'; }).join('');
    document.documentElement.setAttribute('data-ready', '1');
  }
  run(start);
})();
