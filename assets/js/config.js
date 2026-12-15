/* إعداد قاعدة البيانات المشتركة (Supabase)
   من لوحة Supabase: Project Settings ← API
   • url      = Project URL
   • anonKey  = Project API keys ← anon / public   (مفتاح عام مخصص للمتصفح — لا تضع هنا service_role أبداً)
   إذا تُرك فارغاً يعمل الموقع بالحفظ المحلي على الجهاز فقط. */
window.MAYDAN_CLOUD = {
  url: "https://obkfemwtviylbeimmfvc.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ia2ZlbXd0dml5bGJlaW1tZnZjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5NDYxOTYsImV4cCI6MjExMTUyMjE5Nn0.MtkUHovAHB5wmdPZYLJRcB3AiMp0JPC676EoUn5msak",
};

/* بداية المسابقة: النقاط تُجمع (تراكمياً) من هذا اليوم */
window.MAYDAN_START = "2026-12-06";

/* وضع «تحت الإنشاء»: اجعلها true أثناء التعديل والنشر، ثم أعدها false.
   للمعاينة أثناء الصيانة أضف ?dev=1 إلى الرابط. */
window.MAYDAN_MAINTENANCE = false;
(function () {
  if (!window.MAYDAN_MAINTENANCE) return;
  try { if (/[?&]dev=1/.test(location.search)) sessionStorage.setItem("maydan-dev", "1"); if (sessionStorage.getItem("maydan-dev")) return; } catch (e) {}
  document.documentElement.innerHTML = '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تحت الإنشاء</title></head>' +
    '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#fff8e8;font-family:system-ui,Tahoma,sans-serif;direction:rtl;text-align:center;color:#171717">' +
    '<div style="padding:32px"><div style="font-size:64px">🛠️</div><h1 style="font-size:34px;margin:12px 0">الموقع تحت التحديث</h1>' +
    '<p style="font-size:20px;opacity:.75;margin:0">نعمل على تحسينات جديدة، ونعود خلال دقائق بإذن الله.</p></div></body>';
  window.stop && window.stop();
})();

/* لوحات الشرف لكل مرحلة (تظهر في شاشة المرحلة: screens.html#stage-ula) — أضف الأسماء بالترتيب */
window.MAYDAN_HONORS = {
  "الأولية": { title: "أوائل حفظ المنظومة البيضاء", list: [
    "عزام الزهراني", "أنس الفوزان", "حمزة منصور عياش", "عمار أحمد رفيع", "صهيب إسماعيل أيمن",
    "أنس العولقي", "عبد الرحمن نشوان", "حماد الفارسي", "أوس الفارسي", "سليمان الفارسي", "خالد آل حامد", "أسامة باحسن", "يحيى المنياوي", "أحمد نشوان", "محمد أبوبكر الجلاد", "أمجد سلمان السلمي",
    "أمجد السلمي", "محمد الجلاد", "عبد الرحمن باقارش"
  ] }
};

/* من أتمّ المنظومة البيضاء (قائمة الأوائل) يُحتسب في يوم الهمّة كاملاً */
window.MAYDAN_isHonor = function (name) {
  const H = window.MAYDAN_HONORS && window.MAYDAN_HONORS["الأولية"]; if (!H) return false;
  const norm = (s) => String(s).replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
    .replace(/عبد\s+/g, "عبد").replace(/\bال\s+/g, "ال").replace(/\s+/g, " ").trim();
  const toks = (s) => norm(s).split(" ").map((t) => t.replace(/^ال(?=..)/, ""));
  const st = toks(name);
  return H.list.some((h) => { const ht = toks(h), sub = (a, b) => a.length >= 2 && a.every((t) => b.includes(t)); return sub(ht, st) || sub(st, ht); });
};
