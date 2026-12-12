create or replace function vx_private.snapshot(k date, routine jsonb, prefs jsonb, kind text)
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
  'rules',jsonb_build_object('daily',coalesce(prefs->>'scoring','Daily completion')='Daily completion','weighted',coalesce(prefs->>'weighting','Equal')='Weighted','onTime',100,'missed',0,
  'late',case when prefs->>'scoring'='Timed credit' then greatest(0,least(100,coalesce((prefs->>'lateCredit')::numeric,75))) else 100 end));
end $$;

create or replace function vx_private.settle(d jsonb,ms bigint) returns jsonb language plpgsql immutable set search_path='' as $$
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
    elsif d->'rules'->>'daily' is distinct from 'true' and ms<(g->>'ends')::bigint and coalesce(d->'states'->>key,'Incomplete')='Incomplete' then continue;
    end if;
    total:=total+w;
   end loop;
 end loop;
 end if;
 return d||jsonb_build_object('serverScore',round(earned/nullif(total,0),6),'finalized',closed);
end $$;


