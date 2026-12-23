/* Tiny Toilet Bowl bubble under the main Week 15 playoff bubble (mockup). Adds only the icon link. */
(function () {
  var SVG = '<svg class="tb-ico" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="8" y="4" width="20" height="22" rx="3" fill="#e8eef7" stroke="#9bb0cc" stroke-width="2"/><rect x="12" y="8" width="5" height="3" rx="1" fill="#7cc4ff"/><path d="M6 28h52v4a4 4 0 0 1-4 4h-2c0 11-7 18-16 19v4h8v3H20v-3h8v-4C19 54 12 47 12 36h-2a4 4 0 0 1-4-4z" fill="#f2f6fc" stroke="#9bb0cc" stroke-width="2" stroke-linejoin="round"/><ellipse cx="32" cy="30" rx="22" ry="3" fill="#7cc4ff" opacity=".55"/></svg>';
  function place() {
    var top2 = document.getElementById('w15-odds');
    if (!top2 || document.getElementById('tb-bubble')) return !!top2;
    var w = document.createElement('div');
    w.className = 'tb-bubble-wrap';
    w.innerHTML = '<a class="tb-bubble" id="tb-bubble" href="./toilet-bowl.html" aria-label="Toilet Bowl" title="Toilet Bowl">' + SVG + '</a>';
    top2.insertAdjacentElement('afterend', w);
    return true;
  }
  function start() {
    if (place()) return;
    var app = document.getElementById('po-app');
    if (!app) return;
    var mo = new MutationObserver(function () { if (place()) mo.disconnect(); });
    mo.observe(app, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
