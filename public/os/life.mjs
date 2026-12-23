import {reportFactory,pixelNumber} from './reports.mjs';
import {shiftDate,mondayOf,dateRange,themeColors,setupFields,parseSetup,parseSlot,occursOn,slotState,executionScore,finalizedAverage,scoreTone} from './planner.mjs';

export function createLife(api){
const {root,modal,prefs,setPref,db,list,put,today,clockNow,istTime,nyTime,evaluateGroup,applicable,days,activities,tmpl,dialog,field,sel,area,esc,id,symbols:I,button:legacy,go,render,notice,pct,journal,stats,cash,exportData,desk,status,phase,owner}=api;
  const pages={Home:'Today',Week:'Week',Trading:'Trading',Year:'Year',Notes:'Notes',Reports:'Reports',Me:'Me'};
  const glyphs=['Sun','CalendarRange','ChartCandlestick','Calendar','BookOpen','Analytics','Profile'];
  const labels=['Overview','Execution score','Top priorities','Timeline','Daily routines','Habits','Trading prep','Execution review','College & learning','Water','Sleep','Movement','Reading & mood','Quick notes'];
  const categories=['Trading consistency & profitability','Personal finance','B.Tech ECE','Japanese','Japan relocation','Physical fitness','Mental discipline','Reading & skills'];
  const base={theme:'Aurora',version:1,goals:'',rules:'',obstacles:'',schedule:'',college:'',habits:'Meditation\nBacktesting\nJapanese\nReading',sleep:'8',fitness:'30'};
  const views=['Alpenglow','Twilight','Waikato','Starlight','Chamonix','None'];
  const config=()=>prefs().setup||base;
  const design=()=>prefs().design||{};
  const saveStyle=patch=>setPref({design:{...design(),...patch}});
  const read=(type,key)=>db()[type+'~'+key]||{};
  const update=(type,key,patch)=>put(type+'~'+key,{...read(type,key),...patch});
  const lit=(label,action,key='',cls='',tip='')=>`<button type="button" class="${cls}" data-life="${action}" data-key="${esc(key)}" ${tip?`aria-label="${esc(tip)}" title="${esc(tip)}"`:''}>${label}</button>`;
  const tool=(icon,label,action,key)=>lit(I[icon],action,key,'lx-tool',label);
  const shortcut=(icon,label,action,key='')=>`<button class="lx-tool" aria-label="${label}" title="${label}" data-act="${action}" data-arg="${esc(key)}">${I[icon]}</button>`;
  const row=(a,b='')=>`<div class="lx-row"><span>${a}</span><span>${b}</span></div>`;
  const hint=s=>`<small>${esc(s)}</small>`;
  const bar=(n)=>`<div class="lx-bar"><i style="width:${Math.max(0,Math.min(100,n||0))}%"></i></div>`;
  const tile=(name,icon,content,action='',cls='')=>`<section class="lx-tile ${cls}"><div class="lx-head"><h2>${I[icon]}${esc(name)}</h2>${action}</div>${content}</section>`;
  const fmt=(k,opt={weekday:'long',month:'long',day:'numeric'})=>new Date(k+'T12:00Z').toLocaleDateString('en-US',{timeZone:'UTC',...opt});
  const time=()=>istTime(new Date(clockNow()));
  const dateCode=(y,m)=>y+'-'+String(m+1).padStart(2,'0')+'-01';
  const limit=(name,label,val,min,max,step=1)=>field(name,label,val,'number',`min="${min}" max="${max}" step="${step}" required`);
  const grid=s=>`<div class="lx-grid">${s}</div>`;
  const dock=(s)=>`<div class="lx-tools">${s}</div>`;
  const reports=reportFactory({lit,esc,fmt,pct,stats,I,summary,journal,legacy,accountList:()=>list('account')});
  const memo=k=>read('life',k);
  const habitNames=()=>[...new Set(config().habits.split('\n').map(x=>x.trim()).filter(Boolean))];
  let week='',year=2027,month=-1,focus=false,previous='',before=null,workspace='',search='',filterTag='',lastMinute='';
  let cache,records,blocks,current;
  function summary(k){
    if(cache.has(k))return cache.get(k);
    const d=records[k],m=memo(k),live=k===current,rest=d?.kind==='Rest'||read('schedule',k).kind==='Rest';
    const groups=(d?.groups||[]).filter(g=>applicable(d,g)).map(g=>({...evaluateGroup(d,g),name:g.name}));
    const routines=groups.flatMap(g=>g.tasks.map(t=>({...t,weight:d.rules?.weighted?t.weight:1})));
    const slots=blocks.filter(b=>occursOn(b,k)).map(b=>({...b,...slotState(b,k,clockNow(),read('mark',k+'~'+b.id).state)})).sort((a,b)=>a.start-b.start);
    const habits=(rest?[]:m.habits||[]).map((name,i)=>({name,state:m['h'+i]?'Done':'pending',key:'h'+i}));
    const priorities=(m.priorities||[]).map((name,i)=>({name,state:m['p'+i]?'Done':'pending',key:'p'+i})).filter(t=>t.name);
    const items=rest?[]:[...routines,...slots,...habits,...priorities];
    const result={groups,slots,habits,priorities,items,rest,...executionScore(items),final:k<current&&groups.every(g=>g.closed)&&slots.every(s=>s.lock<=clockNow())};
    if(k>current)result.value=null;
    cache.set(k,result);
    return result;
  }
  function tick(t,act='toggle',key=t.key){
    const checked=t.state==='Done',name=esc(t.name||t.title);
    return lit(`<i>${checked?I.Check:''}</i><span>${name}</span>`,act,key,'lx-check '+(checked?'lx-done':''),`${checked?'Undo':'Complete'} ${t.name||t.title}`);
  }
  function revealScore(k){
    const s=summary(k);
    dialog(fmt(k),`<h3>${pct(s.value)} · ${s.rest?'Rest day':k>current?'Upcoming':s.final?'Final':'Provisional'}</h3><p>${s.earned} of ${s.total} eligible points from routines, priorities, habits and time blocks. Prep reminders and wellness logs are separate. Completed tasks earn their weight. Excused tasks and rest days are excluded. Today stays provisional through the final grace window.</p>`+s.groups.map(g=>row(esc(g.name),hint(`${g.done}/${g.count} · ${g.status}`))).join('')+
    [...s.slots,...s.habits,...s.priorities].map(t=>row(esc(t.name||t.title),hint(t.state==='pending'&&s.final?'Missed':t.state))).join('')+
    dock((k===current?lit('Open routines','routines'):k>current?lit('Schedule rest','rest',k):'')+lit('Plan a block','block',k)));
  }
  function scoreCard(s){
    return tile('Execution score','Target',`<button data-life="score" data-key="${current}" class="lx-score"><span class="lx-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45"/><circle cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100-(s.value||0)}"/></svg><b>${pct(s.value)}</b></span><span><strong>${document.body.classList.contains('lx-glass')?pixelNumber(s.done):s.done}<em> / ${s.count}</em></strong>${hint('Tasks complete')}<span class="lx-chip">${s.rest?'Rest day':'In progress'}</span></span></button>${document.body.classList.contains('lx-glass')?'<div aria-hidden="true" class="rp-liquid" style="--fill:'+Math.round(s.value||0)+'%"><i></i><i></i><i></i></div>':''}`,tool('ChevronRight','Score breakdown','score',current),'lx-execution');
  }
  function timeRemaining(end){
    const seconds=Math.max(0,Math.ceil((end-clockNow())/1000));
    const two=n=>String(n).padStart(2,'0');
    return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(two).join(':');
  }
  function tickClock(){
    for(const clock of root.querySelectorAll('[data-life-until]')){
      const deadline=Number(clock.dataset.lifeUntil);
      if(deadline<=clockNow()&&!modal.open&&!root.querySelector('input:focus,textarea:focus,select:focus')){
        render();return;
      }
      clock.textContent=timeRemaining(deadline);
    }
  }
  function liveBlock(s){
    const open=s.groups.filter(g=>!g.closed&&g.tasks.some(t=>t.state==='pending'))
      .map(g=>({title:g.name,action:'routine',key:g.name,...g}));
    const slots=s.slots.filter(b=>['Upcoming','Active','Grace'].includes(b.state))
      .map(b=>({...b,action:'slot',key:b.id}));
    const instant=clockNow();
    const ranked=[...open,...slots].map(b=>{
      const later=instant<b.start,grace=instant>=b.end;
      const until=later?b.start:grace?b.lock:b.end;
      return {...b,later,grace,until};
    }).filter(b=>b.until>instant).sort((a,b)=>Number(a.later)-Number(b.later)||a.until-b.until);
    const top=ranked[0];
    if(!top||s.rest)return '';
    const stage=top.later?'Starts in':top.grace?'Grace ends in':'Ends in';
    return lit(`<span>${esc(top.title)} <small>${stage.toLowerCase()}</small></span><time data-life-until="${top.until}">${timeRemaining(top.until)}</time>${I.ChevronRight}`,
      top.action,top.key,'lx-live'+(top.grace?' lx-grace':''),`${top.title} · ${stage.replace(' in',' at')} ${istTime(new Date(top.until))} IST`);
  }
  function routineQueue(group){
    if(!group)return hint('Rest day');
    const tasks=group.tasks.filter(t=>t.state!=='N/A');
    const remaining=tasks.filter(t=>t.state==='pending');
    const label=group.active&&remaining.length?'Recording open':group.status;
    const details=remaining.length?remaining.slice(0,4).map(t=>group.active
      ?legacy(`<i></i>${esc(t.name)}`,'check',t.id,'lx-check')
      :row(esc(t.name),hint(istTime(new Date(group.start))))).join(''):row(esc(label),I[group.done===group.count?'CircleCheck':'LockKeyhole']);
    return row(`<b>${esc(group.name)}</b>`,hint(`${group.done}/${group.count}`))+
      bar(group.count?group.done/group.count*100:0)+details+legacy('All routines','nav','Protocols','lx-link');
  }
  function todayView(){
    const k=current,s=summary(k),m=memo(k),d=design(),y=+k.slice(0,4);
    const now=time(),elapsed=1+(Date.parse(k)-Date.parse(y+'-01-01'))/86400000;
    const length=(Date.parse((y+1)+'-01-01')-Date.parse(y+'-01-01'))/86400000;
    const greeting=phase()==='night'?'evening':phase();
    const hero=`<section class="lx-tile lx-hero" data-view="${views.indexOf(d.image||'Alpenglow')}"><div class="lx-scenery" ${d.image?'data-explicit':''}></div><div class="lx-heroText"><span>${I.Calendar}${fmt(k)} · ${y}</span><h2>Good ${greeting},<br><em>${esc(prefs().name||d.name||'Deepak')}.</em></h2>${liveBlock(s)}<div>${row(`${y} progress`,`${pct(100*elapsed/length)} · Day ${elapsed}`)}${bar(elapsed/length*100)}</div></div></section>`;
    const add=(i)=>tool('Plus','Add '+labels[i].toLowerCase(),'edit',i);
    const open=(i)=>tool('Pen','Edit '+labels[i].toLowerCase(),'edit',i);
    const events=[...s.groups.map(g=>({time:istTime(new Date(g.start)),title:g.name,status:g.status,action:'routine',key:g.name,active:g.active})),
      ...s.slots.map(b=>({time:b.time,title:b.title,status:b.state,action:'slot',key:b.id,active:['Active','Grace'].includes(b.state)})),
      ...activities(k).map(a=>({...a,status:'Activity',action:'activity',key:a.id}))].sort((a,b)=>a.time.localeCompare(b.time));
    const next=events.find(e=>e.time>now);
    const remaining=s.groups.filter(g=>!g.closed&&g.tasks.some(t=>t.state==='pending'));
    const active=remaining.find(g=>g.active)||remaining[0]||s.groups.find(g=>g.active)||s.groups.at(-1);
    const market=istTime(nyTime(k,'09:30')),close=istTime(nyTime(k,'11:30'));
    const trades=journal().filter(t=>t.date===k),reviewed=trades.filter(t=>t.rules);
    const steps=['4H bias','1H structure','15M POI','Liquidity & SMT'];
    const water=+m.water||0,target=+m.waterTarget||8;
    const counts=(v,suffix)=>`<strong class="lx-total">${esc(v??'—')} <em>${esc(suffix)}</em></strong>`;
    const titles=['Sun','Target','Flag','Clock3','Protocols','Flame','ChartCandlestick','Analytics','GraduationCap','Wind','Moon','Fitness','BookOpen','Pen'];
    const widget=(i,content,act)=>tile(labels[i],titles[i],content,act,'lx-w'+i);
    const content=[hero,scoreCard(s),
      widget(2,[0,1,2].map(i=>m.priorities?.[i]?tick({name:m.priorities[i],state:m['p'+i]?'Done':'',key:'p'+i}):lit(`<i>0${i+1}</i> Add priority`,'edit',2,'lx-check lx-add')).join(''),open(2)),
      widget(3,events.filter(e=>!focus||e.active||e===next||e.status==='Activity'&&e.time>=now).map(e=>lit(`<time>${e.time}</time><i></i><span>${esc(e.title)}</span>${hint(e.active?'Now':e.status==='Missed'?'Missed':e.status==='Done'?'Done':e===next?'Next':'')}`,e.action,e.key,'lx-event '+(e.active?'lx-now':e.status==='Missed'?'lx-missed':''))).join('')||hint(focus?'No active or upcoming blocks.':'No blocks scheduled'),tool('Plus','Add time block','block',k)),
      widget(4,routineQueue(active),shortcut('ChevronRight','All routines','nav','Protocols')),
      widget(5,s.habits.map(t=>tick(t)).join('')||hint('No habits scheduled'),open(5)),
      widget(6,`<div class="lx-ny"><span>New York</span>${hint(market+' – '+close+' IST')}</div>`+steps.map((name,i)=>tick({name,state:m['ny'+i]?'Done':'',key:'ny'+i})).join(''),tool('ChevronRight','Open plans','desk','Premarket')),
      widget(7,counts(trades.length,'entries')+row('Rules followed',`${reviewed.filter(t=>t.rules==='Followed').length} / ${reviewed.length} reviewed`)+lit('Open review '+I.Arrow,'desk','Execution review','lx-link'),shortcut('Plus','Log trade','trade')),
      widget(8,`<p>${esc(m.college||config().college||'Add an assignment or a study topic.')}</p>`+row('Focus time',hint((m.study||0)+' min')),open(8)),
      widget(9,counts(water,'/ '+target+' glasses')+bar(water/target*100)+dock(lit('−','water',-1,'','Remove glass')+lit(I.Plus+' Add glass','water',1)),open(9)),
      widget(10,counts(m.sleep,'/ '+config().sleep+' hours')+bar(+m.sleep/+config().sleep*100),open(10)),
      widget(11,counts(m.move,'/ '+config().fitness+' min')+bar(+m.move/+config().fitness*100)+legacy('Workout log','nav','Fitness','lx-link'),open(11)),
      widget(12,row('Reading',hint((m.pages||0)+' pages'))+row('Mood',hint(m.mood||'—'))+row('Energy',hint(m.energy?m.energy+'/10':'—'))+legacy('Daily reflection','reflect',k,'lx-link'),open(12)),
      widget(13,`<textarea aria-label="Brain dump" id="lx-dump" placeholder="Capture a thought…" maxlength="5000">${esc(m.dump)}</textarea>`+lit('Save to Notes '+I.Arrow,'capture','','lx-link'),add(13))];
    const order=d.order||defaultOrder();
    return grid((focus?[2,3,4,5]:order.filter(i=>!d.hidden?.includes(i))).map(i=>content[i].replace('class="lx-tile ',`class="lx-tile ${d.wide?.includes(i)?'lx-wide ':''}`)).join(''));
  }
  function editDaily(i){
    const k=current,m=memo(k);
    if(i===13)return editor();
    const fields={
      2:[0,1,2].map(j=>field('t'+j,'Priority '+(j+1),m.priorities?.[j],'text','maxlength="100"')).join(''),
      5:area('habits','Daily habits · one per line',habitNames().join('\n')),
      8:area('college','College & learning',m.college||config().college)+limit('study','Focused minutes',m.study||0,0,1440),
      9:limit('waterTarget','Daily target in glasses',m.waterTarget||8,1,50),
      10:limit('sleep','Hours slept',m.sleep,0,24,.25),
      11:limit('move','Movement in minutes',m.move,0,1440),
      12:limit('pages','Pages read',m.pages||0,0,9999)+field('mood','Mood',m.mood)+limit('energy','Energy out of 10',m.energy,1,10)
    };
    dialog(labels[i],fields[i],v=>{
      if(i===2){
        const priorities=Object.values(v).map(s=>s.trim());
        return update('life',k,{priorities,...Object.fromEntries(priorities.map((n,j)=>['p'+j,!!n&&m.priorities?.[j]===n&&!!m['p'+j]]))});
      }
      if(i===5)return useConfig(parseSetup(JSON.stringify({...config(),...v})));
      update('life',k,v);
    });
  }
  function weekView(){
    const dates=dateRange(week,7),data=dates.map(summary),last=dates.at(-1);
    const entries=journal().filter(t=>t.date>=week&&t.date<=last),s=stats(entries);
    const planned=data.flatMap(r=>r.rest?[]:r.slots).filter(b=>b.state!=='Excused');
    const review=read('weekly',week);
    return row(`<b>${fmt(week,{day:'numeric',month:'short'})} – ${fmt(last,{day:'numeric',month:'short',year:'numeric'})}</b>`,dock(lit('‹','week',-1,'','Previous week')+lit('This week','week',0)+lit('›','week',1,'','Next week')))+
    `<form id="lx-quick"><input aria-label="Quick schedule" name="entry" placeholder="Backtest NAS100 Tuesday 8am" maxlength="160" required><button class="lx-primary">Plan block</button></form>`+
    `<div class="lx-week">${dates.map((k,i)=>{
      const r=data[i],future=k>current;
      const schedule=r.rest?[]:future?tmpl().filter(g=>g.days.includes(new Date(k+'T12:00Z').getUTCDay())&&applicable({kind:read('schedule',k).kind},g))
        .map(g=>({name:g.name,start:g.zone==='New York'?+nyTime(k,g.start):Date.parse(k+'T'+g.start+':00+05:30')})):r.groups;
      return `<section class="lx-day ${k===current?'lx-current':''}" data-drop="${k}">${row(lit(`${fmt(k,{weekday:'short'})} <b>${+k.slice(-2)}</b>`,'score',k,'lx-link'),tool('Plus','Add block for '+k,'block',k))}
        ${hint(r.rest?'Rest day':r.value==null?'Unscored':pct(r.value)+' complete')}
        ${r.slots.map(b=>`<div draggable="${b.repeat==='Once'&&k>=current}" data-move="${esc(b.id)}">${lit(`${hint(b.time+' · '+b.duration+'m')}<b>${esc(b.title)}</b>${hint(b.priority+' · '+b.state)}`,'slot',k+'|'+b.id,'lx-slot '+(b.state==='Done'?'lx-finished':b.state==='Missed'?'lx-missed':''))}</div>`).join('')}
        ${activities(k).map(a=>lit(esc(a.time+' '+a.title),'activity',a.id,'lx-slot')).join('')}
        ${schedule.map(g=>lit('<time>'+istTime(new Date(g.start))+'</time><span>'+esc(g.name)+'</span>',k===current?'routine':'score',k===current?g.name:k,'lx-scheduled')).join('')}
        ${k>current?lit(r.rest?'Change rest':'Set exception','rest',k,'lx-link'):''}</section>`;
    }).join('')}</div>`+grid(tile('Weekly review','Journal',row('Planned blocks',`${planned.filter(b=>b.state==='Done').length} / ${planned.length} done`)+row('Finalized average',pct(finalizedAverage(data)))+`<p>${esc(review.review)}</p>`,tool('Pen','Edit weekly review','weekly'))+
      tile('Trading summary','ChartCandlestick',row('Executions',entries.length)+row('Rules followed',`${entries.filter(t=>t.rules==='Followed').length} / ${entries.filter(t=>t.rules).length} assessed`)+row('Recorded net',s.count?cash(s.sum):'—'))+
      tile('Upcoming deadlines','Flag',dates.flatMap(k=>summary(k).slots.filter(b=>!['Done','Excused','Missed'].includes(b.state)).map(b=>row(esc(b.title),hint(k.slice(5)+' · '+istTime(new Date(b.end)))))).join('')||hint('No remaining deadlines this week.')));
  }
  function editBlock(k,initial={}){
    const b={date:k,time:'09:00',duration:60,grace:60,weight:1,priority:'Normal',repeat:'Once',...initial};
    const existing=!!b.id;
    dialog(existing?'Edit block':'Confirm time block',field('title','Task',b.title,'text','required maxlength="160"')+
      `<div class="fields">${field('date','First date',b.date,'date','required min="'+current+'"')+field('time','Start · IST',b.time,'time','required')+
      limit('duration','Minutes',b.duration,1,1440)+limit('grace','Grace in minutes',b.grace,0,240)+sel('priority','Priority',['High','Normal','Low'],b.priority)+limit('weight','Score weight',b.weight,1,100)+sel('repeat','Repeat',['Once','Daily','Weekdays','Weekly'],b.repeat)+field('until','Last date (optional)',b.until,'date')}</div>`,v=>{
        if(v.repeat==='Weekdays'&&[0,6].includes(new Date(v.date+'T12:00Z').getUTCDay()))throw Error('Choose a weekday as the first date.');
        if(!v.title.trim()||v.date<current||v.until&&v.until<v.date)throw Error('Check title and dates.');
        const uid=b.id||id();
        if(existing&&b.date<current)throw Error('Earlier series are sealed. Start a new series.');
        update('block',uid,{...v,id:uid});week=mondayOf(v.date);
      });
  }
  function slotDialog(key){
    const [k,uid]=key.includes('|')?key.split('|'):[current,key],b=summary(k).slots.find(t=>t.id===uid);
    if(!b)return;
    const tag=k+'~'+uid;
    const locked=clockNow()>=b.lock||k<current||summary(k).rest;
    dialog(b.title,`<p>${esc(k+' · '+b.time+' – '+istTime(new Date(b.end))+' IST · '+b.state)}</p><p>${esc(b.repeat+' · '+b.weight+' points · '+b.grace+' min grace')}</p>`+dock(
      (!locked&&k===current&&clockNow()>=b.start&&b.state!=='Excused'?lit(b.state==='Done'?'Undo':'Complete','mark',tag+'|'+(b.state==='Done'?'':'Done'),'lx-primary'):'')+
      (!locked?lit(b.state==='Excused'?'Reinstate':'Excuse date','mark',tag+'|'+(b.state==='Excused'?'':'Excused')):'')+
      (!locked&&b.date>=current?lit('Edit','reblock',uid):'')+
      (b.repeat!=='Once'&&k>=current?lit('Stop after this date','stop',key.includes('|')?key:k+'|'+uid):'')));
  }
  function yearView(){
    const monthly=Array.from({length:12},(_,i)=>{
      const start=dateCode(year,i),dates=dateRange(start,new Date(Date.UTC(year,i+1,0)).getUTCDate());
      const cells=dates.map((k,j)=>{
        const r=summary(k),title=fmt(k)+' · '+(r.rest?'Rest':k>current?'Upcoming':r.value==null?'No data':pct(r.value)+(r.final?'':' provisional'));
        return `<button class="lx-cell ${scoreTone(r.value)} ${k===current?'lx-selected':''}" data-life="score" data-key="${k}" title="${title}" aria-label="${title}" ${j===0?'style="grid-column-start:'+((new Date(start).getUTCDay()+6)%7+1)+'"':''}>${j+1}</button>`;
      }).join('');
      const reflection=read('monthly',start);
      return `<section class="lx-tile lx-month">${row(lit(fmt(start,{month:'long'}),'month',i,'lx-link'),hint(pct(finalizedAverage(dates.map(summary)))))}
        <div class="lx-days">${[...'MTWTFSS'].map(a=>`<small>${a}</small>`).join('')}${cells}</div>
        ${month===i?dateRange(mondayOf(start),42).filter((_,j)=>j%7===0).map(k=>dateRange(k,7).filter(v=>v.startsWith(start.slice(0,7)))).filter(a=>a.length).map(a=>row('Days '+a[0].slice(-2)+'–'+a.at(-1).slice(-2),hint(pct(finalizedAverage(a.map(summary)))))).join('')+`<p>${esc(reflection.text)}</p>`:''}
        ${lit(I.Pen+' Reflection','monthly',start,'lx-link')}</section>`;
    });
    const goals=list('annual').filter(g=>+g.year===year);
    const streaks=habitNames().map(name=>{
      let n=0;
      for(let k=current;k>=prefs().first;k=shiftDate(k,-1)){
        const t=summary(k).habits.find(t=>t.name===name);
        if(t?.state==='Done')n++;
        else if(t&&k<current)break;
      }
      return row(esc(name),hint(n+' days'));
    }).join('');
    return row(dock(lit('‹','year',-1,'','Previous year')+'<b>'+year+'</b>'+lit('›','year',1,'','Next year')),dock(month!==-1?lit('All months','month',-1):'', '')+lit(I.Plus+' Goal','annual','','lx-primary'))+
      `<div class="lx-legend">${['No data','0–39','40–69','70–89','90–100%'].map((n,i)=>`<span><i class="${scoreTone([null,0,40,70,90][i])}"></i>${n}</span>`).join('')}</div>`+
      `<div class="lx-grid lx-year ${month>=0?'lx-one':''}">${month>=0?monthly[month]:monthly.join('')}</div>`+
      grid(tile('Annual goals','Flag',goals.map(g=>`<div>${row(lit(esc(g.title),'annual',g.id,'lx-link'),hint(g.actual+' / '+g.target))}${bar(g.actual/g.target*100)}${hint(g.category+' · '+g.deadline)}</div>`).join('')||hint('Set a measurable target for '+year+'.'),tool('Plus','Add annual goal','annual'))+
        tile('Quarterly milestones','Trophy',[1,2,3,4].map(q=>row('Q'+q,hint(goals.map(g=>g['q'+q]).filter(Boolean).join(' · ')||'—'))).join('')+`<p>${esc(read('wins',year).text)}</p>`,tool('Pen','Personal achievements','wins'))+
        tile('Current habit streaks','Flame',streaks||hint('Set daily habits in Today.')));
  }
  function annual(uid){
    const g=read('annual',uid),key=uid||id();
    dialog('Annual goal',sel('category','Category',[...categories,'Other'],g.category)+field('title','Goal and unit',g.title,'text','required maxlength="150"')+
      limit('actual','Progress',g.actual||0,0,1e12,.01)+limit('target','Target',g.target,.01,1e12,.01)+field('deadline','Deadline',g.deadline||year+'-12-31','date','required')+
      [1,2,3,4].map(q=>field('q'+q,'Q'+q+' milestone',g['q'+q])).join('')+area('notes','Notes',g.notes),v=>update('annual',key,{...v,id:key,year}));
  }
  const noteTypes=['Quick capture','Personal journal','Trading lessons','Academic notes','Ideas'];
  function notesList(){
    return list('thought').filter(n=>(!filterTag||n.type===filterTag)&&[n.title,n.text,n.tags,n.type].join(' ').toLowerCase().includes(search.toLowerCase()))
      .sort((a,b)=>Number(b.pin)-Number(a.pin)||b.at-a.at)
      .map(n=>tile(n.title||n.type,'BookOpen',hint(n.type+' · '+n.date)+`<p>${esc(n.text.slice(0,240))}</p>`+row(hint(n.tags),lit('Edit','note',n.id,'lx-link')),tool('Star',n.pin?'Unpin':'Pin', 'pin',n.id),n.pin?'lx-pinned':'')).join('')||`<p>${hint(search||filterTag?'No matching notes.':'Capture a lesson, idea or journal entry.')}</p>`;
  }
  function notesView(){
    return `<div class="lx-tools lx-filters"><input id="lx-find" aria-label="Search notes" placeholder="Search notes and tags" value="${esc(search)}">${sel('noteType','Category',['All',...noteTypes],filterTag)}</div><div id="lx-list" class="lx-grid">${notesList()}</div>`+dock(legacy('Earlier journals','nav','Journal')+legacy('Daily reflection','reflect',current));
  }
  function editor(uid,text=''){
    const key=uid||id(),n=read('thought',key),voice=window.SpeechRecognition||window.webkitSpeechRecognition;
    const persist=v=>{
      if(!uid&&!v.title.trim()&&!v.text.trim())return;
      update('thought',key,{...v,id:key,pin:!!n.pin,date:n.date||current,at:clockNow()});
    };
    dialog('Note',field('title','Title',n.title,'text','maxlength="160"')+sel('type','Category',noteTypes,n.type)+area('text','Markdown',n.text||text)+field('tags','Tags',n.tags)+dock(lit('Preview','markdown')+(voice?lit('Dictate','dictate'):'')+'<small id="lx-saving">Autosaves on this device</small>')+'<div id="lx-preview"></div>',persist,()=>{
      const form=modal.querySelector('form');
      form.oninput=()=>{try{persist(Object.fromEntries(new FormData(form)));form.querySelector('small').textContent='Saved'}catch(e){notice(e.message)}};
      modal.addEventListener('close',()=>{if(!modal.open)render()},{once:true});
    });
  }
  function meView(){
    const d=design(),c=config();
    return grid(tile('Appearance','Sun',`<div class="lx-swatches">${Object.entries(themeColors).map(([name,p])=>lit(`<i style="background:${p[1]};color:${p[5]}">${name===c.theme?I.Check:''}</i>${name}`,'theme',name,name===c.theme?'lx-chosen':'')).join('')}</div>`,tool('SlidersHorizontal','Customize appearance','appearance'),'lx-wide')+
      tile('Workspace','Settings',dock(lit('Appearance','appearance')+lit('Widgets','widgets')+legacy('Routine editor','template')+legacy('Reminders','reminders')+legacy('Settings & sync','settings')+lit('Classic mode','classic')))+
      tile('Personal setup','Profile',`<p>${esc(c.goals||'Set your goals, habits and trading rules.')}</p>`+dock(lit('Interview','setup')+lit('Export setup','json')+lit('Import setup','load')))+
      tile('Data & backup','LockKeyhole',`<p>Life OS 1.1 · ${esc(status())}. JSON backups include saved records. Keep them private.</p>`+dock(lit('Backup JSON','backup')+lit('Restore','restore')+lit('Trades CSV','csv')))+
      tile('More tools','Waypoints',dock(['Protocols','Analytics','Calendar','Fitness','Journal','Profile','Voyage'].map(n=>legacy(n,'nav',n)).join('')+legacy('Focus timer','focus'))));
  }
  function appearance(){
    const d=design();
    dialog('Appearance',field('name','Display name',d.name||prefs().name||'Deepak','text','maxlength="42"')+
      sel('image','Landscape',views,d.image)+field('accent','Accent',d.accent||themeColors[config().theme][5],'color')+
      limit('size','Text size',d.size||14,13,19)+limit('opacity','Surface opacity (%)',d.opacity||98,65,100)+limit('radius','Corner radius',d.radius??18,0,32)+sel('motion','Motion',['Cinematic','Balanced','Reduced'],prefs().motion)+sel('density','Density',['Compact','Comfortable'],d.density),v=>{
        const {motion,...style}=v;setPref({motion,name:v.name,design:{...d,...style}});
      });
  }
  function defaultOrder(){return ['Aurora','Afterglow'].includes(config().theme)?[0,1,3,4,5,2,6,7,8,9,10,11,12,13]:[0,1,2,3,5,4,6,7,8,9,10,11,12,13]}
  function widgets(){
    const d=design(),order=[...(d.order||defaultOrder())],hidden=new Set(d.hidden),wide=new Set(d.wide);
    dialog('Customize Today','<div id="lx-builder"></div>',()=>{
      if(hidden.size===labels.length)throw Error('Keep at least one widget.');
      saveStyle({order,hidden:[...hidden],wide:[...wide]});
    },()=>{
      const el=modal.querySelector('#lx-builder');
      const paint=()=>el.innerHTML=order.map(i=>row(labels[i],dock([['up','↑'],['down','↓'],['hide',hidden.has(i)?'Show':'Hide'],...(i?[['wide',wide.has(i)?'Narrow':'Widen']]:[])].map(([a,l])=>`<button type="button" data-build="${a}" data-n="${i}" aria-label="${a} ${labels[i]}">${l}</button>`).join('')))).join('');
      paint();el.onclick=e=>{
        const a=e.target.dataset.build,i=+e.target.dataset.n,j=order.indexOf(i);
        if(!a)return;
        if(a==='up'||a==='down'){
          const to=j+(a==='up'?-1:1);if(to<0||to>=order.length)return;
          order.splice(to,0,...order.splice(j,1));
        }else{const s=a==='hide'?hidden:wide;s.has(i)?s.delete(i):s.add(i)}
        paint();
      };
    });
  }
  function useConfig(c){
    const old=memo(current),habits=[...new Set(c.habits.split('\n').map(x=>x.trim()).filter(Boolean))];
    setPref({setup:c,design:{...design(),accent:null}});
    update('life',current,{habits,...Object.fromEntries(habits.map((h,i)=>['h'+i,!!old['h'+(old.habits||[]).indexOf(h)]]))});
  }
  function setup(importing){
    const c=config();
    dialog(importing?'Import setup':'Personal setup',(importing?area('json','Paste version 1 setup JSON'):Object.entries(setupFields).map(([k,l])=>area(k,l,c[k])).join('')+sel('theme','Theme',Object.keys(themeColors),c.theme))+lit('Preview settings','preview','','lx-primary'));
  }
  function preview(){
    const f=Object.fromEntries(new FormData(modal.querySelector('form')));
    const c=parseSetup(f.json??JSON.stringify({...f,version:1}));
    dialog('Review setup',`<p>The theme, daily habits and targets apply immediately. Goals, rules and commitments stay in your interview for reference. Use the routine editor to change time locks.</p>`+Object.entries(c).map(([k,v])=>row(esc(setupFields[k]||k),hint(v))).join(''),()=>useConfig(c));
  }
  function downloadConfig(){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(config(),null,2)],{type:'application/json'}));a.download='valdraex-setup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  function restore(){
    dialog('Restore backup','<p>Use only your own exported backup. Restore into a separate offline workspace. Your current data will remain intact.</p><input type="file" aria-label="Choose backup" accept=".json" id="lx-file"><p id="lx-info"></p>',()=>{
      if(!prepared)throw Error('Select a valid backup first.');
      const workspace='restored-'+id(),prefix='valdraex.v1.'+workspace+'.';
      try{
        for(const [key,v] of Object.entries(prepared))localStorage.setItem(prefix+key,JSON.stringify(v));
        localStorage.setItem('valdraex.restore',workspace);
      }catch(e){for(const key of Object.keys(prepared))localStorage.removeItem(prefix+key);throw e}
      location.reload();
    });
    let prepared;
    modal.querySelector('#lx-file').onchange=async e=>{
      prepared=null;
      try{
        const raw=JSON.parse(await e.target.files[0].text(),(k,v)=>{
          if(['__proto__','constructor','prototype'].includes(k))throw Error();
          return v;
        });
        const data=raw.records;
        if(![1,2].includes(raw.version??1)||!data?.prefs||typeof data.prefs!=='object'||!Object.entries(data).every(([k,v])=>/^[\w~.:-]{1,160}$/.test(k)&&v&&typeof v==='object'&&(!k.startsWith('day~')||Array.isArray(v.groups)&&v.key===k.slice(4)&&v.states)))throw Error();
        if(data.prefs.setup)parseSetup(JSON.stringify(data.prefs.setup));
        if(data.prefs.design?.order&&!data.prefs.design.order.every(i=>Number.isInteger(i)&&labels[i]))throw Error();
        modal.querySelector('#lx-info').textContent=Object.keys(data).length+' records · '+raw.exportedAt+'. Save to open the offline copy.';
        prepared=data;
      }catch{notice('Invalid backup format. Choose a VALDRÆX workspace export.')}
    };
  }
  function palette(){
    const d=design(),p=[...themeColors[config().theme]];
    if(/^#[0-9a-f]{6}$/i.test(d.accent))p[5]=d.accent;
    const body=document.body;
    body.classList.add('life');body.classList.remove('light');
    body.classList.toggle('lx-glass',['Aurora','Afterglow'].includes(config().theme));
    body.classList.toggle('lx-paper',['Aurora','Arctic','Warm Paper'].includes(config().theme));
    body.classList.toggle('lx-voyage',config().theme==='Grand Line');
    const props={bg:p[0],panel:p[1],border:p[2],fg:p[3],muted:p[4],gold:p[5],field:p[0],green:'#86CBA5',red:'#E57373','lx-r':(+d.radius||0)+(d.radius==null?18:0)+'px','lx-space':d.density==='Comfortable'?'24px':'18px','lx-size':(+d.size||14)+'px','lx-opacity':(+d.opacity||98)+'%'};
    for(const [key,v] of Object.entries(props))body.style.setProperty('--'+key,v);
    body.style.setProperty('--lx-ink',p[5].slice(1).match(/../g).reduce((a,h,i)=>a+parseInt(h,16)*[.299,.587,.114][i],0)>145?'#111318':'white');
  }
  function animate(screen,oldRect){
    const low=document.body.dataset.motion==='minimal';
    const active=root.querySelector('.lx-tab[aria-current]');
    if(!low&&previous!==screen&&active&&oldRect){
      const n=active.getBoundingClientRect(),indicator=active.querySelector('i');
      indicator.animate([{transform:`translate(${oldRect.x-n.x}px,${oldRect.y-n.y}px)`},{transform:'none'}],{duration:340,easing:'cubic-bezier(.2,.8,.2,1)'});
    }
    const ring=root.querySelector('.lx-ring');
    if(ring){
      const value=summary(current).value;
      const from=previous==='Home'?before??0:0;
      if(!low&&value!=null&&value!==from){
        const label=ring.querySelector('b'),start=performance.now();
        ring.querySelector('circle:last-child').animate([{strokeDashoffset:String(100-from)},{strokeDashoffset:String(100-value)}],{duration:650,easing:'cubic-bezier(.2,.7,.2,1)'});
        const frame=t=>{
          if(!ring.isConnected)return;
          const p=Math.min(1,(t-start)/650);label.textContent=pct(from+(value-from)*(1-(1-p)**3));
          if(p<1)requestAnimationFrame(frame);
        };requestAnimationFrame(frame);
      }
      before=value;
    }
    if(previous!==screen)window.dispatchEvent(new CustomEvent('vx-life-page',{detail:screen}));
    previous=screen;
  }
  function paint(screen,views,sub,controls){
    current=today();cache=new Map();blocks=list('block');records=days();
    if(owner()!==workspace){reports.reset();workspace=owner();previous='';week='';search='';filterTag='';focus=false;before=null}
    week||=mondayOf(current);lastMinute=time();
    if(!memo(current).habits)update('life',current,{habits:habitNames()});
    palette();
    const oldRect=root.querySelector('.lx-tab[aria-current]')?.getBoundingClientRect();
    const primary=pages[screen]||({Protocols:'Routines',Calendar:'Calendar',Journal:'Journal',Profile:'Growth',Analytics:'Analytics',Fitness:'Fitness',Voyage:'Voyage'})[screen];
    const links=Object.entries(pages).map(([key,label],i)=>`<button data-act="nav" data-arg="${key}" class="lx-tab" aria-label="${label}" ${screen===key?'aria-current="page"':''}><i></i>${I[glyphs[i]]}<span>${label}</span></button>`).join('');
    const extra=screen==='Home'?dock(lit(I.Target+(focus?' Show all':' Focus'),'focus')+tool('SlidersHorizontal','Customize Today','widgets')+lit(I.Plus+' Add','add','','lx-primary')):screen==='Notes'?lit(I.Plus+' New note','note','','lx-primary'):screen==='Trading'?legacy('Log trade','trade','','lx-primary'):'';
    const content=({Home:todayView,Reports:()=>reports.view(current),Week:weekView,Year:yearView,Me:meView,Notes:notesView})[screen]?.()??views[screen]();
    const restoreID=localStorage.getItem('valdraex.restore');
    root.innerHTML=`<div class="lx-rail"><div class="lx-logo"><svg viewBox="0 0 36 32" aria-hidden="true"><path fill="currentColor" d="M0 2h8l10 18L28 2h8L18 32Z M13 2h10l-5 10Z"/></svg><span>VALDRÆX</span></div><div class="lx-nav" role="navigation" aria-label="Workspace">${links}</div><div class="lx-foot">${tool(document.body.classList.contains('lx-paper')?'Moon':'Sun','Switch light or dark mode','glass')}${legacy(I.Hourglass+'<span>Focus timer</span>','focus')+legacy(I.Settings+'<span>Settings</span>','settings')+legacy(I[prefs().slim?'Expand':'Collapse']+'<span>Collapse</span>','collapse')}</div></div>
    <main class="lx-main"><div class="lx-top"><div class="lx-title"><h1 class="${screen==='Reports'?'sr':''}">${primary}</h1>${screen==='Reports'?'<span class="rp-date">'+fmt(current)+'</span>':''}${extra}</div><div class="top"><span class="lx-status"><span class="dot"></span>${esc(status())}</span>${window.vxAuthMethod==='email'&&!window.vxAuthenticated?legacy('Sign in','login'):''}<time id="clock">${time()} IST</time>${tool(document.body.classList.contains('lx-paper')?'Moon':'Sun','Toggle color mode','glass')}${shortcut('Bell','Reminders','reminders')}<button data-act="nav" data-arg="Me" class="lx-avatar" aria-label="My profile">${esc((prefs().name||design().name||'Deepak')[0]?.toUpperCase())}</button></div></div>
    ${restoreID?lit('Offline backup · Return to original workspace','return','','lx-link'):''}
    <div class="lx-body ${previous!==screen?'lx-enter':''}">${content}</div></main>`;
    root.querySelectorAll('.lx-tile,.lx-day,.card').forEach((el,i)=>el.style.setProperty('--n',Math.min(i,9)));
    for(const el of root.querySelectorAll('.lx-foot [data-act]')){
      const label=el.dataset.act==='collapse'&&prefs().slim?'Expand sidebar':el.textContent.trim();
      el.setAttribute('aria-label',label);el.title=label;
    }
    root.querySelectorAll('.rp-panel').forEach((el,i)=>el.style.setProperty('--n',i));
    if(screen==='Reports')reports.animate(root,document.body.dataset.motion==='minimal');
    animate(screen,oldRect);
  }
  root.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||document.body.dataset.motion!=='full')return;
    const item=e.target.closest('.lx-tile:not(.lx-hero)');
    if(!item)return;
    const bounds=item.getBoundingClientRect();
    item.style.setProperty('--pointer-x',(e.clientX-bounds.left)+'px');
    item.style.setProperty('--pointer-y',(e.clientY-bounds.top)+'px');
  });
  root.addEventListener('change',e=>{
    if(e.target.id==='rp-account'){
      reports.filter(e.target.value);
      render();
      root.querySelector('#rp-account')?.focus({preventScroll:true});
    }
  });
  root.addEventListener('input',e=>{
    if(e.target.id==='lx-dump')update('life',current,{dump:e.target.value});
    if(e.target.id==='lx-find'){search=e.target.value;root.querySelector('#lx-list').innerHTML=notesList()}
    if(e.target.name==='noteType'){filterTag=e.target.value==='All'?'':e.target.value;root.querySelector('#lx-list').innerHTML=notesList()}
  });
  root.addEventListener('submit',e=>{
    if(e.target.id!=='lx-quick')return;
    e.preventDefault();const p=parseSlot(e.target.entry.value,week);
    editBlock(p.date||current,{title:p.title,time:p.time||'09:00'});
  });
  root.addEventListener('dragstart',e=>{
    const card=e.target.closest('[data-move]');
    if(card)e.dataTransfer.setData('text/plain',card.dataset.move);
  });
  root.addEventListener('dragover',e=>{if(e.target.closest('[data-drop]'))e.preventDefault()});
  root.addEventListener('drop',e=>{
    const date=e.target.closest('[data-drop]')?.dataset.drop,uid=e.dataTransfer.getData('text/plain'),b=read('block',uid);
    if(!date||!b.id)return;
    e.preventDefault();
    if(date<current||b.date<current||b.repeat!=='Once'||read('mark',b.date+'~'+uid).state||slotState(b,b.date,clockNow()).state==='Missed')return notice('Move only upcoming, unmarked single blocks.');
    update('block',uid,{date});render();
  });
  async function action(e){
    const b=e.target.closest('[data-life]');
    if(!b)return;
    const {life:a,key:k}=b.dataset,m=memo(current);
    if(modal.contains(b)&&!['preview','markdown','dictate'].includes(a))modal.close();
    switch(a){
      case 'glass':setPref({setup:{...config(),theme:document.body.classList.contains('lx-paper')?'Afterglow':'Aurora'},design:{...design(),accent:null}});break;
      case 'report-month':reports.select(k);break;
      case 'report-range':reports.move(Number(k));break;
      case 'report-export':return reports.download();
      case 'score':return revealScore(k);
      case 'add':return dialog('Quick add',dock(lit('Priority','edit',2)+lit('Time block','block',current)+lit('Note','note')+lit('Trade','trade')+lit('Habit','edit',5)));
      case 'toggle':update('life',current,{[k]:!m[k]});break;
      case 'edit':return editDaily(+k);
      case 'focus':focus=!focus;break;
      case 'water':update('life',current,{water:Math.max(0,(+m.water||0)+Number(k))});break;
      case 'routines':return go('Protocols');
      case 'routine':return api.open('group',k);
      case 'activity':return api.open('activity',k);
      case 'trade':return api.open('trade','');
      case 'desk':return desk(k);
      case 'week':week=+k?shiftDate(week,+k*7):mondayOf(current);break;
      case 'weekly':return dialog('Weekly review',area('review','Wins, obstacles and next week',read('weekly',week).review),v=>update('weekly',week,v));
      case 'rest':return api.open('futureRest',k);
      case 'block':return editBlock(k);
      case 'reblock':return editBlock(current,read('block',k));
      case 'slot':return slotDialog(k);
      case 'mark':{const [tag,state]=k.split('|'),[date,uid]=tag.split('~'),t=slotState(read('block',uid),date,clockNow());
        if(clockNow()>=t.lock||state==='Done'&&clockNow()<t.start)return notice('Outside this block’s window.');
        update('mark',tag,{state});break}
      case 'stop':{const [date,uid]=k.split('|');update('block',uid,{until:date});break}
      case 'year':year=Math.max(1900,Math.min(2200,year+Number(k)));break;
      case 'month':month=+k;break;
      case 'monthly':return dialog('Monthly reflection',area('text',fmt(k,{month:'long',year:'numeric'}),read('monthly',k).text),v=>update('monthly',k,v));
      case 'annual':return annual(k);
      case 'wins':return dialog('Personal achievements',area('text','Highlights of '+year,read('wins',year).text),v=>update('wins',year,v));
      case 'note':return editor(k);
      case 'capture':return editor('',m.dump);
      case 'pin':update('thought',k,{pin:!read('thought',k).pin});break;
      case 'dictate':{
        const f=modal.querySelector('textarea'),speech=new (window.SpeechRecognition||window.webkitSpeechRecognition)();
        speech.onresult=v=>{if(f.isConnected){f.value+=' '+v.results[0][0].transcript;f.dispatchEvent(new Event('input',{bubbles:true}))}};
        speech.onerror=()=>notice('Dictation unavailable. Check microphone permission.');speech.start();return}
      case 'markdown':modal.querySelector('#lx-preview').innerHTML=esc(modal.querySelector('textarea').value).replace(/^#{1,3} (.+)$/gm,'<h3>$1</h3>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<em>$1</em>').replace(/\n/g,'<br>');return;
      case 'theme':setPref({setup:{...config(),theme:k},design:{...design(),accent:null}});break;
      case 'appearance':return appearance();
      case 'widgets':return widgets();
      case 'setup':return setup(false);
      case 'load':return setup(true);
      case 'preview':return preview();
      case 'json':return downloadConfig();
      case 'backup':return exportData('JSON');
      case 'csv':return exportData('CSV');
      case 'restore':return restore();
      case 'return':localStorage.removeItem('valdraex.restore');return location.reload();
      case 'classic':sessionStorage.setItem('valdraex.classic','1');return location.reload();
    }
    render();
    const ref=root.querySelector(`[data-life="${a}"][data-key="${CSS.escape(k)}"]`);
    const focusTarget=a==='report-month'&&b.classList.contains('rp-row')?root.querySelector('.rp-row[aria-pressed=true]'):ref;
    focusTarget?.focus({preventScroll:true});
    if(a==='toggle'&&!m[k]){
      ref?.classList.add('lx-flash');
      if(document.body.dataset.motion==='full'&&ref){
        const box=ref.getBoundingClientRect();
        for(let i=0;i<8;i++){
          const spark=document.createElement('i'),a=i*Math.PI/4;
          spark.className='lx-particle';spark.style.left=(box.left+12)+'px';spark.style.top=(box.top+box.height/2)+'px';document.body.append(spark);
          const anim=spark.animate([{transform:'scale(0)',opacity:0},{transform:'scale(1)',opacity:1,offset:.22},{transform:'translate('+Math.cos(a)*28+'px,'+Math.sin(a)*28+'px) scale(.25)',opacity:0}],{duration:480,easing:'ease-out'});
          anim.onfinish=()=>spark.remove();
        }
      }
    }
    if(['week','year','month'].includes(a))root.querySelector('.lx-body').classList.add('lx-enter');
  }
  for(const el of [root,modal])el.addEventListener('click',e=>action(e).catch(err=>notice(err.message)));
  return {paint,tickClock,refresh:()=>lastMinute!==time()&&!modal.open&&!root.querySelector('input:focus,textarea:focus,select:focus')};
}

