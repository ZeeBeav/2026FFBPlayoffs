/* Fan poll: "Who's gonna win it all?"  Mount: <div id="champ-poll-mount"></div>.
   Same Apps Script web app as the trivia Top 10, with its own poll key (champ26), so the closed last-spot poll's tally is untouched.
   GET  <api>?op=poll&poll=champ26&device=<id> -> {poll:{id:'champ26',counts:{whole,easy,ebris,calmer,kayvon,coolers},total,closed,closes_at,my_vote}}
   POST <api> (text/plain JSON) {action:'vote',poll:'champ26',choice,device} -> {ok:true,poll} | {ok:false,error,poll?}
   Closes at the first Week 15 NFL kickoff: Thu Dec 17, 2026 8:15 PM ET (SF @ LAC) = 2026-12-18T01:15:00Z, or when the backend says closed.
   One vote per browser (localStorage + random device id the backend dedupes on). Tallies show after voting or once closed.
   Until the backend answers with a champ26 poll the widget stays hidden. Preview only: ?preview=1 shows clearly marked fake tallies, no network. */
(function () {
  'use strict';
  var API = 'https://script.google.com/macros/s/AKfycbzoqvGjMAyvct1ktq82TmXc4RDzDzDoS_x0fgJboC2ssm7-x3WeylA-fF3Z_ZUeHIHXIQ/exec';
  if (window.CHAMP_POLL_API_URL) API = String(window.CHAMP_POLL_API_URL);
  var POLL_ID = 'champ26';
  var CUTOFF = Date.parse('2026-12-18T01:15:00Z');
  var cs = document.currentScript;
  var ROOT = (cs && cs.src) ? cs.src.replace(/assets\/champpoll\.js.*$/, '') : './';
  var OPTIONS = [
    { key: 'whole', name: 'Whole lotta Love', logo: 'assets/logos/Whole.png', seed: 1 },
    { key: 'easy', name: 'Easy Drake Oven', logo: 'assets/logos/Easy.png', seed: 2 },
    { key: 'ebris', name: 'EBrisingUP', logo: 'assets/logos/EBris.png', seed: 3 },
    { key: 'calmer', name: 'Calmer Than You Are', logo: 'assets/logos/Calmer.png', seed: 4 },
    { key: 'kayvon', name: 'Kayvon the Barbarian', logo: 'assets/logos/Kayvon.png', seed: 5 },
    { key: 'coolers', name: 'Coleman Coolers', logo: 'assets/logos/Coolers.gif', seed: 6 }
  ];
  var TEST = /[?&]preview=1\b/.test(location.search) || !!window.CHAMP_POLL_TEST;
  var TEST_COUNTS = { whole: 9, easy: 6, ebris: 4, calmer: 3, kayvon: 2, coolers: 7 };   /* FAKE preview numbers */
  var LS_DEV = 'zb.poll.device.v1', LS_VOTE = 'zb.poll.vote.' + POLL_ID, LS_CACHE = 'zb.poll.cache.' + POLL_ID;
  var host = document.getElementById('champ-poll-mount');
  if (!host) return;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function lsGet(k) { try { var v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  function newId() { var a = '', i; try { var u = new Uint8Array(12); crypto.getRandomValues(u); for (i = 0; i < 12; i++) a += ('0' + u[i].toString(16)).slice(-2); } catch (e) { for (i = 0; i < 24; i++) a += Math.floor(Math.random() * 16).toString(16); } return a; }
  var DEVICE = (function () { var d = lsGet(LS_DEV); if (typeof d === 'string' && /^[a-f0-9]{24}$/.test(d)) return d; d = newId(); lsSet(LS_DEV, d); return d; })();
  function isKey(k) { return OPTIONS.some(function (o) { return o.key === k; }); }
  function validPoll(p) { return p && p.id === POLL_ID && p.counts && OPTIONS.every(function (o) { return isFinite(p.counts[o.key]); }); }
  function wt(url, opts, ms) {
    if (typeof AbortController === 'undefined') return fetch(url, opts);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms); opts = opts || {}; opts.signal = c.signal;
    return fetch(url, opts).then(function (r) { clearTimeout(t); return r; }, function (e) { clearTimeout(t); throw e; });
  }
  var S = { poll: null, myVote: null, busy: false, err: '', timer: null };
  var sv = lsGet(LS_VOTE); if (sv && isKey(sv.choice)) S.myVote = sv.choice;
  var cached = lsGet(LS_CACHE); if (!TEST && validPoll(cached)) S.poll = cached;
  function closed() { return Date.now() >= CUTOFF || !!(S.poll && S.poll.closed === true); }
  function pcts(c) {
    var n = OPTIONS.map(function (o) { return Math.max(0, c[o.key] | 0); }), t = n.reduce(function (a, b) { return a + b; }, 0);
    if (!t) return n.map(function () { return 0; });
    var raw = n.map(function (x) { return x * 100 / t; }), fl = raw.map(Math.floor), left = 100 - fl.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (x, i) { return i; }).sort(function (a, b) { return (raw[b] - fl[b]) - (raw[a] - fl[a]); }).slice(0, left).forEach(function (i) { fl[i]++; });
    return fl;
  }
  function take(p) { S.poll = p; lsSet(LS_CACHE, p); if (isKey(p.my_vote) && S.myVote !== p.my_vote) { S.myVote = p.my_vote; lsSet(LS_VOTE, { choice: p.my_vote, at: new Date().toISOString() }); } }
  function refresh() {
    if (TEST) { render(); return; }
    var u = API + (API.indexOf('?') > -1 ? '&' : '?') + 'op=poll&poll=' + POLL_ID + '&device=' + DEVICE + '&_=' + Date.now();
    wt(u, { cache: 'no-store' }, 8000).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) { if (j && validPoll(j.poll)) take(j.poll); }, function () { })
      .then(function () { render(); clearTimeout(S.timer); S.timer = setTimeout(function () { if (!document.hidden) refresh(); else S.timer = setTimeout(refresh, 20000); }, closed() ? 120000 : 20000); });
  }
  function vote(k) {
    if (TEST || S.busy || closed() || S.myVote || !isKey(k)) return;
    S.busy = true; S.err = ''; render();
    wt(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'vote', poll: POLL_ID, choice: k, device: DEVICE }) }, 10000)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        S.busy = false;
        if (j && j.ok === true) { S.myVote = k; lsSet(LS_VOTE, { choice: k, at: new Date().toISOString() }); if (validPoll(j.poll)) take(j.poll); }
        else if (j && j.error === 'already_voted') { if (isKey(j.my_vote)) { S.myVote = j.my_vote; lsSet(LS_VOTE, { choice: j.my_vote, at: new Date().toISOString() }); } if (validPoll(j.poll)) take(j.poll); }
        else if (j && j.error === 'closed') { if (validPoll(j.poll)) { j.poll.closed = true; take(j.poll); } }
        else S.err = 'Your vote didn\u2019t go through. Tap again to retry.';
        render();
      }, function () { S.busy = false; S.err = 'Couldn\u2019t reach the vote counter. Tap again to retry.'; render(); });
  }
  function render() {
    var p = TEST ? { counts: TEST_COUNTS } : S.poll;
    if (!p) { host.hidden = true; return; }
    host.hidden = false;
    var isC = closed(), show = TEST || isC || !!S.myVote, c = p.counts, tot = OPTIONS.reduce(function (a, o) { return a + (c[o.key] | 0); }, 0);
    var h = '<section class="po-sec"><div class="cp" role="group" aria-labelledby="cp-title"><div class="cp-head"><div class="cp-title" id="cp-title" role="heading" aria-level="2">Who&rsquo;s gonna win it all?</div>' +
      '<div class="cp-badge">' + (isC ? 'Poll closed &middot; final' : (S.myVote ? 'Thanks for voting &middot; live results' : 'Fan poll &middot; one vote per device')) + '</div></div>';
    if (TEST) h += '<div class="cp-test" role="note">Preview only: fake test tallies, not real votes</div>';
    if (!show) {
      h += '<div class="cp-opts">' + OPTIONS.map(function (o) { return '<button type="button" class="cp-opt" data-k="' + o.key + '"' + (S.busy ? ' disabled' : '') + '><img src="' + ROOT + o.logo + '" alt="">' + esc(o.name) + '</button>'; }).join('') + '</div>' +
        '<div class="cp-foot">' + (S.busy ? 'Sending your vote\u2026' : 'Voting closes at the first Week 15 kickoff: Thu Dec 17, 8:15 PM ET.') + '</div>';
    } else {
      var pc = pcts(c), order = OPTIONS.map(function (o, i) { return i; }).sort(function (a, b) { return (c[OPTIONS[b].key] | 0) - (c[OPTIONS[a].key] | 0) || a - b; });
      h += '<div class="cp-res" aria-live="polite">' + order.map(function (i) { var o = OPTIONS[i], n = c[o.key] | 0; return '<div class="cp-row"><img src="' + ROOT + o.logo + '" alt=""><span class="cp-nm">' + esc(o.name) + (S.myVote === o.key ? '<i>Your vote</i>' : '') + '</span><span class="cp-pct">' + pc[i] + '%</span>' +
        '<span class="cp-trk" role="img" aria-label="' + esc(o.name) + ': ' + pc[i] + ' percent, ' + n + (n === 1 ? ' vote' : ' votes') + '"><i style="width:' + pc[i] + '%"></i></span></div>'; }).join('') + '</div>' +
        '<div class="cp-foot"><b>' + tot + '</b> ' + (tot === 1 ? 'vote' : 'votes') + (TEST ? ' (test)' : isC ? ' &middot; final' : ' &middot; closes Thu Dec 17, 8:15 PM ET') + '</div>';
    }
    if (S.err) h += '<div class="cp-err" role="alert">' + esc(S.err) + '</div>';
    host.innerHTML = h + '</div></section>';
  }
  host.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('.cp-opt') : null; if (b) vote(b.getAttribute('data-k')); });
  setInterval(function () { if (S.poll && closed() && host.querySelector('.cp-opt')) render(); }, 5000);
  host.hidden = true; render(); refresh();
})();
