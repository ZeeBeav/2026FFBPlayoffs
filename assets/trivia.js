/* Bar Trivia arcade widget: 22 questions, 22 seconds each, speed scoring, initials + Top 10.
   Self-contained. Mount point: <div id="bar-trivia"></div>. Data: data/trivia.json.
   Shared leaderboard: set LEADERBOARD_API_URL below (or window.LEADERBOARD_API_URL before this script loads).
   GET <url> -> {entries:[{initials,score,correct,playedAt}]}   POST <url> {initials,score,correct,playedAt}  (see leaderboard-backend/)
   With no URL (or if it is unreachable) scores are kept in this browser only (localStorage). */
(function () {
  'use strict';
  var LEADERBOARD_API_URL = 'https://script.google.com/macros/s/AKfycbzoqvGjMAyvct1ktq82TmXc4RDzDzDoS_x0fgJboC2ssm7-x3WeylA-fF3Z_ZUeHIHXIQ/exec';   /* <-- paste the Cloudflare Worker / Apps Script web-app URL here to turn on the shared league-wide Top 10 */
  if (window.LEADERBOARD_API_URL) LEADERBOARD_API_URL = String(window.LEADERBOARD_API_URL);
  var LS_BOARD = 'zb.trivia.board.v1', LS_UI = 'zb.trivia.ui.v1', LS_SYNC = 'zb.trivia.synced.v1';
  var NQ = 22, SECS = 22, MS = SECS * 1000, BASE_PTS = 100, BONUS_PTS = 900, MAX_SCORE = NQ * (BASE_PTS + BONUS_PTS);
  var cs = document.currentScript;
  var ROOT = (cs && cs.src) ? cs.src.replace(/assets\/trivia\.js.*$/, '') : './';
  var LETTERS = ['A', 'B', 'C', 'D'];

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Number(n).toLocaleString('en-US'); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  var UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';
  var DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';

  /* ---------- scoring + validation (the same rules the backend enforces) ---------- */
  function points(remainingMs) { return BASE_PTS + Math.round(BONUS_PTS * Math.max(0, Math.min(MS, remainingMs)) / MS); }
  function validEntry(e) {
    if (!e || typeof e !== 'object') return false;
    if (typeof e.initials !== 'string' || !/^[A-Z]{3}$/.test(e.initials)) return false;
    if (typeof e.score !== 'number' || e.score % 1 !== 0 || e.score < 0 || e.score > MAX_SCORE) return false;
    if (typeof e.correct !== 'number' || e.correct % 1 !== 0 || e.correct < 0 || e.correct > NQ) return false;
    if (e.score > e.correct * (BASE_PTS + BONUS_PTS) || e.score < e.correct * BASE_PTS) return false;   /* every right answer is worth 100..1000, wrong/timeouts 0 */
    if (typeof e.playedAt !== 'string' || isNaN(Date.parse(e.playedAt))) return false;
    return true;
  }
  function cmp(a, b) { return b.score - a.score || b.correct - a.correct || Date.parse(a.playedAt) - Date.parse(b.playedAt); }
  function cleanList(arr) { return (Array.isArray(arr) ? arr : []).filter(validEntry).sort(cmp); }

  /* ---------- leaderboard client: shared API with localStorage fallback ---------- */
  function withTimeout(url, opts, ms) {
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms); opts = opts || {}; opts.signal = c.signal;
    return fetch(url, opts).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  var Board = {
    local: function () { return cleanList(lsGet(LS_BOARD, [])); },
    saveLocal: function (e) { var l = Board.local(); l.push(e); l.sort(cmp); lsSet(LS_BOARD, l.slice(0, 50)); },
    configured: function () { return !!LEADERBOARD_API_URL; },
    top: function () {   /* -> Promise<{entries, source:'league'|'device', offline:boolean}> */
      var dev = function (off) { return { entries: Board.local().slice(0, 10), source: 'device', offline: !!off }; };
      if (!Board.configured()) return Promise.resolve(dev(false));
      return withTimeout(LEADERBOARD_API_URL + (LEADERBOARD_API_URL.indexOf('?') > -1 ? '&' : '?') + 'op=top&_=' + Date.now(), { cache: 'no-store' }, 6000)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) { return { entries: cleanList(Array.isArray(j) ? j : (j.entries || j.top || [])).slice(0, 10), source: 'league', offline: false }; })
        .catch(function () { return dev(true); });
    },
    send: function (e) {   /* POST one entry; resolves true only when the league board accepted it */
      return withTimeout(LEADERBOARD_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(e) }, 8000)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json().catch(function () { return { ok: true }; }); })
        .then(function (j) { if (j && j.ok === false) throw new Error(j.error || 'rejected'); return true; });
    },
    key: function (e) { return e.initials + '|' + e.score + '|' + e.correct + '|' + e.playedAt; },
    synced: function () { var l = lsGet(LS_SYNC, []); return Array.isArray(l) ? l : []; },
    markSynced: function (e) { var l = Board.synced(), k = Board.key(e); if (l.indexOf(k) < 0) { l.push(k); lsSet(LS_SYNC, l.slice(-200)); } },
    post: function (e) {   /* -> Promise<'league'|'device'|'device-offline'> */
      Board.saveLocal(e);
      if (!Board.configured()) return Promise.resolve('device');
      return Board.send(e).then(function () { Board.markSynced(e); return 'league'; }, function () { return 'device-offline'; });
    },
    /* one-time carry-over: device scores saved before the shared board existed (or while it was unreachable) are posted once each */
    syncing: null,
    sync: function () {
      if (!Board.configured()) return Promise.resolve(false);
      if (Board.syncing) return Board.syncing;
      var done = Board.synced(), todo = Board.local().filter(function (e) { return done.indexOf(Board.key(e)) < 0; });
      if (!todo.length) return Promise.resolve(false);
      var posted = false, chain = Promise.resolve();
      todo.slice().reverse().forEach(function (e) {   /* oldest/lowest first so the newest high score lands last */
        chain = chain.then(function () { return Board.send(e).then(function () { Board.markSynced(e); posted = true; }, function () { /* stays unsynced: retried on the next load */ }); });
      });
      Board.syncing = chain.then(function () { Board.syncing = null; return posted; });
      return Board.syncing;
    }
  };

  /* ---------- widget ---------- */
  function Widget(host, data) {
    var Q = data.questions, self = this;
    var ui = lsGet(LS_UI, null) || {}; var st = ui.state === 'hidden' ? 'hidden' : 'compact';
    var g = null, timer = null, board = { entries: [], source: 'device' }, myEntry = null, lastResult = null;
    host.innerHTML = '<section class="bt" id="bt" data-state="' + st + '" data-mode="idle" aria-label="League bar trivia">' +
      '<div class="bt-bar"><div class="bt-badge"><b>The LEAGUE Bar Trivia</b><small>' + NQ + ' questions &middot; ' + SECS + ' seconds each &middot; faster = more points</small></div>' +
      '<button type="button" class="bt-hi" id="bt-hi-btn" aria-label="Top scores. Open the Top 10 leaderboard"><span class="bt-hi-k" id="bt-hi-k">#1 high score</span><span class="bt-hi-v bt-mono bt-roll" id="bt-hi">&hellip;</span></button>' +
      '<div class="bt-actions"><button type="button" class="bt-btn pri bt-play" id="bt-play">Play ' + NQ + '-Question Bar Trivia</button>' +
      '<button type="button" class="bt-btn bt-top" id="bt-top">Top 10</button>' +
      '<button type="button" class="bt-tog" id="bt-tog" aria-expanded="' + (st !== 'hidden') + '" aria-controls="bt-body" aria-label="Hide Bar Trivia">' + CHEV + '</button></div></div>' +
      '<div class="bt-body" id="bt-body" hidden></div><div class="bt-sr" id="bt-live" aria-live="polite"></div></section>';
    var root = host.querySelector('#bt'), body = host.querySelector('#bt-body'), live = host.querySelector('#bt-live');
    var $ = function (id) { return host.querySelector('#' + id); };

    function setState(s) {
      st = s; root.setAttribute('data-state', s); var open = s !== 'hidden';
      var t = $('bt-tog'); t.setAttribute('aria-expanded', open ? 'true' : 'false'); t.setAttribute('aria-label', open ? 'Hide Bar Trivia' : 'Show Bar Trivia');
      if (s === 'hidden' || s === 'compact') lsSet(LS_UI, { state: s });
    }
    function setMode(m) { root.setAttribute('data-mode', m); }
    function openBody() { body.hidden = false; root.setAttribute('data-state', 'open'); st = 'open'; }
    function closeBody() { stopTimer(); g = null; body.hidden = true; body.innerHTML = ''; setMode('idle'); setState('compact'); }
    function announce(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }
    function scrollTo() { try { root.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) {} }

    /* high-score roller: with 2+ scores, the top 3 roll upward one at a time (#1 -> #2 -> #3 -> #1) */
    var roll = { items: [], idx: 0, timer: null, paused: false, key: '' };
    function rollLine(e, rank) { return '<span class="bt-rl"><b class="bt-rk">#' + rank + '</b> <em>' + esc(e.initials) + '</em> \u00b7 ' + fmt(e.score) + '</span>'; }
    function rollStop() { if (roll.timer) { clearTimeout(roll.timer); roll.timer = null; } }
    function rollSchedule() {
      rollStop();
      if (roll.items.length < 2) return;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      roll.timer = setTimeout(rollStep, 3500);
    }
    function rollStep() {
      roll.timer = null;
      var track = $('bt-roll-t'); if (!track) return;
      if (roll.paused || document.hidden) { rollSchedule(); return; }
      var h = track.firstChild ? track.firstChild.getBoundingClientRect().height : 0;
      roll.idx++;
      track.style.transition = 'transform .6s cubic-bezier(.4,0,.2,1)';
      track.style.transform = 'translateY(' + (-roll.idx * h) + 'px)';
      setTimeout(function () {
        if (roll.idx >= roll.items.length) { roll.idx = 0; track.style.transition = 'none'; track.style.transform = 'translateY(0)'; }
        rollSchedule();
      }, 650);
    }
    function paintHi(entries) {
      var el = $('bt-hi'); if (!el) return;
      var top = entries.slice(0, 3), key = top.map(function (e, i) { return (i + 1) + e.initials + e.score; }).join('|');
      if (key === roll.key && el.querySelector('.bt-rl')) return;   /* unchanged board: keep rolling where it is */
      roll.key = key; rollStop(); roll.idx = 0; roll.items = top;
      var k = $('bt-hi-k');
      if (!top.length) { el.innerHTML = '<span class="bt-rl">No scores yet</span>'; if (k) k.textContent = '#1 high score'; return; }
      if (k) k.textContent = top.length > 1 ? 'Top scores' : '#1 high score';
      var lines = top.map(function (e, i) { return rollLine(e, i + 1); });
      if (top.length > 1) lines.push(rollLine(top[0], 1));   /* clone of #1 so the loop rolls upward seamlessly */
      el.innerHTML = '<span class="bt-roll-t" id="bt-roll-t">' + lines.join('') + '</span>';
      rollSchedule();
    }
    function refreshBoard() { return Board.sync().then(function () { return Board.top(); }).then(function (b) { board = b; paintHi(b.entries); return b; }); }

    /* --- timer --- */
    function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
    function remaining() { return Math.max(0, MS - (performance.now() - g.t0)); }
    function startTimer() { stopTimer(); g.t0 = performance.now(); g.said = {}; tick(); timer = setInterval(tick, 100); }
    function tick() {
      if (!g || g.locked) return;
      var rem = remaining(), s = Math.ceil(rem / 1000);
      var t = $('bt-time'), bar = $('bt-timebar'), cell = $('bt-timecell'); if (!t) return;
      t.textContent = s; bar.firstChild.style.width = (rem / MS * 100).toFixed(1) + '%';
      var low = rem <= 5000; cell.classList.toggle('low', low); bar.classList.toggle('low', low);
      if ((s === 10 || s === 5) && !g.said[s]) { g.said[s] = 1; announce(s + ' seconds left'); }
      if (rem <= 0) answer(-1);
    }

    /* --- screens --- */
    function hud() {
      return '<div class="bt-hud"><div class="bt-cell time" id="bt-timecell"><small>Time</small><b class="bt-mono" id="bt-time">' + SECS + '</b></div>' +
        '<div class="bt-cell"><small>Question</small><b class="bt-mono"><span id="bt-qn">' + (g.i + 1) + '</span>/' + NQ + '</b></div>' +
        '<div class="bt-cell"><small>Score</small><b class="bt-mono" id="bt-score">' + fmt(g.score) + '</b></div>' +
        '<div class="bt-cell"><small>Streak</small><b class="bt-mono" id="bt-streak">' + g.streak + '</b></div></div>' +
        '<div class="bt-bar-t" id="bt-timebar" role="presentation"><i></i></div>';
    }
    function showQuestion() {
      var q = Q[g.i]; g.locked = false; g.pickedIdx = null;
      body.innerHTML = hud() + '<div class="bt-qcard"><span class="bt-cat">' + esc(q.cat) + '</span><h3 class="bt-q" id="bt-q" tabindex="-1">' + esc(q.q) + '</h3>' +
        '<div class="bt-opts" role="group" aria-label="Answers">' + q.options.map(function (o, i) { return '<button type="button" class="bt-opt" data-i="' + i + '" aria-label="' + LETTERS[i] + ': ' + esc(o) + '"><span class="bt-let" aria-hidden="true">' + LETTERS[i] + '</span><span class="bt-ot">' + esc(o) + '</span></button>'; }).join('') + '</div>' +
        '<div id="bt-fbhost"></div></div>' +
        '<div class="bt-row-b"><span class="bt-sub">Keys: A B C D or 1 2 3 4 &middot; Enter for next</span><button type="button" class="bt-quit" id="bt-quit">Quit game</button></div><div id="bt-confirm"></div>';
      setMode('play'); startTimer();
      var qe = $('bt-q'); if (qe) qe.focus({ preventScroll: true });
    }
    function answer(i) {
      if (!g || g.locked) return;
      var rem = remaining(); stopTimer(); g.locked = true; var q = Q[g.i];
      var timeout = i < 0, ok = !timeout && i === q.answer, pts = ok ? points(rem) : 0;
      g.score += pts; g.streak = ok ? g.streak + 1 : 0; if (ok) { g.correct++; g.best = Math.max(g.best, g.streak); }
      g.log.push({ n: g.i + 1, pick: i, ok: ok, pts: pts, remMs: Math.round(rem) });
      var opts = body.querySelectorAll('.bt-opt');
      [].forEach.call(opts, function (b, k) { b.disabled = true; if (k === q.answer) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); else b.classList.add('dim'); });
      $('bt-score').textContent = fmt(g.score); $('bt-streak').textContent = g.streak;
      $('bt-timecell').classList.remove('low'); $('bt-timebar').classList.remove('low');
      $('bt-time').textContent = Math.ceil(rem / 1000); $('bt-timebar').firstChild.style.width = (rem / MS * 100).toFixed(1) + '%';
      var last = g.i === NQ - 1;
      var head = ok ? 'Correct!' : (timeout ? 'Time\u2019s up!' : 'Not quite!');
      $('bt-fbhost').innerHTML = '<div class="bt-fb ' + (ok ? 'ok' : 'bad') + '" id="bt-fb" role="status"><div class="bt-fb-h"><strong>' + head + '</strong><span class="bt-pts bt-mono" id="bt-pts" data-pts="' + pts + '">' + (ok ? '+' + fmt(pts) : '0') + ' pts</span>' +
        '<span class="bt-run bt-mono">Score ' + fmt(g.score) + ' &middot; Streak ' + g.streak + (ok ? ' &middot; ' + (rem / 1000).toFixed(1) + 's left' : '') + '</span></div>' +
        (ok ? '' : '<p class="bt-fact" style="margin-bottom:0"><b>Answer</b>' + esc(q.options[q.answer]) + '</p>') +
        '<p class="bt-fact"><b>Fact</b>' + esc(q.fact) + '</p><button type="button" class="bt-btn pri" id="bt-next">' + (last ? 'See final score' : 'Next question') + '</button></div>';
      announce(head + ' ' + (ok ? pts + ' points.' : 'No points.') + ' Correct answer: ' + q.options[q.answer] + '.');
      var nx = $('bt-next'); nx.focus({ preventScroll: true }); nx.onclick = next;
    }
    function next() { if (!g || !g.locked) return; if (g.i >= NQ - 1) return finish(); g.i++; showQuestion(); }
    function gradeOf(c) { return c === NQ ? 'Perfect game' : c >= 19 ? 'League historian' : c >= 15 ? 'Sharp regular' : c >= 10 ? 'Barstool contender' : 'Rookie at the bar'; }

    function finish() {
      stopTimer(); g.finished = true; g.locked = true; setMode('done');
      lastResult = { score: g.score, correct: g.correct, best: g.best, posted: false };
      body.innerHTML = '<div class="bt-final"><h3>Game over &middot; all ' + NQ + ' answered</h3><div class="bt-big bt-mono" id="bt-final">' + fmt(g.score) + '</div>' +
        '<div class="bt-grade">' + esc(gradeOf(g.correct)) + '</div><p class="bt-sub"><span id="bt-correct">' + g.correct + '/' + NQ + '</span> correct &middot; best streak ' + g.best + ' &middot; max possible ' + fmt(MAX_SCORE) + '</p>' +
        '<p class="bt-sub" id="bt-rank">Checking the Top 10&hellip;</p>' +
        '<form class="bt-init" id="bt-initform" autocomplete="off"><span class="bt-lg" id="bt-initlg">Enter your initials</span><div class="bt-slots" role="group" aria-labelledby="bt-initlg">' +
        [0, 1, 2].map(function (k) { return '<div class="bt-slot"><button type="button" class="bt-up" data-k="' + k + '" aria-label="Letter ' + (k + 1) + ' up" tabindex="-1">' + UP + '</button><input class="bt-ini bt-mono" data-k="' + k + '" maxlength="1" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Initial ' + (k + 1) + ' of 3"><button type="button" class="bt-dn" data-k="' + k + '" aria-label="Letter ' + (k + 1) + ' down" tabindex="-1">' + DOWN + '</button></div>'; }).join('') +
        '</div><button type="submit" class="bt-btn pri" id="bt-post" disabled>Post my score</button><p class="bt-init-hint">3 letters, A to Z. Type them or use the arrows.</p></form>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn sm" id="bt-again">Play again</button><button type="button" class="bt-btn sm ghost" id="bt-skip">Skip &middot; view Top 10</button></div></div>';
      wireInitials();
      $('bt-again').onclick = startGame; $('bt-skip').onclick = function () { showBoard(null); };
      Board.top().then(function (b) {
        board = b; paintHi(b.entries); var el = $('bt-rank'); if (!el) return;
        var below = b.entries.filter(function (e) { return e.score > g.score; }).length + 1;
        el.textContent = b.entries.length < 10 || below <= 10 ? 'This score would land #' + below + ' on the Top 10. Post it!' : 'Just outside the Top 10 right now. You can still post it.';
      });
      announce('Game over. Final score ' + g.score + ', ' + g.correct + ' of ' + NQ + ' correct. Enter your initials to post your score.');
      var f = body.querySelector('.bt-ini'); if (f) f.focus({ preventScroll: true });
    }
    function wireInitials() {
      var ins = [].slice.call(body.querySelectorAll('.bt-ini')), post = $('bt-post'), form = $('bt-initform');
      function val() { return ins.map(function (i) { return i.value; }).join(''); }
      function sync() { post.disabled = !/^[A-Z]{3}$/.test(val()); }
      function cyc(k, d) { var c = ins[k].value; var n = c ? (c.charCodeAt(0) - 65 + d + 26) % 26 : (d > 0 ? 0 : 25); ins[k].value = String.fromCharCode(65 + n); sync(); }
      ins.forEach(function (inp, k) {
        inp.addEventListener('input', function () { var v = inp.value.toUpperCase().replace(/[^A-Z]/g, ''); inp.value = v.slice(-1); if (inp.value && k < 2) ins[k + 1].focus(); sync(); });
        inp.addEventListener('focus', function () { inp.select(); });
        inp.addEventListener('keydown', function (e) {
          if (e.key === 'Backspace' && !inp.value && k > 0) { ins[k - 1].value = ''; ins[k - 1].focus(); sync(); e.preventDefault(); }
          else if (e.key === 'ArrowUp') { cyc(k, 1); e.preventDefault(); }
          else if (e.key === 'ArrowDown') { cyc(k, -1); e.preventDefault(); }
          else if (e.key === 'ArrowLeft' && k > 0) { ins[k - 1].focus(); e.preventDefault(); }
          else if (e.key === 'ArrowRight' && k < 2) { ins[k + 1].focus(); e.preventDefault(); }
          e.stopPropagation();
        });
      });
      [].forEach.call(body.querySelectorAll('.bt-up'), function (b) { b.onclick = function () { cyc(+b.dataset.k, 1); ins[+b.dataset.k].focus(); }; });
      [].forEach.call(body.querySelectorAll('.bt-dn'), function (b) { b.onclick = function () { cyc(+b.dataset.k, -1); ins[+b.dataset.k].focus(); }; });
      form.onsubmit = function (e) {
        e.preventDefault();
        if (!g || !g.finished || lastResult.posted) return;                     /* initials only exist after all 22 answers */
        var entry = { initials: val(), score: g.score, correct: g.correct, playedAt: new Date().toISOString() };
        if (!validEntry(entry)) return;
        lastResult.posted = true; post.disabled = true; post.textContent = 'Posting\u2026';
        Board.post(entry).then(function (where) { myEntry = entry; return Board.top().then(function (b) { board = b; paintHi(b.entries); showBoard(entry, where); }); });
      };
    }
    function showBoard(mine, where) {
      stopTimer(); setMode('board'); openBody();
      var rows = board.entries, hit = -1;
      if (mine) rows.forEach(function (e, i) { if (hit < 0 && e.initials === mine.initials && e.score === mine.score && e.playedAt === mine.playedAt) hit = i; });
      var msg = '';
      if (where === 'league') msg = '<div class="bt-msg" role="status">Posted! Everyone in the league can see ' + esc(mine.initials) + ' now.</div>';
      else if (where === 'device') msg = '<div class="bt-msg warn" role="status">Score saved on this device. The shared league-wide board is not switched on yet.</div>';
      else if (where === 'device-offline') msg = '<div class="bt-msg warn" role="status">The league board couldn\u2019t take the score right now, so it\u2019s saved on this device.</div>';
      if (mine && where && hit < 0 && rows.length >= 10) msg += '<p class="bt-sub" style="text-align:center">' + esc(mine.initials) + ' ' + fmt(mine.score) + ' is just outside the Top 10.</p>';
      var tbl = rows.length ? '<table class="bt-tbl bt-mono" id="bt-tbl"><thead><tr><th scope="col">#</th><th scope="col">Initials</th><th scope="col" class="n">Score</th><th scope="col" class="n">Right</th><th scope="col" class="dt n">Played</th></tr></thead><tbody>' +
        rows.map(function (e, i) { var d = new Date(e.playedAt); return '<tr class="bt-row' + (i === hit ? ' me' : '') + '"><td class="rk">' + (i + 1) + '</td><td class="ini">' + esc(e.initials) + '</td><td class="n sc">' + fmt(e.score) + '</td><td class="n">' + e.correct + '/' + NQ + '</td><td class="dt n">' + esc(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) + '</td></tr>'; }).join('') + '</tbody></table>'
        : '<div class="bt-empty">No scores on the board yet. Finish all ' + NQ + ' questions to be the first.</div>';
      var src = board.source === 'league' ? '<b>League-wide board</b> &middot; everyone sees the same Top 10.' : (board.offline ? 'League board unreachable right now &middot; showing <b>this device</b> only.' : '<b>This device only</b> &middot; the shared league-wide board is not switched on yet.');
      body.innerHTML = (msg) + '<div class="bt-board"><h3>Top 10 record board</h3>' + tbl + '<p class="bt-src">' + src + ' Finish all ' + NQ + ' questions to post initials.</p></div>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn pri sm" id="bt-again">Play ' + NQ + '-Question Bar Trivia</button><button type="button" class="bt-btn sm ghost" id="bt-close">Close</button></div>';
      $('bt-again').onclick = startGame; $('bt-close').onclick = closeBody;
      scrollTo();
    }
    function showQuit() {
      stopTimer(); g.quit = true; setMode('quit');
      body.innerHTML = '<div class="bt-final"><h3>Game over &middot; quit early</h3><div class="bt-big bt-mono">' + fmt(g.score) + '</div><p class="bt-sub">' + g.correct + ' correct of ' + (g.log.length) + ' answered. Quit games can\u2019t post a score.</p>' +
        '<p class="bt-sub" id="bt-noinit">Finish all ' + NQ + ' questions to unlock the initials screen.</p>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn pri sm" id="bt-again">Play again</button><button type="button" class="bt-btn sm" id="bt-viewtop">View Top 10</button><button type="button" class="bt-btn sm ghost" id="bt-close">Close</button></div></div>';
      $('bt-again').onclick = startGame; $('bt-close').onclick = closeBody;
      $('bt-viewtop').onclick = function () { refreshBoard().then(function () { showBoard(null); }); };
    }
    function askQuit() {
      if (!g || g.finished || g.quitAsk) return; g.quitAsk = true;
      if (!g.locked) { stopTimer(); g.pausedAt = performance.now(); }
      var c = $('bt-confirm');
      c.innerHTML = '<div class="bt-confirm" role="alertdialog" aria-label="Quit this game?"><p>Quit this game? You won\u2019t be able to post a score.</p><div><button type="button" class="bt-btn sm" id="bt-qyes">Yes, quit</button><button type="button" class="bt-btn pri sm" id="bt-qno">Keep playing</button></div></div>';
      $('bt-qno').focus({ preventScroll: true });
      $('bt-qyes').onclick = function () { g.quitAsk = false; showQuit(); };
      $('bt-qno').onclick = function () {
        g.quitAsk = false; c.innerHTML = '';
        if (!g.locked) { g.t0 += performance.now() - g.pausedAt; timer = setInterval(tick, 100); tick(); }
      };
    }
    function startGame() {
      stopTimer(); lastResult = null; myEntry = null;
      g = { i: 0, score: 0, streak: 0, best: 0, correct: 0, log: [], locked: false, finished: false, quit: false, quitAsk: false };
      openBody(); showQuestion(); scrollTo();
    }
    function openBoard() { refreshBoard().then(function () { openBody(); showBoard(null); }); }

    /* --- wiring --- */
    $('bt-play').onclick = startGame;
    $('bt-top').onclick = openBoard;
    (function () {
      var hb = $('bt-hi-btn'); if (!hb) return;
      hb.onclick = openBoard;
      var pause = function () { roll.paused = true; }, resume = function () { roll.paused = false; };
      hb.addEventListener('mouseenter', pause); hb.addEventListener('mouseleave', resume);
      hb.addEventListener('focus', pause); hb.addEventListener('blur', resume);
    })();
    $('bt-tog').onclick = function () {
      if (st === 'hidden') { setState('compact'); return; }
      if (st === 'open') { if (g && !g.finished && !g.quit && root.getAttribute('data-mode') === 'play') { askQuit(); return; } closeBody(); return; }
      setState('hidden');
    };
    body.addEventListener('click', function (e) {
      var b = e.target.closest('.bt-opt'); if (b && g && !g.locked) answer(+b.dataset.i);
      if (e.target.closest('#bt-quit')) askQuit();
    });
    document.addEventListener('keydown', function (e) {
      if (!g || root.getAttribute('data-mode') !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (g.quitAsk) return;
      var k = e.key.toLowerCase(), idx = 'abcd'.indexOf(k); if (idx < 0 && '1234'.indexOf(k) > -1 && k.length === 1) idx = +k - 1;
      if (!g.locked && idx > -1 && idx < 4) { e.preventDefault(); answer(idx); }
      else if (g.locked && e.key === 'Enter' && !(t && t.id === 'bt-next')) { e.preventDefault(); next(); }
    });
    self.state = function () { return { g: g, mode: root.getAttribute('data-mode'), state: st }; };
    refreshBoard();
  }

  function boot() {
    var host = document.getElementById('bar-trivia'); if (!host) return;
    fetch(ROOT + 'data/trivia.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ready' || !d.questions || d.questions.length !== NQ) throw new Error('trivia data not ready');
      host.hidden = false; new Widget(host, d);
    }).catch(function () { host.hidden = true; });
  }
  window.BarTrivia = { validEntry: validEntry, points: points, config: function () { return { api: LEADERBOARD_API_URL, questions: NQ, seconds: SECS, max: MAX_SCORE }; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
