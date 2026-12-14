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
  /* Page 2 Trivia keeps its own device-only leaderboard under separate keys; it never reads or writes the keys above or the shared league board. */
  var LS_BOARD_P2 = 'zb.trivia.page2.board.v1', LS_UI_P2 = 'zb.trivia.page2.ui.v1';
  var NQ = 22, SECS = 22, MS = SECS * 1000, BASE_PTS = 100, BONUS_PTS = 900, MAX_SCORE = NQ * (BASE_PTS + BONUS_PTS);
  var P2_MAIN = 22, P2_BONUS = 7, P2_NQ = P2_MAIN + P2_BONUS, P2_MAX = P2_NQ * (BASE_PTS + BONUS_PTS);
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
  function validEntry(e) { return validEntryN(e, NQ, MAX_SCORE); }
  function validEntryN(e, nq, maxScore) {
    if (!e || typeof e !== 'object') return false;
    if (typeof e.initials !== 'string' || !/^[A-Z]{3}$/.test(e.initials)) return false;
    if (typeof e.score !== 'number' || e.score % 1 !== 0 || e.score < 0 || e.score > maxScore) return false;
    if (typeof e.correct !== 'number' || e.correct % 1 !== 0 || e.correct < 0 || e.correct > nq) return false;
    if (e.score > e.correct * (BASE_PTS + BONUS_PTS) || e.score < e.correct * BASE_PTS) return false;   /* every right answer is worth 100..1000, wrong/timeouts 0 */
    if (typeof e.playedAt !== 'string' || isNaN(Date.parse(e.playedAt))) return false;
    return true;
  }
  function cmp(a, b) { return b.score - a.score || b.correct - a.correct || Date.parse(a.playedAt) - Date.parse(b.playedAt); }
  function cleanList(arr) { return (Array.isArray(arr) ? arr : []).filter(validEntry).sort(cmp); }
  function cleanListN(arr, nq, maxScore) { return (Array.isArray(arr) ? arr : []).filter(function (e) { return validEntryN(e, nq, maxScore); }).sort(cmp); }

  /* ---------- leaderboard client: shared API with localStorage fallback ---------- */
  function withTimeout(url, opts, ms) {
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms); opts = opts || {}; opts.signal = c.signal;
    return fetch(url, opts).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  /* opts.board = 'p2' makes this the shared Page 2 board: it reads GET ?op=top&board=p2 and posts {board:'p2', ...}, but ONLY after the backend has
     answered with board === 'p2' (an old backend ignores the field and would file a Page 2 score on the original board). Without opts it is the original board, unchanged. */
  function makeBoard(LS_BOARD, LS_SYNC, LEADERBOARD_API_URL, clean, opts) {
  var BNAME = opts && opts.board || '';
  var capable = BNAME ? null : true;   /* null = not probed yet, true = backend serves this board, false = old/unreachable backend */
  var Board = {
    local: function () { return clean(lsGet(LS_BOARD, [])); },
    saveLocal: function (e) { var l = Board.local(); l.push(e); l.sort(cmp); lsSet(LS_BOARD, l.slice(0, 50)); },
    configured: function () { return !!LEADERBOARD_API_URL; },
    top: function () {   /* -> Promise<{entries, source:'league'|'device', offline:boolean}> */
      var dev = function (off) { return { entries: Board.local().slice(0, 10), source: 'device', offline: !!off }; };
      if (!Board.configured()) return Promise.resolve(dev(false));
      return withTimeout(LEADERBOARD_API_URL + (LEADERBOARD_API_URL.indexOf('?') > -1 ? '&' : '?') + 'op=top' + (BNAME ? '&board=' + BNAME : '') + '&_=' + Date.now(), { cache: 'no-store' }, 6000)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (j) {
          if (BNAME) {
            if (!j || j.board !== BNAME) { capable = false; return dev(false); }   /* old backend: it answered with the ORIGINAL board, so never show or post it as Page 2 */
            capable = true;
          }
          return { entries: clean(Array.isArray(j) ? j : (j.entries || j.top || [])).slice(0, 10), source: 'league', offline: false };
        })
        .catch(function () { if (BNAME) capable = null; return dev(true); });
    },
    ready: function () {   /* -> Promise<boolean>: may this board talk to the shared backend? (always true for the original board) */
      if (!Board.configured()) return Promise.resolve(false);
      if (capable === true) return Promise.resolve(true);
      return Board.top().then(function () { return capable === true; });
    },
    send: function (e) {   /* POST one entry; resolves true only when the league board accepted it */
      return withTimeout(LEADERBOARD_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(BNAME ? Object.assign({ board: BNAME }, e) : e) }, 8000)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json().catch(function () { return { ok: true }; }); })
        .then(function (j) { if (j && j.ok === false) throw new Error(j.error || 'rejected'); return true; });
    },
    key: function (e) { return e.initials + '|' + e.score + '|' + e.correct + '|' + e.playedAt; },
    synced: function () { var l = lsGet(LS_SYNC, []); return Array.isArray(l) ? l : []; },
    markSynced: function (e) { var l = Board.synced(), k = Board.key(e); if (l.indexOf(k) < 0) { l.push(k); lsSet(LS_SYNC, l.slice(-200)); } },
    post: function (e) {   /* -> Promise<'league'|'device'|'device-offline'> */
      Board.saveLocal(e);
      if (!Board.configured()) return Promise.resolve('device');
      if (BNAME) {   /* Page 2: probe first; old backend -> keep it on this device only, nothing is sent */
        return Board.ready().then(function (ok) {
          if (!ok) return capable === false ? 'device' : 'device-offline';
          return Board.send(e).then(function () { Board.markSynced(e); return 'league'; }, function () { return 'device-offline'; });
        });
      }
      return Board.send(e).then(function () { Board.markSynced(e); return 'league'; }, function () { return 'device-offline'; });
    },
    /* one-time carry-over: device scores saved before the shared board existed (or while it was unreachable) are posted once each */
    syncing: null,
    sync: function () {
      if (!Board.configured()) return Promise.resolve(false);
      if (Board.syncing) return Board.syncing;
      if (BNAME && capable !== true) {   /* Page 2: carry-over only once the backend has proved it serves the Page 2 board */
        return Board.ready().then(function (ok) { return ok ? Board.sync() : false; });
      }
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
  return Board;
  }
  var BoardMain = makeBoard(LS_BOARD, LS_SYNC, LEADERBOARD_API_URL, cleanList);
  var validEntryMain = validEntry;



  /* ---------- widget ---------- */
  /* cfg (optional): lets the same widget run Page 2 Trivia. Omitted = the original Past Headline Trivia, same markup as before. */
  function Widget(host, data, cfg) {
    cfg = cfg || {};
    var Q = data.questions, self = this;
    var P = cfg.prefix || 'bt';                       /* id prefix: 'bt' for section 1, 'bt2' for Page 2 */
    var LS_UI = cfg.lsUi || 'zb.trivia.ui.v1';
    var Board = cfg.board || BoardMain;
    var NQ = cfg.nq || 22, MAX_SCORE = NQ * (BASE_PTS + BONUS_PTS);
    var validEntry = cfg.nq ? function (e) { return validEntryN(e, NQ, MAX_SCORE); } : validEntryMain;
    var BONUS_FROM = cfg.bonusFrom || 0;               /* 0-based index of the first El Speciale question; 0 = no bonus stage */
    var MAIN_N = BONUS_FROM || NQ;
    var NAME = cfg.name || 'Bar Trivia';
    var ui = lsGet(LS_UI, null) || {}; var st = ui.state === 'hidden' ? 'hidden' : 'compact';
    var g = null, timer = null, board = { entries: [], source: 'device' }, myEntry = null, lastResult = null;
    host.innerHTML = '<section class="bt" id="' + P + '" data-state="' + st + '" data-mode="idle" aria-label="' + esc(cfg.aria || 'League bar trivia') + '">' +
      '<div class="bt-bar"><div class="bt-badge"><b>' + esc(cfg.title || 'The LEAGUE Bar Trivia') + '</b><small>' + (cfg.sub || NQ + ' questions &middot; ' + SECS + ' seconds each &middot; faster = more points') + '</small></div>' +
      '<button type="button" class="bt-hi" id="' + P + '-' + 'hi-btn" aria-label="Top scores. Open the Top 10 leaderboard"><span class="bt-hi-k" id="' + P + '-' + 'hi-k">#1 high score</span><span class="bt-hi-v bt-mono bt-roll" id="' + P + '-' + 'hi">&hellip;</span></button>' +
      '<div class="bt-actions"><button type="button" class="bt-btn pri bt-play" id="' + P + '-' + 'play">' + esc(cfg.playLabel || 'Play ' + NQ + '-Question Bar Trivia') + '</button>' +
      '<button type="button" class="bt-btn bt-top" id="' + P + '-' + 'top">Top 10</button>' +
      '<button type="button" class="bt-tog" id="' + P + '-' + 'tog" aria-expanded="' + (st !== 'hidden') + '" aria-controls="' + P + '-body' + '" aria-label="Hide ' + esc(NAME) + '">' + CHEV + '</button></div></div>' +
      '<div class="bt-body" id="' + P + '-' + 'body" hidden></div><div class="bt-sr" id="' + P + '-' + 'live" aria-live="polite"></div></section>';
    var root = host.querySelector('#' + P), body = host.querySelector('#' + P + '-body'), live = host.querySelector('#' + P + '-live');
    var $ = function (id) { return host.querySelector('#' + id); };

    function setState(s) {
      st = s; root.setAttribute('data-state', s); var open = s !== 'hidden';
      var t = $(P + '-tog'); t.setAttribute('aria-expanded', open ? 'true' : 'false'); t.setAttribute('aria-label', open ? 'Hide ' + NAME : 'Show ' + NAME);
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
      var track = $(P + '-roll-t'); if (!track) return;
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
      var el = $(P + '-hi'); if (!el) return;
      var top = entries.slice(0, 3), key = top.map(function (e, i) { return (i + 1) + e.initials + e.score; }).join('|');
      if (key === roll.key && el.querySelector('.bt-rl')) return;   /* unchanged board: keep rolling where it is */
      roll.key = key; rollStop(); roll.idx = 0; roll.items = top;
      var k = $(P + '-hi-k');
      if (!top.length) { el.innerHTML = '<span class="bt-rl">No scores yet</span>'; if (k) k.textContent = '#1 high score'; return; }
      if (k) k.textContent = top.length > 1 ? 'Top scores' : '#1 high score';
      var lines = top.map(function (e, i) { return rollLine(e, i + 1); });
      if (top.length > 1) lines.push(rollLine(top[0], 1));   /* clone of #1 so the loop rolls upward seamlessly */
      el.innerHTML = '<span class="bt-roll-t" id="' + P + '-' + 'roll-t">' + lines.join('') + '</span>';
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
      var t = $(P + '-time'), bar = $(P + '-timebar'), cell = $(P + '-timecell'); if (!t) return;
      t.textContent = s; bar.firstChild.style.width = (rem / MS * 100).toFixed(1) + '%';
      var low = rem <= 5000; cell.classList.toggle('low', low); bar.classList.toggle('low', low);
      if ((s === 10 || s === 5) && !g.said[s]) { g.said[s] = 1; announce(s + ' seconds left'); }
      if (rem <= 0) answer(-1);
    }

    /* --- screens --- */
    function inBonus() { return !!BONUS_FROM && g.i >= BONUS_FROM; }
    function hud() {
      var bq = inBonus();
      return (bq ? '<div class="bt-stage" role="note"><b>&#9733; El Speciale</b><span>Playoff Bonus &middot; 2026 season</span></div>' : '') +
        '<div class="bt-hud' + (bq ? ' bt-hud-bonus' : '') + '"><div class="bt-cell time" id="' + P + '-' + 'timecell"><small>Time</small><b class="bt-mono" id="' + P + '-' + 'time">' + SECS + '</b></div>' +
        '<div class="bt-cell"><small>' + (bq ? 'Bonus' : 'Question') + '</small><b class="bt-mono"><span id="' + P + '-' + 'qn">' + (bq ? g.i + 1 - BONUS_FROM : g.i + 1) + '</span>/' + (bq ? NQ - BONUS_FROM : MAIN_N) + '</b></div>' +
        '<div class="bt-cell"><small>Score</small><b class="bt-mono" id="' + P + '-' + 'score">' + fmt(g.score) + '</b></div>' +
        '<div class="bt-cell"><small>Streak</small><b class="bt-mono" id="' + P + '-' + 'streak">' + g.streak + '</b></div></div>' +
        '<div class="bt-bar-t" id="' + P + '-' + 'timebar" role="presentation"><i></i></div>';
    }
    function showQuestion() {
      var q = Q[g.i]; g.locked = false; g.pickedIdx = null;
      body.innerHTML = hud() + '<div class="bt-qcard' + (inBonus() ? ' bt-qcard-bonus' : '') + '"><span class="bt-cat">' + esc(q.cat) + '</span><h3 class="bt-q" id="' + P + '-' + 'q" tabindex="-1">' + esc(q.q) + '</h3>' +
        '<div class="bt-opts" role="group" aria-label="Answers">' + q.options.map(function (o, i) { return '<button type="button" class="bt-opt" data-i="' + i + '" aria-label="' + LETTERS[i] + ': ' + esc(o) + '"><span class="bt-let" aria-hidden="true">' + LETTERS[i] + '</span><span class="bt-ot">' + esc(o) + '</span></button>'; }).join('') + '</div>' +
        '<div id="' + P + '-' + 'fbhost"></div></div>' +
        '<div class="bt-row-b"><span class="bt-sub">Keys: A B C D or 1 2 3 4 &middot; Enter for next</span><button type="button" class="bt-quit" id="' + P + '-' + 'quit">Quit game</button></div><div id="' + P + '-' + 'confirm"></div>';
      setMode('play'); startTimer();
      var qe = $(P + '-q'); if (qe) qe.focus({ preventScroll: true });
    }
    function answer(i) {
      if (!g || g.locked) return;
      var rem = remaining(); stopTimer(); g.locked = true; var q = Q[g.i];
      var timeout = i < 0, ok = !timeout && i === q.answer, pts = ok ? points(rem) : 0;
      g.score += pts; g.streak = ok ? g.streak + 1 : 0; if (ok) { g.correct++; g.best = Math.max(g.best, g.streak); }
      if (inBonus()) { g.bScore += pts; if (ok) g.bCorrect++; }
      g.log.push({ n: g.i + 1, pick: i, ok: ok, pts: pts, remMs: Math.round(rem) });
      var opts = body.querySelectorAll('.bt-opt');
      [].forEach.call(opts, function (b, k) { b.disabled = true; if (k === q.answer) b.classList.add('ok'); else if (k === i) b.classList.add('bad'); else b.classList.add('dim'); });
      $(P + '-score').textContent = fmt(g.score); $(P + '-streak').textContent = g.streak;
      $(P + '-timecell').classList.remove('low'); $(P + '-timebar').classList.remove('low');
      $(P + '-time').textContent = Math.ceil(rem / 1000); $(P + '-timebar').firstChild.style.width = (rem / MS * 100).toFixed(1) + '%';
      var last = g.i === NQ - 1;
      var head = ok ? 'Correct!' : (timeout ? 'Time\u2019s up!' : 'Not quite!');
      $(P + '-fbhost').innerHTML = '<div class="bt-fb ' + (ok ? 'ok' : 'bad') + '" id="' + P + '-' + 'fb" role="status"><div class="bt-fb-h"><strong>' + head + '</strong><span class="bt-pts bt-mono" id="' + P + '-' + 'pts" data-pts="' + pts + '">' + (ok ? '+' + fmt(pts) : '0') + ' pts</span>' +
        '<span class="bt-run bt-mono">Score ' + fmt(g.score) + ' &middot; Streak ' + g.streak + (ok ? ' &middot; ' + (rem / 1000).toFixed(1) + 's left' : '') + '</span></div>' +
        (ok ? '' : '<p class="bt-fact" style="margin-bottom:0"><b>Answer</b>' + esc(q.options[q.answer]) + '</p>') +
        '<p class="bt-fact"><b>Fact</b>' + esc(q.fact) + '</p><button type="button" class="bt-btn pri" id="' + P + '-' + 'next">' + (last ? 'See final score' : (BONUS_FROM && g.i === BONUS_FROM - 1 ? 'Continue to El Speciale &#9733;' : 'Next question')) + '</button></div>';
      announce(head + ' ' + (ok ? pts + ' points.' : 'No points.') + ' Correct answer: ' + q.options[q.answer] + '.');
      var nx = $(P + '-next'); nx.focus({ preventScroll: true }); nx.onclick = next;
    }
    function next() {
      if (!g || !g.locked) return;
      if (g.i >= NQ - 1) return finish();
      g.i++;
      if (BONUS_FROM && g.i === BONUS_FROM && !g.stageShown) return showStage();
      showQuestion();
    }
    /* El Speciale transition card (Page 2 only). No timer runs here. */
    function showStage() {
      stopTimer(); g.stageShown = true; g.locked = true; setMode('stage');
      var mainScore = g.score - g.bScore, mainCorrect = g.correct - g.bCorrect, nb = NQ - BONUS_FROM;
      body.innerHTML = '<div class="bt-stagecard" id="' + P + '-' + 'stagecard">' +
        '<div class="bt-stage-k">Bonus stage unlocked</div>' +
        '<h3 class="bt-stage-t" id="' + P + '-' + 'stagetitle" tabindex="-1">El Speciale <span>&mdash; Playoff Bonus</span></h3>' +
        '<p class="bt-stage-s">' + nb + ' bonus questions on the 2026 season &middot; ' + SECS + ' seconds each &middot; same speed scoring</p>' +
        '<div class="bt-stage-stats"><div><small>Page 2 so far</small><b class="bt-mono">' + mainCorrect + '/' + MAIN_N + '</b></div><div><small>Score so far</small><b class="bt-mono">' + fmt(mainScore) + '</b></div><div><small>Bonus worth up to</small><b class="bt-mono">' + fmt(nb * (BASE_PTS + BONUS_PTS)) + '</b></div></div>' +
        '<p class="bt-sub">El Speciale points are added to your Page 2 total.</p>' +
        '<button type="button" class="bt-btn pri" id="' + P + '-' + 'stagego">Start El Speciale &#9733;</button></div>' +
        '<div class="bt-row-b"><span class="bt-sub">Enter to start</span><button type="button" class="bt-quit" id="' + P + '-' + 'quit">Quit game</button></div><div id="' + P + '-' + 'confirm"></div>';
      $(P + '-stagego').onclick = function () { if (g && root.getAttribute('data-mode') === 'stage') showQuestion(); };
      announce('El Speciale, playoff bonus. ' + nb + ' bonus questions. Page 2 score so far ' + mainScore + '.');
      var t = $(P + '-stagetitle'); if (t) t.focus({ preventScroll: true });
      scrollTo();
    }
    function gradeOf(c) { if (BONUS_FROM) { var r = c / NQ; return c === NQ ? 'Perfect game' : r >= 19 / 22 ? 'League historian' : r >= 15 / 22 ? 'Sharp regular' : r >= 10 / 22 ? 'Barstool contender' : 'Rookie at the bar'; } return c === NQ ? 'Perfect game' : c >= 19 ? 'League historian' : c >= 15 ? 'Sharp regular' : c >= 10 ? 'Barstool contender' : 'Rookie at the bar'; }

    function finish() {
      stopTimer(); g.finished = true; g.locked = true; setMode('done');
      lastResult = { score: g.score, correct: g.correct, best: g.best, posted: false };
      var brk = BONUS_FROM ? '<div class="bt-break bt-mono" id="' + P + '-' + 'break"><span>Page 2 Trivia <b>' + fmt(g.score - g.bScore) + '</b> <small>' + (g.correct - g.bCorrect) + '/' + MAIN_N + '</small></span><span class="bt-break-b">&#9733; El Speciale bonus <b>+' + fmt(g.bScore) + '</b> <small>' + g.bCorrect + '/' + (NQ - BONUS_FROM) + '</small></span></div>' : '';
      body.innerHTML = '<div class="bt-final"><h3>Game over &middot; all ' + NQ + ' answered' + (BONUS_FROM ? ' &middot; incl. El Speciale' : '') + '</h3><div class="bt-big bt-mono" id="' + P + '-' + 'final">' + fmt(g.score) + '</div>' +
        '<div class="bt-grade">' + esc(gradeOf(g.correct)) + '</div>' + brk + '<p class="bt-sub"><span id="' + P + '-' + 'correct">' + g.correct + '/' + NQ + '</span> correct &middot; best streak ' + g.best + ' &middot; max possible ' + fmt(MAX_SCORE) + '</p>' +
        '<p class="bt-sub" id="' + P + '-' + 'rank">Checking the Top 10&hellip;</p>' +
        '<form class="bt-init" id="' + P + '-' + 'initform" autocomplete="off"><span class="bt-lg" id="' + P + '-' + 'initlg">Enter your initials</span><div class="bt-slots" role="group" aria-labelledby="' + P + '-initlg' + '">' +
        [0, 1, 2].map(function (k) { return '<div class="bt-slot"><button type="button" class="bt-up" data-k="' + k + '" aria-label="Letter ' + (k + 1) + ' up" tabindex="-1">' + UP + '</button><input class="bt-ini bt-mono" data-k="' + k + '" maxlength="1" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Initial ' + (k + 1) + ' of 3"><button type="button" class="bt-dn" data-k="' + k + '" aria-label="Letter ' + (k + 1) + ' down" tabindex="-1">' + DOWN + '</button></div>'; }).join('') +
        '</div><button type="submit" class="bt-btn pri" id="' + P + '-' + 'post" disabled>Post my score</button><p class="bt-init-hint">3 letters, A to Z. Type them or use the arrows.</p></form>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn sm" id="' + P + '-' + 'again">Play again</button><button type="button" class="bt-btn sm ghost" id="' + P + '-' + 'skip">Skip &middot; view Top 10</button></div></div>';
      wireInitials();
      $(P + '-again').onclick = startGame; $(P + '-skip').onclick = function () { showBoard(null); };
      Board.top().then(function (b) {
        board = b; paintHi(b.entries); var el = $(P + '-rank'); if (!el) return;
        var below = b.entries.filter(function (e) { return e.score > g.score; }).length + 1;
        el.textContent = b.entries.length < 10 || below <= 10 ? 'This score would land #' + below + ' on the Top 10. Post it!' : 'Just outside the Top 10 right now. You can still post it.';
      });
      announce('Game over. Final score ' + g.score + ', ' + g.correct + ' of ' + NQ + ' correct. Enter your initials to post your score.');
      var f = body.querySelector('.bt-ini'); if (f) f.focus({ preventScroll: true });
    }
    function wireInitials() {
      var ins = [].slice.call(body.querySelectorAll('.bt-ini')), post = $(P + '-post'), form = $(P + '-initform');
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
      else if (where === 'device') msg = '<div class="bt-msg warn" role="status">' + (cfg.deviceSaved || 'Score saved on this device. The shared league-wide board is not switched on yet.') + '</div>';
      else if (where === 'device-offline') msg = '<div class="bt-msg warn" role="status">The league board couldn\u2019t take the score right now, so it\u2019s saved on this device.</div>';
      if (mine && where && hit < 0 && rows.length >= 10) msg += '<p class="bt-sub" style="text-align:center">' + esc(mine.initials) + ' ' + fmt(mine.score) + ' is just outside the Top 10.</p>';
      var tbl = rows.length ? '<table class="bt-tbl bt-mono" id="' + P + '-' + 'tbl"><thead><tr><th scope="col">#</th><th scope="col">Initials</th><th scope="col" class="n">Score</th><th scope="col" class="n">Right</th><th scope="col" class="dt n">Played</th></tr></thead><tbody>' +
        rows.map(function (e, i) { var d = new Date(e.playedAt); return '<tr class="bt-row' + (i === hit ? ' me' : '') + '"><td class="rk">' + (i + 1) + '</td><td class="ini">' + esc(e.initials) + '</td><td class="n sc">' + fmt(e.score) + '</td><td class="n">' + e.correct + '/' + NQ + '</td><td class="dt n">' + esc(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) + '</td></tr>'; }).join('') + '</tbody></table>'
        : '<div class="bt-empty">No scores on the board yet. Finish all ' + NQ + ' questions to be the first.</div>';
      var src = board.source === 'league' ? (cfg.leagueNote || '<b>League-wide board</b> &middot; everyone sees the same Top 10.') : (board.offline ? 'League board unreachable right now &middot; showing <b>this device</b> only.' : (cfg.deviceNote || '<b>This device only</b> &middot; the shared league-wide board is not switched on yet.'));
      body.innerHTML = (msg) + '<div class="bt-board"><h3>' + esc(cfg.boardTitle || 'Top 10 record board') + '</h3>' + tbl + '<p class="bt-src">' + src + ' Finish all ' + NQ + ' questions to post initials.</p></div>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn pri sm" id="' + P + '-' + 'again">' + esc(cfg.playLabel || 'Play ' + NQ + '-Question Bar Trivia') + '</button><button type="button" class="bt-btn sm ghost" id="' + P + '-' + 'close">Close</button></div>';
      $(P + '-again').onclick = startGame; $(P + '-close').onclick = closeBody;
      scrollTo();
    }
    function showQuit() {
      stopTimer(); g.quit = true; setMode('quit');
      body.innerHTML = '<div class="bt-final"><h3>Game over &middot; quit early</h3><div class="bt-big bt-mono">' + fmt(g.score) + '</div><p class="bt-sub">' + g.correct + ' correct of ' + (g.log.length) + ' answered. Quit games can\u2019t post a score.</p>' +
        '<p class="bt-sub" id="' + P + '-' + 'noinit">Finish all ' + NQ + ' questions to unlock the initials screen.</p>' +
        '<div class="bt-row-b" style="justify-content:center"><button type="button" class="bt-btn pri sm" id="' + P + '-' + 'again">Play again</button><button type="button" class="bt-btn sm" id="' + P + '-' + 'viewtop">View Top 10</button><button type="button" class="bt-btn sm ghost" id="' + P + '-' + 'close">Close</button></div></div>';
      $(P + '-again').onclick = startGame; $(P + '-close').onclick = closeBody;
      $(P + '-viewtop').onclick = function () { refreshBoard().then(function () { showBoard(null); }); };
    }
    function askQuit() {
      if (!g || g.finished || g.quitAsk) return; g.quitAsk = true;
      if (!g.locked) { stopTimer(); g.pausedAt = performance.now(); }
      var c = $(P + '-confirm');
      c.innerHTML = '<div class="bt-confirm" role="alertdialog" aria-label="Quit this game?"><p>Quit this game? You won\u2019t be able to post a score.</p><div><button type="button" class="bt-btn sm" id="' + P + '-' + 'qyes">Yes, quit</button><button type="button" class="bt-btn pri sm" id="' + P + '-' + 'qno">Keep playing</button></div></div>';
      $(P + '-qno').focus({ preventScroll: true });
      $(P + '-qyes').onclick = function () { g.quitAsk = false; showQuit(); };
      $(P + '-qno').onclick = function () {
        g.quitAsk = false; c.innerHTML = '';
        if (!g.locked) { g.t0 += performance.now() - g.pausedAt; timer = setInterval(tick, 100); tick(); }
      };
    }
    function startGame() {
      stopTimer(); lastResult = null; myEntry = null;
      if (cfg.onOpen) cfg.onOpen(self);
      g = { i: 0, score: 0, streak: 0, best: 0, correct: 0, bScore: 0, bCorrect: 0, stageShown: false, log: [], locked: false, finished: false, quit: false, quitAsk: false };
      openBody(); showQuestion(); scrollTo();
    }
    function openBoard() { if (cfg.onOpen) cfg.onOpen(self); refreshBoard().then(function () { openBody(); showBoard(null); }); }

    /* --- wiring --- */
    $(P + '-play').onclick = startGame;
    $(P + '-top').onclick = openBoard;
    (function () {
      var hb = $(P + '-hi-btn'); if (!hb) return;
      hb.onclick = openBoard;
      var pause = function () { roll.paused = true; }, resume = function () { roll.paused = false; };
      hb.addEventListener('mouseenter', pause); hb.addEventListener('mouseleave', resume);
      hb.addEventListener('focus', pause); hb.addEventListener('blur', resume);
    })();
    $(P + '-tog').onclick = function () {
      if (st === 'hidden') { setState('compact'); return; }
      if (st === 'open') { if (g && !g.finished && !g.quit && root.getAttribute('data-mode') === 'play') { askQuit(); return; } closeBody(); return; }
      setState('hidden');
    };
    body.addEventListener('click', function (e) {
      var b = e.target.closest('.bt-opt'); if (b && g && !g.locked) answer(+b.dataset.i);
      if (e.target.closest('#' + P + '-quit')) askQuit();
    });
    document.addEventListener('keydown', function (e) {
      if (!g || (root.getAttribute('data-mode') !== 'play' && root.getAttribute('data-mode') !== 'stage') || e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return;
      if (g.quitAsk) return;
      if (root.getAttribute('data-mode') === 'stage') { if (e.key === 'Enter' && !(t && t.id === P + '-quit')) { e.preventDefault(); showQuestion(); } return; }
      var k = e.key.toLowerCase(), idx = 'abcd'.indexOf(k); if (idx < 0 && '1234'.indexOf(k) > -1 && k.length === 1) idx = +k - 1;
      if (!g.locked && idx > -1 && idx < 4) { e.preventDefault(); answer(idx); }
      else if (g.locked && e.key === 'Enter' && !(t && t.id === P + '-next')) { e.preventDefault(); next(); }
    });
    self.state = function () { return { g: g, mode: root.getAttribute('data-mode'), state: st }; };
    /* called when the other trivia section opens: fold this one back to its launch bar (an unfinished game here is dropped, same as Close) */
    self.fold = function () { if (!body.hidden) closeBody(); };
    refreshBoard();
  }



  /* Page 2 data check: 29 questions; Q1-22 main, Q23-29 marked "stage": "el_speciale". */
  function validPage2(d) {
    if (!d || d.status !== 'ready' || !Array.isArray(d.questions) || d.questions.length !== P2_NQ) return false;
    for (var i = 0; i < d.questions.length; i++) {
      var q = d.questions[i];
      if (!q || typeof q.q !== 'string' || !Array.isArray(q.options) || q.options.length !== 4) return false;
      if (typeof q.answer !== 'number' || q.answer % 1 !== 0 || q.answer < 0 || q.answer > 3) return false;
      var bonus = q.stage === 'el_speciale';
      if (i >= P2_MAIN ? !bonus : bonus) return false;
    }
    return true;
  }
  function boot() {
    var host = document.getElementById('bar-trivia'); if (!host) return;
    fetch(ROOT + 'data/trivia.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d) {
      if (!d || d.status !== 'ready' || !d.questions || d.questions.length !== NQ) throw new Error('trivia data not ready');
      host.hidden = false;
      var h1 = document.createElement('div'), h2 = document.createElement('div');
      h1.className = 'bt-section'; h2.className = 'bt-section'; h2.hidden = true;
      host.appendChild(h1); host.appendChild(h2);
      var widgets = [];
      function others(me) { widgets.forEach(function (w) { if (w !== me && w.fold) w.fold(); }); }
      widgets.push(new Widget(h1, d, { title: 'Past Headline Trivia', name: 'Past Headline Trivia', onOpen: others }));
      /* Page 2 Trivia: separate file, separate device-only leaderboard (zb.trivia.page2.*). If the file is missing or invalid, only section 1 shows. */
      fetch(ROOT + 'data/trivia_page2.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(function (d2) {
        if (!validPage2(d2)) throw new Error('page 2 trivia data not ready');
        h2.hidden = false;
        var b2 = makeBoard(LS_BOARD_P2, 'zb.trivia.page2.synced.v1', LEADERBOARD_API_URL, function (arr) { return cleanListN(arr, P2_NQ, P2_MAX); }, { board: 'p2' });
        widgets.push(new Widget(h2, d2, {
          prefix: 'bt2', lsUi: LS_UI_P2, board: b2, nq: P2_NQ, bonusFrom: P2_MAIN, onOpen: others,
          title: 'Page 2 Trivia', name: 'Page 2 Trivia', aria: 'Page 2 trivia',
          sub: P2_MAIN + ' questions &middot; ' + SECS + ' seconds each &middot; faster = more points<br>+ ' + P2_BONUS + ' El Speciale bonus questions',
          playLabel: 'Play Page 2 Trivia', boardTitle: 'Page 2 Trivia \u00b7 Top 10',
          leagueNote: '<b>League-wide Page 2 board</b> &middot; everyone sees the same Top 10. Separate from Past Headline Trivia.',
          deviceNote: '<b>This device only</b> &middot; the shared Page 2 board is not switched on yet. Page 2 scores are separate from Past Headline Trivia.',
          deviceSaved: 'Score saved on this device. The shared Page 2 board is not switched on yet.'
        }));
        host.classList.add('bt-split');
      }).catch(function () { if (h2.parentNode) h2.parentNode.removeChild(h2); });
    }).catch(function () { host.hidden = true; });
  }
  window.BarTrivia = { validEntry: validEntry, points: points, config: function () { return { api: LEADERBOARD_API_URL, questions: NQ, seconds: SECS, max: MAX_SCORE }; } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
