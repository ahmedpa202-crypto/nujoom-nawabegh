/* قائمة الأقسام الموحّدة — زر واحد في كل صفحات ميدان نوابغ يفتح كل الأقسام */
(function(){
  "use strict";
  if (window.__mdDock) return; window.__mdDock = true;
  var s = document.currentScript, base = (s && s.getAttribute("data-base")) || "";
  var here = location.pathname.replace(/\/+$/, "/index.html");
  var L = [
    ["index.html","🏠","الرئيسية","الشاشة التفاعلية"],
    ["screens.html","📺","شاشة العرض","والتسجيل من شاشة كل حلقة"],
    ["hima.html","🚀","يوم الهمّة","ترتيب الأولية في المنظومة"],
    ["arena/soon.html","🔒","الألعاب","تفتح قريباً"],
    ["wheel.html","🎡","عجلة الحظ","سحب عادل بلا تكرار"],
    ["admin.html","⚙️","الإدارة","الطلاب والقواعد والتقارير"]
  ];
  var css = ".md-dock-btn{position:fixed;z-index:2147483000;inset-block-end:16px;inset-inline-start:16px;display:inline-flex;align-items:center;gap:8px;" +
    "font:800 15px 'Baloo Bhaijaan 2',Tajawal,'IBM Plex Sans Arabic',system-ui,sans-serif;color:#0b0e15;background:#ffd24a;border:3px solid #0b0e15;border-radius:99px;" +
    "padding:7px 16px 7px 14px;box-shadow:0 5px 0 #0b0e15;cursor:pointer;-webkit-tap-highlight-color:transparent}" +
    ".md-dock-btn:active{transform:translateY(4px);box-shadow:0 1px 0 #0b0e15}" +
    ".md-dock-btn:focus-visible,.md-dock a:focus-visible,.md-dock-x:focus-visible{outline:3px solid #2aa4ff;outline-offset:3px}" +
    ".md-dock-veil{position:fixed;inset:0;z-index:2147483001;background:#0b0e1599;opacity:0;transition:opacity .2s}" +
    ".md-dock{position:fixed;z-index:2147483002;inset-block-end:0;inset-inline:0;margin:0 auto;max-width:720px;background:#fffaf0;color:#0b0e15;" +
    "border:3px solid #0b0e15;border-bottom:0;border-radius:28px 28px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));transform:translateY(105%);" +
    "transition:transform .32s cubic-bezier(.3,1.35,.5,1);direction:rtl;font-family:Tajawal,'IBM Plex Sans Arabic',system-ui,sans-serif}" +
    ".md-dock.on{transform:none}.md-dock-veil.on{opacity:1}" +
    ".md-dock h2{margin:0 4px 12px;font:800 22px 'Baloo Bhaijaan 2',Tajawal,sans-serif;display:flex;justify-content:space-between;align-items:center}" +
    ".md-dock-x{width:40px;height:40px;border-radius:50%;border:3px solid #0b0e15;background:#fff;font-size:20px;line-height:1;cursor:pointer;box-shadow:0 3px 0 #0b0e15}" +
    ".md-dock ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,1fr);gap:10px}" +
    ".md-dock a{display:flex;gap:10px;align-items:center;padding:10px 12px;border:3px solid #0b0e15;border-radius:18px;background:#fff;color:inherit;text-decoration:none;box-shadow:0 4px 0 #0b0e15}" +
    ".md-dock a:active{transform:translateY(3px);box-shadow:0 1px 0 #0b0e15}" +
    ".md-dock a[aria-current]{background:#ffd24a}" + ".md-dock .md-out a{background:#fde3dc}" +
    ".md-dock .e{font-size:26px;line-height:1}.md-dock b{display:block;font-size:16px}.md-dock small{display:block;font-size:12.5px;color:#4a5160}" +
    ".md-dock{max-height:86vh;overflow:auto;overscroll-behavior:contain}" +
    ".md-dock-btn,.md-dock-x{all:unset;box-sizing:border-box}" +
    "@media (max-width:420px){.md-dock ul{grid-template-columns:1fr}}" +
    "@media (prefers-reduced-motion:reduce){.md-dock,.md-dock-veil{transition:none}}" +
    "@media print{.md-dock-btn{display:none}}" +
    "body.md-dock-hide .md-dock-btn{display:none}";
  css += ".md-dock-btn{position:fixed;z-index:2147483000;inset-block-end:16px;inset-inline-start:16px;display:inline-flex;align-items:center;gap:8px;font:800 15px 'Baloo Bhaijaan 2',Tajawal,system-ui,sans-serif;color:#0b0e15;background:#ffd24a;border:3px solid #0b0e15;border-radius:99px;padding:7px 16px 7px 14px;box-shadow:0 5px 0 #0b0e15;cursor:pointer}" +
    ".md-dock-x{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:3px solid #0b0e15;background:#fff;color:#0b0e15;font:700 18px system-ui,sans-serif;cursor:pointer;box-shadow:0 3px 0 #0b0e15}" +
    ".md-dock-btn:active{transform:translateY(4px);box-shadow:0 1px 0 #0b0e15}.md-dock-btn:focus-visible,.md-dock-x:focus-visible{outline:3px solid #2aa4ff;outline-offset:3px}";
  function el(t, a, h){ var e = document.createElement(t); for (var k in a) e.setAttribute(k, a[k]); if (h != null) e.innerHTML = h; return e; }
  function init(){
    document.head.appendChild(el("style", {}, css));
    var btn = el("button", {type:"button","class":"md-dock-btn","aria-haspopup":"dialog","aria-expanded":"false"}, "☰ الأقسام");
    var veil = el("div", {"class":"md-dock-veil",hidden:""});
    var items = L.map(function(x){
      var cur = here.endsWith("/" + x[0]) ? ' aria-current="page"' : "";
      return '<li><a href="' + base + x[0] + '"' + cur + '><span class="e" aria-hidden="true">' + x[1] + '</span><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></a></li>';
    }).join("");
    var dock = el("div", {"class":"md-dock",role:"dialog","aria-modal":"true","aria-label":"أقسام الشاشة التفاعلية",hidden:""},
      '<h2>أقسام الشاشة التفاعلية<button type="button" class="md-dock-x" aria-label="إغلاق">✕</button></h2><ul>' + items + "</ul>");
    document.body.append(btn, veil, dock);
    var x = dock.querySelector(".md-dock-x");
    function open(){ veil.hidden = dock.hidden = false; requestAnimationFrame(function(){ veil.classList.add("on"); dock.classList.add("on"); });
      btn.setAttribute("aria-expanded","true"); (dock.querySelector("a[aria-current]") || dock.querySelector("a")).focus(); }
    function close(){ veil.classList.remove("on"); dock.classList.remove("on"); btn.setAttribute("aria-expanded","false");
      setTimeout(function(){ veil.hidden = dock.hidden = true; }, 330); btn.focus(); }
    /* زر تسجيل الخروج يظهر لمن دخل باسمه */
    var ul = dock.querySelector("ul"), outLi = el("li", {"class":"md-out"}, '<a href="#" role="button"><span class="e" aria-hidden="true">🚪</span><span><b>تسجيل الخروج</b><small class="who"></small></span></a>');
    function syncOut(){ var C = window.MaydanCloud, t = C && C.teacher; if (t) { outLi.querySelector(".who").textContent = t.name; if (!outLi.parentNode) ul.appendChild(outLi); } else if (outLi.parentNode) outLi.remove(); }
    outLi.querySelector("a").onclick = function(e){ e.preventDefault(); var C = window.MaydanCloud; if (C && C.signOut) C.signOut();
      try { sessionStorage.setItem("maydan-skip-login","1"); } catch (_) {} close(); location.href = base + "index.html"; };
    var open0 = open; open = function(){ syncOut(); open0(); };
    btn.onclick = open; veil.onclick = close; x.onclick = close;
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !dock.hidden) close(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
