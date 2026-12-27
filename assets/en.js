/* Insiyab — English layer: tab switching, clock, hash routing (Service + Compare alternatives). */
(function () {
  "use strict";
  function show(id) {
    var tabs = document.querySelectorAll('.tabs [data-view]');
    var ok = false;
    Array.prototype.forEach.call(tabs, function (b) {
      if (b.getAttribute('data-view') === id) ok = true;
    });
    if (!ok) id = 'service';
    Array.prototype.forEach.call(document.querySelectorAll('.view'), function (v) {
      v.classList.toggle('on', v.id === 'view-' + id);
    });
    Array.prototype.forEach.call(tabs, function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-view') === id ? 'true' : 'false');
    });
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('[data-view],[data-goto]') : null;
    if (!t) return;
    var id = t.getAttribute('data-view') || t.getAttribute('data-goto');
    if (id) show(id);
  });
  if (location.hash) show(location.hash.replace('#', ''));
  function tick() {
    var el = document.getElementById('clock');
    if (el) el.textContent = new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Riyadh', hour12: false });
  }
  tick(); setInterval(tick, 1000);
})();
