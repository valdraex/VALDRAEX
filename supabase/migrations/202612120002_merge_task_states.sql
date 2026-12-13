-- Merge task states at the field level. Parenthesize JSON extraction before concatenation.
create or replace function public.valdraex_save(k text, patch jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.valdraex_records as r (user_id, record_key, payload)
  values (
    auth.uid(),
    k,
    case when jsonb_typeof(patch->'states') = 'object'
      then jsonb_set(patch, '{states}', jsonb_strip_nulls(patch->'states'))
      else patch
    end
  )
  on conflict (user_id, record_key) do update set payload =
    (r.payload || excluded.payload) ||
    case when jsonb_typeof(patch->'states') = 'object'
      then jsonb_build_object('states',
        jsonb_strip_nulls(coalesce(r.payload->'states', '{}'::jsonb) || (patch->'states')))
      else '{}'::jsonb
    end;
$$;
revoke all on function public.valdraex_save(text,jsonb) from public, anon;
grant execute on function public.valdraex_save(text,jsonb) to authenticated;
