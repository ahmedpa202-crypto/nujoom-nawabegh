-- 007: التسجيل لأيام سابقة: من بداية المسابقة (2026-12-06) حتى الغد، بدل أمس فقط
-- لا يغيّر أي تسجيل سابق.
create or replace function public.submit_score(p_pin text, p_batch uuid, p_day date, p_student uuid, p_items jsonb)
returns setof public.scores language plpgsql security definer set search_path = public, extensions as $$
declare t public.teachers; it jsonb; g text; c text;
begin
  t := public._require(p_pin);
  if p_day < date '2026-12-06' or p_day > current_date + 1 then raise exception 'bad_day'; end if;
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

-- السمت الحسن للعليا بثلاثة مستويات + بند الواجبات الاختياري لكل المراحل (النقاط يحسبها الخادم من هذا الإعداد)
update public.app_config set data = jsonb_set(data, '{criteria}',
  (select jsonb_agg(case when c->>'id' = 'samt' then c || '{"label":"السمت الحسن — ثوب وطاقية وشماغ","options":[{"id":"yes","label":"ثوب وطاقية وشماغ","points":10,"tone":"top"},{"id":"half","label":"ثوب وطاقية","points":5,"tone":"mid"},{"id":"no","label":"لا شيء","points":0,"tone":"zero"}]}'::jsonb else c end order by ord)
     from jsonb_array_elements(data->'criteria') with ordinality as x(c, ord))
  || case when exists (select 1 from jsonb_array_elements(data->'criteria') c where c->>'id' = 'homework') then '[]'::jsonb
     else '[{"id":"homework","label":"الواجبات","short":"الواجب","icon":"book","optional":true,"options":[{"id":"done","label":"أدّى الواجب","points":10,"tone":"top"},{"id":"none","label":"لم يؤدّه","points":0,"tone":"zero"}]}]'::jsonb end)
where id = 1;
