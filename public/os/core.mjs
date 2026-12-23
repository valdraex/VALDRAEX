export const groups = [
  [
    "Morning",
    "06:30",
    "09:00",
    20,
    "Wake up on time|Make bed|Hydrate and freshen up|Review yesterday’s trades|Analyze mistakes and rule violations|Backtest previous setups|Screenshot and annotate charts|Work out for 30–45 minutes|Shower and eat a healthy breakfast|Review the economic calendar|Mark 4H bias|Identify 1H structure|Mark 15M points of interest|Avoid unnecessary phone use"
  ],
  [
    "Study & Work",
    "09:00",
    "12:30",
    10,
    "Complete college responsibilities|Study academic subjects|Refine trading concepts|Complete priority tasks|Maintain focused work sessions"
  ],
  [
    "Afternoon",
    "12:30",
    "18:30",
    10,
    "Lunch|Rest and recovery|Educational content|Pending academic work|Time-box recreation, including VALORANT"
  ],
  [
    "Evening Reset",
    "17:30",
    "18:30",
    10,
    "Yoga|Meditation|Prayer|Bath and refresh|Mental preparation|Eliminate emotional distractions"
  ],
  [
    "Pre-market",
    "08:30",
    "09:30",
    15,
    "Review the economic calendar and high-impact news|Establish 4H directional bias|Understand 1H market structure|Identify 15M POIs|Identify internal and external liquidity|Establish draw on liquidity|Prepare bullish and bearish scenarios|Check SMT divergence"
  ],
  [
    "Trading",
    "09:30",
    "11:30",
    25,
    "Wait for liquidity sweeps|Confirm 1M entry criteria|Confirm inversion or displacement when required|Define stop, target and risk|Avoid impulsive and revenge trades|No valid liquidity setup means no trade|Respect the daily risk limit|Journal each execution|Upload before and after screenshots"
  ],
  [
    "Night Reading",
    "22:00",
    "23:00",
    10,
    "Read Trading in the Zone|Read Think and Grow Rich|Review daily discipline|Record lessons|Prepare tomorrow’s priorities|Wind down for sleep"
  ]
];
let serverAnchor;
export const clockNow = () => serverAnchor ? serverAnchor.ms + performance.now()-serverAnchor.tick : Date.now();
export function setClock(ms){ serverAnchor = ms ? {ms,tick:performance.now()} : null }
export const today = (d = new Date(clockNow())) => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
export const offset = (key, n) => new Date(Date.parse(key+'T12:00Z')+86400000*n).toISOString().slice(0, 10);
export const weekday = k => new Date(k+'T12:00Z').getUTCDay();
export function template(){
  const keys = ['0','1','6','2','7','3','5'];
  return groups.map(([name, start, end, weight, items], i) => ({
    name, zone:['Pre-market','Trading'].includes(name)?'New York':'IST',
    start,
    end,
    weight,
    days: ['Pre-market','Trading','Post-market'].includes(name) ? '12345': '0123456',
    tasks: items.split('|').map((name, j) => ({id: keys[i]+'-'+j, name, weight: 1, priority: 'Normal'}))
  }))
}
export function newDay(key, t, threshold){
  return {
    key,
    groups: structuredClone(t).filter(g => g.days.includes(weekday(key))),
    states: {},
    threshold,
    kind: 'Scheduled',
    note: '',
    book: '',
    pages: '',
    noTrade: false
  }
}
export function applicable(d, g){
  const market = g.market ?? ['Trading', 'Pre-market', 'Post-market'].includes(g.name);
  return d.kind !== 'Rest' && !(d.kind === 'Market holiday' && market)
}
export function score(d, now=clockNow()){
  if (d?.rules)return evaluateDay(d,now).score;
  if (!d || d.kind === 'Rest')return null;
  let earned = 0, total = 0;
  for (const g of d.groups.filter(g => applicable(d, g))){
    const weights = g.tasks.reduce((s, t) => s+t.weight, 0);
    if (!weights)continue;
    for (const t of g.tasks){
      if (d.states[t.id] === 'N/A')continue;
      const w = g.weight*t.weight/weights;
      total += w;
      if (d.states[t.id] === 'Done')earned += w
    }
  }
  return total ? Math.min(100, Math.round(100000000*earned/total)/1000000): null
}
export function history(days, first, last){
  const result = [];
  for (let k = first;k && k <= last;k = offset(k, 1)){
    const d = days[k];
    const v = d ? score(d): 0;
    if (v !== null)result.push({k, v, pass: v >= (d?.threshold ?? 80)})
  }
  return result
}
export function streak(rows){
  let best = 0, current = 0;
  for (const r of rows){
    current = r.pass ? current+1: 0;
    best = Math.max(best, current)
  }
  return {best, current}
}
export const nyTime = (date, time) => {
  const [h, m] = time.split(':').map(Number);
  const noon = new Date(date+'T12:00Z');
  const nyHour = Number(new Intl.DateTimeFormat('en-GB', {timeZone: 'America/New_York', hour: '2-digit'}).format(noon));
  return new Date(Date.parse(date+'T00:00Z')+((12-nyHour+h)*60+m)*60000)
};
export const istTime = d => new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit'}).format(d);
export const net = t => t.version===2 ? (typeof t.netValue==="number" && Number.isFinite(t.netValue) ? t.netValue : null) : t.pnl === '' || t.pnl == null ? null: Number(t.pnl)-Number(t.fees || 0)-Number(t.slippage || 0);
export function stats(trades){
  const rows=trades.filter(t=>!t.deleted&&!['Backtested','Missed'].includes(t.kind)&&net(t)!==null)
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
  let sum=0,peak=0,dd=0,profit=0,loss=0,wins=0,losers=0,count=0;
  const curve=[0],rs=[];
  for(const t of rows){
    const p=net(t);
    sum+=p;peak=Math.max(peak,sum);dd=Math.max(dd,peak-sum);curve.push(sum);
    if(t.remainingQty>0)continue;
    count++;
    if(p>0){profit+=p;wins++}
    if(p<0){loss-=p;losers++}
    if(t.risk>0)rs.push(p/t.risk);
  }
  return {count,sum,dd,curve,observed:rows.length,avgWin:wins?profit/wins:null,avgLoss:losers?-loss/losers:null,
    win:count?100*wins/count:null,pf:loss?profit/loss:null,r:rs.length?rs.reduce((a,b)=>a+b,0)/rs.length:null};
}
export function risk(a, rows, date){
  const ts = rows.filter(t => !t.deleted && !['Missed','Backtested'].includes(t.kind) && t.account === a.id && t.date === date);
  const used = ts.reduce((s, t) => s+(t.remainingRisk ?? (net(t) === null ? Number(t.risk)||0:0))+Math.max(0,-(net(t)??0)), 0);
  return {used, left: a.size*a.daily/100-used, count: ts.length}
}

export const defaultRules = {onTime:100,late:75,missed:0};
export function windowFor(g,key){
  const local = (date,t) => g.zone === 'New York' || (!g.zone && g.name==='Trading')
    ? +nyTime(date,t) : Date.parse(date+'T'+t+':00+05:30');
  const start = g.opens ?? local(key,g.start);
  const end = g.ends ?? local(g.end<=g.start ? offset(key,1) : key,g.end);
  return {start,end,lock:end+3600000};
}
export function timedDay(key,groups,threshold,rules){
  const d=newDay(key,groups,threshold);
  const trade=d.groups.find(g=>g.name==='Trading'),night=d.groups.find(g=>g.name==='Night Reading');
  if(trade&&night&&rules?.kind!=='Market holiday'){
    const {end}=windowFor(trade,key),n=windowFor(night,key);
    if(end>n.start&&end<n.start+10800000){night.opens=end;night.ends=end+n.end-n.start}
  }
  return {...d,rules:{...defaultRules,...rules,...(rules?.daily?{late:100}:{})},completedAt:{}};
}
export function evaluateGroup(d,g,now=clockNow()){
  const {start,end,lock}=windowFor(g,d.key);
  // Pre-clock snapshots are read-only even on their original date. They have
  // no live transition to schedule, including when their lock is in the past.
  const legacy=!d.rules, closed=legacy || now>=lock;
  const active=!closed && now>=start;
  const rules=d.rules||defaultRules, weights=g.tasks.reduce((sum,t)=>sum+t.weight,0);
  let onTime=0, late=0, missed=0,earned=0,total=0;
  const tasks=g.tasks.map(t=>{
    const at=d.completedAt?.[t.id],v=d.states[t.id];
    const state=v==='N/A' ? v : v==='Done' ? (at>=end?'late':'onTime') : closed||['Missed','Skipped'].includes(v)?'missed':'pending';
    if(state==='onTime')onTime++;
    if(state==='late')late++;
    if(state==='missed')missed++;
    const w=rules.weighted ? (weights?g.weight*t.weight/weights:0) : 1;
    if(state!=='N/A' && (legacy || rules.daily || state!=='pending'||now>=end)){
      total+=w;earned+=w*(rules[state]||0)/100;
    }
    return {...t,state,at,credit:rules[state]};
  });
  const done=onTime+late, count=tasks.filter(t=>t.state!=='N/A').length;
  const status=legacy||!count?'Locked':done===count?late?'Completed Late':'Completed On Time':
    closed?done?'Partially Completed':'Missed':!active?'Upcoming':now>=end?'Grace Period':'Active';
  return {start,end,lock,active,closed,tasks,status,count,done,onTime,late,missed,earned,total,
    next:closed?null:!active?start:now<end?end:lock};
}
export function evaluateDay(d,now=clockNow()){
  const groups=d.groups.filter(g=>applicable(d,g)).map(g=>evaluateGroup(d,g,now));
  const sum=k=>groups.reduce((v,g)=>v+g[k],0);
  return {groups,final:groups.every(g=>g.closed),score:sum('total')?Math.round(sum('earned')*1e8/sum('total'))/1e6:null,
    onTime:sum('onTime'),late:sum('late'),missed:sum('missed')};
}
export function recordTask(d,id,value,now=clockNow()){
  const g=d.groups.find(g=>applicable(d,g)&&g.tasks.some(t=>t.id===id));
  if(!g||!evaluateGroup(d,g,now).active)throw Error('Outside the recording window.');
  if(!['Done','Incomplete','Missed','Skipped'].includes(value)||d.states[id]==='Done')throw Error('A completed task is sealed.');
  const next={...d,states:{...d.states,[id]:value},completedAt:{...d.completedAt}};
  if(value==='Done')next.completedAt[id]=now;
  return next;
}
export const ranks=['Rookie','East Blue','Grand Line','Supernova','New World','Commander','Yonko','Pirate King'];
export const distances=[0,3,7,14,30,60,100,180];
export function voyage(records,trades,now=clockNow()){
  const violations=new Set(trades.filter(t=>t.rules==='Violated'||t.flags?.length).map(t=>t.date));
  const dates=Object.values(records).filter(d=>d.key<=today() && !violations.has(d.key) &&
    (d.rules?evaluateDay(d,now).final:d.key<today()) && score(d,now)>=d.threshold && score(d,now)!=null)
    .map(d=>d.key).sort();
  const rank=distances.findLastIndex(n=>n<=dates.length);
  return {rank,days:dates.length,milestones:distances.map(n=>dates[n-1])};
}


export function adjusted(d,edits){
  if(!d||!edits.length)return d;
  const states={...d.states},completedAt={...d.completedAt};
  for(const {task,value} of edits){
    if(value==='Original')continue;
    states[task]=value;
    delete completedAt[task];
  }
  return {...d,states,completedAt,corrected:true};
}

