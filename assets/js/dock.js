/* القائمة الموحّدة — قائمة واحدة لكل صفحات الشاشة التفاعلية:
   الشاشات، والإدارة (الطلاب · التقارير · الإعدادات)، والأدوات. تتغيّر بحسب من دخل:
   المعلّم يرى «شاشة حلقتي» أولاً، والمدير يرى الإعدادات.
   data-base: مسار الجذر للصفحات الفرعية · data-pos="top": زر صغير أعلى الشاشة (شاشة العرض)
   data-screen: يضيف «ملء الشاشة» */
(function(){
  "use strict";
  if (window.__mdDock) return; window.__mdDock = true;
  var s = document.currentScript, base = (s && s.getAttribute("data-base")) || "";
  var TOP = !!(s && s.getAttribute("data-pos") === "top"), SCREEN = !!(s && s.hasAttribute("data-screen"));
  var P = function(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + "</svg>"; };
  var I = {
    tv: P('<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    race: P('<path d="M5 20v-9M12 20V4M19 20v-6"/>'),
    mine: P('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>'),
    users: P('<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><path d="M16 4.6a3.2 3.2 0 0 1 0 6.1M18 14.4c1.8.8 3 2.6 3 5.6"/>'),
    chart: P('<path d="M4 4v16h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>'),
    gear: P('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
    wheel: P('<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4"/>'),
    lock: P('<rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5v-3a4 4 0 0 1 8 0v3"/>'),
    out: P('<path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3"/><path d="M14 16l4-4-4-4M18 12H9"/>'),
    key: P('<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>'),
    full: P('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    x: P('<path d="M6 6l12 12M18 6 6 18"/>'),
    menu: P('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    ext: P('<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>')
  };
  var ADMIN_ALIAS = { overview: "reports", log: "reports", groups: "students", rules: "settings", teachers: "settings" };
  var esc = function(t){ return String(t == null ? "" : t).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var cls = function(id){ return "screens.html#class-" + String(id).replace(/_/g, "-"); };
  function teacher(){ var C = window.MaydanCloud; return C && C.teacher ? C.teacher : null; }
  function groups(){ try { var M = window.Maydan; return (M && M.db && M.db.groups) || []; } catch (e) { return []; } }
  function cur(href){
    var p = href.split("#"), file = p[0], h = p[1] || "", path = location.pathname.replace(/\/+$/, "/index.html");
    if (!(path === "/" + file || path.slice(-(file.length + 1)) === "/" + file)) return false;
    var now = location.hash.slice(1);
    if (file === "screens.html") return now === h;
    if (file === "admin.html") { now = now || "students"; return (ADMIN_ALIAS[now] || now) === h; }
    return true;
  }
  function item(href, ic, label, note, extra){
    return '<a class="mi' + (extra || "") + '" href="' + base + href + '"' + (cur(href) ? ' aria-current="page"' : "") + ">" + I[ic] +
      "<span><b>" + label + "</b>" + (note ? "<small>" + note + "</small>" : "") + "</span></a>";
  }
  function body(){
    var t = teacher(), admin = !t || t.is_admin, gs = groups(), mine = t && t.group_id ? groups().filter(function(g){ return g.id === t.group_id; })[0] : null, h = "";
    h += '<a class="mi" href="https://nawabegh.rasikhalelm.org" target="_blank" rel="noopener">' + I.ext + "<span><b>منصة نوابغ المستقبل</b><small>تفتح في نافذة جديدة</small></span></a>";
    if (t && t.group_id) h += item(cls(t.group_id), "mine", "شاشة حلقتي", mine ? "مجموعة " + esc(mine.name) : "سجّل نقاط طلابك", " mine");
    h += "<h3>الشاشات</h3>" + item("results.html", "chart", "نتائج المسابقة", "عرض التتويج بالنقاط") + item("screens.html", "tv", "الشاشة العامة", "") + item("screens.html#groups", "race", "سباق المجموعات", "") + item("screens.html#stage-ula", "tv", "شاشة المرحلة الأولية", "");
    if (gs.length) h += '<p class="chips">' + gs.map(function(g){ var href = cls(g.id);
      return '<a href="' + base + href + '"' + (cur(href) ? ' aria-current="page"' : "") + ' style="--c:' + esc(g.color) + '"><i aria-hidden="true"></i>' + esc(g.name) + "</a>"; }).join("") + "</p>";
    h += "<h3>الإدارة</h3>" + item("admin.html#students", "users", t && !t.is_admin ? "طلاب حلقتي" : "الطلاب والمجموعات", "") +
      item("admin.html#reports", "chart", "التقارير والمتابعة", "PDF وExcel وسجل النقاط") +
      (admin ? item("admin.html#settings", "gear", "الإعدادات", "البنود والمعلمون ويوم الهمّة") : "");
    h += "<h3>أدوات</h3>" + item("wheel.html", "wheel", "عجلة الحظ", "") + item("arena/soon.html", "lock", "منصة الألعاب", "تفتح قريباً", " soon");
    return h;
  }
  function foot(){
    var t = teacher(), C = window.MaydanCloud, h = "";
    if (t) h += '<span class="who"><small>دخلت باسم</small><b>' + esc(t.name) + "</b></span>" + '<button type="button" data-out>' + I.out + "تسجيل الخروج</button>";
    else if (C && C.enabled) h += '<button type="button" data-in>' + I.key + "دخول المعلّم</button>";
    if (SCREEN && document.fullscreenEnabled) h += '<button type="button" data-full>' + I.full + "ملء الشاشة</button>";
    return h;
  }
  var INK = "#171717", Y = "#ffd24a";
  var css =
    ".md-dock-btn{all:unset;box-sizing:border-box;position:fixed;z-index:2147483000;inset-block-end:16px;inset-inline-start:16px;display:inline-flex;align-items:center;gap:8px;" +
      "font:800 15px 'Baloo Bhaijaan 2','Thmanyah Sans','IBM Plex Sans Arabic',system-ui,sans-serif;color:" + INK + ";background:" + Y + ";border:2.5px solid " + INK + ";border-radius:99px;" +
      "padding:8px 16px 8px 14px;box-shadow:0 4px 0 " + INK + ";cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .3s}" +
    ".md-dock-btn svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:2.3;stroke-linecap:round}" +
    ".md-dock-btn:active{transform:translateY(3px);box-shadow:0 1px 0 " + INK + "}" +
    ".md-dock-btn.top{inset-block-end:auto;inset-block-start:18px;padding:0;width:52px;height:52px;justify-content:center;background:#fff;border:3px solid " + INK + ";box-shadow:0 4px 0 " + INK + ";border-radius:16px}" +
    ".md-dock-btn.top span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}.md-dock-btn.top svg{width:24px;height:24px;stroke-width:2.4}.md-dock-btn.top:hover{background:" + Y + "}.md-dock-btn.top:active{transform:translateY(3px);box-shadow:0 1px 0 " + INK + "}" +
    ".md-dock-veil{position:fixed;inset:0;z-index:2147483001;background:rgba(23,23,23,.45);opacity:0;transition:opacity .25s}" +
    ".md-dock{position:fixed;z-index:2147483002;inset-block:0;inset-inline-start:0;width:min(372px,90vw);display:flex;flex-direction:column;background:#fdf7f0;color:" + INK + ";" +
      "border-inline-end:3px solid " + INK + ";transform:translateX(104%);transition:transform .32s cubic-bezier(.3,1.25,.5,1);" +
      "direction:rtl;text-align:start;font:500 15px/1.5 'Thmanyah Sans','IBM Plex Sans Arabic',system-ui,sans-serif}" +
    ".md-dock.on{transform:none}.md-dock-veil.on{opacity:1}.md-dock[hidden],.md-dock-veil[hidden]{display:none}" +
    ".md-dock header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:2px dashed #e3d3c2}" +
    ".md-dock .brand{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none;border-radius:10px}" +
    ".md-dock .brand img{height:36px;width:auto;display:block}.md-dock .brand b{display:block;font:800 18px/1.2 'Baloo Bhaijaan 2','Thmanyah Sans',sans-serif}.md-dock .brand small{display:block;font-size:12.5px;color:#6b6560}" +
    ".md-dock-x{all:unset;box-sizing:border-box;width:40px;height:40px;border-radius:50%;border:3px solid " + INK + ";background:#fff;display:grid;place-items:center;cursor:pointer;flex:none;box-shadow:0 3px 0 " + INK + "}" +
    ".md-dock-x:active{transform:translateY(3px);box-shadow:none}.md-dock-x svg{width:17px;height:17px;fill:none;stroke:" + INK + ";stroke-width:2.6;stroke-linecap:round}" +
    ".md-body{flex:1;overflow:auto;overscroll-behavior:contain;padding:6px 12px 16px}" +
    ".md-body h3{margin:16px 8px 6px;font:800 14px 'Baloo Bhaijaan 2','Thmanyah Sans',sans-serif;color:#6b6560}" +
    ".md-dock .mi{display:flex;align-items:center;gap:12px;padding:8px 10px;margin-bottom:4px;border:2.5px solid transparent;border-radius:16px;color:" + INK + ";text-decoration:none;min-height:46px;box-sizing:border-box}" +
    ".md-dock .mi:hover{background:#fff3c4}" +
    ".md-dock .mi svg{width:21px;height:21px;flex:none;fill:none;stroke:" + INK + ";stroke-width:2;stroke-linecap:round;stroke-linejoin:round}" +
    ".md-dock .mi b{display:block;font:800 16px/1.3 'Baloo Bhaijaan 2','Thmanyah Sans',sans-serif}.md-dock .mi small{display:block;font-size:12.5px;color:#6b6560;line-height:1.35}" +
    ".md-dock .mi[aria-current]{background:" + Y + ";border-color:" + INK + ";box-shadow:0 3px 0 " + INK + "}.md-dock .mi[aria-current] small{color:#404040}" +
    ".md-dock .mi.mine{margin-top:10px;background:#178276;color:#fff;border-color:" + INK + ";box-shadow:0 3px 0 " + INK + "}.md-dock .mi.mine svg{stroke:#fff}.md-dock .mi.mine small{color:#e0f3f0}" +
    ".md-dock .mi.mine:hover{background:#136c62}.md-dock .mi.mine[aria-current]{background:#178276}" +
    ".md-dock .mi.soon{border:2.5px dashed #e3d3c2}.md-dock .mi.soon b{color:#6b6560}.md-dock .mi.soon svg{stroke:#9b948a}" +
    ".md-dock .mi.soon[aria-current]{border-style:solid;border-color:" + INK + "}.md-dock .mi.soon[aria-current] b{color:" + INK + "}.md-dock .mi.soon[aria-current] svg{stroke:" + INK + "}" +
    ".md-dock .chips{display:flex;flex-wrap:wrap;gap:7px;margin:4px 6px 6px}" +
    ".md-dock .chips a{display:inline-flex;align-items:center;gap:7px;padding:5px 12px;border:2px solid " + INK + ";border-radius:99px;background:#fff;color:" + INK + ";text-decoration:none;font-size:13.5px;font-weight:700;line-height:1.3;box-shadow:0 2px 0 " + INK + "}" +
    ".md-dock .chips a i{width:10px;height:10px;border-radius:50%;background:var(--c);border:1.5px solid " + INK + ";flex:none}" +
    ".md-dock .chips a:hover,.md-dock .chips a[aria-current]{background:" + Y + "}" +
    ".md-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 14px calc(14px + env(safe-area-inset-bottom));border-top:2px dashed #e3d3c2}" +
    ".md-foot .who{flex:1;min-width:120px;line-height:1.3}.md-foot .who small{display:block;font-size:12px;color:#6b6560}.md-foot .who b{font:800 15px 'Baloo Bhaijaan 2','Thmanyah Sans',sans-serif}" +
    ".md-foot button{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;gap:7px;min-height:42px;padding:0 15px;border:2.5px solid " + INK + ";border-radius:99px;background:#fff;font:800 14.5px 'Baloo Bhaijaan 2','Thmanyah Sans',sans-serif;color:" + INK + ";cursor:pointer;box-shadow:0 3px 0 " + INK + "}" +
    ".md-foot button:hover{background:#fff3c4}.md-foot button:active{transform:translateY(3px);box-shadow:none}" +
    ".md-foot button svg{width:18px;height:18px;fill:none;stroke:" + INK + ";stroke-width:2.1;stroke-linecap:round;stroke-linejoin:round}" +
    ".md-foot button[data-in]{background:" + Y + "}.md-foot button[data-out] svg{stroke:#c2452b}" +
    ".md-dock-btn:focus-visible,.md-dock a:focus-visible,.md-dock button:focus-visible{outline:3px solid #2aa4ff;outline-offset:2px}" +
    "@media (prefers-reduced-motion:reduce){.md-dock,.md-dock-veil{transition:none}}" +
    "@media print{.md-dock-btn{display:none}}" +
    "body.md-dock-hide .md-dock-btn{display:none}" +
    "body:has(.modal) .md-dock-btn{opacity:0;pointer-events:none}";
  function el(t, a, h){ var e = document.createElement(t); for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function init(){
    document.head.appendChild(el("style", {}, css));
    var btn = el("button", { type: "button", "class": "md-dock-btn" + (TOP ? " top" : ""), "aria-haspopup": "dialog", "aria-expanded": "false", "aria-label": "الأقسام" }, I.menu + "<span>الأقسام</span>");
    var veil = el("div", { "class": "md-dock-veil", hidden: "" });
    var dock = el("aside", { "class": "md-dock", role: "dialog", "aria-modal": "true", "aria-label": "الأقسام", hidden: "" },
      '<header><a class="brand" href="' + base + 'index.html"><img src="' + base + 'assets/logos/nawabigh.png" alt=""><span><b>الشاشة التفاعلية</b><small>ميدان نوابغ</small></span></a>' +
      '<button type="button" class="md-dock-x" aria-label="إغلاق">' + I.x + '</button></header><nav class="md-body" aria-label="أقسام الموقع"></nav><footer class="md-foot"></footer>');
    document.body.append(btn, veil, dock);
    var nav = dock.querySelector(".md-body"), ft = dock.querySelector(".md-foot");
    function fill(){ nav.innerHTML = body(); ft.innerHTML = foot(); ft.hidden = !ft.innerHTML; }
    function open(){ fill(); veil.hidden = dock.hidden = false; void dock.offsetWidth;
      veil.classList.add("on"); dock.classList.add("on");
      btn.setAttribute("aria-expanded", "true"); (dock.querySelector("a[aria-current]") || dock.querySelector(".mi") || dock.querySelector("a")).focus(); }
    function close(back){ veil.classList.remove("on"); dock.classList.remove("on"); btn.setAttribute("aria-expanded", "false");
      setTimeout(function(){ veil.hidden = dock.hidden = true; }, 320); if (back !== false) btn.focus(); }
    btn.onclick = open; veil.onclick = function(){ close(); }; dock.querySelector(".md-dock-x").onclick = function(){ close(); };
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !dock.hidden) close(); });
    dock.addEventListener("click", function(e){
      var a = e.target.closest("a"); if (a) { close(false); return; }
      var b = e.target.closest("button"); if (!b) return; var C = window.MaydanCloud;
      if (b.hasAttribute("data-out")) { if (C && C.signOut) C.signOut(); try { sessionStorage.setItem("maydan-skip-login", "1"); } catch (_) {} location.href = base + "index.html"; }
      if (b.hasAttribute("data-in") && C && C.requireTeacher) { close(false); C.requireTeacher().then(function(t){ if (t && t.group_id) location.href = base + cls(t.group_id); }); }
      if (b.hasAttribute("data-full")) { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function(){}); close(false); }
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
