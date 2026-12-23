// Rolling calendar periods are based on IST day keys from the workspace.
export function reportMonth(day,delta=0){
  const [y,m]=day.split('-').map(Number);
  return new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,10);
}
export function reportRows(end,now,summary,trades,stats){
  return Array.from({length:6},(_,i)=>{
    const start=reportMonth(end,i-5),next=reportMonth(start,1),month=start.slice(0,7);
    let planned=0,done=0,open=0,days=0,earned=0,total=0;
    for(let ms=Date.parse(start);ms<Date.parse(next);ms+=86400000){
      const key=new Date(ms).toISOString().slice(0,10);
      if(key>now)break;
      const s=summary(key);
      if(!s.count||s.rest)continue;
      days++;planned+=s.count;done+=s.done;earned+=s.earned;total+=s.total;
      if(!s.final)open+=s.items.filter(t=>['pending','Active','Grace','Upcoming'].includes(t.state)).length;
    }
    const entries=trades.filter(t=>t.date>=start&&t.date<next&&t.date<=now);
    const reviewed=entries.filter(t=>['Followed','Violated'].includes(t.rules));
    const performance=stats(entries);
    return {start,month,planned,days,done,open,missed:planned-done-open,score:total?100*earned/total:null,
      entries:entries.length,reviewed:reviewed.length,followed:reviewed.filter(t=>t.rules==='Followed').length,
      closed:performance.count,win:performance.win,net:performance.observed?performance.sum:null};
  });
}
export function reportCSV(rows){
  const columns=['month','days','planned','done','open','missed','score','entries','closed','reviewed','followed','win','net'];
  return [columns.join(','),...rows.map(r=>columns.map(k=>typeof r[k]==='number'?Number(r[k].toFixed(2)):r[k]).join(','))].join('\r\n');
}

// Numeric display built from five-column dot glyphs. The accessible value stays plain text.
const dotsOS={
  0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],
  4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],
  8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],'%':[25,26,2,4,8,11,19],'$':[4,15,20,14,5,30,4],
  '-':[0,0,0,31,0,0,0],'.':[0,0,0,0,0,4,4],',':[0,0,0,0,0,4,8]
};
export function pixelNumber(value,kind=''){
  const text=String(value);let x=0,marks='';
  for(const c of text){
    const rows=dotsOS[c];if(!rows)continue;
    const slim=c==='.'||c===',';
    rows.forEach((row,y)=>{for(let j=0;j<5;j++)if(row&(16>>j))marks+='<circle cx="'+(x+j+0.5-(slim?1:0))+'" cy="'+(y+.5)+'" r=".405"/>'});
    x+=slim?3:6;
  }
  return '<span class="rp-number '+kind+'"><span class="sr">'+text+'</span><svg aria-hidden="true" style="width:'+((x-1)/7)+'em" viewBox="0 0 '+(x-1)+' 7" fill="currentColor">'+marks+'</svg></span>';
}
export function reportFactory({lit,esc,fmt,pct,stats,I,summary,journal,legacy,accountList}){
  let selectedMonth='',lastMonth='',account='',rows=[],priorValue;
  const label=(r,month='long')=>fmt(r.start,{month});
  const amount=n=>n==null?'-':(n<0?'-':'')+'$'+Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
  const pill=(text,green=false)=>`<span class="rp-pill ${green?'rp-lime':''}">${text}</span>`;
  const heading=(icon,title,end)=>`<div class="rp-heading"><h2>${I[icon]}${title}</h2>${end}</div>`;
  const card=(cls,body)=>`<section class="rp-panel rp-${cls}">${body}</section>`;
  const wave=()=>`<div class="rp-liquid" aria-hidden="true"><i></i><i></i><i></i><i></i></div>`;
  const num=n=>n.toLocaleString('en-US');
  const monthButton=(r,cls,key,body,tooltip)=>`<button type="button" class="${cls}" data-life="report-month" data-key="${r.start}" aria-pressed="${r.start===key}" aria-label="${esc(tooltip)}" title="${esc(tooltip)}">${body}</button>`;
  const noData='No recorded tasks';
  function view(now){
    const latest=reportMonth(now);
    lastMonth=!lastMonth||lastMonth>latest?latest:lastMonth;
    const accounts=accountList();
    if(account&&!accounts.some(a=>a.id===account))account='';
    rows=reportRows(lastMonth,now,summary,journal().filter(t=>!account||t.account===account),stats);
    const chosen=rows.find(r=>r.start===selectedMonth)||rows.at(-1);
    selectedMonth=chosen.start;
    const {planned,done,missed,open,score}=chosen;
    const name=label(chosen),short=label(chosen,'short'),sum=rows.reduce((s,r)=>s+r.done,0);
    const prior=rows[rows.indexOf(chosen)-1];
    const best=rows.filter(r=>r.score!=null).sort((a,b)=>b.score-a.score)[0];
    const comparison=prior?.score!=null&&score!=null?Math.round(score)-Math.round(prior.score):null;
    const insight=!planned?'No tasks recorded.':comparison!==null?(comparison===0?'Level with '+label(prior)+'.':Math.abs(comparison)+' points '+(comparison>0?'above ':'below ')+label(prior)+'.'):chosen.start===latest?'Month to date.':chosen.days+' recorded '+(chosen.days===1?'day.':'days.');
    const next=lit('›','report-range',1,'','Next six months').replace('<button',lastMonth===latest?'<button disabled':'<button');
    const controls=lit('‹','report-range',-1,'','Previous six months')+lit('Current','report-range',0)+next;
    const title=`<header class="rp-lead"><div aria-live="polite"><h2>${planned?`${name} · ${num(done)} of ${num(planned)} tasks done.`:`${name} ${chosen.start.slice(0,4)}.`} <em>${insight}</em></h2>
      <div class="rp-meta"><span><b>${num(chosen.days)}</b> tracked ${chosen.days===1?'day':'days'}</span><span><b>${num(open)}</b> pending</span><span>${best&&rows.filter(r=>r.score!=null).length>1?`Highest score <b>${label(best)} · ${pct(best.score)}</b>`:best?'First tracked month':'No scores yet'}</span></div></div>
      ${lit('<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg> Download report','report-export','','rp-export')}</header>`;
    const max=Math.max(1,...rows.map(r=>r.planned));
    const chart=card('chart',heading('Analytics','Planned and completed',pill('6 months',true))+
      `<div class="rp-mainvalue">${pixelNumber(num(sum),'rp-sum')}<span>completed since<br>${label(rows[0])} ${rows[0].start.slice(0,4)}</span></div>
      <div class="rp-bars">${rows.map((r,i)=>{
        const tip=label(r)+', '+(r.planned?r.planned+' planned, '+r.done+' done':noData);
        return monthButton(r,'rp-column',selectedMonth,`<span class="rp-pair"><i style="--height:${100*r.planned/max}%"></i><i style="--height:${100*r.done/max}%"></i>
          <span class="rp-tooltip" style="--level:${100*r.planned/max}%">${r.planned?r.planned+' planned · '+r.done+' done':'No records'}</span></span><b>${label(r,'short')}</b>`,tip);
      }).join('')}</div>
      <div class="rp-key"><span>Planned</span><span>Completed</span></div>`);
    const liquid=card('water',heading('Target','Execution',pill(chosen.start===latest?'Live':short,true))+
      `<div class="rp-meter" data-final="${score??''}">${pixelNumber(pct(score))}</div><p>${score==null?'No score for '+name:'Weighted score for '+name}</p>${wave()}
       <footer>${score==null?'No eligible tasks':done+' done · '+open+' pending'}</footer>`);
    const table=card('table',heading('CalendarRange','Month by month',`<div class="rp-range">${controls}</div>`)+
      `<div class="rp-row rp-labels"><span>Month</span><span>Plan</span><span>Done</span><span>Missed</span><span>Score</span></div>`+
      rows.slice().reverse().map(r=>monthButton(r,'rp-row',selectedMonth,
        `<b>${label(r,'short')} ${r.start.slice(2,4)}</b><span>${r.planned||'—'}</span><span>${r.planned?r.done:'—'}</span><span>${r.planned?r.missed:'—'}</span><span><i style="--ratio:${r.score||0}%"></i>${r.score===null?'—':pct(r.score)}</span>`,
        `${label(r)} ${r.start.slice(0,4)}, ${r.planned?r.planned+' planned, '+r.done+' completed, '+r.missed+' missed, '+pct(r.score):noData}`)).join(''));
    const parts=[['Done',done,'#099f90'],['Pending',open,'#7753f1'],['Missed',missed,'#ff7246']];
    let progress=0;
    const split=card('split',heading('ChartCandlestick',name,pill('Tasks'))+pixelNumber(num(planned))+
      `<div class="rp-breakdown"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="41" stroke="#8884" />${parts.map(([,v,c])=>{
        if(!v)return '';
        const start=progress,f=v/planned*100;progress+=f;
        return `<circle cx="50" cy="50" r="41" stroke="${c}" pathLength="100" stroke-dasharray="${f} ${100-f}" stroke-dashoffset="${-start}"/>`;
      }).join('')}</svg><div>${parts.map(([l,v,c])=>`<div><i style="background:${c}"></i>${l}<b>${num(v)}</b></div>`).join('')}</div></div>
      <footer>${planned?'All eligible tasks':'No scheduled tasks recorded'}</footer>`);
    const trading=card('trades',heading('Trading','Trading',pill(short,true))+
      `<select aria-label="Report account" id="rp-account"><option value="">All accounts</option>${accounts.map(a=>`<option value="${esc(a.id)}" ${a.id===account?'selected':''}>${esc(a.name)}</option>`).join('')}</select>
      ${pixelNumber(amount(chosen.net))}<p>${chosen.net===null?'No realized P&L':'Realized net · USD'}</p>
      <div class="rp-lines"><div>Entries <b>${chosen.entries}</b></div><div>Win rate <b>${pct(chosen.win)}</b></div><div>Rules followed <b>${chosen.reviewed?chosen.followed+' / '+chosen.reviewed:'—'}</b></div></div>
      ${legacy('Open journal '+I.Arrow,'nav','Trading','rp-journal')}`);
    return `${title}<div class="rp-grid" style="--fill:${score??0}%">${chart}${liquid}${table}${split}${trading}</div>`;
  }
  function animate(root,reduced){
    const target=root.querySelector('.rp-meter');
    if(!target)return;
    const from=priorValue??0,to=target.dataset.final===''?null:+target.dataset.final;
    priorValue=to;
    const water=root.querySelector('.rp-liquid');
    if(reduced||to==null||from===to)return;
    water.animate([{height:from+'%'},{height:to+'%'}],{duration:760,easing:'cubic-bezier(.22,.8,.25,1)'});
    const start=performance.now();
    function frame(t){
      if(!target.isConnected)return;
      const p=Math.min(1,Math.max(0,(t-start)/650)),result=pct(from+(to-from)*(1-(1-p)**3));
      if(target.textContent!==result)target.innerHTML=pixelNumber(result);
      if(p<1)requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  function download(){
    const a=document.createElement('a');
    a.download='VALDRAEX-report-'+lastMonth.slice(0,7)+'.csv';
    a.href=URL.createObjectURL(new Blob([reportCSV(rows)],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  }
  return {view,animate,download,reset(){selectedMonth=lastMonth=account='';priorValue=null},
    select:k=>selectedMonth=k,filter:id=>account=id,move:n=>{lastMonth=n?reportMonth(lastMonth,n*6):'';selectedMonth=''}};
}
