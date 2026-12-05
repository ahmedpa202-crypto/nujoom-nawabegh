-- 006: قواعد المسابقة تُفرض في قاعدة البيانات نفسها، لا في واجهة الموقع فقط
-- 1) الجمعة والسبت إجازة لا تسجيل فيهما، والخميس للحضور فقط
-- 2) البند المخصص لمراحل معيّنة لا يُسجَّل لطالب من مرحلة أخرى
-- 3) المعلّم الذي «يسجّل فقط» (أ. مؤيد قائد) لا يضيف طلاباً؛ الإضافة لصاحب الحلقة والمدير
-- لا يغيّر أي تسجيل سابق.

alter table public.teachers add column if not exists can_add_students boolean not null default true;
update public.teachers set can_add_students = false where name = 'أ. مؤيد قائد' and not is_admin;

-- يوم التسجيل: الأحد إلى الأربعاء كامل، الخميس للحضور فقط، الجمعة والسبت لا شيء
create or replace function public._day_allows(p_day date, p_criterion text) returns boolean
language sql immutable set search_path = public as $$
  select case extract(dow from p_day)::int
    when 5 then false
    when 6 then false
    when 4 then p_criterion = 'attendance'
    else true end
$$;

-- البند يناسب مرحلة الطالب؟ (بند بلا مراحل محددة = لكل المراحل)
create or replace function public._stage_allows(p_student uuid, p_criterion text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare cfg jsonb; gid text; stg text; stages jsonb;
begin
  select data into cfg from public.app_config where id = 1;
  select group_id into gid from public.students where id = p_student;
  select g->>'stage' into stg from jsonb_array_elements(coalesce(cfg->'groups', '[]'::jsonb)) g where g->>'id' = gid limit 1;
  select c->'stages' into stages from jsonb_array_elements(coalesce(cfg->'criteria', '[]'::jsonb)) c where c->>'id' = p_criterion limit 1;
  if stg is null or stages is null or jsonb_typeof(stages) <> 'array' or jsonb_array_length(stages) = 0 then return true; end if;
  return stages ? stg;
end $$;

revoke execute on function public._day_allows(date, text), public._stage_allows(uuid, text) from public, anon, authenticated;

create or replace function public.submit_score(p_pin text, p_batch uuid, p_day date, p_student uuid, p_items jsonb)
returns setof public.scores language plpgsql security definer set search_path = public, extensions as $$
declare t public.teachers; it jsonb; g text; c text;
begin
  t := public._require(p_pin);
  if p_day < current_date - 1 or p_day > current_date + 1 then raise exception 'bad_day'; end if;
  select group_id into g from public.students where id = p_student and active;
  if g is null then raise exception 'no_student'; end if;
  perform public._guard(t, g);
  for it in select * from jsonb_array_elements(p_items) loop
    c := it->>'criterionId';
    if not public._day_allows(p_day, c) then raise exception 'day_rule'; end if;
    if not public._stage_allows(p_student, c) then raise exception 'not_for_stage'; end if;
    begin
      return query insert into public.scores (batch, day, student_id, criterion_id, option_id, points, educator)
        values (p_batch, p_day, p_student, c, it->>'optionId', public._option_points(c, it->>'optionId'), t.name) returning *;
    exception when unique_violation then raise exception 'duplicate';
    end;
  end loop;
end $$;

create or replace function public.add_students(p_pin text, p_group text, p_names text[])
returns setof public.students language plpgsql security definer set search_path = public, extensions as $$
declare t public.teachers; n text;
begin
  t := public._require(p_pin);
  perform public._guard(t, p_group);
  if not t.is_admin and not t.can_add_students then raise exception 'no_add'; end if;
  foreach n in array p_names loop
    n := trim(n);
    if char_length(n) >= 2 and not exists (select 1 from public.students where group_id = p_group and active and name = n) then
      return query insert into public.students (name, group_id) values (n, p_group) returning *;
    end if;
  end loop;
end $$;

create or replace function public.save_student(p_pin text, p_id uuid, p_name text, p_group text, p_active boolean)
returns public.students language plpgsql security definer set search_path = public, extensions as $$
declare t public.teachers; s public.students;
begin
  t := public._require(p_pin);
  if p_id is null then
    perform public._guard(t, p_group);
    if not t.is_admin and not t.can_add_students then raise exception 'no_add'; end if;
    insert into public.students (name, group_id, active) values (trim(p_name), p_group, coalesce(p_active, true)) returning * into s;
  else
    perform public._guard(t, (select group_id from public.students where id = p_id));
    if p_group is not null then perform public._guard(t, p_group); end if;
    update public.students set name = coalesce(nullif(trim(p_name), ''), name), group_id = coalesce(p_group, group_id), active = coalesce(p_active, active)
     where id = p_id returning * into s;
  end if;
  return s;
end $$;
