create table public.valdraex_records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  record_key text not null check (length(record_key) between 1 and 160),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  primary key (user_id, record_key)
);
alter table public.valdraex_records enable row level security;
revoke all on public.valdraex_records from public, anon, authenticated;
grant select, insert, update on public.valdraex_records to authenticated;
create policy vx_read on public.valdraex_records for select to authenticated using (user_id = (select auth.uid()));
create policy vx_insert on public.valdraex_records for insert to authenticated with check (user_id = (select auth.uid()));
create policy vx_update on public.valdraex_records for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create function public.valdraex_save(k text, patch jsonb) returns void
language sql security invoker set search_path = '' as $$
  insert into public.valdraex_records as r (user_id, record_key, payload)
  values (auth.uid(), k, patch)
  on conflict (user_id, record_key) do update set payload =
    (r.payload || excluded.payload) ||
    case when excluded.payload ? 'states' then jsonb_build_object('states',
      jsonb_strip_nulls(coalesce(r.payload->'states','{}'::jsonb) || excluded.payload->'states'))
    else '{}'::jsonb end;
$$;
revoke all on function public.valdraex_save(text,jsonb) from public, anon;
grant execute on function public.valdraex_save(text,jsonb) to authenticated;
alter publication supabase_realtime add table public.valdraex_records;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('valdraex-charts','valdraex-charts',false,5242880,array['image/png','image/webp','image/jpeg']);
create policy vx_charts_read on storage.objects for select to authenticated using
(bucket_id='valdraex-charts' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy vx_charts_upload on storage.objects for insert to authenticated with check
(bucket_id='valdraex-charts' and (storage.foldername(name))[1]=(select auth.uid())::text);
