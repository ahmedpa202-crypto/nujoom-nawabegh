-- رموز المعلمين: المعلّم يختار اسمه ثم يكتب رمزه.
-- الدخول بالاسم فقط يبقى لمن لم يُعطَ رمزاً بعد، ويُغلق تلقائياً بمجرد أن يضع له المدير رمزاً.

create or replace function public._teacher(p_pin text)
returns public.teachers language plpgsql stable security definer
set search_path = public, extensions as $$
declare t public.teachers;
begin
  if p_pin like 'quick:%' then
    select * into t from public.teachers
     where quick and not is_admin and pin_hash is null and id::text = substr(p_pin, 7) limit 1;
    return t;
  end if;
  select * into t from public.teachers
   where p_pin is not null and char_length(p_pin) >= 4 and pin_hash is not null and pin_hash = crypt(p_pin, pin_hash) limit 1;
  return t;
end $$;
revoke execute on function public._teacher(text) from public, anon, authenticated;

drop function if exists public.list_quick_teachers();
create function public.list_quick_teachers()
returns table (id uuid, name text, group_id text, has_pin boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.name, t.group_id, t.pin_hash is not null
    from public.teachers t where t.quick and not t.is_admin order by t.name
$$;
grant execute on function public.list_quick_teachers() to anon, authenticated;

create or replace function public.check_pin(p_pin text)
returns json language plpgsql stable security definer set search_path = public, extensions as $$
declare t public.teachers;
begin
  t := public._teacher(p_pin);
  if t.id is null then return null; end if;
  return json_build_object('id', t.id, 'name', t.name, 'is_admin', t.is_admin, 'group_id', t.group_id);
end $$;
