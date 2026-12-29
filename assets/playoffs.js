/* 2026 playoffs main page: money callout, bracket, power rankings, odds + expected winnings, Week 15 preview, storylines.
   Data: data/playoffs.json (built on TheRig by relaunch/export_site.py from verified facts). Mount: <div id="po-app"></div> */
(function () {
  'use strict';
  var cs = document.currentScript;
  var ROOT = (cs && cs.src) ? cs.src.replace(/assets\/playoffs\.js.*$/, '') : './';
  var tbHost = document.getElementById('tb-app');
  var host = document.getElementById('po-app') || tbHost;
  if (!host) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function icon(n) { return window.Z && Z.icon ? Z.icon(n) : ''; }
  function money(n) { return '$' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 0 }); }
  function num(n) { return Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 }); }
  function ord(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
  function wks(a) { return (a.length > 1 ? 'Wks ' : 'Wk ') + a.join(', '); }
  function pc(x) { return (x >= 99.95 ? '100' : x < 0.1 ? '<0.1' : x.toFixed(1)) + '%'; }
  function logo(t, cls) { return '<img class="' + (cls || 'po-logo') + '" src="' + ROOT + esc(t.logo) + '" alt="" loading="lazy">'; }
  var TB_SVG = '<svg class="po-tb-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
    '<defs><linearGradient id="poTbGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe58a"/><stop offset=".45" stop-color="#ffc42e"/><stop offset="1" stop-color="#c98a06"/></linearGradient></defs>' +
    '<g stroke="#ffd24a" stroke-width="1.7" stroke-linecap="round" opacity=".95">' +
      '<path d="M24 17.5V9.5"/><path d="M19.2 18.3l-4.6-6.2"/><path d="M28.8 18.3l4.6-6.2"/><path d="M15.2 20.6L8.6 17"/><path d="M32.8 20.6l6.6-3.6"/><path d="M13.6 24.2H6.4"/><path d="M34.4 24.2h7.2"/>' +
    '</g>' +
    '<g fill="url(#poTbGold)" stroke="#8a5d00" stroke-width=".9" stroke-linejoin="round">' +
      '<rect x="9" y="20.5" width="11" height="12.5" rx="1.6"/>' +
      '<path d="M7.5 33.6h33v1.8a2 2 0 0 1-2 2h-1.3c0 5.6-3.8 9-9.2 9.6v1.8h4.2v2.2H16v-2.2h4.2V47c-5.4-.6-9.2-4-9.2-9.6H9.5a2 2 0 0 1-2-2z"/>' +
    '</g>' +
    '<ellipse cx="24" cy="34.6" rx="13.2" ry="1.5" fill="#fff1b8" opacity=".85"/>' +
    '<rect x="11.4" y="22.4" width="2.2" height="2" rx=".6" fill="#fff4c2"/>' +
  '</svg>';
  function inj(s) { return s ? '<span class="po-inj' + (/out|ir/i.test(s) ? ' out' : '') + '">' + esc(s) + '</span>' : ''; }


  var TT_API = 'https://hulking-up-board.zeebeav.workers.dev/messages';
  var TT_TEAMS = [
    'Achane Reaction',
    'Cajun Coons',
    'Calmer Than You Are',
    'Camp Bad Decisions',
    'Coleman Coolers',
    'Easy Drake Oven',
    'EBrisingUP',
    "Franco's Italian Army",
    'Kayvon the Barbarian',
    'To Infinity and Bijan',
    'Twitchy',
    'Whole lotta Love'
  ];
  var TT_LS_TEAM = 'ccfb_tt_team';
  var TT_LS_PASS = 'ccfb_tt_pass';
  var ttTimer = null;

  function fmtET(iso) {
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return '';
      var s = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }).format(d);
      return s + ' ET';
    } catch (_) {
      return '';
    }
  }

  function initTrashTalk() {
    var sec = document.getElementById('trash-talk');
    if (!sec) return;
    var form = document.getElementById('tt-form');
    var sel = document.getElementById('tt-team');
    var passEl = document.getElementById('tt-pass');
    var savedBadge = document.getElementById('tt-saved');
    var ta = document.getElementById('tt-text');
    var charsEl = document.getElementById('tt-chars');
    var stEl = document.getElementById('tt-status');
    var btn = document.getElementById('tt-submit');
    var refBtn = document.getElementById('tt-refresh');
    var cntEl = document.getElementById('tt-count');
    var feed = document.getElementById('tt-feed');

    TT_TEAMS.forEach(function (name) {
      var opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });

    try {
      var savedTeam = localStorage.getItem(TT_LS_TEAM);
      if (savedTeam && TT_TEAMS.indexOf(savedTeam) !== -1) sel.value = savedTeam;
      var savedPass = localStorage.getItem(TT_LS_PASS);
      if (savedPass) {
        passEl.value = savedPass;
        savedBadge.hidden = false;
      }
    } catch (_) {}

    function setStatus(msg, cls) {
      stEl.textContent = msg || '';
      stEl.className = 'po-tt-st' + (cls ? ' ' + cls : '');
    }

    function updateChars() {
      var n = ta.value.length;
      charsEl.textContent = n + ' / 280';
      charsEl.className = 'po-tt-chars' + (n >= 250 ? ' warn' : '');
    }
    ta.addEventListener('input', updateChars);
    sel.addEventListener('change', function () {
      try { if (sel.value) localStorage.setItem(TT_LS_TEAM, sel.value); } catch (_) {}
    });
    passEl.addEventListener('input', function () {
      savedBadge.hidden = true;
    });
    updateChars();

    var replyTarget = null; // { root: root post id, team: team being replied to }
    var replyingEl = document.getElementById('tt-replying');
    var replyingTxt = document.getElementById('tt-replying-t');
    var cancelBtn = document.getElementById('tt-reply-cancel');

    function setReply(rootId, team) {
      replyTarget = rootId ? { root: rootId, team: team } : null;
      if (replyTarget) {
        replyingTxt.textContent = 'Replying to ' + team;
        replyingEl.hidden = false;
        btn.textContent = 'Post reply';
        ta.placeholder = 'Drop your reply\u2026';
        try { ta.focus({ preventScroll: true }); } catch (_) { ta.focus(); }
        replyingEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } else {
        replyingEl.hidden = true;
        replyingTxt.textContent = '';
        btn.textContent = 'Post';
        ta.placeholder = 'Drop your Week 17 trash talk\u2026';
      }
    }
    cancelBtn.addEventListener('click', function () { setReply(null); ta.focus(); });

    function tsMs(m) { var t = Date.parse(m && m.ts); return isNaN(t) ? 0 : t; }

    function makeCard(m, rootId, isReply) {
      var card = document.createElement('article');
      card.className = 'po-tt-msg' + (isReply ? ' po-tt-reply' : '');
      var hd = document.createElement('div');
      hd.className = 'po-tt-mh';
      var tm = document.createElement('span');
      tm.className = 'po-tt-tm';
      tm.textContent = m && m.team ? String(m.team) : '';
      var ts = document.createElement('time');
      ts.className = 'po-tt-ts';
      if (m && m.ts) ts.dateTime = String(m.ts);
      ts.textContent = fmtET(m && m.ts);
      hd.appendChild(tm);
      hd.appendChild(ts);
      var bd = document.createElement('div');
      bd.className = 'po-tt-bd';
      bd.textContent = m && m.text ? String(m.text) : '';
      var ft = document.createElement('div');
      ft.className = 'po-tt-mf';
      var rb = document.createElement('button');
      rb.type = 'button';
      rb.className = 'po-tt-replybtn';
      rb.textContent = 'Reply';
      rb.setAttribute('aria-label', 'Reply to ' + (m && m.team ? String(m.team) : 'this post'));
      rb.addEventListener('click', function () { setReply(rootId, m && m.team ? String(m.team) : ''); });
      ft.appendChild(rb);
      card.appendChild(hd);
      card.appendChild(bd);
      card.appendChild(ft);
      return card;
    }

    function renderFeed(list) {
      while (feed.firstChild) feed.removeChild(feed.firstChild);
      var all = Array.isArray(list) ? list.filter(function (m) { return m && m.id; }) : [];
      var n = all.length;
      cntEl.textContent = n + (n === 1 ? ' post' : ' posts');
      if (!n) {
        var empty = document.createElement('div');
        empty.className = 'po-tt-empty';
        empty.textContent = 'The ring is quiet. Pick your team and drop the first promo.';
        feed.appendChild(empty);
        return;
      }
      var byId = {};
      all.forEach(function (m) { byId[m.id] = m; });
      function rootIdOf(m) {
        var cur = m, hops = 0;
        while (cur && cur.reply_to && byId[cur.reply_to] && hops < 20) { cur = byId[cur.reply_to]; hops++; }
        return cur.id;
      }
      var tops = [], kids = {};
      all.forEach(function (m) {
        if (!m.reply_to) { tops.push(m); return; }
        var r = rootIdOf(m);
        if (r === m.id || !byId[r] || byId[r].reply_to) { tops.push(m); return; } // orphan -> show as its own post
        (kids[r] = kids[r] || []).push(m);
      });
      tops.sort(function (a, b) { return tsMs(b) - tsMs(a); }); // newest threads first
      tops.forEach(function (t) {
        var thread = document.createElement('div');
        thread.className = 'po-tt-thread';
        thread.appendChild(makeCard(t, t.id, false));
        var reps = (kids[t.id] || []).slice().sort(function (a, b) { return tsMs(a) - tsMs(b); }); // oldest reply first
        if (reps.length) {
          var box = document.createElement('div');
          box.className = 'po-tt-replies';
          reps.forEach(function (r) { box.appendChild(makeCard(r, t.id, true)); });
          thread.appendChild(box);
        }
        feed.appendChild(thread);
      });
    }

    function loadMessages(manual) {
      if (manual) refBtn.disabled = true;
      return fetch(TT_API, { method: 'GET', cache: 'no-store' })
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (data) {
          renderFeed(data && data.messages ? data.messages : []);
          if (manual) setStatus('Board refreshed.', 'ok');
        })
        .catch(function () {
          if (!feed.children.length || (feed.firstChild && feed.firstChild.textContent.indexOf('Loading') !== -1)) {
            while (feed.firstChild) feed.removeChild(feed.firstChild);
            var err = document.createElement('div');
            err.className = 'po-tt-empty';
            err.textContent = 'Could not load messages right now. Tap Refresh to try again.';
            feed.appendChild(err);
          }
          if (manual) setStatus('Could not reach the board. Try again.', 'err');
        })
        .finally(function () {
          if (manual) refBtn.disabled = false;
        });
    }

    refBtn.addEventListener('click', function () { loadMessages(true); });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var team = sel.value;
      var passcode = passEl.value.trim();
      var text = ta.value.trim();
      if (!team) { setStatus('Pick your team first.', 'err'); sel.focus(); return; }
      if (!passcode) { setStatus('Enter the league passcode.', 'err'); passEl.focus(); return; }
      if (!text) { setStatus('Write a message before posting.', 'err'); ta.focus(); return; }

      btn.disabled = true;
      btn.textContent = 'Posting...';
      setStatus('', '');

      fetch(TT_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(replyTarget ? { team: team, text: text, passcode: passcode, reply_to: replyTarget.root } : { team: team, text: text, passcode: passcode })
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (data) {
            return { ok: r.ok, status: r.status, data: data };
          });
        })
        .then(function (res) {
          if (!res.ok) {
            if (res.status === 401) {
              try { localStorage.removeItem(TT_LS_PASS); } catch (_) {}
              savedBadge.hidden = true;
            }
            setStatus((res.data && res.data.error) || 'Could not post message.', 'err');
            return;
          }
          try {
            localStorage.setItem(TT_LS_TEAM, team);
            localStorage.setItem(TT_LS_PASS, passcode);
            savedBadge.hidden = false;
          } catch (_) {}
          ta.value = '';
          updateChars();
          setStatus(replyTarget ? 'Reply posted!' : 'Posted!', 'ok');
          setReply(null);
          return loadMessages(false);
        })
        .catch(function () {
          setStatus('Network error. Try again.', 'err');
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = 'Post';
        });
    });

    loadMessages(false);
    if (ttTimer) clearInterval(ttTimer);
    ttTimer = setInterval(function () {
      if (document.visibilityState === 'visible') loadMessages(false);
    }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') loadMessages(false);
    });
  }


  function renderTB(D) {
    var TB = D.toilet_bowl || null;
    if (!TB || !Array.isArray(TB.standings) || !TB.standings.length) {
      host.innerHTML = '<div class="po-err">The Toilet Bowl didn&rsquo;t load. Refresh to try again.</div>'; return;
    }
    var tbs = TB.starters || { total: 54, played: 0, live: 0, left: 54 };
    var hasOdds = TB.standings.every(function (x) { return x.win_pct != null && isFinite(Number(x.win_pct)); });
    var rows = TB.standings.slice();
    if (hasOdds) rows.sort(function (a, b) { return (Number(b.win_pct) - Number(a.win_pct)) || (Number(b.pts) - Number(a.pts)); });
    function tbIsLive(p) { return p.state === 'live' || p.state === 'in_progress' || p.state === 'in'; }
    function tbProw(p) {
      var lv = tbIsLive(p);
      return '<li class="po-trk-p' + (lv ? ' live' : '') + '"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.matchup) + '</span>' +
        (lv ? '<span class="po-trk-live">LIVE' + (p.clock ? ' &middot; ' + esc(p.clock) : '') + '</span>' : '') + '</div>' +
        '<div class="po-trk-st">' + esc(p.stat) + '</div></div><span class="po-trk-pt' + (lv ? ' live' : '') + '">' + Number(p.pts).toFixed(1) + '</span></li>';
    }
    function pcw(x) { var v = Number(x); return (v > 0 && v < 0.1 ? '<0.1' : v.toFixed(1)) + '%'; }
    var h = '<section class="po-tb" id="toilet-bowl" aria-labelledby="po-tb-h">' +
      '<div class="po-trk-head"><h2 class="po-trk-h" id="po-tb-h">' + TB_SVG + ' Toilet Bowl &middot; Overall Points</h2>' +
      '<div class="po-trk-sub">Week ' + esc(TB.week || 15) + '&ndash;17 &middot; 6 non-playoff teams &middot; points-based overall' + (hasOdds ? ' &middot; ranked by odds of winning it all' : '') + ' &middot; <span>as of ' + esc(TB.as_of) + '</span></div></div>' +
      '<div class="po-tb-bar">' +
        '<div class="po-tb-sum">Toilet Bowl starters: <b class="g">' + tbs.played + '</b> of ' + tbs.total + ' played' + (tbs.live ? ' &middot; <b>' + tbs.live + '</b> live' : '') + ' &middot; <b>' + tbs.left + '</b> left</div>' +
        '<button type="button" class="po-tb-tog" id="po-tb-toggle" aria-expanded="false">Expand all lineups</button>' +
      '</div>' +
      '<div class="po-trk-grid">' + rows.map(function (x, i) {
        var lb = ['Sun 1p', 'Sun 4p', 'SNF', 'MNF'].filter(function (w) { return x.left_by_window && x.left_by_window[w]; }).map(function (w) { return x.left_by_window[w] + ' ' + w; }).join(' &middot; ');
        var doneRows = (x.played_rows || []).filter(function (p) { return !tbIsLive(p); });
        var liveRows = (x.played_rows || []).filter(tbIsLive);
        var pr = doneRows.map(tbProw).join('');
        var lvr = liveRows.map(tbProw).join('');
        var lr = (x.left_rows || []).map(function (p) {
          return '<li class="po-trk-p left"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.nfl) + ' ' + esc(p.opp) + '</span></div>' +
            '<div class="po-trk-st">' + esc(p.when) + (p.proj != null ? ' &middot; proj ' + Number(p.proj).toFixed(1) : '') + '</div></div><span class="po-trk-pt proj">' + (p.proj != null ? Number(p.proj).toFixed(1) : '') + '</span></li>';
        }).join('');
        var rk = i + 1;
        var sumTxt = x.played + '/' + x.starters + ' played' + (x.live ? ' \u00b7 ' + x.live + ' live' : '') + ' \u00b7 ' + (x.left ? x.left + ' left' : 'all done');
        return '<article class="po-trk-c po-tb-c">' +
          '<div class="po-trk-ch">' +
            '<span class="po-tb-rk' + (rk === 1 ? ' lead' : '') + '">#' + rk + '</span>' +
            logo(x, 'po-logo') +
            '<div class="po-trk-cn"><h3>' + esc(x.name) + '</h3>' +
              '<div class="po-trk-ct"><b>' + x.played + '/' + x.starters + '</b> played' + (x.live ? ' &middot; <b>' + x.live + '</b> live' : '') + ' &middot; <b>' + x.left + '</b> left' + (lb ? '<span class="po-trk-lb">Left: ' + lb + '</span>' : '') + '</div>' +
            '</div>' +
            '<div class="po-tb-nums">' +
              '<div class="po-trk-tot"><b>' + Number(x.pts).toFixed(1) + '</b><span>pts</span></div>' +
              (hasOdds ? '<div class="po-tb-win' + (rk === 1 ? ' lead' : '') + '"><b>' + pcw(x.win_pct) + '</b><span>win odds</span></div>' : '') +
            '</div>' +
          '</div>' +
          (hasOdds ? '<div class="po-tb-wbar" aria-hidden="true"><i style="width:' + Math.min(100, Math.max(0, Number(x.win_pct))).toFixed(1) + '%"></i></div>' : '') +
          '<details class="po-tb-det">' +
            '<summary class="po-tb-sumry"><span>Lineup breakdown</span><em>' + esc(sumTxt) + '</em></summary>' +
            '<div class="po-tb-body">' +
              (lvr ? '<div class="po-trk-sh live">In progress <span>' + liveRows.length + '</span></div><ul class="po-trk-l">' + lvr + '</ul>' : '') +
              (pr ? '<div class="po-trk-sh done">Played <span>' + doneRows.length + '</span></div><ul class="po-trk-l">' + pr + '</ul>' : '') +
              (lr ? '<div class="po-trk-sh">Still to play <span>' + (x.left_rows || []).length + '</span></div><ul class="po-trk-l">' + lr + '</ul>' : '') +
            '</div>' +
          '</details>' +
        '</article>';
      }).join('') + '</div>' +
      '<p class="po-trk-foot">' + esc(TB.lineups) + ' ' + esc(TB.scoring) + ' Overall points format &mdash; teams ranked #1&ndash;#6 by ' + (hasOdds ? 'odds of winning the Toilet Bowl' : 'total Week 15 points') + '.' +
        (hasOdds && TB.odds_model ? ' ' + esc(TB.odds_model) : '') + '</p>' +
    '</section>';
    host.innerHTML = h;
    window.PLAYOFFS = D;
    document.dispatchEvent(new Event('playoffs-ready'));
  }


  /* ===== Week 16 mockup: Week 15 final + Week 16 Round 2 (local scratch only) ===== */
  function renderW16(D) {
    var T = D.teams, S = D.seeds, P = D.pay, h = '';
    var W = D.w16, F = D.w15_final, TR = W.tracker;
    var rs = T[D.rs_winner];
    var fin = W.slate.final > 0 || W.slate.live > 0;
    var four = W.teams.slice().sort(function (a, b) { return W.odds[b].final - W.odds[a].final; });
    /* Week 15 final results: compact strip, auto-hidden at Thu Dec 24, 2026 8:15 PM ET kickoff (or once any Week 16 NFL game is live/final) */
    var W15_HIDE_AT = Date.parse('2026-12-24T20:15:00-05:00');
    var SL0 = W.slate || {};
    var w16Underway = !!((SL0.live > 0 || SL0.final > 0) || (TR && TR.nfl && (TR.nfl.live > 0 || TR.nfl.final > 0)));
    var showW15 = Date.now() < W15_HIDE_AT && !w16Underway;
    if (showW15) {
      var grp = function (outcome, cls, tag) {
        return '<span class="po-w15s-g ' + cls + '"><span class="po-w15s-tag">' + tag + '</span>' + F.results.filter(function (r) { return (r.outcome === 'advanced') === (outcome === 'advanced'); }).map(function (r) {
          return '<span class="po-w15s-t">' + esc(T[r.key].name) + ' <b>' + Number(r.pts).toFixed(1) + '</b></span>';
        }).join('<span class="po-w15s-dot" aria-hidden="true">&middot;</span>') + '</span>';
      };
      h += '<section class="po-w15s" id="w15-final" aria-label="Week 15 Round 1 final">' +
        '<span class="po-w15s-lbl" id="po-w15f-h">WK 15 FINAL</span>' +
        grp('advanced', 'adv', 'Advanced') + grp('out', 'out', 'Out') +
        '</section>';
      var msLeft = W15_HIDE_AT - Date.now();
      if (msLeft > 0 && msLeft < 2147483647 && !window.__w15HideTimer) window.__w15HideTimer = setTimeout(function () { var e = document.getElementById('w15-final'); if (e && e.parentNode) e.parentNode.removeChild(e); }, msLeft + 1000);
    }
    /* Week 16 odds bubble */
    var SL = W.slate;
    var wl = SL.windows.filter(function (w) { return SL.by_window[w]; }).map(function (w) { return '<span><b>' + SL.by_window[w] + '</b> ' + w + '</span>'; }).join('');
    h += '<section class="po-top2" id="w15-odds" aria-labelledby="po-top2-h">' +
      '<div class="po-top2-head">' +
        '<div class="po-top2-h" id="po-top2-h">' + icon('odds') + ' Week 16 &middot; Round 2 &middot; Top-2 advancement odds</div>' +
        '<div class="po-top2-sub">Final four all-play &middot; Top 2 reach the Week 17 championship</div>' +
      '</div>' +
      '<div class="po-slate">' +
        '<div class="po-slate-top"><span class="po-slate-h">Week 16 weekend slate</span><span class="po-slate-as">As of ' + esc(W.as_of) + '</span></div>' +
        '<div class="po-slate-row"><span class="po-slate-k">NFL games</span><span class="po-slate-v"><b class="g">' + SL.final + '</b> of ' + SL.total + ' final' + (SL.live ? ' &middot; <b>' + SL.live + '</b> in progress' : '') + ' &middot; <b>' + SL.left + '</b> left</span>' +
          (wl ? '<span class="po-slate-w"><i>' + (SL.final ? 'Left:' : 'Schedule:') + '</i>' + wl + '</span>' : '') + '</div>' +
        '<div class="po-slate-row"><span class="po-slate-k">First kickoff</span><span class="po-slate-v">' + esc(W.kickoff.et) + ' &middot; ' + esc(W.kickoff.game) + '</span></div>' +
        '<div class="po-slate-row"><span class="po-slate-k">Final four starters</span><span class="po-slate-v"><b class="g">' + W.starters.played + '</b> of ' + W.starters.total + ' played' + (W.starters.live ? ' &middot; <b>' + W.starters.live + '</b> in progress' : '') + ' &middot; <b>' + W.starters.left + '</b> left</span></div>' +
        '<div class="w16-games">' + SL.games.map(function (g) { return '<span class="w16-g"><b>' + esc(g.game) + '</b> ' + esc(g.when) + '</span>'; }).join('') + '</div>' +
      '</div>' +
      '<div class="po-top2-grid">' +
      four.map(function (k) {
        var t = T[k], p = W.odds[k].final, x = TR.teams[k];
        var pts = (W.points && W.points[k] != null) ? Number(W.points[k]) : 0;
        return '<div class="po-top2-c">' +
          '<div class="po-top2-tm">' + logo(t, 'po-logo') + '<div><div class="po-top2-nm">' + esc(t.name) + '</div><div class="po-top2-sd">Seed ' + t.seed + ' &middot; ' + esc(W.via[k] || '') + '</div></div></div>' +
          '<div class="po-top2-pct">' + pc(p) + '</div>' +
          '<div class="po-top2-trk"><i style="width:' + Math.min(100, Math.max(0, p)).toFixed(1) + '%"></i></div>' +
          '<div class="po-top2-pts"><b>' + pts.toFixed(1) + '</b><span>' + (fin ? 'pts so far' : 'Week 16 pts') + '</span></div>' +
          (x ? '<div class="po-top2-cnt">' + x.played + '/' + x.starters + ' played' + (x.live ? ' \u00b7 ' + x.live + ' live' : '') + ' \u00b7 ' + (x.left ? x.left + ' left' : 'all done') + (fin ? '' : ' \u00b7 proj ' + Number(x.proj).toFixed(1)) + '</div>' : '') +
        '</div>';
      }).join('') +
      '</div>' +
      '<div class="po-top2-foot">Odds = chance of finishing top 2 of the final four in Week 16 (sum 200% &middot; 200,000-run sim, fresh for Week 16). &ldquo;' + (fin ? 'Pts so far' : 'Week 16 pts') + '&rdquo; = Week 16 fantasy points scored by each team&rsquo;s starters' + (fin ? '' : '; Week 16 has not started') + '. Title odds: ' +
        four.map(function (k) { return esc(T[k].name) + ' ' + pc(W.odds[k].champ); }).join(' &middot; ') + '.</div>' +
    '</section>';
    window.__W16_BUBBLE_END__ = true;
    /* Week 16 tracker */
    var order = four.slice().sort(function (a, b) { var x = TR.teams[a], y = TR.teams[b]; return fin ? ((y ? y.pts : 0) - (x ? x.pts : 0)) : ((y ? y.proj : 0) - (x ? x.proj : 0)); });
    h += '<section class="po-trk" id="w15-tracker" aria-labelledby="po-trk-h">' +
      '<div class="po-trk-head"><h2 class="po-trk-h" id="po-trk-h">' + icon('cal') + ' Who&rsquo;s played &amp; who&rsquo;s left</h2>' +
      '<div class="po-trk-sub">Week 16 &middot; Round 2 starters &middot; <span>as of ' + esc(TR.as_of) + '</span></div></div>' +
      '<div class="po-trk-grid">' + order.map(function (k, i) {
        var t = T[k], x = TR.teams[k]; if (!x) return '';
        var lb = W.slate.windows.filter(function (w) { return x.left_by_window[w]; }).map(function (w) { return x.left_by_window[w] + ' ' + w; }).join(' &middot; ');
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
          '<div class="po-trk-tot"><b>' + (fin ? Number(x.pts).toFixed(1) : Number(x.proj).toFixed(1)) + '</b><span>' + (fin ? 'pts' : 'proj') + '</span><em>#' + (i + 1) + '</em></div></div>' +
          (lvr ? '<div class="po-trk-sh live">In progress <span>' + liveRows.length + '</span></div><ul class="po-trk-l">' + lvr + '</ul>' : '') +
          (pr ? '<div class="po-trk-sh done">Played <span>' + doneRows.length + '</span></div><ul class="po-trk-l">' + pr + '</ul>' : '') +
          (lr ? '<div class="po-trk-sh">Still to play <span>' + x.left_rows.length + '</span></div><ul class="po-trk-l">' + lr + '</ul>' : '') +
        '</article>';
      }).join('') + '</div>' +
      '<p class="po-trk-foot">' + esc(TR.lineups) + ' ' + esc(TR.scoring) + (fin ? ' Teams ordered by points so far.' : ' Teams ordered by projected points.') + '</p>' +
    '</section>';
    return h;
  }


  /* ===== Week 17 championship mockup: head-to-head final + Week 16 final strip ===== */
  function renderW17(D) {
    var T = D.teams, W = D.w17, F = D.w16_final, TR = W.tracker, h = '';
    var fin = W.slate.final > 0 || W.slate.live > 0;
    var nick = W.nicknames || {};
    if (F && F.results) {
      var grp = function (outcome, cls, tag) {
        return '<span class="po-w15s-g ' + cls + '"><span class="po-w15s-tag">' + tag + '</span>' + F.results.filter(function (r) { return r.outcome === outcome; }).map(function (r) {
          return '<span class="po-w15s-t">' + esc(T[r.key].name) + ' <b>' + Number(r.pts).toFixed(1) + '</b></span>';
        }).join('<span class="po-w15s-dot" aria-hidden="true">&middot;</span>') + '</span>';
      };
      h += '<section class="po-w15s" id="w16-final" aria-label="Week 16 final four results">' +
        '<span class="po-w15s-lbl" id="po-w16f-h">WK 16 FINAL</span>' +
        grp('final', 'adv', 'To the final') + grp('third_place', 'out', '3rd-place game') +
        '</section>';
    }
    var SL = W.slate;
    var wl = SL.windows.filter(function (w) { return SL.by_window[w]; }).map(function (w) { return '<span><b>' + SL.by_window[w] + '</b> ' + w + '</span>'; }).join('');
    var sides = W.finalists.slice().sort(function (a, b) { return W.odds[b].champ - W.odds[a].champ; });
    function side(k) {
      var t = T[k], x = TR.teams[k] || {}, p = W.odds[k].champ;
      var pts = (W.points && W.points[k] != null) ? Number(W.points[k]) : 0;
      var cls = k === 'EBris' ? 'dyn' : 'cool';
      return '<div class="w17-side ' + cls + '">' + logo(t, 'po-logo') +
        '<div class="w17-nick">' + esc(nick[k] || t.name) + '</div>' +
        '<div class="w17-team">' + esc(t.name) + ' &middot; ' + t.seed + ' seed</div>' +
        '<div class="w17-pct">' + pc(p) + '</div><div class="w17-pctlbl">to win the title</div>' +
        '<div class="w17-bar"><i style="width:' + Math.min(100, Math.max(0, p)).toFixed(1) + '%"></i></div>' +
        '<div class="w17-stats"><div><b>' + pts.toFixed(1) + '</b><span>' + (fin ? 'pts so far' : 'Week 17 pts') + '</span></div>' +
        '<div><b>' + Number(x.proj || 0).toFixed(1) + '</b><span>proj</span></div>' +
        '<div><b>' + x.played + '/' + x.starters + '</b><span>played</span></div></div>' +
      '</div>';
    }
    h += '<section class="po-top2" id="w15-odds" aria-labelledby="po-top2-h">' +
      '<div class="po-top2-head">' +
        '<div class="po-top2-h" id="po-top2-h">' + icon('odds') + ' Week 17 &middot; Championship &middot; Title odds</div>' +
        '<div class="po-top2-sub">Head-to-head final &middot; ' + esc(nick[sides[0]] || T[sides[0]].name) + ' vs. ' + esc(nick[sides[1]] || T[sides[1]].name) + ' &middot; ' + money(D.pay.champ) + ' / ' + money(D.pay.second) + '</div>' +
      '</div>' +
      '<div class="w17-mu">' + side(sides[0]) + '<div class="w17-vs" aria-hidden="true">VS</div>' + side(sides[1]) + '</div>' +
      '<div class="po-slate">' +
        '<div class="po-slate-top"><span class="po-slate-h">Week 17 slate</span><span class="po-slate-as">' + esc(W.as_of) + '</span></div>' +
        '<div class="po-slate-row"><span class="po-slate-k">NFL games</span><span class="po-slate-v"><b class="g">' + SL.final + '</b> of ' + SL.total + ' final' + (SL.live ? ' &middot; <b>' + SL.live + '</b> in progress' : '') + ' &middot; <b>' + SL.left + '</b> left</span>' +
          (wl ? '<span class="po-slate-w"><i>' + (SL.final ? 'Left:' : 'Schedule:') + '</i>' + wl + '</span>' : '') + '</div>' +
        '<div class="po-slate-row"><span class="po-slate-k">First kickoff</span><span class="po-slate-v">' + esc(W.kickoff.et) + ' &middot; ' + esc(W.kickoff.game) + '</span></div>' +
        '<div class="po-slate-row"><span class="po-slate-k">Final starters</span><span class="po-slate-v"><b class="g">' + W.starters.played + '</b> of ' + W.starters.total + ' played' + (W.starters.live ? ' &middot; <b>' + W.starters.live + '</b> in progress' : '') + ' &middot; <b>' + W.starters.left + '</b> left</span></div>' +
        '<div class="w16-games">' + SL.games.map(function (g) { return '<span class="w16-g"><b>' + esc(g.game) + '</b> ' + esc(g.when) + (g.score ? ' &middot; ' + esc(g.score) : '') + '</span>'; }).join('') + '</div>' +
      '</div>' +
      (W.third_place && W.third_place.length === 2 ? '<div class="w17-third"><b>3rd-place game:</b> ' + esc(T[W.third_place[0]].name) + ' vs. ' + esc(T[W.third_place[1]].name) + ' for ' + money(D.pay.third) + '</div>' : '') +
      '<div class="po-top2-foot">' + esc(W.odds_note) + ' ' + esc(W.proj_note) + ' <a href="./odds-chart.html">Live odds chart</a> &middot; <a href="./dynasty-vs-coolers.html">The Dynasty vs. The Coolers preview</a></div>' +
    '</section>';
    var order = W.finalists.slice().sort(function (a, b) { var x = TR.teams[a], y = TR.teams[b]; return fin ? ((y ? y.pts : 0) - (x ? x.pts : 0)) : ((y ? y.proj : 0) - (x ? x.proj : 0)); });
    h += '<section class="po-trk" id="w15-tracker" aria-labelledby="po-trk-h">' +
      '<div class="po-trk-head"><h2 class="po-trk-h" id="po-trk-h">' + icon('cal') + ' Who&rsquo;s played &amp; who&rsquo;s left</h2>' +
      '<div class="po-trk-sub">Week 17 &middot; Championship starters &middot; <span>as of ' + esc(TR.as_of) + '</span></div></div>' +
      '<div class="po-trk-grid">' + order.map(function (k, i) {
        var t = T[k], x = TR.teams[k]; if (!x) return '';
        function isLive(p) { return p.state === 'live' || p.state === 'in_progress' || p.state === 'in'; }
        function prow(p) {
          var lv = isLive(p);
          return '<li class="po-trk-p' + (lv ? ' live' : '') + '"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.matchup) + '</span>' +
            (lv ? '<span class="po-trk-live">LIVE' + (p.clock ? ' &middot; ' + esc(p.clock) : '') + '</span>' : '') + '</div>' +
            '<div class="po-trk-st">' + esc(p.stat) + '</div></div><span class="po-trk-pt' + (lv ? ' live' : '') + '">' + Number(p.pts).toFixed(1) + '</span></li>';
        }
        var doneRows = (x.played_rows || []).filter(function (p) { return !isLive(p); });
        var liveRows = (x.played_rows || []).filter(isLive);
        var lr = (x.left_rows || []).map(function (p) {
          return '<li class="po-trk-p left"><span class="po-trk-sl">' + esc(p.slot) + '</span><div class="po-trk-m"><div class="po-trk-l1"><b>' + esc(p.name) + '</b><span class="po-trk-mu">' + esc(p.nfl) + ' ' + esc(p.opp) + '</span></div>' +
            '<div class="po-trk-st">' + esc(p.when) + (p.proj != null ? ' &middot; proj ' + Number(p.proj).toFixed(1) : '') + '</div></div><span class="po-trk-pt proj">' + (p.proj != null ? Number(p.proj).toFixed(1) : '') + '</span></li>';
        }).join('');
        return '<article class="po-trk-c"><div class="po-trk-ch">' + logo(t, 'po-logo') + '<div class="po-trk-cn"><h3>' + esc(t.name) + '</h3>' +
          '<div class="po-trk-ct"><b>' + x.played + '/' + x.starters + '</b> played' + (x.live ? ' &middot; <b>' + x.live + '</b> live' : '') + ' &middot; <b>' + x.left + '</b> left</div></div>' +
          '<div class="po-trk-tot"><b>' + (fin ? Number(x.pts).toFixed(1) : Number(x.proj).toFixed(1)) + '</b><span>' + (fin ? 'pts' : 'proj') + '</span><em>#' + (i + 1) + '</em></div></div>' +
          (liveRows.length ? '<div class="po-trk-sh live">In progress <span>' + liveRows.length + '</span></div><ul class="po-trk-l">' + liveRows.map(prow).join('') + '</ul>' : '') +
          (doneRows.length ? '<div class="po-trk-sh done">Played <span>' + doneRows.length + '</span></div><ul class="po-trk-l">' + doneRows.map(prow).join('') + '</ul>' : '') +
          (lr ? '<div class="po-trk-sh">Still to play <span>' + x.left_rows.length + '</span></div><ul class="po-trk-l">' + lr + '</ul>' : '') +
        '</article>';
      }).join('') + '</div>' +
      '<p class="po-trk-foot">' + esc(TR.lineups) + ' ' + esc(TR.scoring) + (fin ? ' Teams ordered by points so far.' : ' Teams ordered by projected points.') + '</p>' +
    '</section>';
    return h;
  }


  function w17OddsFor(D, k) {
    if (!(D.w17 && D.w17.odds && D.w17.odds[k])) return null;
    var base = Object.assign({}, D.teams[k].odds || {}, (D.w16 && D.w16.odds && D.w16.odds[k]) || {});
    var o = D.w17.odds[k];
    base.champ = o.champ; base.second = o.second;
    var pay = D.pay || {};
    var ev = (pay.champ || 0) * o.champ / 100 + (pay.second || 0) * o.second / 100 + (base.third || 0) * (pay.third || 0) / 100;
    base.ev = Math.round(ev);
    base.ev_total = Math.round(ev) + (base.rs || 0);
    return base;
  }

  function render(D) {
    if (tbHost) return renderTB(D);
    var T = D.teams, S = D.seeds, P = D.pay, h = '';
    var W17MODE = !!D.w17;
    var W16MODE = !!(D.w16 && D.w15_final);
    if (W17MODE) h += renderW17(D);
    else if (W16MODE) h += renderW16(D);
    /* Toilet Bowl: only a small golden toilet icon (links to toilet-bowl.html), centered between the odds and Who's played & who's left */
    var tbLink = '<div class="po-tb-link"><a class="po-tb-ico" href="./toilet-bowl.html" title="Toilet Bowl" aria-label="Toilet Bowl">' + TB_SVG + '</a></div>';
    var rs = T[D.rs_winner];
    if (!W16MODE) {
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
    /* tiny 34px Toilet Bowl bubble is inserted under #w15-odds by assets/tb-bubble.js */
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
    }
    /* Hulking Up's Shit Talking Board */
    h += '<section class="po-tt" id="trash-talk" aria-labelledby="po-tt-h">' +
      '<div class="po-tt-head">' +
        '<div class="po-tt-titles">' +
          '<h2 class="po-tt-h" id="po-tt-h">Hulking Up&rsquo;s Shit Talking Board</h2>' +
          '<div class="po-tt-sub">2026 Return of the RB &middot; Team names only &middot; Auto-refreshes every 30s</div>' +
        '</div>' +
        '<div class="po-tt-meta">' +
          '<span class="po-tt-cnt" id="tt-count">0 posts</span>' +
          '<button type="button" class="po-tt-ref" id="tt-refresh">Refresh</button>' +
        '</div>' +
      '</div>' +
      '<form class="po-tt-form" id="tt-form" novalidate>' +
        '<div class="po-tt-row">' +
          '<div class="po-tt-fld">' +
            '<label for="tt-team">Team</label>' +
            '<select class="po-tt-in" id="tt-team" required><option value="">Pick your team&hellip;</option></select>' +
          '</div>' +
          '<div class="po-tt-fld">' +
            '<label for="tt-pass">League passcode <span class="po-tt-saved" id="tt-saved" hidden>Saved</span></label>' +
            '<input class="po-tt-in" id="tt-pass" type="password" placeholder="Enter league passcode" autocapitalize="none" autocorrect="off" autocomplete="off" spellcheck="false" required>' +
            '<div class="po-tt-hint">Remembered on this device after your first post.</div>' +
          '</div>' +
        '</div>' +
        '<div class="po-tt-fld">' +
          '<div class="po-tt-replying" id="tt-replying" hidden><span class="po-tt-replying-t" id="tt-replying-t"></span><button type="button" class="po-tt-cancel" id="tt-reply-cancel">Cancel</button></div>' +
          '<label for="tt-text">Message</label>' +
          '<textarea class="po-tt-ta" id="tt-text" rows="2" maxlength="280" placeholder="Drop your Week 17 trash talk&hellip;" required></textarea>' +
        '</div>' +
        '<div class="po-tt-bar">' +
          '<div class="po-tt-left">' +
            '<span class="po-tt-chars" id="tt-chars">0 / 280</span>' +
            '<span class="po-tt-st" id="tt-status" role="status" aria-live="polite"></span>' +
          '</div>' +
          '<button type="submit" class="po-tt-btn" id="tt-submit">Post</button>' +
        '</div>' +
      '</form>' +
      '<div class="po-tt-feed" id="tt-feed"><div class="po-tt-empty">Loading board&hellip;</div></div>' +
    '</section>';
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
      '<div class="po-rd"><h3>Week 15 &middot; Round 1' + (W16MODE ? ' &middot; Final' : '') + '</h3>' + (W16MODE ? D.w15_final.results.map(function (r) { return slot(r.key, Number(r.pts).toFixed(1) + ' &middot; ' + (r.outcome === 'advanced' ? 'Advanced' : 'Eliminated')); }).join('') : S.slice(2).map(function (k) { return slot(k, pc(T[k].odds.r1) + ' to advance'); }).join('')) + '<p>One all-play among seeds 3&ndash;6. The top two scores advance.</p></div>' +
      '<div class="po-rd"><h3>Week 16 &middot; Final four' + (W17MODE ? ' &middot; Final' : '') + '</h3>' + (W17MODE && D.w16_final ? D.w16_final.results.map(function (r) { return slot(r.key, Number(r.pts).toFixed(1) + ' &middot; ' + (r.outcome === 'final' ? 'To the final' : '3rd-place game')); }).join('') : W16MODE ? D.w16.teams.map(function (k) { return slot(k, esc(D.w16.via[k]) + ' &middot; ' + pc(D.w16.odds[k].final) + ' to reach the final'); }).join('') : S.slice(0, 2).map(function (k) { return slot(k, 'Bye'); }).join('') + '<div class="po-tbd">+ the two Week 15 survivors</div>') + '<p>Another all-play. The top two scores reach the final.</p></div>' +
      '<div class="po-rd"><h3>Week 17 &middot; Championship</h3>' + (W17MODE ? D.w17.finalists.map(function (k) { return slot(k, 'Week 16: ' + Number(D.w16.points[k]).toFixed(1) + ' &middot; ' + pc(D.w17.odds[k].champ) + ' to win the title'); }).join('') + '<div class="po-tbd">3rd-place game: ' + D.w17.third_place.map(function (k) { return esc(T[k].name); }).join(' vs. ') + ', for ' + money(P.third) + '</div>' : '<div class="po-tbd">Head-to-head final for ' + money(P.champ) + ' / ' + money(P.second) + '</div><div class="po-tbd">3rd-place game: the other two Week 16 teams, for ' + money(P.third) + '</div>') + '<p>' + esc(D.format[2]) + '</p></div>' +
      '</div></section>';
    /* power rankings */
    h += '<section class="po-sec" id="rankings"><h2>' + icon('trophy') + ' Power rankings</h2><p class="po-note">Power score: 60% season all-play win rate + 40% all-play win rate over the last four weeks.</p><div class="po-cards">';
    D.power.forEach(function (k, i) {
      var t = T[k];
      h += '<article class="po-card' + (k === 'Coolers' ? ' me' : '') + '"><div class="po-ch"><div class="po-rk">' + (i + 1) + '</div>' + logo(t) + '<div><h3>' + esc(t.name) + '</h3><div class="po-meta">Seed ' + t.seed + ' &middot; ' + t.w + '-' + t.l + ' &middot; ' + pc(w17OddsFor(D, k) ? w17OddsFor(D, k).champ : (W16MODE && D.w16.odds[k] ? D.w16.odds[k].champ : t.odds.champ)) + ' to win it all</div></div></div>' +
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
        '<div class="po-ev"><span class="po-pill">Title <b>' + pc((w17OddsFor(D, k) || t.odds).champ) + '</b></span><span class="po-pill">Expected winnings <b>' + money((w17OddsFor(D, k) || t.odds).ev_total) + '</b></span>' + (t.odds.rs ? '<span class="po-pill">incl. ' + money(t.odds.rs) + ' banked</span>' : '') + '</div></article>';
    });
    h += '</div></section>';
    /* odds */
    var byOdds = S.slice().sort(function (a, b) { var ob = w17OddsFor(D, b) ? w17OddsFor(D, b).champ : ((W16MODE && D.w16.odds[b]) ? D.w16.odds[b].champ : T[b].odds.champ), oa = w17OddsFor(D, a) ? w17OddsFor(D, a).champ : ((W16MODE && D.w16.odds[a]) ? D.w16.odds[a].champ : T[a].odds.champ); return ob - oa; });
    var mx = (w17OddsFor(D, byOdds[0]) || T[byOdds[0]].odds).champ;
    h += '<section class="po-sec" id="analysis"><h2>' + icon('odds') + ' Title odds &amp; expected winnings</h2><div class="po-tw"><table class="po-tbl"><thead><tr><th>Team</th><th>Seed</th><th>Wk 15</th><th>Final</th><th>Title</th><th>Exp. $</th></tr></thead><tbody>' +
      byOdds.map(function (k) { var t = T[k], o = w17OddsFor(D, k) || ((W16MODE && D.w16.odds[k]) ? Object.assign({}, t.odds, D.w16.odds[k]) : t.odds); return '<tr><td>' + logo(t, '') + '<span>' + esc(t.name) + '</span></td><td>' + t.seed + '</td><td>' + (W16MODE && D.w15_final.dropped.indexOf(k) >= 0 ? 'Eliminated' : (t.seed <= 2 ? 'Bye' : pc(o.r1))) + '</td><td>' + pc(o.final) + '</td><td class="gold">' + pc(o.champ) + '<span class="po-bar"><i style="width:' + (100 * o.champ / mx).toFixed(1) + '%"></i></span></td><td>' + money(o.ev_total) + '</td></tr>'; }).join('') +
      '</tbody></table></div><p class="po-model">' + icon('info') + ' ' + esc(D.model) + ' Expected winnings = chance of each finish &times; its payout' + (D.rs_winner ? ', plus the ' + money(P.rs) + ' already won by ' + esc(T[D.rs_winner].name) : '') + '.</p></section>';
    /* week 15 */
    if (!W16MODE)
    h += '<section class="po-sec" id="week15"><h2>' + icon('cal') + ' Week 15 preview</h2><p class="po-note">Seeds 3&ndash;6, one all-play, top two scores advance. First NFL kickoff: ' + esc(D.kickoff.et) + ' (' + esc(D.kickoff.game) + '). No NFL byes in Week 15.</p><div class="po-w15">' +
      D.w15.map(function (k) { var t = T[k]; return '<div class="po-wc"><div class="po-ch">' + logo(t) + '<div><h3>' + esc(t.name) + '</h3><div class="po-meta">Seed ' + t.seed + ' &middot; ' + pc(t.odds.r1) + ' to advance</div></div></div>' +
        '<div class="po-wcn"><div><b>' + num(t.avg) + '</b><span>Season avg</span></div><div><b>' + num(t.l4_avg) + '</b><span>Last 4 avg</span></div><div><b>' + num(t.hi) + '</b><span>Season high</span></div></div>' +
        '<div class="po-pl"><ul>' + t.players.map(function (p) { return '<li><b>' + esc(p.name) + '</b> <span>' + esc(p.wk15) + (p.when ? ', ' + esc(p.when) : '') + '</span>' + inj(p.inj) + '</li>'; }).join('') + '</ul></div></div>'; }).join('') +
      '</div><p class="po-model">' + esc(D.lineup_note) + '</p></section>';
    /* storylines */
    h += '<section class="po-sec" id="storylines"><h2>' + icon('flame') + ' Storylines</h2><div class="po-st">' + D.story.map(function (s) { return '<article><h3>' + esc(s.h) + '</h3><p>' + esc(s.p) + '</p></article>'; }).join('') + '</div><p class="po-model">' + esc(D.verified) + '.</p></section>';
    host.innerHTML = h;
    window.PLAYOFFS = D;
    initTrashTalk();
    document.dispatchEvent(new Event('playoffs-ready'));
  }
  fetch(ROOT + 'data/playoffs.json?v=' + Date.now(), { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(render).catch(function () { host.innerHTML = '<div class="po-err">The playoff analysis didn&rsquo;t load. Refresh to try again.</div>'; });
})();
