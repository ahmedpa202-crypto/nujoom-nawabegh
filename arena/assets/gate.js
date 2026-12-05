/* بوابة منصة الألعاب: مغلقة («تفتح قريباً») حتى يأذن المدير.
   للفتح: غيّر OPEN إلى true فقط — لا شيء آخر. */
(function () {
  var OPEN = false;
  window.ARENA_OPEN = OPEN;
  if (OPEN) return;
  var s = document.currentScript, soon = (s && s.getAttribute("data-soon")) || "soon.html";
  document.documentElement.style.visibility = "hidden";
  location.replace(soon);
})();
