/* 2026 playoffs main page: money callout, bracket, power rankings, odds + expected winnings, Week 15 preview, storylines.
   Data: data/playoffs.json (built on TheRig by relaunch/export_site.py from verified facts). Mount: <div id="po-app"></div> */
(function () {
  'use strict';
  var cs = document.currentScript;
  var ROOT = (cs && cs.src) ? cs.src.replace(/assets\/playoffs\.js.*$/, '') : './';
  var host = document.getElementById('po-app');
  if (!host) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(n) { return window.Z && Z.icon ? Z.icon(n) : ''; }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function num(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 }); }
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function wks(a) { return (a.length > 1 ? 'Wks ' : 'Wk ') + a.join(', '); }
  function pc(x) { return (x >= 99.95 ? '100' : x < 0.1 ? '<0.1' : x.toFixed(1)) + '%'; }
  function logo(t, cls) { return '<img class="' + (cls || 'po-logo') + '" src="' + ROOT + esc(t.logo) + '" alt="" loading="lazy">'; }
  function inj(s) { return s ? '<span class="po-inj' + (/out|ir/i.test(s) ? ' out' : '') + '">' + esc(s) + '</span>' : ''; }

  function render(D) {
    var T = D.teams, S = D.seeds, P = D.pay, h = '';
    var rs = T[D.rs_winner];
    /* week 15 top-2 odds strip */
    var LP = (D.w15_pts && D.w15_pts.points) || {};
    var TR = D.w15_tracker || null;
    var w15 = (D.w15 || S.slice(2)).slice().sort(function (a, b) { return T[b].odds.r1 - T[a].odds.r1; });
    h += '<section class="po-top2" id="w15-odds" aria-labelledby="po-top2-h">' +
      '<div class="po-top2-head">' +
        '<div class="po-top2-h" id="po-top2-h">' + icon('odds') + ' Week 15 &middot; Top-2 advancement odds</div>' +
        '<div class="po-top2-sub">Seeds 3&ndash;6 all-play &middot; Top 2 advance</div>' +
      '</div>' +
      (function () {
        if (!TR) return '';
        var N = TR.nfl, S2 = TR.starters;
        var wl = ['Sun 1p', 'Sun 4p', 'SNF', 'MNF'].filter(function (w) { return N.left_by_window[w]; }).map(function (w) { return '<span><b>' + N.left_by_window[w] + '</b> ' + w + '</span>'; }).join('');
        return '<div class="po-slate">' +
          '<div class="po-slate-top"><span class="po-slate-h">Week 15 weekend slate</span><span class="po-slate-as">As of ' + esc(TR.as_of) + '</span></div>' +
          '<div class="po-slate-row"><span class="po-slate-k">NFL games</span><span class="po-slate-v"><b class="g">' + N.final + '</b> of ' + N.total + ' final' + (N.live ? ' &middot; <b>' + N.live + '</b> in progress' : '') + ' &middot; <b>' + N.left + '</b> left</span>' +
            (wl ? '<span class="po-slate-w"><i>Left:</i>' + wl + '</span>' : '') + '</div>' +
          '<div class="po-slate-row"><span class="po-slate-k">Round 1 starters</span><span class="po-slate-v"><b class="g">' + S2.played + '</b> of ' + S2.total + ' played' + (S2.live ? ' &middot; <b>' + S2.live + '</b> in progress' : '') + ' &middot; <b>' + S2.left + '</b> left</span></div>' +
        '</div>';
      })() +
      '<div class="po-top2-grid">' +
      w15.map(function (k) {
        var t = T[k], p = t.odds.r1;
        var pts = (LP && LP[k] != null && isFinite(Number(LP[k]))) ? Number(LP[k]) : 0;
        return '<div class="po-top2-c">' +
          '<div class="po-top2-tm">' + logo(t, 'po-logo') + '<div><div class="po-top2-nm">' + esc(t.name) + '</div><div class="po-top2-sd">Seed ' + t.seed + '</div></div></div>' +
          '<div class="po-top2-pct">' + pc(p) + '</div>' +
          '<div class="po-top2-trk"><i style="width:' + Math.min(100, Math.max(0, p)).toFixed(1) + '%"></i></div>' +
          '<div class="po-top2-pts"><b>' + pts.toFixed(1) + '</b><span>pts so far</span></div>' +
          (function () { var x = TR && TR.teams && TR.teams[k]; if (!x) return ''; var s = x.played + '/' + x.starters + ' played'; if (x.live) s += ' \u00b7 ' + x.live + ' live'; s += ' \u00b7 ' + (x.left ? x.left + ' left' : 'all done'); return '<div class="po-top2-cnt">' + s + '</div>'; })() +
        '</div>';
      }).join('') +
      '</div>' +
      '<div class="po-top2-foot">Odds = chance of finishing top 2 of 4 in Week 15 (sum 200% &middot; 200,000-run sim). &ldquo;Pts so far&rdquo; = Week 15 fantasy points scored by each team&rsquo;s starters' + ((D.w15_pts && D.w15_pts.updated) ? ', as of ' + esc(D.w15_pts.updated) : '') + '.</div>' +
    '</section>';
    /* week's played & left tracker */
    if (TR) {
      var order = w15.slice().sort(function (a, b) { var x = TR.teams[a], y = TR.teams[b]; return (y ? y.pts : 0) - (x ? x.pts : 0); });
      h += '<section class="po-trk" id="w15-tracker" aria-labelledby="po-trk-h">' +
        '<div class="po-trk-head"><h2 class="po-trk-h" id="po-trk-h">' + icon('cal') + ' Who&rsquo;s played &amp; who&rsquo;s left</h2>' +
        '<div class="po-trk-sub">Week 15 &middot; Round 1 starters &middot; <span>as of ' + esc(TR.as_of) + '</span></div></div>' +
        '<div class="po-trk-grid">' + order.map(function (k, i) {
          var t = T[k], x = TR.teams[k]; if (!x) return '';
          var lb = ['Sun 1p', 'Sun 4p', 'SNF', 'MNF'].filter(function (w) { return x.left_by_window[w]; }).map(function (w) { return x.left_by_window[w] + ' ' + w; }).join(' &middot; ');
          function isLive(p) { return p.state === 'live' || p.state === 'in_progress' || p.state === 'in'; }
          function prow(p) {
            var lv = isLive(p);
            return '<li class="po-trk-p' + (lv ? ' live' : '') + '"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.matchup) + '</span>' +
              (lv ? '<span class="po-trk-live">LIVE' + (p.clock ? ' &middot; ' + esc(p.clock) : '') + '</span>' : '') + '</div>' +
              '<div class="po-trk-st">' + esc(p.stat) + '</div></div><span class="po-trk-pt' + (lv ? ' live' : '') + '">' + Number(p.pts).toFixed(1) + '</span></li>';
          }
          var doneRows = x.played_rows.filter(function (p) { return !isLive(p); });
          var liveRows = x.played_rows.filter(isLive);
          var pr = doneRows.map(prow).join('');
          var lvr = liveRows.map(prow).join('');
          var lr = x.left_rows.map(function (p) {
            return '<li class="po-trk-p left"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.nfl) + ' ' + esc(p.opp) + '</span></div>' +
              '<div class="po-trk-st">' + esc(p.when) + (p.proj != null ? ' &middot; proj ' + Number(p.proj).toFixed(1) : '') + '</div></div><span class="po-trk-pt proj">' + (p.proj != null ? Number(p.proj).toFixed(1) : '') + '</span></li>';
          }).join('');
          return '<article class="po-trk-c"><div class="po-trk-ch">' + logo(t, 'po-logo') + '<div class="po-trk-cn"><h3>' + esc(t.name) + '</h3>' +
            '<div class="po-trk-ct"><b>' + x.played + '/' + x.starters + '</b> played' + (x.live ? ' &middot; <b>' + x.live + '</b> live' : '') + ' &middot; <b>' + x.left + '</b> left' + (lb ? '<span class="po-trk-lb">Left: ' + lb + '</span>' : '') + '</div></div>' +
            '<div class="po-trk-tot"><b>' + Number(x.pts).toFixed(1) + '</b><span>pts</span><em>#' + (i + 1) + '</em></div></div>' +
            (lvr ? '<div class="po-trk-sh live">In progress <span>' + liveRows.length + '</span></div><ul class="po-trk-l">' + lvr + '</ul>' : '') +
            (pr ? '<div class="po-trk-sh done">Played <span>' + doneRows.length + '</span></div><ul class="po-trk-l">' + pr + '</ul>' : '') +
            (lr ? '<div class="po-trk-sh">Still to play <span>' + x.left_rows.length + '</span></div><ul class="po-trk-l">' + lr + '</ul>' : '') +
          '</article>';
        }).join('') + '</div>' +
        '<p class="po-trk-foot">' + esc(TR.lineups) + ' ' + esc(TR.scoring) + ' Kickoff times ET. Teams ordered by points so far.</p>' +
      '</section>';
    }
    /* money */
    h += '<section class="po-money" aria-labelledby="po-money-h"><div class="po-money-h" id="po-money-h">' + icon('coin') + ' Big money at stake</div>' +
      '<div class="po-pot">' + money(P.pot) + ' pot<small>' + money(P.champ + P.second + P.third) + ' still on the line in Weeks 15&ndash;17</small></div><div class="po-tiles">' +
      '<div class="po-tile"><b>' + money(P.champ) + '</b><span>Champion</span></div>' +
      '<div class="po-tile"><b>' + money(P.second) + '</b><span>Runner-up</span></div>' +
      '<div class="po-tile"><b>' + money(P.third) + '</b><span>3rd place</span></div>' +
      '<div class="po-tile done"><b>' + money(P.rs) + '</b><span>Best regular-season record</span><em>' + logo(rs, '') + 'Won: ' + esc(rs.name) + ' (' + rs.w + '-' + rs.l + ')</em></div>' +
      '</div><p>Every playoff team&rsquo;s expected winnings are in the odds table below.</p></section>';
    /* bracket */
    function slot(k, extra) { var t = T[k]; return '<div class="po-slot"><span class="po-sd">' + t.seed + '</span>' + logo(t) + '<b>' + esc(t.name) + '</b>' + (extra ? '<i>' + extra + '</i>' : '') + '</div>'; }
    h += '<section class="po-sec" id="bracket"><h2>' + icon('board') + ' The bracket</h2><div class="po-br">' +
      '<div class="po-rd"><h3>Week 15 &middot; Round 1</h3>' + S.slice(2).map(function (k) { return slot(k, pc(T[k].odds.r1) + ' to advance'); }).join('') + '<p>One all-play among seeds 3&ndash;6. The top two scores advance.</p></div>' +
      '<div class="po-rd"><h3>Week 16 &middot; Final four</h3>' + S.slice(0, 2).map(function (k) { return slot(k, 'Bye'); }).join('') + '<div class="po-tbd">+ the two Week 15 survivors</div><p>Another all-play. The top two scores reach the final.</p></div>' +
      '<div class="po-rd"><h3>Week 17 &middot; Championship</h3><div class="po-tbd">Head-to-head final for ' + money(P.champ) + ' / ' + money(P.second) + '</div><div class="po-tbd">3rd-place game: the other two Week 16 teams, for ' + money(P.third) + '</div><p>' + esc(D.format[2]) + '</p></div>' +
      '</div></section>';
    /* power rankings */
    h += '<section class="po-sec" id="rankings"><h2>' + icon('trophy') + ' Power rankings</h2><p class="po-note">Power score: 60% season all-play win rate + 40% all-play win rate over the last four weeks.</p><div class="po-cards">';
    D.power.forEach(function (k, i) {
      var t = T[k];
      h += '<article class="po-card' + (k === 'Coolers' ? ' me' : '') + '"><div class="po-ch"><div class="po-rk">' + (i + 1) + '</div>' + logo(t) + '<div><h3>' + esc(t.name) + '</h3><div class="po-meta">Seed ' + t.seed + ' &middot; ' + t.w + '-' + t.l + ' &middot; ' + pc(t.odds.champ) + ' to win it all</div></div></div>' +
        '<p class="po-blurb">' + esc(t.blurb) + '</p><dl class="po-stats">' +
        '<div><dt>Points for</dt><dd>' + num(t.pf) + ' <small>' + ord(t.pf_rank) + '</small></dd></div>' +
        '<div><dt>All-play</dt><dd>' + num(t.ap_w) + '-' + num(t.ap_l) + ' <small>' + ord(t.ap_rank) + '</small></dd></div>' +
        '<div><dt>Last 4 weeks</dt><dd>' + t.l4_rec[0] + '-' + t.l4_rec[1] + ' <small>' + num(t.l4_avg) + ' avg</small></dd></div>' +
        '<div><dt>High</dt><dd>' + num(t.hi) + ' <small>' + wks(t.hi_wk) + '</small></dd></div>' +
        '<div><dt>Low</dt><dd>' + num(t.lo) + ' <small>' + wks(t.lo_wk) + '</small></dd></div>' +
        '<div><dt>Consistency</dt><dd>&plusmn;' + num(t.sd) + ' <small>' + ord(t.cons_rank) + ' of 6</small></dd></div></dl>' +
        '<div class="po-pl"><h4>Key players &middot; Week 15</h4><ul>' + t.players.map(function (p) { return '<li><b>' + esc(p.name) + '</b> <span>' + esc(p.pos) + ', ' + esc(p.nfl) + ' &middot; ' + num(p.ppg) + ' per game &middot; ' + esc(p.wk15) + (p.when ? ' (' + esc(p.when) + ')' : '') + '</span>' + inj(p.inj) + '</li>'; }).join('') + '</ul>' +
        '<div class="po-injline">' + (t.injured.length ? 'Injury watch: ' + t.injured.map(function (p) { return esc(p.name) + ' (' + esc(p.pos) + ', ' + esc(p.inj) + ')'; }).join(', ') : 'No injury tags on Week 14 starters.') + '</div></div>' +
        '<div class="po-hist"><h4>Franchise playoff history</h4>' + esc(t.history) + (t.last_berth ? ' &middot; last playoff trip before this year: ' + t.last_berth : ' &middot; first playoff trip') + '</div>' +
        '<div class="po-ev"><span class="po-pill">Title <b>' + pc(t.odds.champ) + '</b></span><span class="po-pill">Expected winnings <b>' + money(t.odds.ev_total) + '</b></span>' + (t.odds.rs ? '<span class="po-pill">incl. ' + money(t.odds.rs) + ' banked</span>' : '') + '</div></article>';
    });
    h += '</div></section>';
    /* odds */
    var byOdds = S.slice().sort(function (a, b) { return T[b].odds.champ - T[a].odds.champ; });
    var mx = T[byOdds[0]].odds.champ;
    h += '<section class="po-sec" id="analysis"><h2>' + icon('odds') + ' Title odds &amp; expected winnings</h2><div class="po-tw"><table class="po-tbl"><thead><tr><th>Team</th><th>Seed</th><th>Wk 15</th><th>Final</th><th>Title</th><th>Exp. $</th></tr></thead><tbody>' +
      byOdds.map(function (k) { var t = T[k], o = t.odds; return '<tr><td>' + logo(t, '') + '<span>' + esc(t.name) + '</span></td><td>' + t.seed + '</td><td>' + (t.seed <= 2 ? 'Bye' : pc(o.r1)) + '</td><td>' + pc(o.final) + '</td><td class="gold">' + pc(o.champ) + '<span class="po-bar"><i style="width:' + (100 * o.champ / mx).toFixed(1) + '%"></i></span></td><td>' + money(o.ev_total) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="po-model">' + icon('info') + ' ' + esc(D.model) + ' Expected winnings = chance of each finish &times; its payout' + (D.rs_winner ? ', plus the ' + money(P.rs) + ' already won by ' + esc(T[D.rs_winner].name) : '') + '.</p></section>';
    /* week 15 */
    h += '<section class="po-sec" id="week15"><h2>' + icon('cal') + ' Week 15 preview</h2><p class="po-note">Seeds 3&ndash;6, one all-play, top two scores advance. First NFL kickoff: ' + esc(D.kickoff.et) + ' (' + esc(D.kickoff.game) + '). No NFL byes in Week 15.</p><div class="po-w15">' +
      D.w15.map(function (k) { var t = T[k]; return '<div class="po-wc"><div class="po-ch">' + logo(t) + '<div><h3>' + esc(t.name) + '</h3><div class="po-meta">Seed ' + t.seed + ' &middot; ' + pc(t.odds.r1) + ' to advance</div></div></div>' +
        '<div class="po-wcn"><div><b>' + num(t.avg) + '</b><span>Season avg</span></div><div><b>' + num(t.l4_avg) + '</b><span>Last 4 avg</span></div><div><b>' + num(t.hi) + '</b><span>Season high</span></div></div>' +
        '<div class="po-pl"><ul>' + t.players.map(function (p) { return '<li><b>' + esc(p.name) + '</b> <span>' + esc(p.wk15) + (p.when ? ', ' + esc(p.when) : '') + '</span>' + inj(p.inj) + '</li>'; }).join('') + '</ul></div></div>'; }).join('') +
      '</div><p class="po-model">' + esc(D.lineup_note) + '</p></section>';
    /* storylines */
    h += '<section class="po-sec" id="storylines"><h2>' + icon('flame') + ' Storylines</h2><div class="po-st">' + D.story.map(function (s) { return '<article><h3>' + esc(s.h) + '</h3><p>' + esc(s.p) + '</p></article>'; }).join('') + '</div><p class="po-model">' + esc(D.verified) + '.</p></section>';
    host.innerHTML = h;
    window.PLAYOFFS = D;
    document.dispatchEvent(new Event('playoffs-ready'));
  }
  fetch(ROOT + 'data/playoffs.json?v=' + Date.now(), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(render).catch(function () { host.innerHTML = '<div class="po-err">The playoff analysis didn&rsquo;t load. Refresh to try again.</div>'; });
})();
