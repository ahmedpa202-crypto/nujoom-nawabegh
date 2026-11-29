/* =====================================================================
   ميدان نوابغ — محرك الحركة (بدون مكتبات خارجية)
   - عدّاد أرقام متدحرج Rolling Reels
   - انتقال الترتيب FLIP
   - ظهور متدرج Stagger
   - احتفال قصاصات Confetti (قصير وراقٍ)
   - أيقونات SVG
   يحترم إعداد "تقليل الحركة" في النظام.
   ===================================================================== */
(function () {
  "use strict";
  const reduced = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const EASE = "cubic-bezier(.16,1,.3,1)";
  const SPRING = "cubic-bezier(.34,1.56,.64,1)";

  /* ---------------- العدّاد المتدحرج ---------------- */
  function roll(el, to, opts) {
    opts = opts || {};
    to = Math.max(0, Math.round(+to || 0));
    const from = el.__v == null ? (opts.from != null ? opts.from : to) : el.__v;
    const len = Math.max(String(to).length, String(from).length, opts.minDigits || 1);
    const pad = (n) => String(n).padStart(len, " ");
    if (!el.classList.contains("roll")) el.classList.add("roll");
    if (el.__len !== len) {
      el.innerHTML = "";
      for (let i = 0; i < len; i++) {
        const reel = document.createElement("span"); reel.className = "reel";
        const strip = document.createElement("span"); strip.className = "strip";
        strip.innerHTML = "<span></span>" + [0,1,2,3,4,5,6,7,8,9].map((d) => "<span>" + d + "</span>").join("");
        reel.appendChild(strip); el.appendChild(reel);
      }
      el.__len = len;
      setDigits(el, pad(from), true);
    }
    el.__v = to;
    el.setAttribute("aria-label", to);
    if (from === to && !opts.force) { setDigits(el, pad(to), true); return; }
    requestAnimationFrame(() => setDigits(el, pad(to), reduced(), opts.duration));
  }
  function setDigits(el, str, instant, duration) {
    const reels = el.querySelectorAll(".strip");
    [...str].forEach((ch, i) => {
      const strip = reels[i]; if (!strip) return;
      const idx = ch === " " ? 0 : +ch + 1;
      strip.parentNode.style.display = ch === " " ? "none" : "";
      strip.style.transition = instant ? "none" : "transform " + ((duration || 1100) + i * 120) + "ms " + EASE;
      strip.style.transform = "translateY(" + -idx + "em)";
    });
  }

  /* ---------------- FLIP لإعادة الترتيب ---------------- */
  function flipCapture(container, sel) {
    const map = new Map();
    container.querySelectorAll(sel).forEach((el) => map.set(el.dataset.key, el.getBoundingClientRect()));
    return map;
  }
  function flipPlay(container, sel, before, opts) {
    opts = opts || {};
    if (reduced()) return;
    container.querySelectorAll(sel).forEach((el, i) => {
      const prev = before.get(el.dataset.key);
      const now = el.getBoundingClientRect();
      if (!prev) {
        el.animate([{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
          { duration: 600, delay: i * 25, easing: EASE, fill: "backwards" });
        return;
      }
      const dy = prev.top - now.top, dx = prev.left - now.left;
      if (Math.abs(dy) < 1 && Math.abs(dx) < 1) return;
      const up = dy > 0;
      el.animate([
        { transform: "translate(" + dx + "px," + dy + "px)" + (up ? " scale(1.03)" : ""), zIndex: up ? 5 : 1 },
        { transform: "none", zIndex: up ? 5 : 1 },
      ], { duration: opts.duration || 900, easing: EASE });
      if (up && opts.climbClass) { el.classList.add(opts.climbClass); setTimeout(() => el.classList.remove(opts.climbClass), 1800); }
    });
  }

  /* ---------------- ظهور متدرج ---------------- */
  function stagger(nodes, opts) {
    opts = opts || {};
    if (reduced()) return;
    [...nodes].forEach((el, i) => el.animate(
      [{ opacity: 0, transform: opts.from || "translateY(18px)" }, { opacity: 1, transform: "none" }],
      { duration: opts.duration || 700, delay: (opts.delay || 0) + i * (opts.step || 45), easing: EASE, fill: "backwards" }));
  }

  /* ---------------- أثر الضغط ---------------- */
  function ripple(e) {
    const b = e.currentTarget, r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
    const span = document.createElement("span"); span.className = "ripple";
    span.style.cssText = "width:" + s + "px;height:" + s + "px;left:" + (e.clientX - r.left - s / 2) + "px;top:" + (e.clientY - r.top - s / 2) + "px";
    b.appendChild(span); setTimeout(() => span.remove(), 650);
  }
  document.addEventListener("pointerdown", (e) => { const b = e.target.closest(".btn"); if (b && !reduced()) ripple({ currentTarget: b, clientX: e.clientX, clientY: e.clientY }); });

  /* ---------------- قصاصات الاحتفال ---------------- */
  let canvas, ctx, parts = [], raf = 0, U = 1, lastT = 0;
  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:300";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    // دقة الرسم = كثافة بكسل الشاشة الفعلية (حتى 3x)، مع سقف للبكسلات الكلية يحفظ السلاسة على 8K
    const fit = () => {
      let d = Math.min(3, devicePixelRatio || 1);
      const maxPx = 7680 * 4320; if (innerWidth * innerHeight * d * d > maxPx) d = Math.sqrt(maxPx / (innerWidth * innerHeight));
      canvas.width = Math.round(innerWidth * d); canvas.height = Math.round(innerHeight * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    addEventListener("resize", fit); fit();
  }
  function confetti(opts) {
    if (reduced()) return;
    opts = opts || {};
    ensureCanvas();
    const colors = opts.colors || ["#ef6f50", "#1f9e8c", "#b89b5a", "#d9c08a", "#ffffff"];
    const n = opts.count || 120;
    // u: وحدة مقاس تتبع حجم الشاشة، فتبدو القصاصات بنفس الحجم والانطلاق على 1080p و4K و8K
    const u = Math.max(1, Math.min(innerWidth / 1600, innerHeight / 900)); U = u;
    const ox = opts.x != null ? opts.x : innerWidth / 2, oy = opts.y != null ? opts.y : innerHeight * 0.45;
    for (let i = 0; i < n; i++) {
      const a = opts.spread === "sides" ? (i % 2 ? Math.PI * (1.15 + Math.random() * .25) : Math.PI * (1.6 + Math.random() * .25)) : Math.random() * Math.PI * 2;
      const v = (opts.power || 9) * (0.5 + Math.random()) * u;
      const sx = opts.spread === "sides" ? (i % 2 ? innerWidth + 10 * u : -10 * u) : ox;
      const sy = opts.spread === "sides" ? innerHeight * .8 : oy;
      parts.push({ x: sx, y: sy, vx: Math.cos(a) * v * (opts.spread === "sides" ? 1.6 : 1), vy: Math.sin(a) * v - (opts.spread === "sides" ? 6 : 3) * u,
        r: Math.random() * 6.28, vr: (Math.random() - .5) * .25, w: (5 + Math.random() * 6) * u, h: (9 + Math.random() * 9) * u,
        c: colors[i % colors.length], life: 1, shape: Math.random() < .25 ? "c" : "r" });
    }
    if (!raf) tick();
  }
  function tick(now) {
    // خطوة زمنية مستقلة عن معدل تحديث الشاشة (60 أو 120 هرتز) فتبقى السرعة ثابتة
    const k = lastT && now ? Math.min(3, (now - lastT) / 16.667) : 1; lastT = now || 0;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 40 * U);
    for (const p of parts) {
      p.vy += 0.22 * U * k; p.vx *= Math.pow(0.985, k); p.vy *= Math.pow(0.995, k); p.x += p.vx * k; p.y += p.vy * k; p.r += p.vr * k; p.life -= 0.006 * k;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life * 2.2); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
      if (p.shape === "c") { ctx.beginPath(); ctx.arc(0, 0, p.w / 2.4, 0, 6.28); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2 * Math.abs(Math.cos(p.r * 1.7)), p.w, p.h * Math.abs(Math.cos(p.r * 1.7)));
      ctx.restore();
    }
    raf = parts.length ? requestAnimationFrame(tick) : 0;
    if (!raf) { ctx.clearRect(0, 0, innerWidth, innerHeight); lastT = 0; }
  }

  /* ---------------- أيقونات ---------------- */
  const P = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/><path d="M9 7h7M9 11h5"/>',
    repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 12V10a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 12v2a4 4 0 0 1-4 4H3"/>',
    scroll: '<path d="M8 21h11a2 2 0 0 0 2-2v-1H10v1a2 2 0 1 1-4 0V5a2 2 0 0 0-2-2h13a2 2 0 0 1 2 2v13"/><path d="M10 8h6M10 12h6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a4 4 0 0 1-4 4M7 5H4v2a4 4 0 0 0 4 4"/>',
    crown: '<path d="M3 7l4 4 5-7 5 7 4-4-2 12H5z"/><path d="M5 19h14"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0"/><path d="M16 4a4 4 0 0 1 0 8M22 21a7 7 0 0 0-4-6.3"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    tv: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    download: '<path d="M12 3v12M7 10l5 5 5-5M4 21h16"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    arrowUp: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
    spark: '<path d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    layers: '<path d="M12 2l10 6-10 6L2 8z"/><path d="M2 16l10 6 10-6"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    fullscreen: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  };
  const icon = (name, cls) => '<svg class="i ' + (cls || "") + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[name] || P.star) + "</svg>";

  /* ---------------- إشعارات ---------------- */
  function toast(title, sub, kind) {
    let box = document.querySelector(".toasts");
    if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.appendChild(box); }
    const t = document.createElement("div");
    t.className = "toast " + (kind || "");
    t.innerHTML = '<span class="ic">' + icon(kind === "err" ? "x" : "check") + "</span><div><b></b><small></small></div>";
    t.querySelector("b").textContent = title; t.querySelector("small").textContent = sub || "";
    box.appendChild(t);
    t.animate([{ opacity: 0, transform: "translateY(-16px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: SPRING });
    setTimeout(() => t.animate([{ opacity: 1 }, { opacity: 0, transform: "translateY(-10px)" }], { duration: 300, fill: "forwards" }).onfinish = () => t.remove(), 3200);
  }

  /* ---------------- نافذة إدخال (سبب التعديل وغيره) ---------------- */
  function dialog(o) {
    return new Promise((resolve) => {
      const bg = document.createElement("div"); bg.className = "modal-bg";
      bg.innerHTML = '<form class="modal"><h3></h3><p class="sub"></p><div class="body"></div><div class="foot"><button type="button" class="btn btn-ghost" data-x>إلغاء</button><button class="btn btn-primary" type="submit"></button></div></form>';
      bg.querySelector("h3").textContent = o.title; bg.querySelector(".sub").textContent = o.sub || "";
      bg.querySelector("[type=submit]").textContent = o.ok || "تأكيد";
      if (o.danger) bg.querySelector("[type=submit]").className = "btn btn-coral";
      bg.querySelector(".body").innerHTML = o.html || "";
      document.body.appendChild(bg);
      const m = bg.querySelector(".modal");
      m.animate([{ opacity: 0, transform: "translateY(24px) scale(.97)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: SPRING });
      const close = (v) => { bg.remove(); resolve(v); };
      bg.querySelector("[data-x]").onclick = () => close(null);
      bg.onclick = (e) => { if (e.target === bg) close(null); };
      m.onsubmit = (e) => { e.preventDefault(); const fd = new FormData(m); const v = Object.fromEntries(fd.entries()); if (o.validate && !o.validate(v, m)) return; close(v); };
      const first = m.querySelector("input,select,textarea"); if (first) setTimeout(() => first.focus(), 50);
    });
  }

  window.MFX = { roll, flipCapture, flipPlay, stagger, confetti, icon, toast, dialog, reduced, EASE, SPRING };
})();
