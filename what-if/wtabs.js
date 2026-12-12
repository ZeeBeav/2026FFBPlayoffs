/* What-Ifs: two tabs (Impact & Risers | Player Leaderboard) and a week-by-week player modal. Does not touch the scoring engine. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function f1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function sg(n) { var v = Math.round(n * 10) / 10; return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1); }
  function init() {
    var bar = $('wtabs'); if (!bar) return;
    var defs = [{ id: 'imp', label: 'Impact & risers', p: 'wp-imp' }, { id: 'lb', label: 'Player leaderboard', p: 'wp-lb' }];
    bar.innerHTML = defs.map(function (d) { return '<button type="button" class="wtab" role="tab" id="wt-' + d.id + '" aria-controls="' + d.p + '">' + d.label + '</button>'; }).join('');
    function show(id, focus) {
      defs.forEach(function (d) { var on = d.id === id, b = $('wt-' + d.id); b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; $(d.p).hidden = !on; });
      if (focus) $('wt-' + id).focus();
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('.wtab'); if (b) show(b.id.slice(3)); });
    bar.addEventListener('keydown', function (e) { var cur = $('wt-imp').getAttribute('aria-selected') === 'true' ? 'imp' : 'lb'; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { show(cur === 'imp' ? 'lb' : 'imp', true); e.preventDefault(); } });
    show('imp');
    var last = null;
    function close() { var m = $('wmask'); if (m) m.remove(); document.body.style.overflow = ''; if (last && last.focus) try { last.focus(); } catch (e) {} last = null; }
    function open(id) {
      if (!window.WI) return; var d = window.WI.weekly(id); if (!d) return; last = document.activeElement; close(); last = document.activeElement;
      var rows = d.rows.map(function (r) {
        if (r.lg === null) return '<tr class="wo"><td>Wk ' + r.w + '</td><td class="n" colspan="3">no game</td></tr>';
        return '<tr><td>Wk ' + r.w + '</td><td class="n">' + f1(r.lg) + '</td><td class="n">' + f1(r.wi) + '</td><td class="n ' + (Math.abs(r.wi - r.lg) < 0.05 ? '' : r.wi > r.lg ? 'up' : 'dn') + '">' + sg(r.wi - r.lg) + '</td></tr>';
      }).join('');
      var m = document.createElement('div'); m.className = 'wmask'; m.id = 'wmask';
      m.innerHTML = '<div class="wdlg" role="dialog" aria-modal="true" aria-labelledby="wd-t" tabindex="-1"><div class="wdh"><h3 id="wd-t">' + esc(d.name) + ' <small>' + esc(d.p.p) + ' \u00b7 ' + esc(d.p.t) + '</small></h3><button type="button" class="wx" aria-label="Close"><svg class="zi" aria-hidden="true"><use href="#i-x"/></svg></button></div>' +
        '<p class="mute small" style="margin:0 0 8px">' + esc(d.label) + ' \u00b7 League = the league\u2019s real CBS rules, What-if = your current settings.</p>' +
        '<div class="wtw"><table class="wt"><thead><tr><th>Week</th><th class="n">League</th><th class="n">What-if</th><th class="n">Change</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>Total</td><td class="n">' + f1(d.tl) + '</td><td class="n">' + f1(d.tw) + '</td><td class="n ' + (Math.abs(d.tw - d.tl) < 0.05 ? '' : d.tw > d.tl ? 'up' : 'dn') + '">' + sg(d.tw - d.tl) + '</td></tr></tfoot></table></div></div>';
      document.body.appendChild(m); document.body.style.overflow = 'hidden'; m.querySelector('.wdlg').focus();
      m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.wx')) close(); });
      m.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') close();
        if (e.key === 'Tab') { var x = m.querySelector('.wx'); e.preventDefault(); x.focus(); }
      });
    }
    $('lb').addEventListener('click', function (e) { var r = e.target.closest('.lb-r[data-id]'); if (r) open(r.getAttribute('data-id')); });
    $('lb').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { var r = e.target.closest('.lb-r[data-id]'); if (r) { open(r.getAttribute('data-id')); e.preventDefault(); } } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
