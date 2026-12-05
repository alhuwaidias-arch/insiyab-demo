/* انسياب — تبويب الخدمة: الأرقام البنيوية تُقرأ من data/canon.json لا تُكتب بيد. */
(function () {
  'use strict';
  fetch('data/canon.json', { cache: 'no-cache' })
    .then(function (r) { return r.json(); })
    .then(function (c) {
      var n = c && c.network && c.network.edges;
      if (!n) return;
      var txt = Number(n).toLocaleString('en-US');
      document.querySelectorAll('.edges-count').forEach(function (el) { el.textContent = txt; });
    })
    .catch(function () { /* الشارة تبقى — ولا رقم مُخترع */ });
})();
