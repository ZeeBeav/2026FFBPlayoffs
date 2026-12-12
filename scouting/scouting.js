(function () {
  'use strict';
  var Z, UI, esc, ic, D, O = {}, OL = [];
  var POS = ['QB', 'RB', 'WR', 'TE', 'K', 'DST'], PC = { QB: '#ff7a85', RB: '#4fd1a5', WR: '#7cc4ff', TE: '#ffb81c', K: '#c79bff', DST: '#9bb0cc' };
  function run(fn) { if (window.Z && window.UI) fn(); else document.addEventListener('z-ready', function () { setTimeout(function () { run(fn); }, 0); }, { once: true }); }
  function lab(id, season) { var o = O[id]; if (!o) return '?'; if (season) for (var i = 0; i < o.runs.length; i++) if (season >= o.runs[i].frm && season <= o.runs[i].to) return o.runs[i].who; return o.label; }
  function me(s) { return s === 'Pete'; }
  var LOGO = { f2: 'EBris.png', f3: 'Franco.png', f5: 'Camp.png', f6: 'Achane.png', f7: 'Cajun.png', f10: 'Twitchy.png', f14: 'Easy.png', f15: 'Whole.png', f20: 'Bijan.png', f21: 'Coolers.gif', f23: 'Calmer.png', f24: 'Kayvon.png' };
  function logo(id) {
    var o = O[id]; if (!o) return '';
    if (LOGO[id]) return '<img class="tlogo" src="../assets/logos/' + LOGO[id] + '" alt="" width="22" height="22" decoding="async">';
    var mono = o.label.replace(/[^A-Za-z]/g, '').slice(0, 2).toUpperCase();
    return '<span class="tlogo mono" aria-hidden="true">' + esc(mono) + '</span>';
  }
  function wl(id, html) { return '<span class="who">' + logo(id) + html + '</span>'; }
  function nm(id, season, fnref) { var l = lab(id, season), r = fnref && O[id] && O[id].fn ? Z.Foot.ref(O[id].fn) : ''; return '<span class="own' + (me(l) ? ' me' : '') + '">' + esc(l) + '</span>' + r; }
  function fl(id) { return wl(id, nm(id, null, true)); }
  function kv(icon, k, v, s, cls) { return '<div class="kv ' + (cls || '') + '"><div class="k">' + ic(icon) + esc(k) + '</div><div class="v">' + v + '</div>' + (s ? '<div class="s">' + s + '</div>' : '') + '</div>'; }
  function money(x) { return '$' + UI.f0(x); }
  function ws(y, w) { return y + (w ? ' Wk ' + w : ''); }

  function tidbits() {
    var t = D.tidbits, pk = function (x) { return 'Rd ' + x.round + ', pick ' + x.pick + ' (#' + x.overall + ')'; };
    var tie = function (x) { return x.ties && x.ties.length ? ' \u00b7 also #' + x.overall + ': ' + x.ties.map(function (q) { return esc(q.player) + ' (' + q.season + ')'; }).join(', ') : ''; };
    var items = [
      ['qb', 'Earliest quarterback ever drafted', esc(t.earliest_qb.player), nm(t.earliest_qb.owner, t.earliest_qb.season) + ' \u00b7 ' + t.earliest_qb.season + ' \u00b7 ' + pk(t.earliest_qb) + tie(t.earliest_qb)],
      ['te', 'Earliest tight end ever drafted', esc(t.earliest_te.player), nm(t.earliest_te.owner, t.earliest_te.season) + ' \u00b7 ' + t.earliest_te.season + ' \u00b7 ' + pk(t.earliest_te) + tie(t.earliest_te)],
      ['k', 'Earliest kicker ever drafted', esc(t.earliest_k.player), nm(t.earliest_k.owner, t.earliest_k.season) + ' \u00b7 ' + t.earliest_k.season + ' \u00b7 ' + pk(t.earliest_k) + tie(t.earliest_k)],
      ['dst', 'Earliest defense (D/ST) ever drafted', esc(t.earliest_dst.player), nm(t.earliest_dst.owner, t.earliest_dst.season) + ' \u00b7 ' + t.earliest_dst.season + ' \u00b7 ' + pk(t.earliest_dst) + tie(t.earliest_dst)],
      ['dollar', 'Biggest single FAB bid ever', money(t.biggest_bid.amt), esc(t.biggest_bid.player) + ' \u00b7 ' + nm(t.biggest_bid.owner, t.biggest_bid.season) + ' \u00b7 ' + ws(t.biggest_bid.season, t.biggest_bid.week)],
      ['gavel', 'Most winning FAB claims ever', t.most_active.n, nm(t.most_active.owner) + ' \u00b7 2014\u20132026'],
      ['coin', 'Most $0\u2013$1 FAB claims ever', t.most_cheap.n, nm(t.most_cheap.owner) + ' \u00b7 2014\u20132026'],
      ['flame', 'Fastest to spend $100 of FAB budget', '$' + t.fastest_burn.total + ' by Wk ' + t.fastest_burn.week, nm(t.fastest_burn.owner, t.fastest_burn.season) + ' \u00b7 ' + t.fastest_burn.season + ' \u00b7 $100 in the first ' + t.fastest_burn.days + ' days after Sept 1']];
    document.getElementById('tidbits').innerHTML = items.map(function (x) { return '<div class="tbit" role="listitem">' + kv(x[0], x[1], x[2], x[3]) + '</div>'; }).join('');
  }

  function heat(id) {
    var d = D.draft[id], R = D.rounds, mx = 1;
    POS.forEach(function (p) { d.grid[p].forEach(function (v) { if (v > mx) mx = v; }); });
    var h = '<div class="heat" style="--cols:' + R + '" role="img" aria-label="Positions drafted by round"><div class="hr"><span></span>';
    for (var r = 1; r <= R; r++) h += '<span class="hh">' + r + '</span>';
    h += '</div>';
    POS.forEach(function (p) {
      h += '<div class="hr"><span class="hl" style="color:' + PC[p] + '">' + (p === 'DST' ? 'D/ST' : p) + '</span>';
      d.grid[p].forEach(function (v, i) { h += '<span class="hc" title="' + p + ', round ' + (i + 1) + ': ' + v + ' picks" style="' + (v ? 'background:' + PC[p] + ';opacity:' + (0.28 + 0.72 * v / mx).toFixed(2) : '') + '">' + (v || '') + '</span>'; });
      h += '</div>';
    });
    return h + '</div>';
  }
  function ownerDrawer(id) {
    var d = D.draft[id], f = D.fab[id], o = O[id];
    var h = '<div class="lead">' + kv('draft', 'Drafts this franchise took part in', d.seasons, d.picks + ' picks') + kv('list', 'Average round each position was drafted', ['RB', 'WR', 'QB', 'TE'].map(function (p) { return p + ' ' + (d.avg_round[p] == null ? '\u2014' : d.avg_round[p]); }).join(' \u00b7 '), 'Rounds are the average round each position is taken') +
      (f ? kv('dollar', 'Total FAB dollars spent, 2014\u20132026', money(f.spent), f.wins + ' wins in ' + f.seasons + ' seasons') + kv('coin', 'Average winning FAB bid', '$' + f.avg_win, f.cheap + ' claims at $0\u2013$1') : kv('dollar', 'FAB', 'None', 'No FAB seasons')) + '</div>';
    h += '<h3 style="margin-top:12px">' + ic('draft') + 'Which position this franchise drafts in each round</h3>' + heat(id) + UI.note('Each cell counts picks at that position in that round across every draft the franchise had. ' + (D.notes[0] || ''));
    if (d.tendencies.length) h += '<ul class="lst" style="margin-top:8px">' + d.tendencies.map(function (t) { return '<li style="grid-template-columns:minmax(0,1fr)"><span>' + esc(t) + '</span></li>'; }).join('') + '</ul>';
    if (d.loyal.length) h += '<h3 style="margin-top:12px">' + ic('users') + 'Most loyal to one NFL player: drafted or added in the most seasons</h3><ol class="lst">' + d.loyal.map(function (l, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + esc(l.player) + '<span class="sm">Drafted or added in ' + l.seasons.join(', ') + '</span></span><span class="big">' + l.n + ' yrs</span></li>'; }).join('') + '</ol>';
    if (f) {
      var tot = 0, ps = f.pos_spend; Object.keys(ps).forEach(function (k) { tot += ps[k]; });
      h += '<h3 style="margin-top:14px">' + ic('gavel') + 'FAB spending by this franchise (2014\u20132026)</h3><div class="lead">' + kv('flag', 'Share of FAB dollars spent in Weeks 1\u20133', f.early_share + '%', 'of all dollars spent in Weeks 1\u20133') + kv('bolt', 'Most FAB dollars spent in one season', money(f.max_season.spent), f.max_season.season) + '</div>';
      h += '<div style="margin-top:8px">' + POS.concat(['?']).filter(function (p) { return ps[p]; }).map(function (p) { var q = ps[p]; return '<div class="pbar hp-' + p + '"><b style="color:' + (PC[p] || 'var(--mute)') + '">' + (p === 'DST' ? 'D/ST' : p) + '</b><div class="bar"><i style="width:' + Math.max(2, 100 * q / tot) + '%"></i></div><span>' + money(q) + '</span></div>'; }).join('') + '</div>';
      var mxs = Math.max.apply(null, f.by_season.map(function (s) { return s.spent; })) || 1;
      h += '<h3 style="margin-top:10px">' + ic('cal') + 'FAB dollars spent by this franchise, season by season</h3><div class="sbars" role="img" aria-label="FAB dollars by season">' + f.by_season.map(function (s) { return '<div class="' + (s.season === 2026 ? 'live' : '') + '" title="' + s.season + ': ' + money(s.spent) + ', ' + s.wins + ' wins" style="height:' + Math.max(4, 100 * s.spent / mxs) + '%"></div>'; }).join('') + '</div><div class="xl">' + f.by_season.map(function (s) { return '<span>' + String(s.season).slice(2) + '</span>'; }).join('') + '</div>';
      h += '<h3 style="margin-top:12px">' + ic('flame') + 'How fast this franchise spends its FAB budget during a season</h3>' + burn(f.burn_curve) + UI.note('Average cumulative FAB dollars by week across completed seasons (2026 excluded). Budget: $200 is confirmed for 2026; earlier budgets are not recorded.');
      h += '<h3 style="margin-top:12px">' + ic('dollar') + 'Biggest winning FAB bids by this franchise</h3><ol class="lst">' + f.top_bids.map(function (b, i) { return '<li><span class="rk">' + (i + 1) + '</span><span>' + esc(b.player) + ' <span class="mini">' + esc(b.pos || '') + '</span><span class="sm">' + ws(b.season, b.week) + '</span></span><span class="big">' + money(b.amt) + '</span></li>'; }).join('') + '</ol>';
    }
    UI.open(fl(id) + ' <small class="mute">' + o.first + '\u2013' + (o.last === 2026 ? 'now' : o.last) + '</small>', h);
  }
  function burn(c) {
    var W = 320, H = 110, L = 28, R = 6, T = 8, B = 18, mx = 1; c.forEach(function (v) { if (v != null && v > mx) mx = v; });
    mx = Math.ceil(mx / 50) * 50;
    var x = function (i) { return L + i * (W - L - R) / 16; }, y = function (v) { return T + (1 - v / mx) * (H - T - B); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Average cumulative FAB spend by week">';
    for (var g = 0; g <= mx; g += 50) s += '<line stroke="#1a2f4f" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(g) + '" y2="' + y(g) + '"/><text x="' + (L - 4) + '" y="' + (y(g) + 3) + '" text-anchor="end">$' + g + '</text>';
    for (var w = 1; w <= 17; w += 4) s += '<text x="' + x(w - 1) + '" y="' + (H - 4) + '" text-anchor="middle">W' + w + '</text>';
    var pts = c.map(function (v, i) { return v == null ? null : x(i) + ',' + y(v); }).filter(Boolean).join(' ');
    return s + '<polyline fill="none" stroke="#ffb81c" stroke-width="2.2" points="' + pts + '"/></svg>';
  }
  function tabOWN(host) {
    host.innerHTML = '<div class="ogrid">' + OL.map(function (o) {
      var d = D.draft[o.id], f = D.fab[o.id];
      return '<button type="button" class="ocard" data-id="' + o.id + '"><span class="on' + (me(o.label) ? ' me' : '') + '">' + logo(o.id) + esc(o.label) + (o.fn ? Z.Foot.ref(o.fn) : '') + '</span><span class="os">' + o.first + '\u2013' + (o.last === 2026 ? 'now' : o.last) + ' \u00b7 ' + d.seasons + ' drafts' + (f ? ' \u00b7 ' + money(f.spent) + ' FAB' : '') + '</span><span class="ot">' + esc(d.tendencies[0] || '') + '</span></button>';
    }).join('') + '</div>' + UI.note('Tap an owner for the draft heat strip and FAB deep-dive.');
    host.addEventListener('click', function (e) { var b = e.target.closest('.ocard'); if (b) ownerDrawer(b.dataset.id); });
  }

  /* trends */
  function line(series, W, H, ymax, ylab) {
    var L = 30, R = 8, T = 10, B = 20, x = function (y) { return L + (y - 2007) * (W - L - R) / 19; }, yy = function (v) { return T + (1 - v / ymax) * (H - T - B); };
    var s = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(ylab) + '">';
    for (var g = 0; g <= ymax; g += ymax / 4) s += '<line stroke="#1a2f4f" x1="' + L + '" x2="' + (W - R) + '" y1="' + yy(g) + '" y2="' + yy(g) + '"/><text x="' + (L - 4) + '" y="' + (yy(g) + 3) + '" text-anchor="end">' + Math.round(g) + '%</text>';
    for (var y = 2007; y <= 2026; y += 3) s += '<text x="' + x(y) + '" y="' + (H - 5) + '" text-anchor="middle">' + y + '</text>';
    series.forEach(function (se) { s += '<polyline fill="none" stroke="' + se.c + '" stroke-width="2" points="' + se.pts.map(function (p) { return x(p[0]) + ',' + yy(p[1]); }).join(' ') + '"/>'; });
    return s + '</svg><div class="lg">' + series.map(function (se) { return '<span><b style="color:' + se.c + '">\u25cf</b> ' + se.n + '</span>'; }).join('') + '</div>';
  }
  function tabTR(host) {
    var sub = 'draft', box = document.createElement('div');
    host.appendChild(UI.pills([{ id: 'draft', label: 'Draft curves', icon: 'draft' }, { id: 'fab', label: 'FAB trends', icon: 'dollar' }, { id: 'hall', label: 'Hall of fame & shame', icon: 'star' }, { id: 'snip', label: 'Sniper vs big spender', icon: 'target' }, { id: 'best', label: 'Best moves', icon: 'trophy' }], sub, function (id) { sub = id; draw(); }, 'League trend views'));
    host.appendChild(box);
    function lst(items, fn) { return '<ol class="lst">' + items.map(function (x, i) { return '<li><span class="rk">' + (i + 1) + '</span>' + fn(x, i) + '</li>'; }).join('') + '</ol>'; }
    function draw() {
      var h = '', T = D.trends;
      if (sub === 'draft') {
        var ser = [['rb', 'RB', PC.RB], ['wr', 'WR', PC.WR], ['qb', 'QB', PC.QB], ['te', 'TE', PC.TE]].map(function (a) { return { n: a[1], c: a[2], pts: T.draft.map(function (r) { return [r.season, r[a[0]]]; }) }; });
        h = '<div class="card"><h3>' + ic('draft') + 'Which positions go in rounds 1\u20133, 2007\u20132026</h3>' + line(ser, 640, 220, 100, 'Share of rounds 1 to 3 picks by position') + UI.note('Share of each draft\u2019s round 1\u20133 picks by position. Drafts had 18 rounds through 2016 and 16 from 2017; 2007\u20132010 had 10 teams.') +
          '<h3 style="margin-top:12px">' + ic('qb') + 'First player drafted at each position, by overall pick number</h3>' + UI.table([{ l: 'Year' }, { l: 'QB', n: 1 }, { l: 'TE', n: 1 }, { l: 'K', n: 1 }, { l: 'D/ST', n: 1 }], T.draft.map(function (r) { return '<tr><td>' + r.season + '</td><td class="n">' + (r.first_qb || '\u2014') + '</td><td class="n">' + (r.first_te || '\u2014') + '</td><td class="n">' + (r.first_k || '\u2014') + '</td><td class="n">' + (r.first_dst || '\u2014') + '</td></tr>'; }).join('')) + '</div>';
      } else if (sub === 'fab') {
        var mx = Math.max.apply(null, T.fab.map(function (r) { return r.spent; }));
        h = '<div class="card"><h3>' + ic('dollar') + 'FAB spending trends by season, 2014\u20132026</h3><div class="sbars" role="img" aria-label="Total FAB dollars by season">' + T.fab.map(function (r) { return '<div class="' + (r.live ? 'live' : '') + '" title="' + r.season + ': ' + money(r.spent) + '" style="height:' + Math.max(4, 100 * r.spent / mx) + '%"></div>'; }).join('') + '</div><div class="xl">' + T.fab.map(function (r) { return '<span>' + String(r.season).slice(2) + '</span>'; }).join('') + '</div>' +
          UI.table([{ l: 'Season' }, { l: 'Winning bids', n: 1 }, { l: 'Dollars', n: 1 }, { l: 'Avg bid', n: 1 }, { l: 'Max bid', n: 1 }], T.fab.map(function (r) { return '<tr><td>' + r.season + (r.live ? ' (live)' : '') + '</td><td class="n">' + r.wins + '</td><td class="n">' + money(r.spent) + '</td><td class="n">$' + r.avg + '</td><td class="n">' + money(r.max) + '</td></tr>'; }).join('')) + UI.note(D.fab_era.note) + '</div>';
      } else if (sub === 'hall') {
        h = '<div class="grid2"><div class="card"><h3>' + ic('star') + 'Draft hall of fame: NFL players taken in round 1 most often</h3>' + lst(D.hall.round1_repeat, function (x) { return '<span>' + esc(x.player) + '<span class="sm">' + x.seasons.join(', ') + '</span></span><span class="big">' + x.n + '</span>'; }) + UI.note('Players taken in round 1 in the most drafts, any owner.') + '</div>' +
          '<div class="card"><h3>' + ic('users') + 'Most loyal to one NFL player: drafted or added in the most seasons</h3>' + lst(D.loyal_board, function (x) { return '<span>' + esc(x.player) + '<span class="sm">' + nm(x.owner) + ' \u00b7 ' + x.first + '\u2013' + x.last + '</span></span><span class="big">' + x.n + ' yrs</span>'; }) + UI.note('Seasons in which one owner drafted or added the same player. Team defenses count.') + '</div></div>' +
          '<div class="card" style="margin-top:10px"><h3>' + ic('down') + 'Hall of shame: big-money FAB pickups dropped within 3 weeks</h3>' + lst(D.hall.shame, function (x) { return '<span>' + esc(x.player) + '<span class="sm">' + nm(x.owner, x.season) + ' \u00b7 ' + ws(x.season, x.week) + ' \u00b7 dropped ' + (x.days === 0 ? 'the same day' : x.days + ' days later') + '</span></span><span class="big">' + money(x.amt) + '</span>'; }) + UI.note('FAB wins of $10 or more that the same team dropped within 21 days. Past-season player scoring is not in the archive, so this shows what the transactions prove, not how the player performed.') + '</div>';
      } else if (sub === 'snip') {
        var S = D.sniper;
        h = '<div class="grid2"><div class="card"><h3>' + ic('dollar') + 'Biggest single FAB winning bids ever (since 2014)</h3>' + lst(S.biggest, function (x) { return '<span>' + esc(x.player) + ' <span class="mini">' + esc(x.pos || '') + '</span><span class="sm">' + nm(x.owner, x.season) + ' \u00b7 ' + ws(x.season, x.week) + '</span></span><span class="big">' + money(x.amt) + '</span>'; }) + '</div>' +
          '<div class="card"><h3>' + ic('coin') + 'Most FAB dollars spent in a single season</h3>' + lst(S.season_spend, function (x) { return '<span>' + nm(x.owner, x.season) + '<span class="sm">' + x.season + '</span></span><span class="big">' + money(x.spent) + '</span>'; }) + UI.note('Totals above $200 show up in the archive; the budget rule for those seasons is not recorded.') + '</div></div>' +
          '<div class="grid2" style="margin-top:10px"><div class="card"><h3>' + ic('gavel') + 'Most winning FAB claims ever, by franchise</h3>' + lst(S.grinders, function (x) { return '<span>' + fl(x.owner) + '<span class="sm">' + money(x.spent) + ' over ' + x.seasons + ' seasons \u00b7 ' + x.per_season + ' a season</span></span><span class="big">' + x.wins + '</span>'; }) + '</div>' +
          '<div class="card"><h3>' + ic('target') + 'FAB snipers: biggest share of winning claims at $0\u2013$1 claims</h3>' + lst(S.snipers, function (x) { return '<span>' + fl(x.owner) + '<span class="sm">' + x.cheap + ' of ' + x.wins + ' claims at $0\u2013$1</span></span><span class="big">' + x.share + '%</span>'; }) + '<h3 style="margin-top:12px">' + ic('flame') + 'Fastest to spend $100 of the FAB budget in a season</h3>' + lst(S.burn, function (x) { return '<span>' + nm(x.owner, x.season) + '<span class="sm">' + x.season + ' \u00b7 Week ' + x.week + ' \u00b7 ' + x.days + ' days after Sept 1</span></span><span class="big">' + money(x.total) + '</span>'; }) + UI.note('Min. 20 winning claims for the sniper list. The burn list shows the season total when the $100 mark was crossed.') + '</div></div>';
      } else {
        var B = D.best_moves;
        h = '<div class="grid2"><div class="card"><h3>' + ic('dollar') + 'Best 2026 pickups: starter points scored after the claim</h3>' + lst(B.fab_2026, function (x) { return '<span>' + esc(x.player) + ' <span class="mini">' + esc(x.pos || '') + '</span><span class="sm">' + nm(x.owner, 2026) + ' \u00b7 ' + money(x.amt) + ' claim in Wk ' + x.acq_week + ' \u00b7 ' + x.starts + ' starts</span></span><span class="big">' + UI.f1(x.pts) + '</span>'; }) + '</div>' +
          '<div class="card"><h3>' + ic('draft') + 'Best 2026 late-round picks: starter points scored</h3>' + lst(B.draft_2026, function (x) { return '<span>' + esc(x.player) + ' <span class="mini">' + esc(x.pos || '') + '</span><span class="sm">' + nm(x.owner, 2026) + ' \u00b7 round ' + x.round + ' (#' + x.pick + ') \u00b7 ' + x.starts + ' starts</span></span><span class="big">' + UI.f1(x.pts) + '</span>'; }) + '</div></div>' + UI.note(B.note + ' Points are the fantasy points the player scored in that team\u2019s starting lineup, Weeks 1\u201313, under the league\u2019s scoring.') + UI.note('For every earlier season, see Sniper vs big spender (biggest winning bids) and Hall of fame & shame for what the transactions and drafts show.');
      }
      box.innerHTML = h;
    }
    draw();
  }

  function start() {
    Z = window.Z; UI = window.UI; esc = UI.esc; ic = UI.ic;
    UI.fetchJSON(Z.BASE + 'data/scouting.json').then(function (j) { D = j; return Z.Foot.load(document.getElementById('foot')); }).then(init).catch(function (e) { var s = document.getElementById('status'); s.hidden = false; s.className = 'err'; s.textContent = 'Could not load the scouting data. ' + e.message; });
  }
  function init() {
    if (D.status !== 'ready') { var s = document.getElementById('status'); s.hidden = false; s.innerHTML = ic('hourglass') + '<div><b>Scouting loading from the archive</b><span>The draft and FAB history is being added.</span></div>'; return; }
    var fnOwner = {}; (Z.Foot.notes || []).forEach(function (n) { fnOwner[n.owner] = n.id; });
    D.owners.forEach(function (o) { o.fn = fnOwner[o.id] || null; O[o.id] = o; });
    OL = D.owners.slice().sort(function (a, b) { return (me(a.label) ? -1 : me(b.label) ? 1 : 0) || a.label.localeCompare(b.label); });
    var picks = 0; Object.keys(D.draft).forEach(function (k) { picks += D.draft[k].picks; });
    var bids = 0; Object.keys(D.fab).forEach(function (k) { bids += D.fab[k].wins; });
    document.getElementById('hero-stats').innerHTML = '<span><b>' + picks.toLocaleString('en-US') + '</b> draft picks</span><span><b>' + bids.toLocaleString('en-US') + '</b> FAB wins</span><span><b>20</b> drafts</span><span>FAB era <b>2014\u20132026</b></span>';
    tidbits();
    UI.tabs(document.getElementById('tabhost'), [{ id: 'own', label: 'Owner scouting reports', icon: 'helmet' }, { id: 'tr', label: 'League trends', icon: 'rise' }]);
    tabOWN(document.getElementById('pn-own')); tabTR(document.getElementById('pn-tr'));
    document.getElementById('notes-l').innerHTML = D.notes.concat([D.fab_era.note, 'Ownership changes are footnoted below; stats follow the franchise.']).map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('');
    document.documentElement.setAttribute('data-ready', '1');
  }
  run(start);
})();
