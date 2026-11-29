-- حسابات المعلمين السريعة: يختار المعلّم اسمه من قائمة دون رمز (الموقع يُشارك مع المعلمين فقط)
-- حساب المدير يبقى برمزه، وإدارة القواعد والمعلمين له وحده.
alter table public.teachers add column if not exists quick boolean not null default false;
alter table public.teachers alter column pin_hash drop not null;

create or replace function public._teacher(p_pin text)
returns public.teachers language plpgsql stable security definer
set search_path = public, extensions as $$
declare t public.teachers;
begin
  if p_pin like 'quick:%' then
    select * into t from public.teachers where quick and not is_admin and id::text = substr(p_pin, 7) limit 1;
    return t;
  end if;
  select * into t from public.teachers
   where p_pin is not null and char_length(p_pin) >= 4 and pin_hash is not null and pin_hash = crypt(p_pin, pin_hash) limit 1;
  return t;
end $$;
revoke execute on function public._teacher(text) from public, anon, authenticated;

create or replace function public.list_quick_teachers()
returns table (id uuid, name text) language sql stable security definer set search_path = public as $$
  select t.id, t.name from public.teachers t where t.quick and not t.is_admin order by t.name
$$;
grant execute on function public.list_quick_teachers() to anon, authenticated;

insert into public.teachers (name, quick)
select n, true from unnest(array['أ. أحمد عبدالرحمن','أ. حذيفة شيفو','أ. مؤيد قائد','أ. علي العولقي','أ. رازي باطرفي','أ. أحمد عيسى']) as n
where not exists (select 1 from public.teachers t where t.name = n);
