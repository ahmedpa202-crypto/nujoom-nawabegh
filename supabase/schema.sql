-- =====================================================================
-- مسابقة نجوم نوابغ — قاعدة البيانات (Supabase / PostgreSQL)
-- شغّل هذا الملف مرة واحدة في: Supabase ← SQL Editor ← New query ← Run
--
-- المبدأ:
--   • القراءة متاحة للجميع (شاشات العرض على التلفاز لا تحتاج دخولاً).
--   • لا كتابة مباشرة على الجداول إطلاقاً؛ كل كتابة تمر عبر دوال تتحقق
--     من «رمز المعلّم» (PIN) المخزّن مشفّراً (bcrypt).
--   • قاعدة «مجال واحد لكل طالب في اليوم» مفروضة في القاعدة نفسها.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------- الجداول
create table if not exists public.teachers (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 60),
  pin_hash   text not null,
  is_admin   boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.app_config (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.app_config (id, data) values (1, '{}'::jsonb) on conflict (id) do nothing;

create table if not exists public.students (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 80),
  group_id   text not null,
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.scores (
  id           uuid primary key default gen_random_uuid(),
  batch        uuid not null,
  day          date not null,
  student_id   uuid not null references public.students(id) on delete cascade,
  criterion_id text not null,
  option_id    text not null,
  points       int  not null check (points between 0 and 100),
  educator     text not null,
  status       text not null default 'active' check (status in ('active','voided')),
  revisions    jsonb not null default '[]'::jsonb,
  created_at   timestamptz not null default now()
);
create unique index if not exists scores_one_per_day on public.scores (day, student_id, criterion_id) where status = 'active';
create index if not exists scores_day_idx on public.scores (day);

create table if not exists public.commands (
  id         bigint generated always as identity primary key,
  type       text not null check (type in ('replay','student')),
  student_id uuid,
  created_at timestamptz not null default now()
);

-- -------------------------------------------- الصلاحيات: قراءة فقط للجميع
alter table public.teachers   enable row level security;   -- لا سياسات = لا وصول مباشر
alter table public.app_config enable row level security;
alter table public.students   enable row level security;
alter table public.scores     enable row level security;
alter table public.commands   enable row level security;

drop policy if exists "read config"   on public.app_config;
drop policy if exists "read students" on public.students;
drop policy if exists "read scores"   on public.scores;
drop policy if exists "read commands" on public.commands;
create policy "read config"   on public.app_config for select using (true);
create policy "read students" on public.students   for select using (true);
create policy "read scores"   on public.scores     for select using (true);
create policy "read commands" on public.commands   for select using (true);

-- ------------------------------------------------------- دوال مساعدة داخلية
create or replace function public._teacher(p_pin text)
returns public.teachers language sql stable security definer
set search_path = public, extensions as $$
  select t.* from public.teachers t
  where p_pin is not null and char_length(p_pin) >= 4 and t.pin_hash = crypt(p_pin, t.pin_hash)
  limit 1
$$;

create or replace function public._require(p_pin text, p_admin boolean default false)
returns public.teachers language plpgsql stable security definer
set search_path = public, extensions as $$
declare t public.teachers;
begin
  t := public._teacher(p_pin);
  if t.id is null then raise exception 'bad_pin'; end if;
  if p_admin and not t.is_admin then raise exception 'admin_only'; end if;
  return t;
end $$;

-- نقاط الخيار من القواعد المحفوظة (أو القواعد الافتراضية: الحد اليومي 110)
create or replace function public._option_points(p_c text, p_o text)
returns int language plpgsql stable security definer
set search_path = public as $$
declare cfg jsonb; c jsonb; o jsonb;
begin
  select data->'criteria' into cfg from public.app_config where id = 1;
  if cfg is null or jsonb_typeof(cfg) <> 'array' then
    cfg := '[
      {"id":"attendance","options":[{"id":"early","points":20},{"id":"late","points":10},{"id":"absent","points":0}]},
      {"id":"hifz","options":[{"id":"excellent","points":25},{"id":"verygood","points":20},{"id":"none","points":0}]},
      {"id":"review","options":[{"id":"excellent","points":25},{"id":"verygood","points":20},{"id":"none","points":0}]},
      {"id":"manzuma","options":[{"id":"mastered","points":20},{"id":"none","points":0}]},
      {"id":"discipline","options":[{"id":"yes","points":20},{"id":"no","points":0}]}
    ]'::jsonb;
  end if;
  for c in select * from jsonb_array_elements(cfg) loop
    if c->>'id' = p_c then
      for o in select * from jsonb_array_elements(c->'options') loop
        if o->>'id' = p_o then return (o->>'points')::int; end if;
      end loop;
    end if;
  end loop;
  raise exception 'bad_option';
end $$;

-- ------------------------------------------------------------ الدوال العامة
-- أول تشغيل فقط: إنشاء حساب المدير (يعمل مرة واحدة حين لا يوجد أي معلّم)
create or replace function public.setup_admin(p_name text, p_pin text)
returns json language plpgsql security definer
set search_path = public, extensions as $$
begin
  if exists (select 1 from public.teachers) then raise exception 'already_setup'; end if;
  if char_length(p_pin) < 6 then raise exception 'weak_pin'; end if;
  insert into public.teachers (name, pin_hash, is_admin) values (trim(p_name), crypt(p_pin, gen_salt('bf')), true);
  return json_build_object('name', trim(p_name), 'is_admin', true);
end $$;

create or replace function public.needs_setup()
returns boolean language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.teachers)
$$;

create or replace function public.check_pin(p_pin text)
returns json language plpgsql stable security definer
set search_path = public, extensions as $$
declare t public.teachers;
begin
  t := public._teacher(p_pin);
  if t.id is null then return null; end if;
  return json_build_object('name', t.name, 'is_admin', t.is_admin);
end $$;

-- تسجيل نقاط طالب (مجال أو أكثر) — دفعة واحدة
create or replace function public.submit_score(p_pin text, p_batch uuid, p_day date, p_student uuid, p_items jsonb)
returns setof public.scores language plpgsql security definer
set search_path = public, extensions as $$
declare t public.teachers; it jsonb;
begin
  t := public._require(p_pin);
  if p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'bad_day'; end if;
  if not exists (select 1 from public.students where id = p_student and active) then raise exception 'no_student'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    begin
      return query insert into public.scores (batch, day, student_id, criterion_id, option_id, points, educator)
        values (p_batch, p_day, p_student, it->>'criterionId', it->>'optionId',
                public._option_points(it->>'criterionId', it->>'optionId'), t.name)
        returning *;
    exception when unique_violation then
      raise exception 'duplicate';
    end;
  end loop;
end $$;

create or replace function public.amend_score(p_pin text, p_id uuid, p_option text, p_reason text)
returns public.scores language plpgsql security definer
set search_path = public, extensions as $$
declare t public.teachers; s public.scores;
begin
  t := public._require(p_pin);
  if coalesce(trim(p_reason), '') = '' then raise exception 'no_reason'; end if;
  select * into s from public.scores where id = p_id and status = 'active';
  if s.id is null then raise exception 'no_entry'; end if;
  update public.scores set
    option_id = p_option,
    points = public._option_points(s.criterion_id, p_option),
    revisions = revisions || jsonb_build_array(jsonb_build_object('at', now(), 'by', t.name, 'reason', trim(p_reason),
      'from', jsonb_build_object('optionId', s.option_id, 'points', s.points)))
  where id = p_id returning * into s;
  return s;
end $$;

create or replace function public.void_score(p_pin text, p_id uuid, p_reason text)
returns public.scores language plpgsql security definer
set search_path = public, extensions as $$
declare t public.teachers; s public.scores;
begin
  t := public._require(p_pin);
  if coalesce(trim(p_reason), '') = '' then raise exception 'no_reason'; end if;
  update public.scores set status = 'voided',
    revisions = revisions || jsonb_build_array(jsonb_build_object('at', now(), 'by', t.name, 'reason', trim(p_reason), 'voided', true))
  where id = p_id and status = 'active' returning * into s;
  if s.id is null then raise exception 'no_entry'; end if;
  return s;
end $$;

-- إضافة طلاب دفعة واحدة (يتجاهل الأسماء الموجودة في المجموعة نفسها)
create or replace function public.add_students(p_pin text, p_group text, p_names text[])
returns setof public.students language plpgsql security definer
set search_path = public, extensions as $$
declare n text;
begin
  perform public._require(p_pin);
  foreach n in array p_names loop
    n := trim(n);
    if char_length(n) >= 2 and not exists (select 1 from public.students where group_id = p_group and active and name = n) then
      return query insert into public.students (name, group_id) values (n, p_group) returning *;
    end if;
  end loop;
end $$;

create or replace function public.save_student(p_pin text, p_id uuid, p_name text, p_group text, p_active boolean)
returns public.students language plpgsql security definer
set search_path = public, extensions as $$
declare s public.students;
begin
  perform public._require(p_pin);
  if p_id is null then
    insert into public.students (name, group_id, active) values (trim(p_name), p_group, coalesce(p_active, true)) returning * into s;
  else
    update public.students set name = coalesce(nullif(trim(p_name), ''), name), group_id = coalesce(p_group, group_id),
      active = coalesce(p_active, active) where id = p_id returning * into s;
  end if;
  return s;
end $$;

-- إعدادات المسابقة (المجموعات، القواعد، الاسم) — للمدير فقط
create or replace function public.save_config(p_pin text, p_data jsonb)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
  perform public._require(p_pin, true);
  update public.app_config set data = p_data, updated_at = now() where id = 1;
end $$;

-- أوامر الشاشات: إعادة آخر إعلان / تكريم طالب
create or replace function public.send_command(p_pin text, p_type text, p_student uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
  perform public._require(p_pin);
  insert into public.commands (type, student_id) values (p_type, p_student);
  delete from public.commands where created_at < now() - interval '1 day';
end $$;

-- إدارة المعلمين — للمدير فقط
create or replace function public.list_teachers(p_pin text)
returns table (id uuid, name text, is_admin boolean) language plpgsql security definer
set search_path = public, extensions as $$
begin
  perform public._require(p_pin, true);
  return query select t.id, t.name, t.is_admin from public.teachers t order by t.is_admin desc, t.name;
end $$;

create or replace function public.save_teacher(p_pin text, p_id uuid, p_name text, p_new_pin text, p_is_admin boolean)
returns void language plpgsql security definer
set search_path = public, extensions as $$
begin
  perform public._require(p_pin, true);
  if p_new_pin is not null and char_length(p_new_pin) < 6 then raise exception 'weak_pin'; end if;
  if p_new_pin is not null and exists (select 1 from public.teachers where pin_hash = crypt(p_new_pin, pin_hash) and (p_id is null or id <> p_id)) then
    raise exception 'pin_taken';
  end if;
  if p_id is null then
    if p_new_pin is null then raise exception 'weak_pin'; end if;
    insert into public.teachers (name, pin_hash, is_admin) values (trim(p_name), crypt(p_new_pin, gen_salt('bf')), coalesce(p_is_admin, false));
  else
    update public.teachers set
      name = coalesce(nullif(trim(p_name), ''), name),
      pin_hash = case when p_new_pin is null then pin_hash else crypt(p_new_pin, gen_salt('bf')) end,
      is_admin = coalesce(p_is_admin, is_admin)
    where id = p_id;
  end if;
end $$;

create or replace function public.delete_teacher(p_pin text, p_id uuid)
returns void language plpgsql security definer
set search_path = public, extensions as $$
declare me public.teachers;
begin
  me := public._require(p_pin, true);
  if me.id = p_id then raise exception 'cannot_delete_self'; end if;
  delete from public.teachers where id = p_id;
end $$;

-- الدوال الداخلية لا تُستدعى من الخارج
revoke execute on function public._teacher(text), public._require(text, boolean), public._option_points(text, text) from public, anon, authenticated;
grant execute on function
  public.setup_admin(text, text), public.needs_setup(), public.check_pin(text),
  public.submit_score(text, uuid, date, uuid, jsonb), public.amend_score(text, uuid, text, text),
  public.void_score(text, uuid, text), public.add_students(text, text, text[]),
  public.save_student(text, uuid, text, text, boolean), public.save_config(text, jsonb),
  public.send_command(text, text, uuid), public.list_teachers(text),
  public.save_teacher(text, uuid, text, text, boolean), public.delete_teacher(text, uuid)
to anon, authenticated;

-- ------------------------------------------------ البث اللحظي إلى الشاشات
do $$ begin
  begin alter publication supabase_realtime add table public.scores;     exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.students;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.app_config; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.commands;   exception when duplicate_object then null; end;
end $$;
