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

  /* ② شريط «ما نحاول عمله» يخصّ واقعة واحدة؛ يُخفى على تبويب الخدمة ليبدأ الزائر بالعرض الخدمي */
  function syncSvcMode() {
    var on = document.querySelector('#view-service.on');
    document.body.classList.toggle('svc-mode', !!on);
  }
  window.addEventListener('hashchange', syncSvcMode);
  document.addEventListener('click', function () { setTimeout(syncSvcMode, 0); }, true);
  document.addEventListener('DOMContentLoaded', syncSvcMode);
  syncSvcMode();
})();
