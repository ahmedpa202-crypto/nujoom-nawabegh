/* =====================================================================
   مسابقة نجوم نوابغ — طبقة البيانات وقواعد النقاط
   ---------------------------------------------------------------------
   الواجهات (screens / control / admin) تقرأ وتكتب عبر window.Maydan فقط.
   حالياً: الحفظ في متصفح الجهاز (localStorage) والبث بين تبويبات الجهاز
   نفسه (BroadcastChannel). ربط المنصة (عمل المطوّر): انظر DEVELOPER.md.
   ===================================================================== */
(function () {
  "use strict";

  const KEY = "maydan-nawabigh-db-v3";
  const BUS_KEY = "maydan-nawabigh-bus";
  const uid = (p) => p + "_" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const todayISO = () => iso(new Date());
  const addDays = (s, n) => { const d = new Date(s + "T12:00:00"); d.setDate(d.getDate() + n); return iso(d); };

  /* ------------------------- القواعد الافتراضية ------------------------- */
  const DEFAULT_CRITERIA = [
    { id: "attendance", label: "الحضور", short: "الحضور", icon: "clock", exclusive: true,
      options: [ { id: "early", label: "مبكر", points: 20, tone: "top" },
                 { id: "late", label: "متأخر", points: 10, tone: "mid" },
                 { id: "absent", label: "غائب", points: 0, tone: "zero" } ] },
    { id: "hifz", label: "الحلقة القرآنية — الحفظ", short: "الحفظ", icon: "book",
      options: [ { id: "excellent", label: "ممتاز", points: 25, tone: "top" },
                 { id: "verygood", label: "جيد جداً", points: 20, tone: "mid" },
                 { id: "none", label: "لم ينجز", points: 0, tone: "zero" } ] },
    { id: "review", label: "الحلقة القرآنية — المراجعة", short: "المراجعة", icon: "repeat",
      options: [ { id: "excellent", label: "ممتاز", points: 25, tone: "top" },
                 { id: "verygood", label: "جيد جداً", points: 20, tone: "mid" },
                 { id: "none", label: "لم ينجز", points: 0, tone: "zero" } ] },
    { id: "manzuma", label: "حفظ المنظومة", short: "المنظومة", icon: "scroll",
      options: [ { id: "mastered", label: "متقن", points: 20, tone: "top" },
                 { id: "none", label: "لم ينجز", points: 0, tone: "zero" } ] },
    { id: "discipline", label: "الانضباط", short: "الانضباط", icon: "shield",
      options: [ { id: "yes", label: "منضبط", points: 20, tone: "top" },
                 { id: "no", label: "غير منضبط", points: 0, tone: "zero" } ] },
    { id: "samt_p", label: "السمت الحسن — الحقيبة", short: "السمت", icon: "shield", stages: ["الأولية"],
      options: [ { id: "yes", label: "أحضر الحقيبة", points: 10, tone: "top" },
                 { id: "no", label: "لم يحضرها", points: 0, tone: "zero" } ] },
    { id: "samt", label: "السمت الحسن — ثوب وطاقية وشماغ", short: "السمت", icon: "shield", stages: ["العليا"],
      options: [ { id: "yes", label: "ثوب وطاقية وشماغ", points: 10, tone: "top" },
                 { id: "half", label: "ثوب وطاقية", points: 5, tone: "mid" },
                 { id: "no", label: "لا شيء", points: 0, tone: "zero" } ] },
    { id: "samt_m", label: "السمت الحسن — ثوب وطاقية وشماغ", short: "السمت", icon: "shield", stages: ["المتوسطة"],
      options: [ { id: "yes", label: "ثوب وطاقية وشماغ", points: 10, tone: "top" },
                 { id: "no", label: "غير مكتمل", points: 0, tone: "zero" } ] },
    /* اختياري: يُسجَّل فقط في يوم فيه واجب، ولا يدخل في هدف اليوم ولا في النسبة */
    { id: "homework", label: "الواجبات", short: "الواجب", icon: "book", optional: true,
      options: [ { id: "done", label: "أدّى الواجب", points: 10, tone: "top" },
                 { id: "none", label: "لم يؤدّه", points: 0, tone: "zero" } ] },
  ];

  /* المجموعات الخمس المعتمدة — الاسم المعروض = اسم المعلّم، والمرحلة تظهر كوسم */
  const DEFAULT_GROUPS = [
    { id: "g_ula_ahmad",   stage: "الأولية",  name: "أ. أحمد عبدالرحمن",          teachers: ["أ. أحمد عبدالرحمن"],          color: "#ec6a4e" },
    { id: "g_ula_huzaifa", stage: "الأولية",  name: "أ. حذيفة شيفو و أ. مؤيد قائد", teachers: ["أ. حذيفة شيفو", "أ. مؤيد قائد"], color: "#1c9c8e" },
    { id: "g_ulya_ali",    stage: "العليا",   name: "أ. علي العولقي",             teachers: ["أ. علي العولقي"],             color: "#b89b5a" },
    { id: "g_ulya_razi",   stage: "العليا",   name: "أ. رازي باطرفي",             teachers: ["أ. رازي باطرفي"],             color: "#4f74c4" },
    { id: "g_mutawasita",  stage: "المتوسطة", name: "أ. أحمد عيسى",               teachers: ["أ. أحمد عيسى"],               color: "#8a63c9" },
  ];
  const TEACHERS = DEFAULT_GROUPS.reduce((a, g) => a.concat(g.teachers), []);

  function blank() {
    return {
      version: 1,
      settings: {
        competitionName: "مسابقة نجوم نوابغ",
        educators: TEACHERS.slice(),
        currentEducator: TEACHERS[0],
      },
      day: todayISO(),
      groups: JSON.parse(JSON.stringify(DEFAULT_GROUPS)),
      students: [],
      criteria: JSON.parse(JSON.stringify(DEFAULT_CRITERIA)),
      entries: [],
      audit: [],
    };
  }

  /* ------------------------------ التخزين ------------------------------ */
  let DB;
  function load() {
    try { DB = JSON.parse(localStorage.getItem(KEY)); } catch (e) { DB = null; }
    if (!DB || !DB.version) { DB = blank(); persist(); } // يبدأ النظام دون طلاب — يُضافون من لوحة الإدارة
    else if (DB.settings && DB.settings.competitionName === "مسابقة الهمم اليومية") { DB.settings.competitionName = "مسابقة نجوم نوابغ"; persist(); }
    return DB;
  }
  let MEMORY = false; // وضع العرض التجريبي: لا يُكتب شيء في المتصفح
  let CLOUD = false;  // وضع قاعدة البيانات المشتركة (Supabase): لا حفظ محلي ولا بث بين التبويبات
  function useMemory() { MEMORY = true; DB = blank(); return DB; }
  function persist() {
    if (MEMORY || CLOUD) return;
    try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { console.warn("تعذر الحفظ", e); }
  }

  /* --------------------------- البث الفوري --------------------------- */
  const listeners = new Set();
  const seen = new Set();
  let channel = null;
  try { channel = new BroadcastChannel("maydan-nawabigh"); } catch (e) {}
  function deliver(evt, local) {
    if (!evt || seen.has(evt.eid)) return;
    seen.add(evt.eid);
    if (!local && !MEMORY && !CLOUD) load(); // نافذة أخرى غيّرت البيانات
    listeners.forEach((cb) => { try { cb(evt); } catch (e) { console.error(e); } });
  }
  if (channel) channel.onmessage = (m) => deliver(m.data, false);
  window.addEventListener("storage", (e) => {
    if (CLOUD) return;
    if (e.key === BUS_KEY && e.newValue) { try { deliver(JSON.parse(e.newValue), false); } catch (_) {} }
    else if (e.key === KEY) deliver({ eid: uid("sync"), type: "sync" }, false);
  });
  function emit(type, payload) {
    const evt = Object.assign({ eid: uid("ev"), type, at: new Date().toISOString() }, payload || {});
    deliver(evt, true);
    if (CLOUD) return evt;
    try { channel && channel.postMessage(evt); } catch (e) {}
    try { localStorage.setItem(BUS_KEY, JSON.stringify(evt)); } catch (e) {}
    return evt;
  }

  /* ------------------------------ الاستعلام ------------------------------ */
  const student = (id) => DB.students.find((s) => s.id === id);
  const group = (id) => DB.groups.find((g) => g.id === id) || { id, name: "—", stage: "", color: "#737373" };
  const groupLabel = (id) => { const g = group(id); return (g.stage ? g.stage + " · " : "") + g.name; };
  const criterion = (id) => DB.criteria.find((c) => c.id === id);
  const option = (cid, oid) => { const c = criterion(cid); return c && c.options.find((o) => o.id === oid); };
  const maxOf = (c) => Math.max(0, ...c.options.map((o) => +o.points || 0));
  /* أسبوع المسابقة: الأحد–الأربعاء كل المجالات، الخميس الحضور فقط، الجمعة والسبت إجازة */
  const dayKind = (day) => { const d = new Date((day || DB.day) + "T12:00:00").getDay(); return d <= 3 ? "full" : d === 4 ? "attendance" : "off"; };
  const DAY_NOTE = { full: "", attendance: "الخميس: نقاط الحضور فقط", off: "الجمعة والسبت إجازة، لا تسجيل" };
  /* تقييم لكل مرحلة: المجال بلا مراحل محددة يشمل الجميع */
  const stageOf = (sid) => { const s = student(sid); return s ? group(s.groupId).stage || "" : ""; };
  const criteriaFor = (stage) => DB.criteria.filter((c) => !stage || !c.stages || !c.stages.length || c.stages.includes(stage));
  const dayCriteria = (day, stage) => { const k = dayKind(day), base = criteriaFor(stage); return k === "full" ? base : k === "attendance" ? base.filter((c) => c.id === "attendance") : []; };
  const dailyMax = (day, stage) => { const list = dayKind(day) === "off" ? criteriaFor(stage) : dayCriteria(day, stage); return list.filter((c) => !c.optional).reduce((a, c) => a + maxOf(c), 0); };
  const studentMax = (sid, day) => dailyMax(day, stageOf(sid));
  const activeStudents = () => DB.students.filter((s) => s.active !== false);

  function entries(f) {
    f = f || {};
    return DB.entries.filter((e) =>
      (f.all || e.status === "active") &&
      (!f.day || e.day === f.day) &&
      (!f.from || e.day >= f.from) && (!f.to || e.day <= f.to) &&
      (!f.studentId || e.studentId === f.studentId) &&
      (!f.criterionId || e.criterionId === f.criterionId) &&
      (!f.groupId || (student(e.studentId) || {}).groupId === f.groupId));
  }
  const sum = (list) => list.reduce((a, e) => a + e.points, 0);
  const dayPoints = (sid, day) => sum(entries({ studentId: sid, day: day || DB.day }));
  const totalPoints = (sid, from, to) => sum(entries({ studentId: sid, from, to }));
  const dayEntry = (sid, cid, day) => entries({ studentId: sid, day: day || DB.day }).find((e) => e.criterionId === cid);

  /* ترتيب تنافسي: المتعادلون يتشاركون المركز (1، 1، 3) */
  function ranking(opts) {
    opts = opts || {};
    const scope = opts.scope || "day";
    const rows = activeStudents()
      .filter((s) => !opts.groupId || s.groupId === opts.groupId)
      .map((s) => {
        const pts = scope === "day" ? dayPoints(s.id, opts.day) : totalPoints(s.id, opts.from, opts.to);
        const done = DB.criteria.filter((c) => dayEntry(s.id, c.id, opts.day)).length;
        return { id: s.id, name: s.name, groupId: s.groupId, photo: s.photo, points: pts, today: dayPoints(s.id, opts.day), done };
      })
      .sort((a, b) => b.points - a.points || b.today - a.today || a.name.localeCompare(b.name, "ar"));
    rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; });
    return rows;
  }
  const playedDays = () => [...new Set(DB.entries.filter((e) => e.status !== "void" && e.status !== "voided").map((e) => e.day))].sort();
  function groupStandings(opts) {
    opts = opts || {};
    const rows = DB.groups.map((g) => {
      const members = activeStudents().filter((s) => s.groupId === g.id);
      const pts = members.reduce((a, s) => a + (opts.scope === "all" ? totalPoints(s.id) : dayPoints(s.id, opts.day)), 0);
      const avg = members.length ? pts / members.length : 0;
      /* النسبة: مجموع المجموعة ÷ أعلى ما يمكن أن يجمعه طلابها في أيام المسابقة × 100 */
      const days = opts.scope === "all" ? playedDays() : [opts.day || DB.day];
      const possible = members.length * days.reduce((a, d) => a + (dayKind(d) === "off" ? 0 : dailyMax(d, g.stage)), 0);
      const pct = possible ? Math.round(pts / possible * 100) : 0;
      return Object.assign({}, g, { points: pts, total: pts, members: members.length, avg, pct });
    }).sort((a, b) => b.points - a.points);
    rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1; });
    return rows;
  }
  const rankOf = (sid, opts) => { const r = ranking(opts).find((x) => x.id === sid); return r ? r.rank : null; };

  /* ------------------------------ العمليات ------------------------------ */
  class MaydanError extends Error { constructor(code, msg) { super(msg); this.code = code; } }

  function audit(action, data) {
    DB.audit.unshift(Object.assign({ id: uid("a"), action, by: DB.settings.currentEducator, at: new Date().toISOString() }, data));
    DB.audit = DB.audit.slice(0, 2000);
  }

  /**
   * تسجيل نقاط طالب لمجال أو أكثر في اليوم الحالي.
   * lines: [{criterionId, optionId}]
   * يرفض تسجيل مجال سبق تسجيله اليوم (DUPLICATE) — التعديل يتم عبر amend مع سبب.
   */
  function score(studentId, lines, meta) {
    meta = meta || {};
    const day = meta.day || DB.day;   // يوم سابق اختياري (تسجيل متأخر)
    const s = student(studentId);
    if (!s) throw new MaydanError("NO_STUDENT", "الطالب غير موجود");
    if (!lines || !lines.length) throw new MaydanError("EMPTY", "لم يتم اختيار أي مجال");
    const seenC = new Set();
    lines.forEach((l) => {
      if (seenC.has(l.criterionId)) throw new MaydanError("DUP_LINE", "المجال مكرر في نفس العملية");
      seenC.add(l.criterionId);
      if (!option(l.criterionId, l.optionId)) throw new MaydanError("BAD_OPTION", "خيار تقييم غير صالح");
      if (!dayCriteria(day, stageOf(studentId)).some((c) => c.id === l.criterionId)) throw new MaydanError("DAY_RULE", DAY_NOTE[dayKind(day)] || "هذا المجال غير مخصص لمرحلة الطالب");
      if (dayEntry(studentId, l.criterionId, day)) throw new MaydanError("DUPLICATE", "سبق تسجيل «" + criterion(l.criterionId).short + "» لهذا الطالب في هذا اليوم");
    });
    const opts = { scope: "day" };
    const before = { day: dayPoints(studentId), total: totalPoints(studentId), rank: rankOf(studentId, opts), leader: (ranking(opts)[0] || {}).id };
    const educator = meta.educator || DB.settings.currentEducator;
    const at = new Date().toISOString();
    const created = lines.map((l) => {
      const o = option(l.criterionId, l.optionId);
      const e = { id: uid("e"), day, studentId, criterionId: l.criterionId, optionId: o.id, points: o.points, educator, at, status: "active", revisions: [] };
      DB.entries.push(e);
      return e;
    });
    const after = { day: dayPoints(studentId), total: totalPoints(studentId), rank: rankOf(studentId, opts) };
    const top = ranking(opts)[0];
    after.isLeader = !!top && top.id === studentId && top.points > 0;
    after.newLeader = after.isLeader && before.leader !== studentId;
    after.perfect = after.day >= studentMax(studentId);
    audit("score", { studentId, entries: created.map((e) => e.id), points: sum(created) });
    persist();
    emit("score", { studentId, entries: created, added: sum(created), before, after, educator });
    return { entries: created, before, after };
  }

  /**
   * نقطة الربط مع المنصة الرسمية: المنصة هي التي تسجّل النقاط وتتحقق منها،
   * ثم ترسل العملية المعتمدة هنا فتعرضها الشاشة فوراً (إعلان الاسم + تحديث الترتيب).
   * payload = { student:{id,name,groupId}, entries:[{id,criterionId,optionId,points,educator,at,day}] }
   * - الطالب غير المعروف يُضاف تلقائياً من بيانات المنصة.
   * - العملية المكررة (نفس id) تُتجاهل، فلا تظهر مرتين لو أُرسلت مرتين.
   */
  function ingest(payload) {
    const p = payload || {}, st = p.student || {};
    if (!st.id) throw new MaydanError("NO_STUDENT", "معرّف الطالب مطلوب");
    let s = student(st.id);
    if (!s) { s = { id: st.id, name: st.name || "طالب", groupId: st.groupId, photo: st.photo || null, active: true }; DB.students.push(s); }
    else if (st.name || st.groupId) { if (st.name) s.name = st.name; if (st.groupId) s.groupId = st.groupId; }
    const fresh = (p.entries || []).filter((e) => !e.id || !DB.entries.some((x) => x.id === e.id));
    if (!fresh.length) return null;
    const opts = { scope: "day" };
    const before = { day: dayPoints(s.id), total: totalPoints(s.id), rank: rankOf(s.id, opts), leader: (ranking(opts)[0] || {}).id };
    const created = fresh.map((e) => {
      const o = option(e.criterionId, e.optionId);
      const en = { id: e.id || uid("e"), day: e.day || DB.day, studentId: s.id, criterionId: e.criterionId, optionId: e.optionId,
        points: e.points != null ? +e.points : (o ? o.points : 0), educator: e.educator || "", at: e.at || new Date().toISOString(), status: "active", revisions: [] };
      // المنصة هي المرجع: إن وُجد تسجيل سابق لنفس المجال اليوم يُستبدل
      const prev = dayEntry(s.id, en.criterionId, en.day); if (prev) prev.status = "voided";
      DB.entries.push(en); return en;
    });
    const after = { day: dayPoints(s.id), total: totalPoints(s.id), rank: rankOf(s.id, opts) };
    const top = ranking(opts)[0];
    after.isLeader = !!top && top.id === s.id && top.points > 0;
    after.newLeader = after.isLeader && before.leader !== s.id;
    after.perfect = after.day >= studentMax(s.id);
    persist();
    return emit("score", { studentId: s.id, entries: created, added: sum(created), before, after, educator: created[0].educator, source: "platform" });
  }

  function amend(entryId, optionId, reason, meta) {
    if (!reason || !reason.trim()) throw new MaydanError("NO_REASON", "سبب التعديل مطلوب");
    const e = DB.entries.find((x) => x.id === entryId);
    if (!e || e.status !== "active") throw new MaydanError("NO_ENTRY", "العملية غير موجودة");
    const o = option(e.criterionId, optionId);
    if (!o) throw new MaydanError("BAD_OPTION", "خيار تقييم غير صالح");
    const by = (meta && meta.educator) || DB.settings.currentEducator;
    const beforeDay = dayPoints(e.studentId, e.day);
    e.revisions.push({ at: new Date().toISOString(), by, reason: reason.trim(), from: { optionId: e.optionId, points: e.points }, to: { optionId: o.id, points: o.points } });
    e.optionId = o.id; e.points = o.points;
    audit("amend", { entryId, studentId: e.studentId, reason });
    persist();
    emit("amend", { studentId: e.studentId, entry: e, delta: dayPoints(e.studentId, e.day) - beforeDay });
    return e;
  }

  function voidEntry(entryId, reason, meta) {
    if (!reason || !reason.trim()) throw new MaydanError("NO_REASON", "سبب الإلغاء مطلوب");
    const e = DB.entries.find((x) => x.id === entryId);
    if (!e || e.status !== "active") throw new MaydanError("NO_ENTRY", "العملية غير موجودة");
    e.status = "voided";
    e.revisions.push({ at: new Date().toISOString(), by: (meta && meta.educator) || DB.settings.currentEducator, reason: reason.trim(), voided: true });
    audit("void", { entryId, studentId: e.studentId, reason });
    persist();
    emit("void", { studentId: e.studentId, entry: e });
  }

  /* ------------------------------ الإدارة ------------------------------ */
  function upsert(list, item, prefix) {
    if (!item.id) item.id = uid(prefix);
    const i = DB[list].findIndex((x) => x.id === item.id);
    if (i >= 0) DB[list][i] = Object.assign({}, DB[list][i], item); else DB[list].push(item);
    audit("upsert:" + list, { itemId: item.id });
    persist(); emit("config", { list });
    return item;
  }
  function remove(list, id) {
    if (list === "groups" && DB.students.some((s) => s.groupId === id)) throw new MaydanError("IN_USE", "انقل طلاب المجموعة أولاً");
    if (list === "criteria" && DB.entries.some((e) => e.criterionId === id && e.status === "active")) throw new MaydanError("IN_USE", "لا يمكن حذف مجال له تسجيلات — عدّل خياراته بدلاً من ذلك");
    if (list === "students" && DB.entries.some((e) => e.studentId === id)) {
      const s = student(id); s.active = false; persist(); emit("config", { list }); return "archived";
    }
    DB[list] = DB[list].filter((x) => x.id !== id);
    audit("remove:" + list, { itemId: id });
    persist(); emit("config", { list });
    return "removed";
  }
  /* تحويل نص ملصوق (من واتساب أو Excel أو قائمة مرقّمة) إلى أسماء منفصلة */
  function parseNames(text) {
    const seen = new Set();
    return String(text || "")
      .split(/[\n\r\t,،;؛]+/)
      .map((s) => s.replace(/^[\s\-–•*·.]*([0-9٠-٩]+[\s.\-–)\]:]+)?/, "").replace(/\s+/g, " ").trim())
      .filter((s) => s.length >= 2 && !/^[0-9٠-٩\s]+$/.test(s))
      .filter((s) => { const k = s.replace(/[أإآ]/g, "ا").replace(/ة$/, "ه"); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  /* إضافة عدة طلاب دفعة واحدة — كل اسم يصبح طالباً مستقلاً */
  function addStudents(groupId, names) {
    if (!DB.groups.some((g) => g.id === groupId)) throw new MaydanError("NO_GROUP", "اختر المجموعة");
    const norm = (s) => s.replace(/[أإآ]/g, "ا").replace(/ة$/, "ه").trim();
    const existing = new Set(DB.students.filter((s) => s.groupId === groupId && s.active !== false).map((s) => norm(s.name)));
    const added = [], skipped = [];
    names.forEach((n) => { if (existing.has(norm(n))) skipped.push(n); else { const s = { id: uid("s"), name: n, groupId, photo: null, active: true }; DB.students.push(s); added.push(s); existing.add(norm(n)); } });
    if (added.length) { audit("addStudents", { groupId, count: added.length }); persist(); emit("config", { list: "students" }); }
    return { added, skipped };
  }
  function updateSettings(patch) { Object.assign(DB.settings, patch); persist(); emit("config", { list: "settings" }); }
  function setDay(day) { DB.day = day; audit("day", { day }); persist(); emit("day", { day }); }

  /* أوامر التحكم بشاشة العرض عن بُعد */
  function display(cmd) { return emit("display", cmd); }

  /* تصدير CSV متوافق مع Excel (UTF-8 BOM) */
  function downloadCSV(filename, rows) {
    const esc = (v) => { v = v == null ? "" : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const csv = "﻿" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ------------------------------ التنسيق ------------------------------ */
  const fmt = {
    date(day, opts) { try { return new Date(day + "T12:00:00").toLocaleDateString("ar-SA-u-ca-gregory-nu-latn", opts || { weekday: "long", day: "numeric", month: "long", year: "numeric" }); } catch (e) { return day; } },
    hijri(day) { try { return new Date(day + "T12:00:00").toLocaleDateString("ar-SA-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "long", year: "numeric" }); } catch (e) { return ""; } },
    time(isoStr) { try { return new Date(isoStr).toLocaleTimeString("ar-SA-u-nu-latn", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } },
    ago(isoStr) {
      const s = Math.round((Date.now() - new Date(isoStr)) / 1000);
      if (s < 10) return "الآن"; if (s < 60) return "قبل " + s + " ث"; const m = Math.round(s / 60);
      if (m < 60) return "قبل " + m + " د"; const h = Math.round(m / 60); return h < 24 ? "قبل " + h + " س" : fmt.date(isoStr.slice(0, 10), { day: "numeric", month: "short" });
    },
    initial(name) { const n = (name || "؟").trim(); return /^[اأإآ]/.test(n) ? n.slice(0, 2) : n.charAt(0); },
  };

  load();

  window.Maydan = {
    get db() { return DB; }, useMemory,
    get cloud() { return CLOUD; }, setCloud(v) { CLOUD = !!v; }, _emit: emit, _uid: uid,
    reload: load, on(cb) { listeners.add(cb); return () => listeners.delete(cb); },
    defaultCriteria: () => JSON.parse(JSON.stringify(DEFAULT_CRITERIA)),
    student, group, groupLabel, criterion, option, maxOf, dailyMax, dayKind, dayCriteria, DAY_NOTE, stageOf, criteriaFor, studentMax, activeStudents,
    entries, dayPoints, totalPoints, dayEntry, ranking, groupStandings, rankOf,
    score, ingest, amend, voidEntry, upsert, remove, parseNames, addStudents, updateSettings, setDay, display,
    downloadCSV, fmt, todayISO, addDays, uid, MaydanError,
  };
})();
