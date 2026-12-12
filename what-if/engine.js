/* Scoring What-Ifs engine: pure functions, runs in the browser and in Node.
   League defaults are the real CBS rules for "2026 Return of the RB" (League Details > Rules). */
(function (root) {
  'use strict';
  var T = {
    passYd: [[51,100,1],[101,150,2],[151,200,4],[201,250,7],[251,300,10],[301,350,15],[351,400,20],[401,450,25],[451,99999,30]],
    ruRe:   [[11,35,1],[36,50,2],[51,75,4],[76,100,7],[101,125,10],[126,150,15],[151,175,20],[176,200,25],[201,99999,30]],
    vol:    [[6,10,1],[11,15,2],[16,20,3],[21,25,4],[26,999,5]],
    dpa:    [[0,0,13],[1,7,8],[8,14,6],[15,21,4],[22,28,2]],
    yda:    [[0,50,30],[51,100,25],[101,150,18],[151,200,13],[201,250,11],[251,300,8],[301,350,5],[351,400,3]]
  };
  function tier(tbl, v) { for (var i = 0; i < tbl.length; i++) if (v >= tbl[i][0] && v <= tbl[i][1]) return tbl[i][2]; return 0; }
  function r1(x) { return Math.round(x * 10) / 10; }
  function r2(x) { return Math.round(x * 100) / 100; }
  function cmpPct(p) { return p > 75 ? 5 : p > 70 ? 4 : p > 65 ? 3 : p > 60 ? 2 : p > 55 ? 1 : 0; }
  function recAvg(a) { return a >= 24.1 ? 10 : a >= 20.1 ? 8 : a >= 15.1 ? 6 : a >= 12.1 ? 4 : a >= 9 ? 2 : 0; }
  function rushAvg(a) { return a >= 6.01 ? 10 : a >= 5.51 ? 8 : a >= 5.01 ? 6 : a >= 4.51 ? 4 : a >= 4 ? 2 : 0; }

  function league() {
    return {
      passYd: { tier: true, rate: 0.04 }, rushYd: { tier: true, rate: 0.1 }, recYd: { tier: true, rate: 0.1 },
      passTd: 6, int: -2, rushTd: 6, recTd: 6, rec: 2, teRec: 0, fl: -2, twoPt: 2,
      volTiers: true, effTiers: true,
      k: { fg: 3, bonus: 1, mfg: -3, xp: 1, mxp: -1 },
      d: { sack: 2, int: 2, ff: 2, td: 6, safe: 4, tiers: true }
    };
  }
  function linear(rec, passTd) {
    var c = league();
    c.passYd = { tier: false, rate: 0.04 }; c.rushYd = { tier: false, rate: 0.1 }; c.recYd = { tier: false, rate: 0.1 };
    c.passTd = passTd == null ? 4 : passTd; c.rec = rec; c.volTiers = false; c.effTiers = false;
    return c;
  }
  var PRESETS = [
    { id: 'league', name: 'Current League Rules', sub: 'CBS settings for 2026 Return of the RB', make: league },
    { id: 'std',    name: 'Standard (0 PPR)', sub: '4-pt pass TD, 0.1 per rush/rec yard', make: function () { return linear(0); } },
    { id: 'half',   name: 'Half-PPR', sub: 'Standard yardage, 0.5 per catch', make: function () { return linear(0.5); } },
    { id: 'ppr',    name: 'Full PPR', sub: 'Standard yardage, 1 per catch', make: function () { return linear(1); } },
    { id: 'pass6',  name: '6-pt Pass TD', sub: 'Standard (0 PPR) with 6-point passing TDs', make: function () { return linear(0, 6); } },
    { id: 'tep',    name: 'TE Premium', sub: 'Full PPR plus 0.5 extra per TE catch', make: function () { var c = linear(1); c.teRec = 0.5; return c; } }
  ];

  function G(arr, i) { return arr ? (arr[i] || 0) : 0; }
  function weekObj(ys, i) {
    var o = {}, k; for (k in ys) if (k !== 'gp') o[k] = ys[k][i] || 0; return o;
  }
  function scoreSkill(g, pos, c) {
    var pts = 0;
    pts += c.passYd.tier ? tier(T.passYd, g.pass_yd || 0) : (g.pass_yd || 0) * c.passYd.rate;
    pts += (g.pass_td || 0) * c.passTd + (g.pass_int || 0) * c.int;
    pts += c.rushYd.tier ? tier(T.ruRe, g.rush_yd || 0) : (g.rush_yd || 0) * c.rushYd.rate;
    pts += (g.rush_td || 0) * c.rushTd;
    pts += c.recYd.tier ? tier(T.ruRe, g.rec_yd || 0) : (g.rec_yd || 0) * c.recYd.rate;
    pts += (g.rec_td || 0) * c.recTd;
    pts += (g.rec || 0) * (c.rec + (pos === 'TE' ? c.teRec : 0));
    pts += ((g.pass_2pt || 0) + (g.rush_2pt || 0) + (g.rec_2pt || 0)) * c.twoPt;
    pts += (g.fum_lost || 0) * c.fl;
    if (c.volTiers) pts += tier(T.vol, g.pass_cmp || 0) + tier(T.vol, g.rush_att || 0);
    if (c.effTiers) {
      if ((g.pass_att || 0) >= 10) pts += cmpPct(r1((g.pass_cmp || 0) / g.pass_att * 100));
      if ((g.rec || 0) >= 3) pts += recAvg(r1(g.rec_yd / g.rec));
      if ((g.rush_att || 0) >= 5) pts += rushAvg(r2(g.rush_yd / g.rush_att));
    }
    return pts;
  }
  function scoreK(g, c) {
    return (g.fgm || 0) * c.k.fg + (g.fgb || 0) * c.k.bonus + (g.fgmiss || 0) * c.k.mfg + (g.xpm || 0) * c.k.xp + (g.xpmiss || 0) * c.k.mxp;
  }
  function scoreD(g, c) {
    var d = c.d, pts = (g.sack || 0) * d.sack + (g.int || 0) * d.int + (g.ff || 0) * d.ff + (g.def_td || 0) * d.td + (g.safe || 0) * d.safe;
    if (d.tiers) pts += tier(T.dpa, g.pts_allow || 0) + tier(T.yda, g.yds_allow || 0);
    return pts;
  }
  function scoreWeek(ys, i, pos, c) {
    if (!ys || !ys.gp[i]) return null;
    var g = weekObj(ys, i);
    return pos === 'K' ? scoreK(g, c) : pos === 'DEF' ? scoreD(g, c) : scoreSkill(g, pos, c);
  }
  /* scope: {y:'y25'|'y26', from:1, to:N}; returns [{p, pts, gp}] for players with at least one game */
  function compute(players, scope, c) {
    var out = [], i, p, ys, pts, gp, v;
    for (var n = 0; n < players.length; n++) {
      p = players[n]; ys = p[scope.y]; if (!ys) continue;
      pts = 0; gp = 0;
      for (i = scope.from - 1; i < scope.to; i++) { v = scoreWeek(ys, i, p.p, c); if (v !== null) { pts += v; gp++; } }
      if (gp) out.push({ p: p, pts: pts, gp: gp });
    }
    return out;
  }
  var api = { T: T, tier: tier, league: league, PRESETS: PRESETS, scoreWeek: scoreWeek, compute: compute };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.WhatIfEngine = api;
})(typeof window !== 'undefined' ? window : globalThis);
