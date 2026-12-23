/* Toilet Bowl breakdown renderer (mockup). Reads ./data/toilet_bowl.json. Team names only. */
(function () {
  var app = document.getElementById('tb-app');
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f1(v) { return v == null ? '&mdash;' : Number(v).toFixed(1); }
  function isStarted(r) { return r.state === 'final' || r.state === 'live'; }

  function prow(r) {
    var lv = r.state === 'live', started = isStarted(r);
    var mid, st, pt, ptc = '';
    if (started) {
      mid = '<span class="tb-mu">' + esc(r.matchup) + '</span>' + (lv ? '<span class="tb-live">LIVE' + (r.clock ? ' &middot; ' + esc(r.clock) : '') + '</span>' : '');
      st = esc(r.stat) + (lv ? '' : ' &middot; Final');
      pt = f1(r.pts); if (lv) ptc = ' live';
    } else {
      mid = '<span class="tb-mu">' + esc(r.nfl) + ' ' + esc(r.state === 'bye' ? 'bye' : r.opp) + '</span>';
      st = r.state === 'bye' ? 'Bye' : esc(r.when) + (r.proj != null ? ' &middot; proj ' + f1(r.proj) : '');
      pt = '&mdash;'; ptc = ' proj';
    }
    return '<li class="tb-p' + (lv ? ' live' : '') + '"><span class="tb-sl' + (r.slot === 'FLEX' ? ' flex' : '') + '">' + esc(r.slot) + '</span>' +
      '<div><div class="tb-l1"><b>' + esc(r.name) + '</b><span class="tb-mu">' + esc(r.pos) + '</span>' + mid + '</div><div class="tb-st">' + st + '</div></div>' +
      '<span class="tb-pt' + ptc + '">' + pt + '</span></li>';
  }

  function nc(r) {
    var started = isStarted(r);
    var tail = started ? '<b class="p">' + f1(r.pts) + '</b>' + (r.state === 'live' ? ' live' : '') : (r.state === 'bye' ? 'bye' : esc(r.when.replace(' ET', '')) + (r.proj != null ? ' &middot; proj ' + f1(r.proj) : ''));
    return '<span class="' + (started ? 'played' : '') + '"><b>' + esc(r.name) + '</b> ' + esc(r.pos) + ' &middot; ' + tail + (r.roster_section === 'injured' ? ' <i>IR</i>' : '') + '</span>';
  }

  function render(D) {
    var h = '';
    h += '<section class="tb-rules" aria-labelledby="tb-rules-h"><h2 id="tb-rules-h">Rules</h2><ul>' +
      '<li>' + esc(D.rules.applies_to) + '</li>' +
      '<li>Best scores from each team&rsquo;s <b>full roster</b> (starting lineup doesn&rsquo;t matter), using the standard lineup:</li></ul>' +
      '<div class="tb-slots"><span class="tb-slotchip">1 QB</span><span class="tb-slotchip">2 RB</span><span class="tb-slotchip">3 WR/TE</span><span class="tb-slotchip">1 FLEX (RB, WR/TE)</span><span class="tb-slotchip">1 K</span><span class="tb-slotchip">1 DEF</span></div>' +
      '<ul style="margin-top:8px"><li>' + esc(D.rules.span) + '</li></ul>' +
      '<div class="tb-meta">Scores as of ' + esc(D.as_of) + ' &middot; NFL Week 15: <b>' + D.nfl.final + '</b> of ' + D.nfl.total + ' games final' + (D.nfl_w16 ? ' &middot; Week 16: ' + D.nfl_w16.left + ' of ' + D.nfl_w16.total + ' games to play' : '') + '</div></section>';

    h += '<section class="tb-sec" aria-labelledby="tb-stand-h"><h2 id="tb-stand-h">Toilet Bowl standings</h2><div class="tb-stand"><table><thead><tr>' +
      '<th class="l">#</th><th class="l">Team</th><th>Wk 15</th><th>Wk 16</th><th>Wk 17</th><th>Total</th><th>Played / Left</th></tr></thead><tbody>' +
      D.order.map(function (k) {
        var t = D.teams[k], c = t.optimal_counts;
        var pl = '<b>' + c.played + '/' + c.total + '</b>' + (c.live ? ' &middot; ' + c.live + ' live' : '') + ' &middot; ' + c.left + ' left';
        return '<tr><td class="l tb-rank">' + t.rank + '</td><td class="l"><div class="tb-tm"><img src="' + esc(t.logo) + '" alt="" loading="lazy"><span>' + esc(t.name) + (t.tag ? '<em class="tb-tag">' + esc(t.tag) + '</em>' : '') + '</span></div></td>' +
          '<td>' + f1(t.weeks['15']) + '</td><td>' + f1(t.weeks['16']) + '</td><td>' + f1(t.weeks['17']) + '</td><td class="tot">' + f1(t.total) + '</td><td>' + pl + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<p class="tb-foot">Wk 15 = final best-ball points (optimal 9 from the full roster). Weeks 16 and 17 fill in when those weeks are played. Total = Weeks 15 + 16 + 17 best-ball, counting every team&rsquo;s Week 15 best-ball (including the 2 Round 1 losers). Played / Left counts the 9 players in each team&rsquo;s optimal lineup for the current week.</p></section>';

    h += '<section class="tb-sec" aria-labelledby="tb-cards-h"><h2 id="tb-cards-h">Team breakdown</h2><div class="tb-grid">' +
      D.order.map(function (k) {
        var t = D.teams[k], c = t.optimal_counts, rc = t.roster_counts;
        var opt = t.optimal;
        var live = opt.filter(function (r) { return r.state === 'live'; });
        var done = opt.filter(function (r) { return r.state === 'final'; });
        var left = opt.filter(function (r) { return !isStarted(r); });
        return '<article class="tb-card"><div class="tb-ch"><img src="' + esc(t.logo) + '" alt=""><div class="tb-cn"><h3>' + esc(t.name) + '</h3>' +
          (t.tag ? '<div class="tb-tagline"><em class="tb-tag">' + esc(t.tag) + (t.w15_playoff_pts != null ? ' &middot; Round 1 score ' + f1(t.w15_playoff_pts) : '') + '</em></div>' : '') + '<div class="tb-ct">Optimal 9: <b>' + c.played + '/' + c.total + '</b> played' + (c.live ? ' &middot; <b>' + c.live + '</b> live' : '') + ' &middot; <b>' + c.left + '</b> left &middot; Roster ' + rc.played + '/' + rc.total + ' played</div></div>' +
          '<div class="tb-tot"><b>' + f1(t.weeks[String(D.breakdown_week || 15)]) + '</b><span>' + esc(D.breakdown_label || 'Wk 15 final') + '</span><em>#' + t.rank + '</em></div></div>' +
          (live.length ? '<div class="tb-sh live">In progress</div><ul class="tb-list">' + live.map(prow).join('') + '</ul>' : '') +
          (done.length ? '<div class="tb-sh done">Counting &middot; played</div><ul class="tb-list">' + done.map(prow).join('') + '</ul>' : '') +
          (left.length ? '<div class="tb-sh">Counting &middot; still to play</div><ul class="tb-list">' + left.map(prow).join('') + '</ul>' : '') +
          '<div class="tb-sh">Not counting &middot; ' + t.not_counting.length + ' roster players</div><div class="tb-nc">' + t.not_counting.map(nc).join('') + '</div>' +
          '</article>';
      }).join('') + '</div></section>';

    h += '<p class="tb-foot">' + esc(D.roster_source) + ' ' + esc(D.scoring_note) + ' Data as of ' + esc(D.as_of) + '.</p>';
    app.innerHTML = h;
  }

  fetch('./data/toilet_bowl.json?t=' + Date.now(), { cache: 'no-store' })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(render)
    .catch(function (e) { app.innerHTML = '<p class="tb-load">Could not load Toilet Bowl data (' + esc(e.message) + ').</p>'; });
})();
