-- Only a server transaction may create or change a discipline snapshot.
create schema if not exists vx_private;
revoke all on schema vx_private from public, anon;
grant usage on schema vx_private to authenticated;
create policy vx_frozen_insert on public.valdraex_records as restrictive for insert to authenticated
 with check (record_key not like 'day~%');
create policy vx_frozen_update on public.valdraex_records as restrictive for update to authenticated
 using (record_key not like 'day~%') with check (record_key not like 'day~%');

create function vx_private.snapshot(k date, routine jsonb, prefs jsonb, kind text)
returns jsonb language plpgsql stable set search_path='' as $$
declare g jsonb; gs jsonb:='[]'; zone text; a timestamptz; b timestamptz; nyend timestamptz;
begin
 for g in select value from jsonb_array_elements(routine) loop
   if strpos(g->>'days',extract(dow from k)::int::text)=0 then continue; end if;
   if (g->>'name'='Trading') then
     nyend:=(k+(g->>'end')::time) at time zone (case when g->>'zone'='IST' then 'Asia/Kolkata' else 'America/New_York' end);
   end if;
 end loop;
 for g in select value from jsonb_array_elements(routine) loop
   if strpos(g->>'days',extract(dow from k)::int::text)=0 then continue; end if;
   zone:=case when coalesce(g->>'zone',case when g->>'name'='Trading' then 'New York' end)='New York' then 'America/New_York' else 'Asia/Kolkata' end;
   a:=(k+(g->>'start')::time) at time zone zone;
   b:=(k+(g->>'end')::time+case when g->>'end'<=g->>'start' then interval '1 day' else interval '0 day' end) at time zone zone;
   if kind='Market holiday' and coalesce((g->>'market')::boolean,g->>'name' in ('Trading','Pre-market','Post-market')) then continue;end if;
   if kind='Scheduled' and g->>'name'='Night Reading' and nyend>a and nyend<a+interval '3 hours' then b:=nyend+(b-a);a:=nyend;end if;
   gs:=gs||jsonb_build_array(g||jsonb_build_object('opens',(extract(epoch from a)*1000)::bigint,'ends',(extract(epoch from b)*1000)::bigint));
 end loop;
 return jsonb_build_object('key',k,'kind',case when gs='[]' then 'Rest' else kind end,'groups',gs,'states','{}'::jsonb,
  'completedAt','{}'::jsonb,'note','','book','','pages','','threshold',greatest(1,least(100,coalesce((prefs->>'threshold')::numeric,80))),
  'rules',jsonb_build_object('weighted',coalesce(prefs->>'weighting','Equal')='Weighted','onTime',100,'missed',0,
  'late',greatest(0,least(100,coalesce((prefs->>'lateCredit')::numeric,75)))));
end $$;

create function vx_private.settle(d jsonb,ms bigint) returns jsonb language plpgsql immutable set search_path='' as $$
declare g jsonb; t jsonb; key text; w numeric; weights numeric; earned numeric:=0; total numeric:=0; closed boolean:=true;
begin
 if d->>'kind'<>'Rest' then
 for g in select value from jsonb_array_elements(d->'groups') loop
   if ms<(g->>'ends')::bigint+3600000 then closed:=false; end if;
   select sum((value->>'weight')::numeric) into weights from jsonb_array_elements(g->'tasks');
   for t in select value from jsonb_array_elements(g->'tasks') loop
    key:=t->>'id';
    if d->'states'->>key='N/A' then continue;end if;
    w:=case when d->'rules'->>'weighted'='true' then (g->>'weight')::numeric*(t->>'weight')::numeric/weights else 1 end;
    if d->'states'->>key='Done' then
      earned:=earned+w*case when (d->'completedAt'->>key)::bigint >= (g->>'ends')::bigint then (d->'rules'->>'late')::numeric else 100 end;
    elsif ms>=(g->>'ends')::bigint+3600000 and coalesce(d->'states'->>key,'Incomplete')='Incomplete' then
      d:=jsonb_set(d,array['states',key],'"Missed"');
    elsif ms<(g->>'ends')::bigint and coalesce(d->'states'->>key,'Incomplete')='Incomplete' then continue;
    end if;
    total:=total+w;
   end loop;
 end loop;
 end if;
 return d||jsonb_build_object('serverScore',round(earned/nullif(total,0),6),'finalized',closed);
end $$;

create function vx_private.voyage(cmd jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); k date; dt date; start_day date; ms bigint; target date; t text:=cmd->>'task'; v text:=cmd->>'value';
 g jsonb; d jsonb; orig jsonb; prefs jsonb; routine jsonb; kind text; changes jsonb:='{}'; patch jsonb;
begin
 if u is null then raise exception 'Sign in required'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,123));
 ms:=floor(extract(epoch from clock_timestamp())*1000);
 dt:=(to_timestamp(ms/1000.0) at time zone 'Asia/Kolkata')::date;
 target:=coalesce((cmd->>'date')::date,dt);
 select payload into prefs from public.valdraex_records where user_id=u and record_key='prefs';
 select payload->'groups' into routine from public.valdraex_records where user_id=u and record_key='template';
 routine:=coalesce(routine,$routine$[{"name":"Morning","zone":"IST","start":"06:30","end":"09:00","weight":20,"days":"0123456","tasks":[{"id":"0-0","name":"Wake up on time","weight":1,"priority":"Normal"},{"id":"0-1","name":"Make bed","weight":1,"priority":"Normal"},{"id":"0-2","name":"Hydrate and freshen up","weight":1,"priority":"Normal"},{"id":"0-3","name":"Review yesterday’s trades","weight":1,"priority":"Normal"},{"id":"0-4","name":"Analyze mistakes and rule violations","weight":1,"priority":"Normal"},{"id":"0-5","name":"Backtest previous setups","weight":1,"priority":"Normal"},{"id":"0-6","name":"Screenshot and annotate charts","weight":1,"priority":"Normal"},{"id":"0-7","name":"Work out for 30–45 minutes","weight":1,"priority":"Normal"},{"id":"0-8","name":"Shower and eat a healthy breakfast","weight":1,"priority":"Normal"},{"id":"0-9","name":"Review the economic calendar","weight":1,"priority":"Normal"},{"id":"0-10","name":"Mark 4H bias","weight":1,"priority":"Normal"},{"id":"0-11","name":"Identify 1H structure","weight":1,"priority":"Normal"},{"id":"0-12","name":"Mark 15M points of interest","weight":1,"priority":"Normal"},{"id":"0-13","name":"Avoid unnecessary phone use","weight":1,"priority":"Normal"}]},{"name":"Study & Work","zone":"IST","start":"09:00","end":"12:30","weight":10,"days":"0123456","tasks":[{"id":"1-0","name":"Complete college responsibilities","weight":1,"priority":"Normal"},{"id":"1-1","name":"Study academic subjects","weight":1,"priority":"Normal"},{"id":"1-2","name":"Refine trading concepts","weight":1,"priority":"Normal"},{"id":"1-3","name":"Complete priority tasks","weight":1,"priority":"Normal"},{"id":"1-4","name":"Maintain focused work sessions","weight":1,"priority":"Normal"}]},{"name":"Afternoon","zone":"IST","start":"12:30","end":"17:30","weight":10,"days":"0123456","tasks":[{"id":"6-0","name":"Lunch","weight":1,"priority":"Normal"},{"id":"6-1","name":"Rest and recovery","weight":1,"priority":"Normal"},{"id":"6-2","name":"Educational content","weight":1,"priority":"Normal"},{"id":"6-3","name":"Pending academic work","weight":1,"priority":"Normal"},{"id":"6-4","name":"Time-box recreation, including VALORANT","weight":1,"priority":"Normal"}]},{"name":"Evening Reset","zone":"IST","start":"17:30","end":"18:30","weight":10,"days":"0123456","tasks":[{"id":"2-0","name":"Yoga","weight":1,"priority":"Normal"},{"id":"2-1","name":"Meditation","weight":1,"priority":"Normal"},{"id":"2-2","name":"Prayer","weight":1,"priority":"Normal"},{"id":"2-3","name":"Bath and refresh","weight":1,"priority":"Normal"},{"id":"2-4","name":"Mental preparation","weight":1,"priority":"Normal"},{"id":"2-5","name":"Eliminate emotional distractions","weight":1,"priority":"Normal"}]},{"name":"Pre-market","zone":"New York","start":"08:30","end":"09:30","weight":15,"days":"12345","tasks":[{"id":"7-0","name":"Review the economic calendar and high-impact news","weight":1,"priority":"Normal"},{"id":"7-1","name":"Establish 4H directional bias","weight":1,"priority":"Normal"},{"id":"7-2","name":"Understand 1H market structure","weight":1,"priority":"Normal"},{"id":"7-3","name":"Identify 15M POIs","weight":1,"priority":"Normal"},{"id":"7-4","name":"Identify internal and external liquidity","weight":1,"priority":"Normal"},{"id":"7-5","name":"Establish draw on liquidity","weight":1,"priority":"Normal"},{"id":"7-6","name":"Prepare bullish and bearish scenarios","weight":1,"priority":"Normal"},{"id":"7-7","name":"Check SMT divergence","weight":1,"priority":"Normal"}]},{"name":"Trading","zone":"New York","start":"09:30","end":"11:30","weight":25,"days":"12345","tasks":[{"id":"3-0","name":"Wait for liquidity sweeps","weight":1,"priority":"Normal"},{"id":"3-1","name":"Confirm 1M entry criteria","weight":1,"priority":"Normal"},{"id":"3-2","name":"Confirm inversion or displacement when required","weight":1,"priority":"Normal"},{"id":"3-3","name":"Define stop, target and risk","weight":1,"priority":"Normal"},{"id":"3-4","name":"Avoid impulsive and revenge trades","weight":1,"priority":"Normal"},{"id":"3-5","name":"No valid liquidity setup means no trade","weight":1,"priority":"Normal"},{"id":"3-6","name":"Respect the daily risk limit","weight":1,"priority":"Normal"},{"id":"3-7","name":"Journal each execution","weight":1,"priority":"Normal"},{"id":"3-8","name":"Upload before and after screenshots","weight":1,"priority":"Normal"}]},{"name":"Night Reading","zone":"IST","start":"22:00","end":"23:00","weight":10,"days":"0123456","tasks":[{"id":"5-0","name":"Read Trading in the Zone","weight":1,"priority":"Normal"},{"id":"5-1","name":"Read Think and Grow Rich","weight":1,"priority":"Normal"},{"id":"5-2","name":"Review daily discipline","weight":1,"priority":"Normal"},{"id":"5-3","name":"Record lessons","weight":1,"priority":"Normal"},{"id":"5-4","name":"Prepare tomorrow’s priorities","weight":1,"priority":"Normal"},{"id":"5-5","name":"Wind down for sleep","weight":1,"priority":"Normal"}]}]$routine$::jsonb);
 select max(substring(record_key from 5)::date) into start_day from public.valdraex_records
 where user_id=u and record_key ~ '^day~[0-9]{4}-[0-9]{2}-[0-9]{2}$' and record_key<='day~'||dt;
 k:=coalesce(start_day+1,dt);
 while k<=dt loop
   select payload->>'kind' into kind from public.valdraex_records where user_id=u and record_key='schedule~'||k;
   d:=vx_private.snapshot(k,routine,prefs,coalesce(kind,'Scheduled'));
   insert into public.valdraex_records(user_id,record_key,payload) values(u,'day~'||k,d);
   k:=k+1;
 end loop;
 if target>dt or not exists(select from public.valdraex_records where user_id=u and record_key='day~'||target) then raise exception 'Unknown date';end if;
 for k,orig in select substring(record_key from 5)::date,payload from public.valdraex_records
 where user_id=u and record_key like 'day~%' and (record_key='day~'||target or (payload ? 'rules' and payload->>'finalized' is distinct from 'true')) for update loop
   d:=orig;
   if k=target then
     if t is not null then
       select gr.value into g from jsonb_array_elements(d->'groups') gr,jsonb_array_elements(gr.value->'tasks') task where task.value->>'id'=t;
       if g is null or d->>'kind'='Rest' or not(d ? 'rules') or ms<(g->>'opens')::bigint or ms>=(g->>'ends')::bigint+3600000 then raise exception 'Outside the recording window';end if;
       if v is null or v not in ('Done','Incomplete','Skipped','Missed') or d->'states'->>t in ('Done','N/A') then raise exception 'Task is sealed';end if;
       d:=jsonb_set(d,array['states',t],to_jsonb(v));
       if v='Done' then d:=jsonb_set(d,array['completedAt',t],to_jsonb(ms));end if;
     end if;
     select jsonb_object_agg(key,value) into patch from jsonb_each(coalesce(cmd->'notes','{}')) where key in ('note','book','pages','review','noTrade','noTradeReason');
     d:=d||coalesce(patch,'{}');
   end if;
   if d ? 'rules' then d:=vx_private.settle(d,ms);end if;
   if d<>orig then update public.valdraex_records set payload=d where user_id=u and record_key='day~'||k;end if;
   if k=target or d<>orig then changes:=changes||jsonb_build_object('day~'||k,d); end if;
 end loop;
 return jsonb_build_object('ms',ms,'records',changes);
end $$;
revoke all on all functions in schema vx_private from public,anon;
grant execute on function vx_private.voyage(jsonb) to authenticated;
create function public.voyage_sync(cmd jsonb default '{}') returns jsonb language sql security invoker set search_path='' as $$select vx_private.voyage(cmd)$$;
revoke all on function public.voyage_sync(jsonb) from public,anon;
grant execute on function public.voyage_sync(jsonb) to authenticated;

create function vx_private.guard_settings() returns trigger language plpgsql set search_path='' as $$
declare g jsonb; t jsonb; ids text[]:='{}';
begin
 if tg_op='UPDATE' and new.record_key<>old.record_key then raise exception 'Immutable key';end if;
 if new.record_key='template' then
   if jsonb_typeof(new.payload->'groups') is distinct from 'array' or jsonb_array_length(new.payload->'groups')>64 then raise exception 'Invalid routine';end if;
   for g in select value from jsonb_array_elements(new.payload->'groups') loop
     if (g->>'start')::time is null or (g->>'end')::time is null or coalesce((g->>'weight')::numeric,0)<=0 or jsonb_typeof(g->'tasks') is distinct from 'array' then raise exception 'Invalid protocol';end if;
     for t in select value from jsonb_array_elements(g->'tasks') loop
       if coalesce(t->>'id','')='' or t->>'id'=any(ids) or coalesce((t->>'weight')::numeric,0)<=0 then raise exception 'Invalid task';end if;
       ids:=array_append(ids,t->>'id');
     end loop;
   end loop;
 elsif new.record_key like 'schedule~%' then
   if substring(new.record_key from 10)::date<=(clock_timestamp() at time zone 'Asia/Kolkata')::date or (new.payload->>'kind') not in ('Scheduled','Rest','Market holiday') then raise exception 'Choose a future date';end if;
 elsif new.record_key='prefs' then
   perform (new.payload->>'threshold')::numeric,(new.payload->>'lateCredit')::numeric;
 else return new;
 end if;
 if auth.uid() is not null then perform public.voyage_sync('{}');end if;
 return new;
end $$;
create trigger vx_guard before insert or update on public.valdraex_records for each row execute function vx_private.guard_settings();
