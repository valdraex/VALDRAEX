-- Execute only in an isolated test project. Both transactions roll back.
begin;
insert into auth.users(id) values('44fd6298-efcf-4035-b033-a58babfd2101');
with qa as (select (clock_timestamp() at time zone 'Asia/Kolkata')::date k, (extract(epoch from clock_timestamp())*1000)::bigint ms)
insert into public.valdraex_records(user_id,record_key,payload)
select '44fd6298-efcf-4035-b033-a58babfd2101','day~'||k,
jsonb_set(jsonb_set(vx_private.snapshot(k,'[{"name":"QA","days":"0123456","start":"06:30","end":"09:00","weight":1,"tasks":[{"id":"a","weight":1},{"id":"b","weight":1}]}]','{}','Scheduled'),'{groups,0,opens}',to_jsonb(ms-60000)),'{groups,0,ends}',to_jsonb(ms+60000)) from qa;
set local role authenticated;
select set_config('request.jwt.claim.sub','44fd6298-efcf-4035-b033-a58babfd2101',true);
do $$
declare d jsonb; begin
perform public.voyage_sync('{"task":"a","value":"Done","ms":1}');
perform public.voyage_sync('{"notes":{"states":{"b":"Done"},"note":"ok"}}');
select payload into strict d from public.valdraex_records where record_key like 'day~%';
if (d->>'serverScore')::numeric is distinct from 50 or (d#>>'{completedAt,a}')::bigint<100000000 or d->>'note'<>'ok' then raise exception 'Incorrect settlement';end if;
begin perform public.voyage_sync('{"task":"a","value":"Incomplete"}');raise exception 'Accepted sealed task';exception when others then if sqlerrm<>'Task is sealed' then raise; end if;end;
end $$;
select payload->>'serverScore' score,payload->'completedAt' stamps from public.valdraex_records;
rollback;
begin;
insert into auth.users(id) values('44fd6298-efcf-4035-b033-a58babfd2101'),('44fd6298-efcf-4035-b033-a58babfd2102');
-- Force a closed morning irrespective of wall time.
select set_config('request.jwt.claim.sub','44fd6298-efcf-4035-b033-a58babfd2101',true);
select public.voyage_sync('{}');
update public.valdraex_records set payload=jsonb_set(payload,'{groups,0,ends}','1') where user_id='44fd6298-efcf-4035-b033-a58babfd2101' and record_key like 'day~%';
set local role authenticated;
select set_config('request.jwt.claim.sub','44fd6298-efcf-4035-b033-a58babfd2101',true);
select public.voyage_sync('{}');
select public.valdraex_save('prefs','{"threshold":78}');
select public.valdraex_save('trade~qa','{"instrument":"test"}');
do $$ declare d jsonb; k text; begin
select payload,record_key into strict d,k from public.valdraex_records where record_key like 'day~%';
begin perform public.valdraex_save(k,'{"states":{"0-0":"Done"}}');raise exception 'Direct write accepted';exception when insufficient_privilege then null;end;
begin perform public.voyage_sync('{"task":"0-0","value":"Done","ms":1}');raise exception 'Late write allowed';exception when others then if sqlerrm<>'Outside the recording window' then raise;end if; end;
if (d->>'threshold')::int<>80 then raise exception 'Rules changed';end if;
end $$;
select set_config('request.jwt.claim.sub','44fd6298-efcf-4035-b033-a58babfd2102',true);
select count(*) as other_rows,has_table_privilege('anon','public.valdraex_records','select') anon_read,has_function_privilege('anon','public.voyage_sync(jsonb)','execute') anon_sync from public.valdraex_records;
rollback;
