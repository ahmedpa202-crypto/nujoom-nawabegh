/* =====================================================================
   مسابقة نجوم نوابغ — قاعدة البيانات المشتركة (Supabase)
   ---------------------------------------------------------------------
   يجمع تسجيلات كل المعلمين في مكان واحد، ويوصلها لحظياً لكل الشاشات.
   • القراءة: مفتوحة (الشاشات لا تحتاج دخولاً).
   • الكتابة: عبر دوال في القاعدة تتحقق من «رمز المعلّم» — انظر supabase/schema.sql
   يعمل فقط إذا وُجد window.MAYDAN_CLOUD (assets/js/config.js) ومكتبة supabase.
   بدونهما يبقى الموقع على الحفظ المحلي كما هو.
   ===================================================================== */
(function () {
  "use strict";
  const CFG = window.MAYDAN_CLOUD;
  const M = window.Maydan, F = window.MFX;
  const ready = !!(CFG && CFG.url && CFG.anonKey && window.supabase && M);
  const api = { enabled: ready, teacher: null, status: "local" };
  window.MaydanCloud = api;
  if (!ready) return;

  const sb = window.supabase.createClient(CFG.url, CFG.anonKey, { auth: { persistSession: false } });
  const DB = () => M.db;
  const DAYS = window.MAYDAN_DAYS || 1;          // كم يوماً يُحمَّل (الشاشات: اليوم فقط، الإدارة: 31)
  const PIN_KEY = "maydan-teacher-pin";
  const myBatches = new Set();                    // دفعات أرسلها هذا الجهاز (لا نعلنها مرتين)
  const pendingBatch = new Map();                 // تجميع إدراجات الدفعة الواحدة قبل الإعلان
  let pin = null;
  try { pin = localStorage.getItem(PIN_KEY); } catch (e) {}

  M.setCloud(true);
  // تفريغ أي بيانات محلية قديمة: المصدر الآن هو القاعدة المشتركة
  DB().students.length = 0; DB().entries.length = 0;

  /* ---------------------------------------------------------- التحويل */
  const toEntry = (r) => ({ id: r.id, batch: r.batch, day: r.day, studentId: r.student_id, criterionId: r.criterion_id,
    optionId: r.option_id, points: r.points, educator: r.educator, at: r.created_at, status: r.status, revisions: r.revisions || [] });
  const toStudent = (r) => ({ id: r.id, name: r.name, groupId: r.group_id, photo: null, active: r.active });
  const msg = (e) => {
    const m = (e && (e.message || e.details || e.hint)) || String(e);
    const map = { bad_pin: "رمز المعلّم غير صحيح", admin_only: "هذا الإجراء للمدير فقط", duplicate: "سبق تسجيل هذا المجال للطالب اليوم",
      no_student: "الطالب غير موجود", bad_option: "خيار تقييم غير صالح", no_reason: "السبب مطلوب", no_entry: "التسجيل غير موجود",
      weak_pin: "الرمز يجب أن يكون 6 خانات على الأقل", pin_taken: "هذا الرمز مستخدم لمعلّم آخر", already_setup: "تم إعداد المدير مسبقاً",
      cannot_delete_self: "لا يمكنك حذف حسابك", bad_day: "تاريخ غير صالح", not_your_group: "هذا خارج مجموعتك؛ تعدّل طلاب مجموعتك فقط",
      day_rule: "لا تسجيل في هذا اليوم: الجمعة والسبت إجازة، والخميس للحضور فقط", not_for_stage: "هذا البند غير مخصص لمرحلة الطالب",
      no_add: "إضافة الطلاب لهذه الحلقة عند صاحب الحلقة أو المدير" };
    for (const k in map) if (m.indexOf(k) >= 0) return map[k];
    return "تعذر الاتصال بقاعدة البيانات، حاول مجدداً";
  };
  const fail = (e) => { M._emit("error", { message: msg(e) }); };
  async function rpc(fn, args) {
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw error;
    return data;
  }

  /* ---------------------------------------------------------- التحميل */
  function applyConfig(data) {
    if (!data || typeof data !== "object") return;
    const db = DB();
    if (Array.isArray(data.groups) && data.groups.length) db.groups = data.groups;
    if (Array.isArray(data.criteria) && data.criteria.length) db.criteria = data.criteria;
    if (data.settings) Object.assign(db.settings, { competitionName: data.settings.competitionName || db.settings.competitionName, himaDay: data.settings.himaDay || "" });
  }
  /* الخادم يعيد 1000 صف كحد أقصى في الطلب الواحد، فنسحب كل النقاط على دفعات حتى لا يسقط الأحدث */
  async function fetchScores(fromDay) {
    const all = [], PAGE = 1000;
    for (let off = 0; off < 100000; off += PAGE) {
      const r = await sb.from("scores").select("*").gte("day", fromDay).order("created_at").order("id").range(off, off + PAGE - 1);
      if (r.error) return { error: r.error };
      all.push(...r.data);
      if (r.data.length < PAGE) break;
    }
    return { data: all };
  }
  async function loadAll() {
    let from = M.addDays(M.todayISO(), -(DAYS - 1));
    if (window.MAYDAN_START && window.MAYDAN_START < from) from = window.MAYDAN_START; // النقاط تراكمية من بداية المسابقة
    const [cfg, st, sc] = await Promise.all([
      sb.from("app_config").select("data").eq("id", 1).maybeSingle(),
      sb.from("students").select("*").order("created_at"),
      fetchScores(from),
    ]);
    if (cfg.error || st.error || sc.error) throw (cfg.error || st.error || sc.error);
    const db = DB();
    applyConfig(cfg.data && cfg.data.data);
    cfgLoaded = true; ensureSamt();
    db.students.length = 0; st.data.forEach((r) => db.students.push(toStudent(r)));
    db.entries.length = 0; sc.data.forEach((r) => db.entries.push(toEntry(r)));
    db.day = M.todayISO();
    api.status = "live";
    M._emit("sync", { source: "cloud" });
  }

  /* ---------------------------------------------------- البث اللحظي */
  function upsertEntry(r) {
    const db = DB(), e = toEntry(r);
    // إزالة نسخة متفائلة مؤقتة لنفس الطالب والمجال واليوم
    for (let i = db.entries.length - 1; i >= 0; i--) {
      const x = db.entries[i];
      if (x.id === e.id || (x._tmp && x.studentId === e.studentId && x.criterionId === e.criterionId && x.day === e.day)) db.entries.splice(i, 1);
    }
    db.entries.push(e);
    return e;
  }
  function onScore(payload) {
    const r = payload.new;
    if (!r || !r.id) return;
    const known = DB().entries.some((x) => x.id === r.id);
    if (payload.eventType === "UPDATE" || known || myBatches.has(r.batch)) { upsertEntry(r); M._emit("sync", { source: "cloud" }); return; }
    // إدراج جديد من جهاز آخر: نجمع عناصر الدفعة ثم نعلن مرة واحدة
    let b = pendingBatch.get(r.batch);
    if (!b) { b = { rows: [], t: 0 }; pendingBatch.set(r.batch, b); }
    b.rows.push(r);
    clearTimeout(b.t);
    b.t = setTimeout(() => announce(r.batch), 450);
  }
  function announce(batch) {
    const b = pendingBatch.get(batch); pendingBatch.delete(batch);
    if (!b) return;
    const opts = { scope: "day" };
    const sid = b.rows[0].student_id;
    // الحالة قبل الدفعة
    const beforeRank = M.rankOf(sid, opts), beforeLeader = (M.ranking(opts)[0] || {}).id, beforeDay = M.dayPoints(sid);
    const entries = b.rows.map(upsertEntry);
    const added = entries.reduce((a, e) => a + e.points, 0);
    const after = { day: M.dayPoints(sid), total: M.totalPoints(sid), rank: M.rankOf(sid, opts) };
    const top = M.ranking(opts)[0];
    after.isLeader = !!top && top.id === sid && top.points > 0;
    after.newLeader = after.isLeader && beforeLeader !== sid;
    after.perfect = after.day >= M.dailyMax();
    // إعلان فقط للتسجيلات الحديثة (لا نعيد إعلان القديم بعد انقطاع)
    const fresh = Date.now() - new Date(b.rows[0].created_at).getTime() < 90000;
    if (fresh) M._emit("score", { studentId: sid, entries, added, before: { day: beforeDay, rank: beforeRank, leader: beforeLeader }, after, educator: entries[0].educator, source: "cloud" });
    else M._emit("sync", { source: "cloud" });
  }
  function onStudent(payload) {
    const r = payload.new; if (!r || !r.id) return;
    const db = DB(), s = toStudent(r), i = db.students.findIndex((x) => x.id === s.id);
    if (i >= 0) db.students[i] = s; else db.students.push(s);
    M._emit("config", { list: "students", source: "cloud" });
  }
  function onConfig(payload) { if (payload.new) { applyConfig(payload.new.data); M._emit("config", { list: "all", source: "cloud" }); } }
  function onCommand(payload) {
    const r = payload.new; if (!r) return;
    if (Date.now() - new Date(r.created_at).getTime() > 60000) return;
    M._emit("display", r.type === "replay" ? { replay: true, source: "cloud" } : { mode: "student", studentId: r.student_id, source: "cloud" });
  }
  /* شبكة أمان: كل 15 ثانية نسحب تسجيلات اليوم ونمرّر الجديد والمعدّل كأنه وصل من البث اللحظي،
     فتتحدث الشاشات ويظهر الإعلان حتى لو انقطع البث أو لم يصل */
  let polling = false;
  async function poll() {
    if (polling || document.hidden) return; polling = true;
    try {
      const { data, error } = await fetchScores(M.addDays(M.todayISO(), -1));
      if (error || !data) return;
      const db = DB(), byId = new Map(db.entries.map((x) => [x.id, x]));
      let changed = false;
      data.forEach((r) => { const x = byId.get(r.id);
        if (!x) onScore({ eventType: "INSERT", new: r });
        else if (x.status !== r.status || x.points !== r.points || x.optionId !== r.option_id) { upsertEntry(r); changed = true; } });
      if (changed) M._emit("sync", { source: "cloud" });
      const cf = await sb.from("app_config").select("data").eq("id", 1).maybeSingle();
      if (cf.data && cf.data.data) { const d = cf.data.data, before = JSON.stringify([DB().criteria, DB().groups]); applyConfig(d); if (JSON.stringify([DB().criteria, DB().groups]) !== before) M._emit("config", { list: "all", source: "cloud" }); }
    } catch (e) {} finally { polling = false; }
  }
  setInterval(poll, 15000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
  function subscribe() {
    sb.channel("maydan-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "scores" }, onScore)
      .on("postgres_changes", { event: "*", schema: "public", table: "students" }, onStudent)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "app_config" }, onConfig)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "commands" }, onCommand)
      .subscribe((status) => {
        if (status === "SUBSCRIBED") { if (api.status === "reconnecting") loadAll().catch(fail); api.status = "live"; }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") api.status = "reconnecting";
      });
  }

  /* ------------------------------------------- الكتابة عبر رمز المعلّم */
  const orig = { score: M.score, amend: M.amend, voidEntry: M.voidEntry, upsert: M.upsert, remove: M.remove, display: M.display, updateSettings: M.updateSettings };
  const needPin = () => { if (!pin) throw new M.MaydanError("NO_PIN", "أدخل رمز المعلّم أولاً"); };
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  M.score = function (studentId, lines, meta) {
    needPin();
    const res = orig.score.call(M, studentId, lines, meta);   // تحقق محلي + عرض فوري
    res.entries.forEach((e) => { e._tmp = true; });
    const batch = uuid(); myBatches.add(batch);
    rpc("submit_score", { p_pin: pin, p_batch: batch, p_day: (meta && meta.day) || M.db.day, p_student: studentId,
      p_items: lines.map((l) => ({ criterionId: l.criterionId, optionId: l.optionId })) })
      .then((rows) => { (rows || []).forEach(upsertEntry); M._emit("sync", { source: "cloud" }); })
      .catch((e) => { const db = DB(); res.entries.forEach((x) => { const i = db.entries.indexOf(x); if (i >= 0) db.entries.splice(i, 1); }); fail(e); loadAll().catch(() => {}); });
    return res;
  };
  M.amend = function (entryId, optionId, reason) {
    needPin();
    const e = orig.amend.call(M, entryId, optionId, reason);
    rpc("amend_score", { p_pin: pin, p_id: entryId, p_option: optionId, p_reason: reason }).then(upsertEntry).catch((x) => { fail(x); loadAll().catch(() => {}); });
    return e;
  };
  M.voidEntry = function (entryId, reason) {
    needPin();
    orig.voidEntry.call(M, entryId, reason);
    rpc("void_score", { p_pin: pin, p_id: entryId, p_reason: reason }).then(upsertEntry).catch((x) => { fail(x); loadAll().catch(() => {}); });
  };
  /* أ. مؤيد يشارك أ. حذيفة الحلقة نفسها: يسجّل النقاط، وإضافة الطلاب لأ. حذيفة والمدير */
  const NO_ADD = ["أ. مؤيد قائد"];
  api.canAddStudents = () => !(api.teacher && !api.teacher.is_admin && NO_ADD.includes(api.teacher.name));
  M.addStudents = function (groupId, names) {
    needPin();
    if (!api.canAddStudents()) throw new M.MaydanError("NO_ADD", "إضافة الطلاب لهذه الحلقة عند أ. حذيفة أو المدير");
    const norm = (s) => s.replace(/[أإآ]/g, "ا").replace(/ة$/, "ه").trim();
    const existing = new Set(DB().students.filter((s) => s.groupId === groupId && s.active !== false).map((s) => norm(s.name)));
    const fresh = [], skipped = [];
    names.forEach((n) => { if (existing.has(norm(n))) skipped.push(n); else { fresh.push(n); existing.add(norm(n)); } });
    if (fresh.length) rpc("add_students", { p_pin: pin, p_group: groupId, p_names: fresh })
      .then((rows) => (rows || []).forEach((r) => onStudent({ new: r }))).catch(fail);
    return { added: fresh.map((name) => ({ name, groupId })), skipped };
  };
  let cfgLoaded = false;
  function ensureSamt() { /* إضافة بند السمت الحسن مرة واحدة عند دخول المدير */
    if (!cfgLoaded || !api.teacher || !api.teacher.is_admin) return;
    const db = DB(), defs = M.defaultCriteria();
    const add = defs.filter((c) => /^(samt|homework)/.test(c.id) && !db.criteria.some((x) => x.id === c.id));
    // السمت للعليا: ثلاثة مستويات (شماغ 10، ثوب وطاقية 5، لا شيء 0)
    const sa = db.criteria.find((c) => c.id === "samt"), sd = defs.find((c) => c.id === "samt");
    const fix = !!(sa && sd && !sa.options.some((o) => o.id === "half"));
    if (fix) Object.assign(sa, { label: sd.label, options: sd.options });
    if (add.length || fix) { db.criteria = db.criteria.concat(add); saveConfig(); M._emit("sync", { source: "cloud" }); }
  }
  function saveConfig() {
    const db = DB();
    return rpc("save_config", { p_pin: pin, p_data: { groups: db.groups, criteria: db.criteria, settings: { competitionName: db.settings.competitionName, himaDay: db.settings.himaDay || "" } } }).catch(fail);
  }
  M.upsert = function (list, item, prefix) {
    needPin();
    if (list === "students") {
      rpc("save_student", { p_pin: pin, p_id: item.id && /^[0-9a-f-]{36}$/.test(item.id) ? item.id : null, p_name: item.name || "",
        p_group: item.groupId || null, p_active: item.active == null ? null : !!item.active }).then((r) => r && onStudent({ new: r })).catch(fail);
      return item;
    }
    const r = orig.upsert.call(M, list, item, prefix);
    if (list === "groups" || list === "criteria") saveConfig();
    return r;
  };
  M.remove = function (list, id) {
    needPin();
    if (list === "students") { rpc("save_student", { p_pin: pin, p_id: id, p_name: "", p_group: null, p_active: false }).then((r) => r && onStudent({ new: r })).catch(fail); return "archived"; }
    const r = orig.remove.call(M, list, id);
    saveConfig();
    return r;
  };
  M.updateSettings = function (patch) {
    const onlyLocal = Object.keys(patch).every((k) => k === "currentEducator");
    orig.updateSettings.call(M, patch);
    if (!onlyLocal) { needPin(); saveConfig(); }
  };
  M.display = function (cmd) {
    const ev = orig.display.call(M, cmd);   // للصفحة نفسها
    if (pin) rpc("send_command", { p_pin: pin, p_type: cmd.replay ? "replay" : "student", p_student: cmd.studentId || null }).catch(fail);
    return ev;
  };

  /* ------------------------------------------------- رمز المعلّم */
  api.signedIn = () => !!api.teacher;
  api.signOut = () => { pin = null; api.teacher = null; try { localStorage.removeItem(PIN_KEY); } catch (e) {} M._emit("auth", {}); };
  api.signIn = async (p) => {
    const t = await rpc("check_pin", { p_pin: p });
    if (!t) return null;
    pin = p; api.teacher = t;
    try { localStorage.setItem(PIN_KEY, p); } catch (e) {}
    const db = DB(); db.settings.currentEducator = t.name; db.settings.educators = [t.name];
    M._emit("auth", { teacher: t });
    ensureSamt();
    return t;
  };
  api.needsSetup = () => rpc("needs_setup", {});
  api.setupAdmin = (name, p) => rpc("setup_admin", { p_name: name, p_pin: p }).then(() => api.signIn(p));
  api.listTeachers = () => rpc("list_teachers", { p_pin: pin });
  api.saveTeacher = (id, name, newPin, isAdmin) => rpc("save_teacher", { p_pin: pin, p_id: id || null, p_name: name, p_new_pin: newPin || null, p_is_admin: isAdmin == null ? null : !!isAdmin });
  api.deleteTeacher = (id) => rpc("delete_teacher", { p_pin: pin, p_id: id });
  api.errorText = msg;

  /* ------------------------------------------- يوم الهمّة (supabase/004_hima.sql) */
  const himaSubs = new Set(); let himaCh = null;
  api.hima = {
    async load() {
      const [p, s] = await Promise.all([sb.from("hima_progress").select("student_id,verses,updated_at"), sb.from("hima_state").select("*").eq("id", 1).maybeSingle()]);
      if (p.error) throw p.error; if (s.error) throw s.error;
      const map = {}; (p.data || []).forEach((r) => { map[r.student_id] = r.verses; });
      return { progress: map, state: s.data || { active: false, total: 89 } };
    },
    set: (studentId, verses) => rpc("set_hima", { p_pin: pin, p_student: studentId, p_verses: verses }),
    setState: (active, total) => rpc("set_hima_state", { p_pin: pin, p_active: active, p_total: total == null ? null : total }),
    reset: () => rpc("reset_hima", { p_pin: pin }),
    // يستدعي cb({type:"progress", row}) أو cb({type:"state", row}) عند أي تغيير من أي جهاز
    subscribe(cb) {
      himaSubs.add(cb);
      if (!himaCh) himaCh = sb.channel("maydan-hima")
        .on("postgres_changes", { event: "*", schema: "public", table: "hima_progress" }, (x) => himaSubs.forEach((f) => f({ type: "progress", row: x.new && x.new.student_id ? x.new : null, old: x.old })))
        .on("postgres_changes", { event: "*", schema: "public", table: "hima_state" }, (x) => himaSubs.forEach((f) => f({ type: "state", row: x.new })))
        .subscribe();
      return () => himaSubs.delete(cb);
    }
  };

  function injectPickerStyle() {
    if (document.getElementById("who-pick-css")) return;
    const s = document.createElement("style"); s.id = "who-pick-css";
    s.textContent = ".who-pick{display:grid;gap:8px;max-height:52vh;overflow:auto;padding:2px}" +
      ".who-pick .wp{position:relative;display:block;cursor:pointer}" +
      ".who-pick .wp input{position:absolute;opacity:0}" +
      ".who-pick .wp span{display:block;padding:14px 16px;border:2px solid var(--line);border-radius:14px;font-weight:700;font-size:16px;background:#fff;transition:border-color .2s,background .2s}" +
      ".who-pick .wp input:checked+span{border-color:var(--teal);background:var(--teal-50);color:var(--teal-700)}" +
      ".who-pick .wp input:focus-visible+span{outline:3px solid var(--gold)}" +
      ".who-pick .wp small{float:left;font-weight:500;font-size:13px;color:var(--muted)}" +
      ".who-pick .wp.alt span{font-weight:500;font-size:14px;color:var(--muted);border-style:dashed}";
    document.head.appendChild(s);
  }

  /* نافذة الدخول: تظهر للصفحات التي تكتب (التسجيل والإدارة) */
  api.requireTeacher = async function (opts) {
    opts = opts || {};
    if (pin && !api.teacher) { try { await api.signIn(pin); } catch (e) {} }
    if (api.teacher) return api.teacher;
    let first = false; try { first = await api.needsSetup(); } catch (e) {}
    if (first) {
      const v = await F.dialog({ title: "إعداد المسابقة لأول مرة", sub: "أنشئ حساب المدير. ستضيف بعدها المعلمين ورموزهم من لوحة الإدارة.", ok: "إنشاء",
        html: '<label class="label" for="su-n">اسم المدير</label><input class="input" id="su-n" name="name" required><div style="height:12px"></div><label class="label" for="su-p">رمز الدخول (6 خانات على الأقل)</label><input class="input" id="su-p" name="pin" type="password" inputmode="numeric" autocomplete="new-password" required minlength="6">',
        validate: (x) => x.name.trim().length >= 2 && x.pin.length >= 6 });
      if (!v) return null;
      try { return await api.setupAdmin(v.name.trim(), v.pin); } catch (e) { F.toast("تعذر الإعداد", msg(e), "err"); return null; }
    }
    // حسابات سريعة: يختار المعلّم اسمه مرة واحدة (الموقع يُشارك مع المعلمين فقط)
    if (!opts.adminOnly) {
      let quick = []; try { quick = (await rpc("list_quick_teachers", {})) || []; } catch (e) {}
      if (quick.length) {
        injectPickerStyle();
        const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
        const v = await F.dialog({ title: "من أنت؟", sub: "اختر اسمك، ثم اكتب رمزك إن طُلب منك.", ok: "دخول",
          html: '<div class="who-pick" role="radiogroup">' + quick.map((t, i) => '<label class="wp"><input type="radio" name="tid" value="' + esc(t.id) + '"' + (i === 0 ? " checked" : "") + '><span>' + esc(t.name) + (t.group_id ? '<small>' + (t.has_pin ? "🔒 " : "") + esc((M.group(t.group_id) || {}).stage || "") + "</small>" : "") + "</span></label>").join("") +
            '<label class="wp alt"><input type="radio" name="tid" value="__pin"><span>المدير (برمز الدخول)</span></label></div>' });
        if (!v) return null;
        if (v.tid && v.tid !== "__pin") {
          const me = quick.find((t) => t.id === v.tid) || {};
          /* المعلّم الذي له رمز: يكتب رمزه بعد اختيار اسمه */
          if (me.has_pin) {
            for (;;) {
              const p = await F.dialog({ title: "أهلاً " + me.name, sub: "اكتب رمزك للدخول. يُحفظ على هذا الجهاز.", ok: "دخول",
                html: '<label class="label" for="pin-me">الرمز</label><input class="input" id="pin-me" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required>',
                validate: (x) => x.pin.length >= 4 });
              if (!p) return null;
              try {
                const t = await api.signIn(p.pin);
                if (t && (!t.id || t.id === me.id) && t.name === me.name) { F.toast("أهلاً " + t.name, "يمكنك تسجيل النقاط الآن"); return t; }
                if (t) api.signOut();
                F.toast("الرمز غير صحيح", "تأكد منه وحاول مجدداً", "err");
              } catch (e) { F.toast("تعذر الاتصال", msg(e), "err"); }
            }
          }
          try { const t = await api.signIn("quick:" + v.tid); if (t) { F.toast("أهلاً " + t.name, "يمكنك تسجيل النقاط الآن"); return t; } F.toast("هذا الحساب يحتاج رمزاً", "اطلب رمزك من المدير", "err"); return null; }
          catch (e) { F.toast("تعذر الاتصال", msg(e), "err"); return null; }
        }
      }
    }
    for (;;) {
      const v = await F.dialog({ title: "رمز المعلّم", sub: opts.sub || "أدخل رمزك لتسجيل النقاط. يُحفظ على هذا الجهاز.", ok: "دخول",
        html: '<label class="label" for="pin-in">الرمز</label><input class="input" id="pin-in" name="pin" type="password" inputmode="numeric" autocomplete="current-password" required>',
        validate: (x) => x.pin.length >= 4 });
      if (!v) return null;
      try { const t = await api.signIn(v.pin); if (t) { F.toast("أهلاً " + t.name, t.is_admin ? "صلاحية المدير" : "يمكنك تسجيل النقاط"); return t; } F.toast("الرمز غير صحيح", "تأكد منه وحاول مجدداً", "err"); }
      catch (e) { F.toast("تعذر الاتصال", msg(e), "err"); }
    }
  };

  /* ------------------------------------------------- البدء */
  api.ready = loadAll().then(() => { subscribe(); return true; }).catch((e) => { api.status = "offline"; fail(e); return false; });
  // دخول محفوظ رفضه الخادم (مثل الدخول بالاسم بعد أن صار للمعلّم رمز): نمسحه ليُطلب الرمز مباشرة
  if (pin) api.signIn(pin).then((t) => { if (!t) api.signOut(); }).catch(() => {});
})();
