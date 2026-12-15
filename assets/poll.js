/* Board poll: "Who grabs the last playoff spot?"  Self-contained. Mount point: <div id="poll-mount"></div> (sits under the Bar Trivia widget).
   Votes are shared: same Apps Script web app as the trivia Top 10 (extended with poll actions, see poll-backend/).
   GET  <api>?op=poll&device=<id>            -> {poll:{id,counts:{coolers,camp},total,closed,closes_at,my_vote}}
   POST <api> (text/plain JSON) {action:'vote',poll,choice,device} -> {ok:true,poll:{...}} | {ok:false,error,poll?}
   Closing (any one closes it, and it stays closed for the session):
     1. raw live-data state.json has poll.closed === true (flag missing = open)
     2. backup cutoff: 2026-12-14 21:15 ET = 2026-12-15T02:15:00Z
     3. the backend says closed
   One vote per device: localStorage + a random device id the backend dedupes on.
   If the backend does not answer with a valid poll (not deployed yet / unreachable) the widget stays hidden. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzoqvGjMAyvct1ktq82TmXc4RDzDzDoS_x0fgJboC2ssm7-x3WeylA-fF3Z_ZUeHIHXIQ/exec';   /* same web app as the trivia Top 10 */
  if (window.POLL_API_URL) API = String(window.POLL_API_URL);
  var STATE_URL = 'https://raw.githubusercontent.com/ZeeBeav/2026FFBPlayoffs/live-data/data/state.json';   /* same raw feed the board reads */
  if (window.POLL_STATE_URL) STATE_URL = String(window.POLL_STATE_URL);
  var POLL_ID = 'lastspot26';
  var CUTOFF = Date.parse('2026-12-15T02:15:00Z');   /* 9:15 PM ET Mon Dec 14, 2026 */
  var OPTIONS = [{ key: 'coolers', name: 'Coleman Coolers' }, { key: 'camp', name: 'Camp Bad Decisions' }];
  var LS_DEV = 'zb.poll.device.v1', LS_VOTE = 'zb.poll.vote.' + POLL_ID, LS_CACHE = 'zb.poll.cache.' + POLL_ID;
  var TALLY_MS = 20000, TALLY_CLOSED_MS = 120000, FLAG_MS = 45000;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function newId() {
    var a = '', i;
    try { var u = new Uint8Array(12); crypto.getRandomValues(u); for (i = 0; i < u.length; i++) a += ('0' + u[i].toString(16)).slice(-2); }
    catch (e) { for (i = 0; i < 24; i++) a += Math.floor(Math.random() * 16).toString(16); }
    return a;
  }
  var DEVICE = (function () { var d = lsGet(LS_DEV); if (typeof d === 'string' && /^[a-f0-9]{24}$/.test(d)) return d; d = newId(); lsSet(LS_DEV, d); return d; })();
  function timeUp() { return Date.now() >= CUTOFF; }

  /* percentages that always add to 100 (largest remainder) */
  function pcts(counts) {
    var n = OPTIONS.map(function (o) { return Math.max(0, counts[o.key] | 0); }), t = n[0] + n[1];
    if (!t) return [0, 0];
    var raw = n.map(function (x) { return x * 100 / t; }), fl = raw.map(Math.floor), left = 100 - fl[0] - fl[1];
    var order = [0, 1].sort(function (a, b) { return (raw[b] - fl[b]) - (raw[a] - fl[a]); });
    for (var i = 0; i < left; i++) fl[order[i]]++;
    return fl;
  }
  function validPoll(p) {
    return p && typeof p === 'object' && p.counts && typeof p.counts === 'object' && isFinite(p.counts.coolers) && isFinite(p.counts.camp);
  }
  function wt(url, opts, ms) {
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms); opts = opts || {}; opts.signal = c.signal;
    return fetch(url, opts).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }

  var host = document.getElementById('poll-mount');
  if (!host) return;
  var S = { poll: null, closedFlag: false, myVote: null, busy: false, err: '', ready: false, timer: null, flagTimer: null };
  var saved = lsGet(LS_VOTE);
  if (saved && saved.choice && OPTIONS.some(function (o) { return o.key === saved.choice; })) S.myVote = saved.choice;
  var cached = lsGet(LS_CACHE);
  if (cached && validPoll(cached)) { S.poll = cached; }
  /* archive page: frozen final tally (shown even if the backend is unreachable; a live read replaces it) */
  if (window.POLL_FINAL && validPoll(window.POLL_FINAL)) { S.poll = window.POLL_FINAL; S.ready = true; S.closedFlag = true; }

  function isClosed() { return S.closedFlag || timeUp() || !!(S.poll && S.poll.closed === true); }

  /* ---------- backend ---------- */
  function getTally() {
    var u = API + (API.indexOf('?') > -1 ? '&' : '?') + 'op=poll&poll=' + POLL_ID + '&device=' + DEVICE + '&_=' + Date.now();
    return wt(u, { cache: 'no-store' }, 8000).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (!j || !validPoll(j.poll)) throw new Error('no poll'); return j.poll; });
  }
  function postVote(choice) {
    return wt(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'vote', poll: POLL_ID, choice: choice, device: DEVICE }) }, 10000)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  }
  function getFlag() {
    return wt(STATE_URL + (STATE_URL.indexOf('?') > -1 ? '&' : '?') + 'cb=' + Date.now() + Math.random().toString(36).slice(2, 8), { cache: 'no-store' }, 8000)
      .then(function (r) { if (r.status !== 200) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (j && j.poll && j.poll.closed === true) S.closedFlag = true; })
      .catch(function () { /* flag unreadable: stay on the time cutoff */ });
  }

  function takePoll(p) {
    S.poll = p; lsSet(LS_CACHE, p);
    if (p.my_vote && OPTIONS.some(function (o) { return o.key === p.my_vote; }) && S.myVote !== p.my_vote) { S.myVote = p.my_vote; lsSet(LS_VOTE, { choice: p.my_vote, at: new Date().toISOString() }); }
    S.ready = true;
  }
  function refresh() {
    return getTally().then(takePoll, function () { /* keep last known */ }).then(function () { schedule(); render(); });
  }
  function schedule() {
    clearTimeout(S.timer);
    S.timer = setTimeout(function () { if (document.hidden) { schedule(); return; } refresh(); }, isClosed() ? TALLY_CLOSED_MS : TALLY_MS);
  }
  function flagLoop() {
    if (S.closedFlag) return;
    getFlag().then(function () {
      if (S.closedFlag) { render(); refresh(); return; }
      clearTimeout(S.flagTimer); S.flagTimer = setTimeout(flagLoop, FLAG_MS);
    });
  }
  /* time cutoff flips the view even if nothing else changes */
  setInterval(function () { if ((S.ready || S.poll) && host.getAttribute('data-closed') !== (isClosed() ? '1' : '0')) { render(); refresh(); } }, 5000);

  /* ---------- view ---------- */
  function vote(choice) {
    if (S.busy || isClosed() || S.myVote) return;
    S.busy = true; S.err = ''; render();
    postVote(choice).then(function (j) {
      S.busy = false;
      if (j && j.ok === true) {
        S.myVote = choice; lsSet(LS_VOTE, { choice: choice, at: new Date().toISOString() });
        if (validPoll(j.poll)) takePoll(j.poll); else if (S.poll) { S.poll.counts[choice] = (S.poll.counts[choice] | 0) + 1; }
        refresh();
      } else if (j && j.error === 'already_voted') {
        if (j.my_vote) { S.myVote = j.my_vote; lsSet(LS_VOTE, { choice: j.my_vote, at: new Date().toISOString() }); }
        if (validPoll(j.poll)) takePoll(j.poll);
      } else if (j && j.error === 'closed') {
        if (validPoll(j.poll)) { j.poll.closed = true; takePoll(j.poll); } else S.closedFlag = true;
      } else { S.err = 'Your vote didn\u2019t go through. Tap again to retry.'; }
      render();
    }, function () { S.busy = false; S.err = 'Couldn\u2019t reach the vote counter. Tap again to retry.'; render(); });
  }

  function barHTML(o, pct, n, leader) {
    var mine = S.myVote === o.key;
    return '<div class="pl-row' + (mine ? ' mine' : '') + (leader ? ' lead' : '') + '">' +
      '<div class="pl-row-h"><span class="pl-name">' + esc(o.name) + (mine ? ' <i class="pl-you">Your vote</i>' : '') + '</span>' +
      '<span class="pl-pct pl-mono">' + pct + '%</span></div>' +
      '<div class="pl-track" role="img" aria-label="' + esc(o.name) + ': ' + pct + ' percent, ' + n + (n === 1 ? ' vote' : ' votes') + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="pl-n pl-mono">' + n + (n === 1 ? ' vote' : ' votes') + '</div></div>';
  }

  function render() {
    var closed = isClosed();
    if (!S.ready && !S.poll) { host.hidden = true; return; }   /* backend hasn't answered with a poll yet */
    host.hidden = false; host.setAttribute('data-closed', closed ? '1' : '0');
    var p = S.poll || { counts: { coolers: 0, camp: 0 }, total: 0 };
    var c = { coolers: p.counts.coolers | 0, camp: p.counts.camp | 0 }, total = c.coolers + c.camp;
    var showResults = closed || !!S.myVote;
    var html = '<div class="pl' + (closed ? ' closed' : '') + '" role="group" aria-labelledby="pl-title">' +
      '<div class="pl-head"><div class="pl-badge">' + (closed ? '<b class="pl-b-closed">Poll closed</b>' : '<b>Fan poll</b>') +
      '<small>' + (closed ? 'Final results' : (S.myVote ? 'Thanks for voting &middot; live results' : 'One vote per device')) + '</small></div>' +
      '<div class="pl-title" id="pl-title" role="heading" aria-level="2">Who grabs the last playoff spot?</div></div>';
    if (!showResults) {
      html += '<div class="pl-opts">' + OPTIONS.map(function (o) { return '<button type="button" class="pl-opt" data-k="' + o.key + '"' + (S.busy ? ' disabled' : '') + '>' + esc(o.name) + '</button>'; }).join('') + '</div>' +
        '<div class="pl-foot">' + (S.busy ? 'Sending your vote\u2026' : 'Voting closes after the 1st quarter of tonight\u2019s PIT @ JAX game.') + '</div>';
    } else {
      var pc = pcts(c), lead = c.coolers === c.camp ? -1 : (c.coolers > c.camp ? 0 : 1);
      html += '<div class="pl-res" aria-live="polite">' + OPTIONS.map(function (o, i) { return barHTML(o, pc[i], c[o.key], closed && lead === i && total > 0); }).join('') + '</div>' +
        '<div class="pl-foot"><b class="pl-mono">' + total + '</b> ' + (total === 1 ? 'vote' : 'votes') + (closed ? ' &middot; final' : ' &middot; updates live') + '</div>';
    }
    if (S.err) html += '<div class="pl-err" role="alert">' + esc(S.err) + '</div>';
    html += '</div>';
    host.innerHTML = html;
  }
  host.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('.pl-opt') : null; if (b) vote(b.getAttribute('data-k')); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });

  host.hidden = true;
  render();
  refresh();
  flagLoop();
  window.BoardPoll = { pcts: pcts, config: function () { return { api: API, state: STATE_URL, cutoff: new Date(CUTOFF).toISOString(), device: DEVICE }; } };
})();
