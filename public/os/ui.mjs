import {createLife} from './life.mjs';
import {execution, numeric, csvRows, liveTrade} from './journal.mjs';
import {symbols} from './icons.mjs';
import {createControls} from './controls.mjs';
import {adjusted,clockNow,setClock,timedDay,windowFor,evaluateDay,evaluateGroup,recordTask,ranks,distances,voyage,template, newDay, today, offset, weekday, score, applicable, history, streak, nyTime, istTime, stats, net, risk} from './core.mjs';
const root = document.querySelector('#root'), modal = document.querySelector('#modal');
const classic=sessionStorage.getItem('valdraex.classic')==='1';
let scope = localStorage.getItem('valdraex.restore') || 'device', db = {}, day = today(), screen = !classic&&location.hash==='#reports'?'Reports':'Home', section = 'Overview', range = 30, calMode = 'Month', query = '', accountFilter = '', expanded = '', clockDay = today(), cloud = null, pending = 0, opening = false;
const id = () => crypto.randomUUID(), esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const pct = v => v == null ? '—': Math.round(v)+'%', num = v => v == null ? '—': Number.isFinite(+v) ? Number((+v).toFixed(2)).toLocaleString('en-US'): '∞', cash = v => v == null ? '—': new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'}).format(v);
const prefix = () => 'valdraex.v1.'+scope+'.';
function load(){
  db = {};
  for (const k of Object.keys(localStorage))if (k.startsWith(prefix()))db[k.slice(prefix().length)] = JSON.parse(localStorage.getItem(k))
}
function put(key, val){
  const previous = db[key];
  localStorage.setItem(prefix()+key, JSON.stringify(val));
  db[key] = val;
  if (cloud){
    pending++;
    cloud.save(key,val,previous).then(()=>{syncIssue=false}).catch(e=>{syncIssue=true;report(e)}).finally(() => {pending--;const status=document.querySelector('.top .dot')?.parentElement;if(status&&cloud&&!pending)status.innerHTML='<span class="dot"></span>'+(syncIssue?'Sync paused':'Cloud workspace')})
  }
}
function report(e){
  notice(e.message || String(e))
}
let syncIssue=false;
let toastTimer,sortTrades='Newest';
function notice(s){
  const el = document.querySelector('#toast');
  el.textContent = s;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.textContent = '', s === 'Saved' ? 1750 : 6000)
}
function reminderBanner(title, time){
  const alert = document.querySelector('#reminderBanner');
  const item = document.createElement('div');
  item.className = 'reminder-banner';
  item.innerHTML = '<div class="reminder-symbol">'+icon('Bell')+'</div><div><small>'+esc(time)+' IST · Reminder</small><strong>'+esc(title)+'</strong></div>'+
    '<button class="glass-button" type="button" aria-label="Dismiss reminder">×</button>';
  item.querySelector('button').onclick = () => item.remove();
  alert.prepend(item);
  if (alert.children.length > 3)alert.lastElementChild.remove();
}
const list = type => Object.entries(db).filter(([k]) => k.startsWith(type+'~')).map(([, v]) => v);
const rawDays=()=>Object.fromEntries(list('day').map(d=>[d.key,d]));
const corrections=k=>list('correction').filter(c=>c.date===k&&c.value!=='Original');
const daily=k=>adjusted(db['day~'+k],corrections(k));
const days=()=>{
  const edits=Object.groupBy(list('correction').filter(c=>c.value!=='Original'),c=>c.date);
  return Object.fromEntries(list('day').map(d=>[d.key,adjusted(d,edits[d.key]||[])]));
};
const prefs = () => db.prefs || {threshold: 80, first: today(), theme: 'Dark', active: '', reminders: []};
function tmpl(){
  if (db.template)return db.template;
  return template();
}
function ensure(){
  if (!db.prefs)put('prefs', prefs());
  const last = list('day').map(d => d.key).filter(k => k <= today()).sort().at(-1);
  for (let k = last ? offset(last, 1): today();k <= today();k = offset(k, 1)){
    if(cloud?.recordTask){cloud.refresh();return}
    const d = timedDay(k, tmpl(), prefs().threshold,{daily:prefs().scoring!=='Timed credit',kind:db['schedule~'+k]?.kind,weighted:prefs().weighting==='Weighted',late:Number(prefs().lateCredit??75)});
    d.kind=db['schedule~'+k]?.kind || 'Scheduled';
    // Scheduled rest and market holidays are part of the date snapshot.
    if (!d.groups.length)d.kind = 'Rest';
    put('day~'+k, d)
  }
}
const rec = () => daily(day), persistDay = d => {
  if (d.key > today())throw Error('This day has not started.');
  put('day~'+d.key, d)
};
function init(){
  load();
  ensure();
  render()
}
const navs = ['Home','Protocols','Trading','Calendar','Profile'];
const extraNavs = ['Analytics','Journal','Fitness','Voyage'];
const navLabel = n => ({Home:'Dashboard',Profile:'Growth',Trading:'Trading journal',Voyage:'Voyage map'})[n] || n;
// Atlas order mirrors scripts/haki/insignia.cjs.
const relicKeys=['Home','Protocols','Trading','Calendar','Analytics','Journal','Fitness','Profile',
  'Voyage','Bell','Gear','Images','Flame','Trophy','CircleCheck','Anchor',
  'Sunrise','GraduationCap','Sun','Sunset','Target','LockKeyhole','BookOpen','Moon',
  'Clock3','Pen','CalendarCheck','CalendarRange','SlidersHorizontal','Flag','Star','Hourglass'];
const icon = key => {
  const i=relicKeys.indexOf(key==='Ship'?'Voyage':key==='ChartCandlestick'?'Trading':key);
  if(i===-1)return symbols[key];
  return '<i class="ico relic '+(i>=16?'emblem ':'')+'relic-'+key+'" aria-hidden="true" style="background-position:'+(i%4*100/3)+'% '+(Math.floor(i/4)%4*100/3)+'%"></i>';
};
const button = (label, act, arg = '', cls = '') => '<button class="'+cls+'" data-act="'+act+'" data-arg="'+esc(arg)+'">'+label+'</button>';
const card = (title, body, action = '') => '<section class="card"><header><h2>'+title+'</h2>'+action+'</header>'+body+'</section>';
const rolling = (text,from) => {
  const match = /^(\d+)(%|d)$/.exec(text);
  const start=Number.isFinite(from)?from:lastPage!==screen?0:match?.[1];
  return match ? '<vx-counter data-value="'+match[1]+'" data-unit="'+match[2]+'" data-start="'+start+'">'+text+'</vx-counter>' : text;
};
const metric = (label, val, glyph) => '<div><small>'+(glyph ? icon(glyph) : '')+label+'</small><div class="big">'+(glyph?rolling(val):val)+'</div></div>';
const line = (label, val) => '<div class="metricline line"><span>'+label+'</span><b>'+val+'</b></div>';
const empty = s => '<p class="empty">'+s+'</p>';
const tabs = (values, active, act) => '<div class="tabs">'+values.map(v => button(v, act, v, v === active ? 'active': '')).join('')+'</div>';
const dateTitle = k => new Date(k+'T12:00Z').toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'});
const journal = () => list('trade').filter(liveTrade), accounts = () => list('account'), selected = () => accounts().find(a => a.id === prefs().active) || accounts()[0];
const times=(g,k)=>{const {start,end}=windowFor(g,k);return [istTime(new Date(start)),istTime(new Date(end))]};
const average = rows => rows.length ? rows.reduce((s, r) => s+r.v, 0)/rows.length: null;
function periods(){
  const k = today(), currentDays=history(days(),prefs().first,k),rows=currentDays.filter(r=>r.k<k);
  return {
    rows,
    week: average(currentDays.filter(r => r.k >= offset(k, -((weekday(k)+6)%7)))),
    month: average(currentDays.filter(r => r.k.startsWith(k.slice(0, 7)))),
    ...streak((!db['day~'+k].rules || evaluateDay(db['day~'+k]).groups.every(g=>g.closed||g.done===g.count)) && score(db['day~'+k]) >= db['day~'+k].threshold ? [...rows, {pass: true}]: rows)
  }
}
function progress(g, d){
  return g.tasks.filter(t => d.states[t.id] !== 'N/A').reduce((a, t) => [a[0]+Number(d.states[t.id] === 'Done'), a[1]+1], [0, 0])
}
function heat(){
  const records=days();
  return '<div class="heat">'+
    Array.from({length: 56}, (_, i) => {
    const k = offset(today(), i-55), d = records[k], s = score(d);
    const label=k+' · '+(d?.kind==='Rest'?'Rest':d?pct(s):'No record');
    return '<button data-act="openDate" data-arg="'+k+'" aria-label="'+label+'" title="'+label+'" class="cell '+(k === today() ? 'today ': '')+(
      d && s !== null ? s >= d.threshold ? 'done': s>0 ? 'partial': '': k >= prefs().first && k<today() && !d ? 'miss': '')+
      '"></button>'
  }).join('')+
    '</div>'
}
const homeModules = {
  protocols: 'Protocols', next: 'Up next', consistency: 'Consistency', trading: 'Trading',
  fitness: 'Fitness', journal: 'Journal', goals: 'Goals',
};
function moduleOrder(){
  return [...new Set([...(prefs().homeOrder || []), ...Object.keys(homeModules)])].filter(key => key in homeModules);
}
function phase(){
  const hour = Number(istTime(new Date(clockNow())).slice(0, 2));
  if (hour >= 6 && hour < 12)return 'morning';
  if (hour >= 12 && hour < 17)return 'afternoon';
  if (hour >= 17 && hour < 21)return 'evening';
  return 'night';
}
const scenes = {dawn:'Gear Five',zoro:'Zoro',crew:'Straw Hats',voyage:'Grand voyage',auto:'Time of day', alpenglow:'Alpenglow', waikato:'Waikato', chamonix:'Chamonix', ridges:'Twilight', stars:'Starlight'};
function updateScene(){
  if(!classic)return;
  const current = phase();
  const choice = prefs().scene || 'dawn';
  const scene = choice === 'auto'
    ? {morning:'waikato', afternoon:'chamonix', evening:'alpenglow', night:'stars'}[current] : choice;
  if (document.body.dataset.scene !== scene)document.body.dataset.scene = scene;
  const hello = document.querySelector('#greeting');
  const greeting = 'Good '+(current === 'night' ? 'evening' : current)+', ';
  const name = prefs().name||'Captain';
  if (hello && hello.textContent !== greeting+name)hello.innerHTML=greeting+'<em>'+esc(name)+'</em>';
}
function chooseScene(){
  dialog('Backgrounds', '<div class="scene-grid">'+Object.entries(scenes).map(([key,name]) =>
    '<button type="button" data-scene="'+key+'" aria-pressed="'+((prefs().scene || 'dawn') === key)+'">'+
    (key === 'auto' ? icon('Sunset') : '')+name+icon('Check')+'</button>').join('')+'</div>'+
    '<button type="button" data-replay>Replay welcome screen</button><small>Time of day follows India time.</small>', null, () => {
      modal.querySelector('[data-replay]').onclick=()=>{modal.close();showCover()};
      modal.querySelector('.scene-grid').onclick = e => {
        const choice = e.target.closest('button');
        if (!choice)return;
        setPref({scene:choice.dataset.scene});
        modal.close();
        render();
      };
    });
}
const protocolIcons = new Map(Object.entries({Morning:'Sunrise','Study & Work':'GraduationCap','Evening Reset':'Sunset','Night Reading':'Moon','Study & growth':'GraduationCap',
  Afternoon:'Sun','Pre-market':'Target',Trading:'ChartCandlestick','Post-market':'BookOpen',Night:'Moon'}));
const protocolIcon = name => protocolIcons.get(name) || 'Protocols';
function home(){
  const d = db['day~'+today()], s = score(d), p = periods(), gs = d.groups.filter(g => applicable(d, g)), [done, total] = gs.reduce((a, g) => progress(g, d).map((n, i) => a[i]+n), [0, 0]), a = selected(), ts = journal().filter(t => a && t.account === a.id && t.date === today());
  const result=evaluateDay(d), route=voyage(rawDays(),journal());
  const hero = '<section class="hero discipline-hero">'+
    '<button class="scorebox" data-act="formula"><span class="dial '+tone(s)+'" style="--arc:'+((s||0)*3.6)+'deg"><b>'+rolling(pct(s),priorScore)+'</b></span><span><strong>Daily discipline</strong><small>'+done+' / '+total+' complete</small><small>'+(d.kind==='Rest'?'Rest day':result.final?'Final score':'Provisional')+'</small></span></button><div class="measures">'+
    metric('This week', pct(p.week), 'CalendarCheck')+
    metric('This month', pct(p.month), 'CalendarRange')+
    metric('<span><span class="streak-detail">Current </span>Streak</span>', p.current+'d', 'Flame')+
    metric('Best streak', p.best+'d', 'Trophy')+
    '</div></section>';
  const order=g=>{const x=evaluateGroup(d,g);return x.done===x.count?3:x.closed?2:x.active?0:1};
  const schedule = gs.slice().sort((a,b)=>order(a)-order(b)).map(g => {
    const [n, t] = progress(g, d);
    const glyph = protocolIcon(g.name), info=evaluateGroup(d,g);
    return button('<span class="tile '+glyph+'">'+icon(glyph)+'</span><span><strong>'+esc(g.name)+'</strong><small>'+
      esc(times(g, d.key).join(' – '))+'</small></span>'+statusLabel(info,true)+
      '<small>'+n+' / '+t+'</small>'+icon('ChevronRight')+'<i aria-hidden="true" class="protocol-progress" style="--portion:'+(t?n/t:0)+'"></i>', 'group', g.name, 'protocol'+(info.active&&n<t?' in-window':''))
  }).join('');
  const jump = (dest,label='Open') => button(label+icon('ChevronRight'),'nav',dest,'jump');
  const modules = {
    protocols: card('Today’s protocols', schedule || empty('Rest day'), jump('Protocols','View all')),
    goals: card(icon('Target')+'Goals & milestones', goalList(), button(icon('Plus')+' Goal', 'goal')),
    trading: card(icon('Trading')+'Trading desk', line('4H bias',esc(list('plan').find(p=>p.account===a?.id && p.period==='Daily' && p.date===today())?.bias||db['premarket~'+today()]?.bias||'Not recorded'))+(a ? line('Account',esc(a.status||'Active'))+line('Daily limit',cash(a.size*a.daily/100))+ '<h3>'+esc(a.name)+'</h3>'+line('Today’s net P&L', stats(ts).observed?cash(stats(ts).sum):'—')+line('Risk remaining', cash(risk(a, ts, today()).left))+line('Rule adherence', pct(adherence(ts))): empty('Add an account to track risk and execution.')), button(a ? 'Open': 'Add account', a ? 'desk': 'account')),
    consistency: card(icon('Analytics')+'Consistency', heat()+'<div class="heat-key"><small>Last 56 days</small><small><i class="partial"></i>Partial <i class="done"></i>Target met</small></div>',jump('Analytics','Details')),
    next: card(icon('Clock3')+'Up next','<div id="upNext" data-minute="'+istTime(new Date(clockNow()))+'">'+upcoming()+'</div>',jump('Calendar','Calendar')),
    fitness: card(icon('Fitness')+'Fitness', fitnessSummary(), jump('Fitness')),
    journal: card(icon('Journal')+'Personal journal', d.note ? '<p>'+esc(d.note.slice(0, 140))+'</p>': empty('Capture a thought or start your daily reflection.'), button(icon('Pen')+' Write', 'entry')),
  };
  const ordered = moduleOrder().filter(k => !prefs().hiddenModules?.includes(k));
  return hero+(prefs().progression==='Off'?'':routeStrip(route))+'<div class="home-modules">'+ordered.map(k => '<div data-module="'+k+'">'+modules[k]+'</div>').join('')+'</div>'
}
function protocol(){
  const d = rec();
  if (!d)return empty('No saved protocol snapshot for this date.');
  const dated=day!==today();
  const tools=dated?button(icon('Pen')+'Correct record','correct'):
    button(icon('Pen')+'Routine editor','template')+button(icon('CalendarRange')+'Schedule','nav','Calendar');
  return '<div class="routine-tools"><b>'+esc(d.kind)+'</b><div class="actions">'+tools+button(icon('Trophy')+'Scoring','formula')+'</div></div>'+
    (d.corrected?card('Manual corrections',line('Original score',pct(score(db['day~'+day])))+line('Adjusted score',pct(score(d)))+corrections(day).map(c=>line(esc(c.name)+' · '+esc(c.value),esc(c.reason))).join('')):'')+
    d.groups.filter(g=>applicable(d,g)).map(g=>{
      const info=evaluateGroup(d,g), locked=!info.active||!d.rules;
      return '<details class="quest" '+(expanded===g.name?'open':'')+'><summary><span>'+icon(protocolIcon(g.name))+esc(g.name)+'</span>'+statusLabel(info)+icon('ChevronRight')+
        '<small>'+times(g,day).join(' – ')+' IST <progress aria-label="Tasks completed" value="'+info.done+'" max="'+(info.count||1)+'"></progress>'+info.done+' / '+info.count+'</small></summary>'+
        '<div class="quest-detail"><small>'+ (info.closed?'Chapter closed · ':'')+info.missed+' missed · '+info.late+' late · '+pct(info.total?100*info.earned/info.total:null)+' earned</small>'+
        info.tasks.map(t=>{
          const v=d.states[t.id]||'Incomplete',done=v==='Done',disabled=locked||done||v==='N/A';
          const status=t.state==='missed' && v!=='Skipped'?'Missed':v;
          const stamp=t.at?istTime(new Date(t.at))+' IST · '+(t.state==='late'?'Late ':'On time ')+t.credit+'%':status;
          return '<div tabindex="-1" data-task-id="'+esc(t.id)+'" class="task '+t.state+'">'+(disabled?icon(done?'CircleCheck':info.closed?'LockKeyhole':'Clock3'):button('<span class="sr">Complete '+esc(t.name)+'</span>','check',t.id,'check'))+
            '<span>'+esc(t.name)+(t.priority==='High'?' <small class="gold">High priority</small>':'')+'</span>'+
            (disabled?'<small>'+esc(stamp)+'</small>':'<select aria-label="Status for '+esc(t.name)+'" data-state="'+esc(t.id)+'">'+opts(['Incomplete','Done','Skipped','Missed'],v)+'</select>')+'</div>'
        }).join('')+'</div></details>'
    }).join('')+
    card('Daily reflection',esc(d.note)||empty('No reflection recorded.'),button('Write entry','reflect',day))
}
const opts = (arr, v) => arr.map(s => '<option '+(String(s) === String(v) ? 'selected': '')+' value="'+esc(s)+'">'+esc(s)+'</option>').join('');
const adherence = ts => {
  const rated = ts.filter(t => t.rules);
  return rated.length ? 100*rated.filter(t => t.rules === 'Followed').length/rated.length: null
};
function goalList(){
  return list('goal').filter(g=>g.status!=='Archived').sort((a, b) => a.deadline.localeCompare(b.deadline)).map(g => '<div class="spread line"><div><b>'+esc(g.name)+'</b><br><small>'+esc(g.category)+' · '+esc(g.deadline)+' · '+num(g.progress)+' / '+num(g.target)+'</small></div>'+
    button(+g.progress>=+g.target?'Completed':'Update', 'goal', g.id)+
    '</div>').join('') || empty('Set a milestone with a target and deadline.')
}
let deskDate='', reviewQuestion='Did I follow the plan?', bluntReview=false, allDates=false;
const dateAtDesk=()=>deskDate||today();
const deskAccount=()=>accounts().find(a=>a.id===accountFilter)||selected();
const allEntries=()=>list('trade').filter(t=>!t.deleted);
const accountPlans=()=>list('plan').filter(p=>p.account===deskAccount()?.id);
const scopedRows=()=>allEntries().filter(t=>t.account===deskAccount()?.id);
const dayRows=()=>scopedRows().filter(t=>t.date===dateAtDesk());
const planForDate=()=>accountPlans().find(p=>p.period==='Daily' && p.date===dateAtDesk());
function trading(){
  const a=deskAccount(), date=dateAtDesk(), plan=planForDate();
  const nav=[['Overview','Overview'],['Premarket','Plans'],['Trades','Journal'],['Execution review','Review']];
  const header='<div class="desk-tools"><label>Trading account<select id="deskAccount">'+(a?accountOptions(a.id):'<option>No account yet</option>')+'</select></label>'+
    field('deskDate','Trading date · IST',date,'date','id="deskDate" required')+
    button('Account settings','section','Accounts')+'</div><div class="tabs desk-tabs">'+nav.map(([k,v])=>button(v,'section',k,k===section?'active':'')).join('')+'</div>';
  if(section==='Accounts')return header+legacyTrading();
  if(!a)return header+card('Set up your trading journal',empty('Add an account to start a plan and record risk in its currency.'),button('Add account','account','','primary'));
  if(section==='Premarket')return header+card('Plans & playbook',accountPlans().sort((a,b)=>b.date.localeCompare(a.date)).map(p=>line(esc(p.period+' · '+p.date+' · '+p.instrument),button('Open','editPlan',p.id)+(p.period==='Daily'?'':button('Use for this day','usePlan',p.id))+(p.decision==='No trade'?'':button('Log trade','fromPlan',p.id)))).join('')||empty('No plans saved for this account.'),button('New plan','editPlan','','primary'))+card('Earlier premarket notes',list('premarket').map(p=>line(esc(p.date+' · '+(p.bias||'')),button('Open','premarket',p.date))).join('')||empty('No earlier notes.'),button('Premarket note','premarket',date));
  if(section==='Trades')return header+legacyTrading();
  if(section==='Execution review')return header+reviewDesk();
  const daily=dayRows().filter(liveTrade),s=stats(daily);
  const summary=[['Observed balance',cash(numeric(a.balance))],['Observed equity',cash(numeric(a.equity))],['Risk remaining',cash(risk(a,journal(),date).left)],['Realized net P&L',daily.some(t=>net(t)!==null)?cash(s.sum):'—'],['Day discipline',pct(score(db['day~'+date]))]];
  return header+'<div class="desk-metrics">'+summary.map(([l,v])=>metric(l,v)).join('')+'</div>'+card('Session plan',plan?'<h3>'+esc(plan.instrument)+' · '+esc(plan.bias)+'</h3><p>'+esc(plan.trigger||plan.noTradeReason||'No trigger recorded.')+'</p>':empty('Choose the setup and invalidation before the session.'),plan?(plan.decision==='No trade'?button('Open no-trade plan','editPlan',plan.id):button('Log trade from plan','fromPlan',plan.id,'primary')):button('Plan this session','editPlan','','primary'))+
    card('Recent entries','<div id="tradeRows">'+tradeRows(5)+'</div>',button('Log trade','trade'))+
    '<details><summary>Account data & imports</summary>'+line('Last observation',esc(a.observations?.at(-1)?.at||'No timestamp recorded'))+line('Floating P&L','Unavailable · no live feed')+line('MT5','Bridge disconnected')+button('Import broker CSV','csvImport')+'</details>';
}
const planInputs=[['readiness','Emotional readiness'],['primaryScenario','Primary scenario'],['alternateScenario','Alternative scenario'],['rth','RTH perspective and gaps'],['instrument','Instrument'],['news','Economic events'],['structure','1H structure'],['poi','15M point of interest'],['trigger','1M entry trigger'],['liquidity','Liquidity target'],['invalidation','Invalidation'],['entry','Planned entry'],['stop','Stop'],['target','Primary target'],['targets','Additional targets'],['budget','Risk budget (USD)'],['bull','Bullish scenario'],['bear','Bearish scenario'],['neutral','Neutral scenario'],['noTradeReason','Stand-aside reason']];
const nyInputs=[['bsl','Nearest unswept RTH BSL'],['ssl','Nearest unswept RTH SSL'],['rthHigh','Current RTH high'],['rthLow','Current RTH low'],['prevHigh','Previous RTH high'],['prevLow','Previous RTH low'],['ndog','NDOG'],['nwog','NWOG'],['org','Opening range gap'],['ce','Consequent encroachment'],['smt','SMT'],['sweep','Sweep'],['displacement','Displacement'],['fvg','FVG / inversion']];
function draftForm(key){
  const f=modal.querySelector('form');
  f.addEventListener('input',()=>{const data=Object.fromEntries([...new FormData(f)].filter(([,v])=>typeof v==='string'));localStorage.setItem(key,JSON.stringify(data))});
}
function editPlan(k,base){
  const a=deskAccount();if(!a)return account();
  const key='valdraex.journal-drafts.'+scope+'.plan.'+a.id+'.'+(k||dateAtDesk()),draft=JSON.parse(localStorage.getItem(key)||'{}');
  const p={id:id(),account:a.id,date:dateAtDesk(),period:'Daily',session:'New York',...(base?{...base,id:id(),date:dateAtDesk(),period:'Daily'}:{}),...db['plan~'+k],...draft};
  const inputs=fields=>fields.map(([n,label])=>field(n,label,p[n],'text',n==='instrument'?'required':'')).join('');
  dialog(k?'Edit plan':'Session plan','<div class="fields">'+sel('period','Plan type',['Daily','Weekly','Playbook'],p.period)+field('date','Trading date',p.date,'date','required')+sel('session','Session',['New York','London','Asia','Other'],p.session)+sel('bias','4H bias',['Neutral','Bullish','Bearish'],p.bias)+sel('decision','Session decision',['Seek setup','No trade'],p.decision)+inputs(planInputs)+'</div><details><summary>New York levels & confirmations</summary><div class="fields">'+inputs(nyInputs)+'</div></details>'+fileField('chart','Annotated plan chart')+photo(p.chart)+area('annotation','Chart notes',p.annotation),async v=>{
    if(v.decision==='No trade'&&!v.noTradeReason.trim())throw Error('Record the reason for standing aside.');
    const owner=scope,chart=await imageStore(v.chart,p.chart);if(scope!==owner)throw Error('Workspace changed.');
    put('plan~'+p.id,{...p,...v,chart,version:2,updatedAt:new Date().toISOString()});localStorage.removeItem(key);
  },()=>draftForm(key));
}
function tradeDetails(k){
  const t=db['trade~'+k];if(!t)return;
  dialog(t.instrument+' · '+(t.kind||'Actual'),line('Account',esc(db['account~'+t.account]?.name))+line('Trading date',esc(t.date))+
    line('Net realized P&L',cash(net(t)))+line('Original all-in risk',cash(t.risk))+line('Realized R',num(t.risk>0&&net(t)!==null?net(t)/t.risk:null))+
    line('Execution',esc(t.direction||'—')+' · '+num(t.qty)+' '+esc(t.unit||'size units'))+line('Rule adherence',esc(t.rules||'Unassessed'))+
    (t.planSnapshot?line('Original trigger',esc(t.planSnapshot.trigger)):'')+
    '<p>'+esc(t.lesson||'No lesson recorded.')+'</p>'+photo(t.before)+photo(t.after)+'<button type="button" id="editExecution">Edit execution</button>',null,()=>{modal.querySelector('#editExecution').onclick=()=>trade(k)});
  modal.classList.add('trade-drawer');
}
function importBroker(){
  const a=deskAccount();if(!a)return account();
  dialog('Import broker CSV','<p>Import closed executions for '+esc(a.name)+'. Required columns: ticket, date, instrument, net. Optional: time (IST), direction, setup. Net is already after costs in USD.</p><label>CSV file<input type="file" name="csv" accept=".csv,text/csv" required></label>',async v=>{
    const rows=csvRows(await v.csv.text()),owner=scope,seen=new Set(),batch=[];
    for(const row of rows){if(row.kind&&!['Actual','Unplanned'].includes(row.kind))continue;if(row.account&&row.account!==a.id)throw Error('This CSV contains a different account. Select a single-account export.');const unique=a.id+'|'+row.ticket;if(seen.has(unique))continue;seen.add(unique);
      const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(unique));const rid='mt-'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
      if(db['trade~'+rid]||list('trade').some(t=>t.account===a.id&&(t.id===row.ticket||t.brokerTicket===row.ticket)))continue;
      batch.push({id:rid,version:2,kind:'Actual',account:a.id,date:row.date,time:row.time,instrument:row.instrument,direction:row.direction,model:row.setup,pnl:row.net,netValue:+row.net,fees:0,risk:null,brokerTicket:row.ticket,updatedAt:new Date().toISOString()});
    }
    if(owner!==scope)throw Error('Workspace changed.');
    for(const t of batch)put('trade~'+t.id,t);
    if(!batch.length)throw Error('No new live tickets for this account.');
  });
}
function reviewDesk(){
  const date=dateAtDesk(),rows=dayRows().filter(liveTrade),all=scopedRows().filter(liveTrade),s=stats(rows);
  const weeks=periods(),reviewed=rows.filter(t=>t.rules),bad=rows.filter(t=>t.rules==='Violated'),losses=rows.filter(t=>t.rules==='Followed'&&net(t)<0);
  const links=ts=>ts.map(t=>button(esc(t.instrument+' '+(t.time||t.date)),'trade',t.id)).join(' ');
  let answer;
  if(reviewQuestion==='Compare weeks'){
    const monday=offset(date,-((weekday(date)+6)%7)),cur=all.filter(t=>t.date>=monday&&t.date<=date),prior=all.filter(t=>t.date>=offset(monday,-7)&&t.date<=offset(date,-7));
    answer=stats(cur).observed&&stats(prior).observed?'Week to date '+cash(stats(cur).sum)+' vs '+cash(stats(prior).sum)+' for the same days last week. '+links([...cur,...prior]):'Both weeks need observations before a comparison is possible.';
  }else if(reviewQuestion==='Costliest mistakes'){
    const totals=new Map();for(const t of bad.filter(t=>t.mistake&&t.risk>0&&net(t)<0))totals.set(t.mistake,(totals.get(t.mistake)||0)+net(t)/t.risk);
    answer=[...totals].sort((a,b)=>a[1]-b[1]).map(([m,r])=>esc(m)+' · '+num(r)+'R').join('<br>')||'No tagged losing violations with a known original risk.';answer+=' '+links(bad);
  }else{const linked=rows.filter(t=>t.planSnapshot&&t.rules);answer=linked.length?linked.filter(t=>t.rules==='Followed').length+' of '+linked.length+' linked executions were marked rule-following. '+links(linked):'Insufficient evidence. Link an execution to a plan and record rule adherence.'}
  const matched=rows.filter(t=>t.planSnapshot).map(t=>{const p=t.planSnapshot,delta=numeric(p.entry)!==null&&numeric(t.entry)!==null?t.entry-p.entry:null;
    const replay=list('pair').find(x=>x.trade===t.id);return '<div class="compare-grid"><article><small>PLANNED</small><h3>'+esc(p.instrument)+'</h3>'+esc(p.trigger)+photo(p.chart)+'</article><article><small>ACTUAL</small><h3>'+cash(net(t))+'</h3>Entry deviation '+num(delta)+' · risk '+cash(t.risk)+' · '+num(t.risk>0&&net(t)!==null?net(t)/t.risk:null)+'R<p>'+esc(t.rules)+' · '+esc(t.lesson)+'</p>'+photo(t.after||t.before)+'</article><article><small>BACKTESTED</small><h3>'+num(replay?+replay.r:null)+' R</h3>'+esc(replay?.plan||'No paired replay')+photo(replay?.image||t.backtest)+'</article></div>'}).join('');
  const breakdown=['model','instrument','session','mistake'].map(k=>'<details><summary>By '+(k==='model'?'setup':k)+'</summary>'+Object.entries(Object.groupBy(rows,t=>t[k]||'Unspecified')).map(([v,ts])=>line(esc(v),cash(stats(ts).observed?stats(ts).sum:null)+' · '+ts.length+' entries')).join('')+'</details>').join('');
  return card('Execution review',matched||empty('Link an actual trade to a plan to compare the original entry, risk and chart.'),button('Pair a replay','pair'))+
    card('Journal assistant',tabs(['Did I follow the plan?','Costliest mistakes','Compare weeks'],reviewQuestion,'askReview')+'<p>'+answer+'</p>'+button(bluntReview?'Hide correction':'Accountability feedback','blunt')+(bluntReview?'<p>'+ (bad.length?'Write the violated rule into the next plan’s entry trigger.':'Record the trigger and rule outcome on your next execution.')+'</p>':''))+
    card('Performance · '+esc(date),line('Closed sample',s.count)+line('Win rate',pct(s.win))+line('Profit factor',num(Number.isFinite(s.pf)?s.pf:null))+line('Expectancy · average realized R',num(s.r))+line('Recorded drawdown',cash(s.count?s.dd:null))+line('Profitable violations',bad.filter(t=>net(t)>0).length)+line('Rule-following losses',losses.length)+line('Rule assessments',reviewed.length)+spark(s.curve)+breakdown+'<small>Curve shows cumulative net P&L. Profit factor divides gross winning net results by gross losing net results. R uses frozen initial risk.</small>')+
    card('Discipline history',heat()+line('This week',pct(weeks.week))+line('This month',pct(weeks.month)))+
    card('Replay journal',list('pair').filter(p=>p.account===deskAccount()?.id||scopedRows().some(t=>t.id===p.trade)||(!p.account&&!p.trade&&accounts().length===1)).map(pairView).join('')||empty('No linked backtests.'));
}

function legacyTrading(){
  return (section === 'Accounts' ? card('Trading accounts', accounts().map(a => '<div class="line spread"><div><b>'+esc(a.name)+'</b><br><small>'+esc(a.firm)+' · '+esc(a.stage)+' · '+cash(a.size)+'</small></div>'+button('Edit', 'account', a.id)+'</div>'+
    accountMetrics(a)).join('') || empty('Create your first account.'), button('+ Account', 'account')): card('Trade journal', '<div class="fields"><label>Search<input id="query" value="'+esc(query)+
    '" placeholder="Instrument, setup or lesson"></label><label>Date filter<select id="deskRange">'+opts(['Selected day','All dates'],allDates?'All dates':'Selected day')+'</select></label><label>Sort<select id="tradeSort">'+opts(['Newest','Oldest','Net P&L'],sortTrades)+'</select></label></div><div id="tradeRows">'+
    tradeRows()+
    '</div>', button('+ Trade', 'trade'))+
    (list('trade').some(t=>t.deleted&&t.account===deskAccount()?.id)?'<details><summary>Removed trades</summary>'+list('trade').filter(t=>t.deleted&&t.account===deskAccount()?.id).map(t=>line(esc(t.date+' · '+t.instrument),button('Restore','restoreTrade',t.id))).join('')+'</details>':'')+
    '<div class="actions sub">'+
    button('Import CSV','csvImport')+button('Export CSV','deskExport')+button('Record no-trade day', 'noTrade')+(
    db['day~'+today()].noTrade ? '<small>Recorded for today</small>': '')+
    '</div>')
}
function accountMetrics(a){
  const s = stats(journal().filter(t => t.account === a.id));
  return '<small>Manual records · USD</small>'+
    line('Observed equity', a.equity !== '' && a.equity != null ? cash(+a.equity): '—')+
    line('Observed balance', a.balance !== '' && a.balance != null ? cash(+a.balance): '—')+
    line('Net P&L', s.observed ? cash(s.sum) : '—')+
    line('Closed P&L drawdown', s.count ? cash(s.dd) : '—')+
    line('Daily loss limit',cash(a.size*a.loss/100))+line('Daily budget left', cash(risk(a, journal(), today()).left))+
    line('Payouts recorded', a.payouts !== '' && a.payouts != null ? cash(+a.payouts) : '—')+
    line('Drawdown buffer · estimate', a.equity!=null&&a.equity!==''?cash(+a.equity-drawdownFloor(a)):'—')+
    line('Status · target',esc(a.status||'Active')+' · '+(a.target?esc(a.target)+'%':'—'))+
    (a.payoutsLog?.length?'<details><summary>Payout history</summary>'+a.payoutsLog.map(p=>line(esc(p.date),cash(p.amount))).join('')+'</details>':'')+
    line('Win rate · average R / expectancy', pct(s.win)+' · '+num(s.r))+
    (a.observations?.length ? '<details><summary>Equity history</summary>'+
      a.observations.slice().reverse().map(o => line(esc(today(new Date(o.at))),cash(o.equity))).join('')+'</details>' : '');
}
function premarket(k){
  const p = db['premarket~'+k] || {date:k};
  dialog('Premarket plan',
    '<div class="fields">'+field('date','Session date',p.date,'date','required')+
    field('bias','4H directional bias',p.bias)+field('structure','1H order flow and structure',p.structure)+
    field('levels','15M points of interest',p.levels)+field('liquidity','Draw on liquidity',p.liquidity)+field('smt','SMT divergence',p.smt)+
    field('limit','Maximum risk (%)',p.limit,'number','min="0" max="100" step=".01"')+'</div>'+
    area('checklist','1M execution checklist',p.checklist)+
    area('news','Economic calendar · events and times (manual)',p.news)+area('primary','Primary scenario',p.primary)+area('alternate','Alternative scenario',p.alternate),
    v => put('premarket~'+v.date,v));
}
const accountOptions = v => accounts().map(a => '<option value="'+esc(a.id)+'" '+(a.id === v ? 'selected': '')+'>'+esc(a.name)+'</option>').join('');
function tradeRows(limit){
  const rows = scopedRows().filter(t => (allDates || t.date===dateAtDesk()) && [t.instrument, t.model, t.lesson, t.date].join(' ').toLowerCase().includes(query.toLowerCase())).sort((a,b)=>sortTrades==='Net P&L'?(net(b)??-Infinity)-(net(a)??-Infinity):(sortTrades==='Oldest'?-1:1)*(b.date+b.time).localeCompare(a.date+a.time));
  if(!rows.length)return empty('No matching trades.');
  const body=rows.slice(0,limit??rows.length).map(t=>{
    const result=net(t),cls=result>0?'gain':result<0?'loss':'';
    return '<tr><th scope="row">'+button(esc(t.instrument),'tradeDetails',t.id,'entry-name')+'<small>'+esc(t.kind||'Actual')+'</small></th>'+
      '<td>'+esc(t.date)+'<small>'+esc(t.time?t.time+' IST':'Time unrecorded')+'</small></td>'+
      '<td>'+esc(t.direction||'—')+'<small>'+esc([t.qty,t.unit].filter(Boolean).join(' '))+'</small></td>'+
      '<td class="'+cls+'">'+(result>0?'+':'')+cash(result)+'</td><td>'+esc(t.rules||'Unassessed')+'</td>'+
      '<td><div class="actions">'+button('Edit','trade',t.id)+button(icon('Trash2')+'<span class="sr">Delete trade</span>','deleteTrade',t.id,'round')+'</div></td></tr>';
  }).join('');
  return '<table class="journal-table"><thead><tr>'+['Instrument','Execution date','Position','Net realized','Rules','Actions'].map(l=>'<th scope="col">'+l+'</th>').join('')+'</tr></thead><tbody>'+body+'</tbody></table>';
}
function pairView(p){
  const t = journal().find(t=>t.id===p.trade);
  const r = t && t.risk>0 && net(t) !== null ? net(t)/t.risk: null;
  return '<div class="line"><div class="pair"><article><small>ACTUAL</small><h3>'+esc(t?.instrument || (p.trade?'Removed trade':'Missed setup'))+'</h3>'+num(r)+' R<p>'+esc(t?.lesson || '')+'</p>'+
    photo(t?.after || t?.before)+
    '</article><article><small>BACKTEST</small><h3>'+
    esc(p.model)+
    '</h3>'+
    num(+p.r)+
    ' R<p>'+
    esc(p.plan)+
    '</p>'+
    photo(p.image||t?.backtest)+
    '</article></div>'+
    line('Rule adherence',esc(t?.rules||'Unrated'))+line('Execution accuracy · manual review',p.accuracy?esc(p.accuracy)+'%':'—')+line('Deviation',esc(p.deviation||'—'))+
    '<p>'+
    esc(p.lesson)+
    '</p>'+
    button('Edit review', 'pair', p.id)+button('Export PNG','shareReview',p.id)+
    '</div>'
}
function calendar(){
  const monthRecords=days(),milestones=voyage(rawDays(),journal()).milestones;
  const first = calMode === 'Week' ? offset(day, -((weekday(day)+6)%7)): day.slice(0, 7)+'-01', start = offset(first, -((weekday(first)+6)%7)), n = calMode === 'Week' ? 7: Math.ceil((((weekday(first)+6)%7)+new Date(Date.UTC(+first.slice(0, 4), +first.slice(5, 7), 0)).getUTCDate())/7)*7;
  const d = rec();
  const scheduled = db['schedule~'+day]?.kind;
  const grid = calMode === 'Day' ? '' : '<div class="calendar">'+
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => '<small>'+x+'</small>').join('')+
    Array.from({length: n}, (_, i) => {
    const k = offset(start, i), x = monthRecords[k];
    const rest = x?.kind === 'Rest' || db['schedule~'+k]?.kind === 'Rest';
    const missed = k < today() && k >= prefs().first && (!x || score(x) === 0);
    const tradesHere=journal().filter(t=>t.date===k && net(t)!=null);
    return button(k.slice(-2)+'<small>'+(rest ? 'Rest': missed ? 'Missed': x ? pct(score(x)): '—')+'</small>'+(tradesHere.length?'<small>'+cash(stats(tradesHere).sum)+'</small>':'')+(milestones.includes(k)?icon('Trophy'):''), 'date', k, tone(score(x))+' '+(k === day ? 'selected ': '')+(rest ? '' : missed ? 'calMiss' : x && score(x) !== null ? (score(x) >= x.threshold ? 'calDone': score(x)>0 ? 'calPartial': '') : ''))
  }).join('')+
    '</div>';
  return card('Calendar', '<div class="spread">'+button('‹ Previous', 'calJump', '-1')+'<b>'+esc(calMode === 'Day' ? dateTitle(day) : day.slice(0, 7))+'</b>'+button('Next ›', 'calJump', '1')+'</div>'+grid, tabs(['Month', 'Week', 'Day'], calMode, 'calMode'))+
    card(dateTitle(day), line('Discipline', pct(score(d)))+line('Closed trade P&L', journal().some(t=>t.date===day&&net(t)!=null)?cash(stats(journal().filter(t => t.date === day)).sum):'—')+line('Day type', esc(d?.kind || scheduled || 'No record'))+
    line('Goals due', esc(list('goal').filter(g => g.deadline === day).map(g => g.name).join(', ') || '—'))+
    (day>today()?tmpl().filter(g=>g.days.includes(weekday(day)) && scheduled!=='Rest' && applicable({kind:scheduled},g)).map(g=>line(esc(g.name),times(g,day).join(' – '))).join(''):'')+'<p>'+
    esc(d?.note || 'No reflection saved.')+
    '</p>'+
    '<div class="actions">'+journal().filter(t => t.date === day).map(t => button(esc(t.instrument), 'trade', t.id)).join('')+
    list('entry').filter(e => !e.deleted && e.date === day).map(e => button(esc(e.title || e.type), 'entry', e.id)).join('')+
    '</div>', d ? button('View protocols', 'datedProtocol'): day > today() ? button('Plan day', 'futureRest', day) : '')+
    card('Activities', activities(day).map(a => '<div class="line spread"><div><b>'+esc(a.title)+'</b><br><small>'+esc(a.time)+' IST</small></div>'+
      button('Edit','activity',a.id)+'</div>').join('') || empty('No custom activities for this date.'),button('Add activity','activity'));
}
function activities(date){
  return list('activity').filter(a => !a.deleted && a.date <= date &&
    (a.date === date || a.repeat === 'Daily' || (a.repeat === 'Weekly' && weekday(a.date) === weekday(date))))
    .sort((a,b) => a.time.localeCompare(b.time));
}
function upcoming(){
  const k = today(), d = db['day~'+k], now = istTime(new Date(clockNow()));
  const current = (d?.rules ? d.groups : []).filter(g => applicable(d,g) && progress(g,d)[0] < progress(g,d)[1])
    .map(g => ({title:g.name, time:times(g,k)[0], protocol:true}));
  const next = [...current, ...activities(k)].filter(a => a.time >= now).sort((a,b) => a.time.localeCompare(b.time))[0];
  if (!next)return '<div class="next-event"><span class="tile Moon">'+icon('Moon')+'</span><div><strong>Day’s end</strong><small>No more activities scheduled</small></div>'+button(icon('Pen')+'<span class="sr">Reflect on today</span>', 'reflect','','round')+'</div>';
  const minutes = time => Number(time.slice(0,2))*60+Number(time.slice(3,5));
  const wait = minutes(next.time)-minutes(now);
  const relative = !wait ? 'Starts now' : wait < 60 ? 'In '+wait+' min' : 'In '+Math.floor(wait/60)+'h '+wait%60+'m';
  const glyph = next.protocol ? protocolIcon(next.title) : 'Calendar';
  return '<div class="next-event"><span class="tile '+glyph+'">'+icon(glyph)+'</span><div><strong>'+esc(next.title)+'</strong><small>'+
    esc(next.time)+' IST · '+relative.toLowerCase()+'</small></div>'+
    button(icon('Arrow')+'<span class="sr">Open '+esc(next.title)+'</span>',next.protocol ? 'group' : 'nav',next.protocol ? next.title : 'Calendar','round')+'</div>';
}
function editActivity(key, forReminder = false){
  const soon = new Date(Date.now()+15*60000);
  const a = db['activity~'+key] || {id:id(), date:forReminder ? today(soon) : day, time:forReminder ? istTime(soon) : '09:00', repeat:forReminder ? 'Daily' : 'Once', remind:forReminder};
  dialog(forReminder ? (key ? 'Edit timed reminder' : 'New timed reminder') : key ? 'Edit activity' : 'Add activity',
    field('title','Activity',a.title,'text','required maxlength="100"')+
    '<div class="fields">'+field('date','Start date',a.date,'date','required')+field('time','Time (IST)',a.time,'time','required')+
    sel('repeat','Repeats',['Once','Daily','Weekly'],a.repeat)+'</div>'+
    (forReminder ? '' : '<label><input type="checkbox" name="remind" '+(a.remind ? 'checked' : '')+'> Remind me</label>')+
    (key ? '<button type="button" data-remove-activity>Delete activity</button>' : ''), v => {
    put('activity~'+a.id,{...a,...v,remind:forReminder || Boolean(v.remind)});
  }, () => {
    const remove = modal.querySelector('[data-remove-activity]');
    if (remove)remove.onclick = () => {
      if (!confirm('Delete this activity and its future reminders?'))return;
      put('activity~'+a.id,{...a,deleted:true});
      modal.close();
      render();
    };
  });
}
function spark(values){
  if (values.length<2)return empty('More history is needed to draw a trend.');
  if (customElements.get('vx-trend'))return '<vx-trend role="img" aria-label="Trend from '+num(values[0])+' to '+num(values.at(-1))+'" data-values="'+JSON.stringify(values)+'"></vx-trend>';
  const lo = Math.min(...values), hi = Math.max(...values), pts = values.map((v, i) => [3+i*294/(values.length-1), 96-(v-lo)*90/(hi-lo || 1)].join(',')).join(' ');
  return '<svg class="chart" viewBox="0 0 300 100" preserveAspectRatio="none" role="img" aria-label="Trend from '+num(values[0])+' to '+num(values.at(-1))+'"><polyline points="'+pts+
    '" fill="none" stroke="var(--gold)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>'
}
function analytics(){
  const from = offset(today(), 1-range), ts = journal().filter(t => t.date >= from && t.date <= today() && (!accountFilter || accountFilter === t.account)), s = stats(ts), rows = history(days(), prefs().first, offset(today(), -1)).filter(r => r.k >= from), miss = new Map(), protocols = new Map();
  for (const {k} of rows){
    const d = daily(k);
    for (const g of d?.groups || []){
      if (!applicable(d, g))continue;
      const a = protocols.get(g.name) || [0, 0];
      progress(g, d).forEach((v, i) => a[i] += v);
      protocols.set(g.name, a);
      for (const t of g.tasks)if (!['N/A', 'Done'].includes(d.states[t.id]))miss.set(t.name, (miss.get(t.name) || 0)+1)
    }
  }
  const recents = rows.slice(-7), prior = rows.slice(-14, -7);
  const weeklyChange = recents.length === 7 && prior.length === 7 ? average(recents)-average(prior): null;
  const runs = [];
  let run = null;
  for (const row of rows){
    if (row.pass){
      if (!run){
        run = {start: row.k, end: row.k, n: 0};
        runs.push(run)
      }
      run.end = row.k;
      run.n++
    }else run = null
  }
  const groupBy = field => Object.entries(Object.groupBy(ts, t => t[field] || 'Unspecified')).map(([k, v]) => line(esc(k), stats(v).observed?cash(stats(v).sum):'—')).join('') || empty('No trades recorded.');
  return '<div class="spread">'+tabs(['7', '30', '90'], String(range), 'range')+'<label>Account<select id="accountFilter"><option value="">All accounts</option>'+accountOptions(accountFilter)+
    '</select></label></div><div class="metrics">'+
    [
    ['Net P&L', s.observed ? cash(s.sum): '—'],
    ['Win rate', pct(s.win)],
    ['Profit factor', num(s.pf)],
    ['Average R', num(s.r)],
    ['Closed P&L drawdown', s.count ? cash(s.dd): '—'],
    ['Rule adherence', pct(adherence(ts))]
  ].map(([l, v]) => '<div class="measure">'+metric(l, v)+'</div>').join('')+
    '</div><div class="columns"><div class="stack">'+
    card('Cumulative net P&L', spark(s.curve))+
    card('Discipline trend', spark(rows.map(r => r.v))+line('Period consistency', pct(average(rows)))+line('Longest streak in period', streak(rows).best+' days'))+
    card('Protocol completion', [...protocols].map(([k, [n, t]]) => line(esc(k), pct(t ? n/t*100: null))).join('') || empty('No finalized records.'))+
    '</div><div class="stack">'+
    card('Completion rates',completionRates(from))+
    card('Session results',tradeBreakdown(ts))+
    card('Accountability', [...miss].sort((a, b) => b[1]-a[1]).slice(0, 3).map(([k, v]) => line(esc(k), v+' missed')).join('')+
    line('Outside NY window', ts.filter(t => {
    const g = (db['day~'+t.date]?.groups || tmpl()).find(g => g.name === 'Trading');
    return g && (t.time<times(g, t.date)[0] || t.time >= times(g, t.date)[1])
  }).length)+
    line('Flagged risk entries', ts.filter(t => t.flags?.length).length)) +
    card('Weekly change', weeklyChange == null ? empty('Requires 14 finalized scheduled days.'): line('Latest seven vs previous seven', num(weeklyChange)+' pp'))+
    card('Streak history', runs.slice(-4).reverse().map(r => line(esc(r.start+' – '+r.end), r.n+'d')).join('') || empty('No successful run in this period.'))+
    card('By instrument', groupBy('instrument'))+
    card('By session', groupBy('session'))+
    card('By setup', groupBy('model'))+
    card('By rule adherence', groupBy('rules'))+
    '</div></div>'
}
function render(){
  const low=matchMedia('(prefers-reduced-motion:reduce)').matches||prefs().motion==='Reduced';
  document.body.dataset.page=screen;
  document.body.dataset.motion=low?'minimal':prefs().motion==='Balanced'||navigator.hardwareConcurrency<=4||navigator.connection?.saveData?'balanced':'full';
  document.body.classList.toggle('light', prefs().theme === 'Light');
  document.body.classList.toggle('reduce-motion', prefs().motion === 'Reduced');
  document.body.classList.toggle('slim', !!prefs().slim);
  if (opening){
    root.innerHTML = '<main class="opening">'+icon('Voyage')+'<h1>Opening your workspace</h1><p>Waiting for saved records.</p>'+button('Account settings', 'settings')+'</main>';
    return;
  }
  const sub = {
    Home: dateTitle(today()),
    Protocols: dateTitle(day),
    Trading: 'Accounts, risk and execution',
    Calendar: 'Your daily record',
    Analytics: 'Performance from saved records',
    Journal: 'Notes, intentions and reflections',
    Profile: 'Personal workspace',
    Voyage:'Discipline. Consistency. Freedom.',Fitness: 'Training and recovery'
  };
  const homeScreen = screen === 'Home';
  const round = (glyph, action, label, cls = '') => '<button class="round glass-button '+cls+'" aria-label="'+label+'" title="'+label+'" data-act="'+action+'">'+icon(glyph)+'</button>';
  const navButton = n => '<button data-act="nav" data-arg="'+n+'" title="'+navLabel(n)+'" aria-label="'+(n==='Home'?'Home dashboard':navLabel(n))+'" '+
    (screen === n ? 'aria-current="page" ' : '')+'class="'+(n === screen ? 'active ' : '')+(extraNavs.includes(n) ? 'desktop-nav' : '')+'">'+icon(n)+'<span>'+(n==='Trading'?'Trading<span class="nav-detail"> journal</span>':n==='Home'?'<span class="nav-detail">Dashboard</span><span class="nav-short">Home</span>':navLabel(n))+'</span></button>';
  const views = {Home:home, Protocols:protocol, Trading:trading, Calendar:calendar, Analytics:analytics, Journal:journalView, Fitness:fitness, Profile:profile,Voyage:voyageMap};
  if(!classic){life.paint(screen,views,sub,controls);controls.tick();hydrateImages(root);return}
  root.innerHTML = '<aside><div class="brand"><img src="/os/icon.svg" alt=""><div>VALDRÆX<small>PIRATE KING EDITION</small></div></div><nav aria-label="Workspace">'+
    '<small>Captain’s log</small>'+navs.map(navButton).join('')+'<small>Activity</small>'+extraNavs.map(navButton).join('')+
    '</nav><footer>'+
    '<button data-act="lifeMode">Life OS</button><button data-act="settings" aria-label="Settings" title="Settings">'+icon('Gear')+'<span>Settings</span></button>'+
    '<button data-act="collapse" aria-label="'+(prefs().slim ? 'Expand' : 'Collapse')+' sidebar" title="Toggle sidebar">'+icon(prefs().slim ? 'Expand' : 'Collapse')+'<span>Collapse</span></button>'+
    '</footer></aside><main class="'+(homeScreen ? 'today-view' : 'workspace-view')+'"><div class="top">'+
    '<span class="mobile-brand"><img src="/os/icon.svg" alt="">VALDRÆX</span><span class="status" role="status"><span class="dot"></span>'+ (
    cloud ? pending ? 'Syncing…' : syncIssue?'Sync paused':'Cloud workspace': 'Device workspace')+
    '</span><div class="row top-controls">'+controls.searchButton+
    (window.vxAuthMethod === 'email' && !window.vxAuthenticated ? button(icon('Profile')+'Sign in','login','','glass-button login-control') : '')+
    '<time id="clock">'+
    istTime(new Date(clockNow()))+
    ' IST</time>'+
    round('Images','scene','Backgrounds')+
    round('Bell','reminders',prefs().alertsEnabled === false ? 'Reminders paused' : 'Reminders',prefs().alertsEnabled === false ? '' : 'reminders-active')+
    round('Gear','settings','Settings','mobileSettings')+
    '</div></div><div class="heading"><div><span class="chapter">'+icon('Anchor')+' '+(homeScreen?'Captain’s headquarters':'Chapter '+String([...navs,...extraNavs].indexOf(screen)+1).padStart(2,'0'))+'</span><h1'+(homeScreen ? ' id="greeting"' : '')+'>'+(
    {
    Home: '',
    Protocols: 'Daily protocols',
    Trading: 'Trading journal',
    Calendar: 'Calendar',
    Analytics: 'Analytics',
    Journal: 'Personal journal',
    Profile: 'Personal growth', Voyage:'Voyage map',
    Fitness: 'Fitness'
  }[screen])+
    '</h1><p class="sub muted">'+
    sub[screen]+
    '</p></div>'+(
    homeScreen ? '<button type="button" data-act="haki" class="haki-trigger" aria-label="Play Haki" title="Play Haki">'+icon('Flame')+'Haki</button><div class="actions today-actions">'+button(icon('Hourglass')+' Focus', 'focus', '', 'primary glass-button')+button(icon('Pen')+' Journal<span class="action-detail"> entry</span>', 'reflect', '', 'glass-button')+button(icon('Plus')+' Log trade', 'trade', '', 'glass-button')+round('SlidersHorizontal','dashboard','Customize Today')+'</div>':
    screen==='Protocols'?'<div class="day-meter"><button class="formula-readout '+tone(score(rec()))+'" data-act="formula" aria-label="Daily discipline '+pct(score(rec()))+' · Scoring">'+rolling(pct(score(rec())),priorScore)+'</button>'+button(icon('Hourglass')+' Focus','focus','','glass-button')+'</div>':'')+
    '</div>'+(
    views[screen]())+
    '</main>';
  updateScene();
  controls.tick();
  animateView();
  hydrateImages(root)
}
const field = (name, title, value = '', type = 'text', extra = '') => '<label>'+esc(title)+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></label>';
const sel = (name, title, values, v) => '<label>'+esc(title)+'<select name="'+name+'">'+opts(values, v)+'</select></label>';
const area = (name, title, v = '') => '<label class="wide">'+esc(title)+'<textarea name="'+name+'">'+esc(v)+'</textarea></label>';
const fileField = (name, title) => '<label>'+title+'<input type="file" name="'+name+'" accept="image/jpeg,image/png,image/webp"></label>';
function dialog(title, body, save, after){
  modal.classList.remove('trade-drawer');
  if (modal.open)modal.close();
  modal.innerHTML = '<header><h2 id="dialog-title">'+esc(title)+'</h2><button class="round" aria-label="Close" id="close">'+icon('X')+'</button></header><form>'+body+(save ? '<button class="primary">Save</button>': '')+'</form>';
  modal.setAttribute('aria-labelledby','dialog-title');
  modal.querySelector('#close').onclick = () => modal.close();
  const handle = modal.querySelector('header');
  let touchStart;
  handle.onpointerdown = e => {
    if (e.pointerType === 'touch' && !e.target.closest('button')){
      touchStart = e.clientY;
      handle.setPointerCapture(e.pointerId);
    }
  };
  handle.onpointerup = e => {
    if (touchStart !== undefined && e.clientY-touchStart > 65)modal.close();
    touchStart = undefined;
  };
  handle.onpointercancel = () => {touchStart = undefined};
  modal.showModal();
  modal.querySelector('form').onsubmit = async e => {
    e.preventDefault();
    if (!save)return;
    const btn = e.submitter;
    if (btn)btn.disabled = true;
    try{
      await save(Object.fromEntries(new FormData(e.target)));
      modal.close();
      render();
      notice('Saved')
    }catch (err){
      report(err)
    }finally{
      if (btn)btn.disabled = false
    }
  };
  after?.();
  hydrateImages(modal)
}
function setPref(v){
  put('prefs', {...prefs(), ...v})
}
function reflect(key=today()){
  const d = db['day~'+key];
  dialog('Daily journal', area('note', 'Reflection and lessons', d.note)+field('book', 'Book', d.book)+field('pages', 'Reading progress (page or chapter)', d.pages)+area('review','Mood, wins, setbacks, mistakes, lessons and tomorrow’s priorities',d.review), v => persistDay({...db['day~'+key], ...v}))
}
let journalQuery = '', journalDate = '';
const entryTypes = ['Daily entry', 'Morning intention', 'Evening reflection', 'Trading psychology', 'Book notes', 'Weekly review','Monthly review', 'Personal goals'];
function entryRows(){
  const search = journalQuery.toLowerCase();
  const entries = list('entry').filter(e => !e.deleted && (!journalDate || e.date === journalDate) &&
    [e.title, e.body, e.tags, e.type].join(' ').toLowerCase().includes(search));
  const notes = list('day').filter(d => d.note && (!journalDate || d.key === journalDate) &&
    [d.note, d.book].join(' ').toLowerCase().includes(search));
  return [
    ...entries.map(e => ({date:e.date, html:button('<b>'+esc(e.title || e.type)+'</b><small>'+esc(e.date+' · '+e.type+(e.tags ? ' · '+e.tags : ''))+'</small>', 'entry', e.id, 'entry-row')})),
    ...notes.map(d => ({date:d.key, html:button('<b>Daily reflection</b><small>'+esc(d.key+(d.book ? ' · '+d.book : ''))+'</small>', 'savedReflection', d.key, 'entry-row')})),
  ].sort((a,b) => b.date.localeCompare(a.date)).map(e => e.html).join('') || empty('No matching entries.');
}
function journalView(){
  return card('Entries', '<div class="fields"><label>Search<input type="search" id="journalQuery" value="'+esc(journalQuery)+'"></label>'+
    '<label>Date<input type="date" id="journalDate" value="'+esc(journalDate)+'"></label></div>'+
    '<div id="entryRows">'+entryRows()+'</div>', button('New entry', 'entry', '', 'primary'));
}
function editEntry(key,reviewType){
  const e = db['entry~'+key] || {id:id(), date:journalDate || today(), type:reviewType||entryTypes[0],body:reviewType?'Wins\n\nSetbacks and emotions\n\nTrading mistakes and rule violations\n\nLessons and improvements\n\nNext priorities\n':''};
  const recordKey = 'entry~'+e.id;
  const owner = scope;
  let timer;
  function saveDraft(form){
    if (scope !== owner)return;
    const {photo:file, ...values} = Object.fromEntries(new FormData(form));
    if (!values.date || values.date > today())return;
    if (!db[recordKey] && ![values.title, values.body, values.tags, values.mood, values.book].some(v => v?.trim()))return;
    put(recordKey, {...db[recordKey], ...e, ...values});
    form.querySelector('[data-draft]').textContent = 'Draft saved';
  }
  dialog(key ? 'Journal entry' : 'New journal entry',
    '<div class="fields">'+field('title', 'Title', e.title, 'text', 'maxlength="120"')+
    field('date', 'Date', e.date, 'date', 'required max="'+today()+'"')+sel('type', 'Entry type', entryTypes, e.type)+
    field('tags', 'Tags', e.tags, 'text', 'placeholder="Separate with commas"')+
    field('mood', 'Emotional state', e.mood)+field('book', 'Book and reading progress', e.book)+'</div>'+
    '<div class="actions" aria-label="Formatting"><button type="button" data-mark="**">Bold</button><button type="button" data-mark="_">Italic</button><button type="button" data-mark="list">List</button><small data-draft role="status"></small></div>'+
    area('body', 'Entry', e.body)+fileField('photo', 'Private image')+photo(e.photo)+
    (key ? '<button type="button" data-delete-entry>Delete entry</button>':''),
    async ({photo:file, ...values}) => {
      clearTimeout(timer);
      timer = undefined;
      const image = await imageStore(file, e.photo);
      if (scope !== owner)throw Error('The workspace changed while saving.');
      put(recordKey, {...e, ...values, photo:image});
    }, () => {
    const form = modal.querySelector('form');
    form.classList.add('journal-editor');
    form.oninput = () => {
      clearTimeout(timer);
      timer = setTimeout(() => saveDraft(form), 450);
    };
    modal.addEventListener('close', () => {
      if (timer !== undefined){ clearTimeout(timer); saveDraft(form) }
      render()
    }, {once:true});
    form.querySelectorAll('[data-mark]').forEach(control => control.onclick = () => {
      const input = form.elements.body, start = input.selectionStart, end = input.selectionEnd, mark = control.dataset.mark;
      const selected = input.value.slice(start, end);
      input.setRangeText(mark === 'list' ? '- '+selected : mark+selected+mark, start, end, 'select');
      input.focus();
      form.oninput();
    });
    const remove = form.querySelector('[data-delete-entry]');
    if (remove)remove.onclick = () => {
      if (!confirm('Delete this journal entry?'))return;
      clearTimeout(timer);
      timer = undefined;
      put(recordKey, {...e, deleted:true});
      modal.close();
    };
  })
}
const fitnessHistory = () => list('fitness').sort((a,b) => b.date.localeCompare(a.date));
const fitnessStart = () => offset(today(), -((weekday(today())+6)%7));
function fitnessSummary(){
  const rows = fitnessHistory().filter(f => f.date >= fitnessStart() && f.date <= today());
  const completed = rows.filter(f => f.kind === 'Workout completed').length;
  const current = db['fitness~'+today()];
  return line('Workouts this week', completed)+line('Today', esc(current?.kind || 'No activity logged'));
}
function fitness(){
  const plans = list('workout').filter(p => !p.deleted);
  return '<div class="columns"><div class="stack">'+
    card('Training and recovery', fitnessSummary()+line('Weekly workout goal', prefs().fitnessGoal ? esc(prefs().fitnessGoal)+' workouts' : '—'),
      button('Log activity', 'fitnessLog', today(), 'primary'))+
    card('Workout routines', plans.map(p => '<div class="line spread"><b>'+esc(p.name)+'</b><div class="actions">'+
      button('Use', 'useWorkout', p.id)+button('Edit', 'workout', p.id)+'</div></div>').join('') || empty('Save a workout routine for easy logging.'),
      button('New routine', 'workout'))+'</div><div class="stack">'+
    card('Recent activity', fitnessHistory().slice(0,30).map(f => '<div class="line"><div class="spread"><b>'+esc(f.kind)+'</b>'+
      button(f.date, 'fitnessLog', f.date)+'</div><small>'+esc([
        f.duration && f.duration+' min', f.weight && f.weight+' kg', f.hydration && f.hydration+' L water', f.sleep && f.sleep+' h sleep'
      ].filter(Boolean).join(' · '))+'</small></div>').join('') || empty('No activity logged.'))+'</div></div>';
}
function editFitness(key, plan){
  const f = db['fitness~'+key] || {date:key, exercises:plan?.exercises};
  dialog('Fitness log',
    '<div class="fields">'+field('date', 'Date', f.date, 'date', 'required max="'+today()+'"')+
    sel('kind', 'Activity', ['Workout completed', 'Workout planned', 'Rest'], f.kind)+
    field('duration', 'Workout duration (minutes)', f.duration, 'number', 'min="0"')+
    field('weight', 'Body weight (kg)', f.weight, 'number', 'min=".1" step=".1"')+
    field('hydration', 'Water (litres)', f.hydration, 'number', 'min="0" step=".1"')+
    field('sleep', 'Sleep (hours)', f.sleep, 'number', 'min="0" max="24" step=".1"')+'</div>'+
    area('exercises', 'Exercises, sets, repetitions and optional weights', f.exercises)+
    area('note', 'Notes', f.note), v => {
    put('fitness~'+v.date, v)
  })
}
function editWorkout(key){
  const w = db['workout~'+key] || {id:id()};
  dialog(key ? 'Edit workout routine' : 'New workout routine',
    field('name', 'Name', w.name, 'text', 'required maxlength="120"')+
    area('exercises', 'Exercises, sets, repetitions and optional weights', w.exercises)+
    (key ? '<button type="button" data-delete-routine>Delete routine</button>' : ''), v => {
      put('workout~'+w.id,{...w,...v});
    }, () => {
      const remove = modal.querySelector('[data-delete-routine]');
      if (remove)remove.onclick = () => {
        if (!confirm('Delete this workout routine?'))return;
        put('workout~'+w.id,{...w,deleted:true});
        modal.close();
        render()
      };
    })
}
function profile(){
  const p = prefs();
  return '<div class="columns"><div class="stack">'+
    card('Reading log',books.map((name,i)=>line(name,button('Page '+num(db['reading~'+i]?.page||0),'reading',i))).join(''))+
    card('Reviews', '<div class="actions">'+['Daily entry','Weekly review','Monthly review'].map(type=>button(type,'review',type)).join('')+'</div>',button('History','nav','Journal'))+
    card('Workspace', line('Display name', esc(p.name || '—'))+line('Appearance', esc(p.theme))+line('Time zone', 'Asia/Kolkata'),
      button('Settings', 'settings'))+
    card('Dashboard', empty('Choose the modules and order you see on Today.'), button('Customize', 'dashboard'))+
    '</div><div class="stack">'+card('Goals & milestones', goalList(), button('+ Goal', 'goal'))+
    card('Archived goals',list('goal').filter(g=>g.status==='Archived').map(g=>line(esc(g.name),button('Edit','goal',g.id))).join('')||empty('Nothing archived.'))+
    card('Activity', '<div class="actions">'+extraNavs.map(n => button(icon(n)+' '+n, 'nav', n)).join('')+'</div>')+'</div></div>';
}
function editDashboard(){
  const order = moduleOrder(), hidden = new Set(prefs().hiddenModules || []);
  dialog('Customize Today', '<div class="dashboard-options"></div>', () => setPref({homeOrder:order, hiddenModules:[...hidden]}), () => {
    const options = modal.querySelector('.dashboard-options');
    function paint(){
      options.innerHTML = order.map((key, i) => '<div class="line spread"><label><input type="checkbox" data-home-key="'+key+'" '+(!hidden.has(key) ? 'checked' : '')+'>'+homeModules[key]+'</label>'+
        '<div class="actions"><button type="button" data-up="'+i+'" aria-label="Move '+homeModules[key]+' up" '+(i === 0 ? 'disabled' : '')+'>↑</button>'+
        '<button type="button" data-down="'+i+'" aria-label="Move '+homeModules[key]+' down" '+(i === order.length-1 ? 'disabled' : '')+'>↓</button></div></div>').join('');
    }
    options.onchange = e => {
      const key = e.target.dataset.homeKey;
      if (e.target.checked)hidden.delete(key);else hidden.add(key);
    };
    options.onclick = e => {
      const {up,down} = e.target.dataset;
      if (up === undefined && down === undefined)return;
      const from = Number(up ?? down), to = from+(up === undefined ? 1 : -1);
      [order[from],order[to]] = [order[to],order[from]];
      paint();
    };
    paint();
  })
}
function account(k){
  const a = db['account~'+k] || {id: id(), size: 5000, daily: 1, per: 0.5, max: 3, loss: 2, dd: 5, point: 1};
  dialog(k ? 'Edit account': 'Add trading account', '<div class="fields">'+field('name', 'Account name', a.name, 'text', 'required maxlength="80"')+field('firm', 'Prop firm', a.firm)+
    sel('stage', 'Stage', ['Evaluation 1', 'Evaluation 2', 'Funded', 'Personal', 'Demo'], a.stage)+
    field('size', 'Starting balance (USD)', a.size, 'number', 'min=".01" step="any" required')+
    [
    ['daily', 'Daily risk budget (%)'],
    ['per', 'Max risk per trade (%)'],
    ['loss', 'Maximum daily loss (%)'],
    ['dd', 'Maximum drawdown (%)'],
    ['point', 'USD per point per unit / contract']
  ].map(([k, l]) => field(k, l, a[k], 'number', 'min=".000001" step="any" required')).join('')+
    field('max', 'Maximum trades per session', a.max, 'number', 'min="1" required')+
    sel('mode', 'Drawdown basis', ['Static', 'Trailing recorded equity','End-of-day trailing'], a.mode)+
    field('equity', 'Latest observed equity (USD)', a.equity, 'number', 'step=".01" min="0"')+
    field('balance', 'Observed balance (USD)', a.balance, 'number', 'step=".01" min="0"')+
    field('target','Profit target (%)',a.target,'number','step=".01" min="0"')+
    sel('status','Account status',['Active','Paused','Completed','Closed'],a.status)+
    sel('alert','Risk warning',['1%','2%','Off'],a.alert)+
    field('payouts', 'Total payouts (USD)', a.payouts, 'number', 'step=".01" min="0"')+
    area('ruleNotes', 'Account rules', a.ruleNotes)+
    '</div><small>Journal estimates use your configured point value. Enter a new equity observation when your broker balance changes.</small>', v => {
    const observations = [...(a.observations || [])];
    if (v.equity !== '' && v.equity !== a.equity)observations.push({at: new Date().toISOString(), equity: Number(v.equity)});
    const payoutsLog=[...(a.payoutsLog||[])];
    if(v.payouts!==''&&v.payouts!==a.payouts)payoutsLog.push({date:today(),amount:+v.payouts-Number(a.payouts||0)});
    put('account~'+a.id, {...a, ...v, observations,payoutsLog});
    if (!prefs().active)setPref({active: a.id})
  })
}
const photo = key => key ? '<img class="preview" tabindex="0" data-media="'+esc(key)+'" alt="Chart screenshot">': '';
function mediaDb(){
  return new Promise((res, rej) => {
    const r = indexedDB.open('valdraex-charts', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('images');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error)
  })
}
async function imageStore(file, existing){
  if (!file?.size)return existing || '';
  if (file.size>5*1024*1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))throw Error('Choose a PNG, WebP or JPEG under 5 MB.');
  const bitmap=await createImageBitmap(file).catch(()=>{throw Error('Unable to read this image.')});
  bitmap.close();
  const key = id(), owner = scope;
  if (cloud)await cloud.imagePut(key, file);
  if (scope !== owner)throw Error('The workspace changed while uploading the image.');
  const conn = await mediaDb();
  if(scope!==owner){conn.close();throw Error('Account changed.')}
  await new Promise((res, rej) => {
    const tx = conn.transaction('images', 'readwrite');
    tx.objectStore('images').put(file, scope+'/'+key);
    tx.oncomplete = res;
    tx.onerror = () => rej(tx.error)
  });
  conn.close();
  if(scope!==owner)throw Error('Account changed.');
  return key
}
async function hydrateImages(el){
  for (const img of el.querySelectorAll('[data-media]')){
    try{
      const key = img.dataset.media, owner=scope, conn = await mediaDb();
      let blob = await new Promise((res, rej) => {
        const r = conn.transaction('images').objectStore('images').get(scope+'/'+key);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error)
      });
      conn.close();
      if(owner!==scope||!img.isConnected)return; if (!blob && cloud)blob = await cloud.imageGet(key);
      if (blob&&scope===owner&&img.isConnected){
        const u = URL.createObjectURL(blob);
        img.onload = () => URL.revokeObjectURL(u);
        img.src = u
      }
    }catch{
      img.alt = 'Chart unavailable on this device'
    }
  }
}
function trade(k, plan){
  if (!accounts().length){
    account();
    notice('Create an account before logging a trade.');
    return
  }
  const existing=db['trade~'+k],a0=screen==='Trading'?deskAccount():selected();
  if(existing?.brokerTicket){dialog('Imported execution',line('Broker ticket',esc(existing.brokerTicket))+line('Reconciled net',cash(net(existing)))+field('mistake','Mistake tag',existing.mistake)+area('lesson','Lessons',existing.lesson)+sel('rules','Rules',['','Followed','Violated'],existing.rules),v=>put('trade~'+k,{...existing,...v}));return}
  const dk='valdraex.journal-drafts.'+scope+'.trade.'+a0.id+'.'+(k||plan?.id||dateAtDesk()),draft=JSON.parse(localStorage.getItem(dk)||'{}');
  const t={id:id(),account:a0.id,date:screen==='Trading'?dateAtDesk():today(),time:istTime(new Date(clockNow())),instrument:'NAS100',session:'New York',
    ...(plan?{date:plan.period==='Daily'?plan.date:dateAtDesk(),planId:plan.id,planSnapshot:structuredClone(plan),instrument:plan.instrument,session:plan.session,fourHour:plan.bias,structure:plan.structure,liquidity:plan.liquidity,model:plan.trigger,entry:plan.entry,stop:plan.stop,target:plan.target}:{}),...existing,...draft};
  const prices = [
    ['entry', 'Entry price'],
    ['stop', 'Stop loss'],
    ['target', 'Take profit'],
    ['qty', 'Position size'],
    ['point', 'USD per point per unit'],
    ['fees', 'Commission and fees (USD)'],
    ['pnl', 'Gross realized P&L (blank if open)']
  ];
  dialog(k ? 'Edit trade': 'Log trade', '<div class="fields"><label>Trading account<select name="account">'+accountOptions(t.account)+'</select></label>'+field('instrument', 'Instrument', t.instrument, 'text', 'required')+
    field('date', 'Trading date (session ledger)', t.date, 'date', 'required max="'+today()+'"')+
    field('executionDate','Fill date in India (if different)',t.executionDate,'date')+field('time', 'Entry time (IST)', t.time, 'time', 'required')+
    sel('direction', 'Direction', ['Long', 'Short'], t.direction)+
    sel('session', 'Session', ['New York', 'London', 'Asia', 'Other'], t.session)+
    sel('kind','Execution type',['Actual','Unplanned','Missed','Backtested'],t.kind||(plan?'Actual':'Unplanned'))+
    sel('unit','Size unit',['Lots','Contracts','Units'],t.unit)+sel('valuation','Point valuation',['Verified point value','Tick specification','Completed reference'],t.valuation)+
    field('source','Contract specification or reference trade',t.source,'text','required')+
    field('preBalance','Pre-trade balance (USD)',t.preBalance||(a0.balance||a0.size),'number','step="any" required min=".01"')+
    field('estimatedCosts','Estimated total costs (USD)',t.estimatedCosts??'','number','step="any" min="0"')+
    prices.map(([name, label], i) => field(name, label, t[name] ?? (name === 'point' ? '': name === 'fees' ? 0: ''), 'number', 'step="any" '+(i<3 ? 'required min=".00000001"': name === 'fees' ? 'min="0"': ''))).join('')+
    field('exit','Exit price',t.exit,'number','step="any" min="0"')+
    field('slippage','Additional execution cost (USD; manual P&L only)',t.slippage,'number','step="any" min="0"')+
    field('actualRisk','Actual risk (USD)',t.actualRisk,'number','step="any" min="0"')+
    sel('entryCheck','1M entry confirmation',['Unrecorded','Confirmed','Absent'],t.entryCheck)+
    sel('rules', 'Rule adherence', ['', 'Followed', 'Violated'], t.rules)+
    ['dailyBias', 'fourHour', 'structure', 'liquidity', 'model', 'emotion'].map((n, i) => field(n, ['Daily bias', '4H bias', '1H structure', 'Liquidity objective', 'Entry model', 'Emotional state'][i], t[n])).join('')+
    sel('smt', 'SMT confirmation', ['Not required', 'Confirmed', 'Absent'], t.smt)+
    sel('sweep', 'Liquidity sweep', ['Unrecorded', 'Confirmed', 'Absent'], t.sweep)+
    sel('inversion', 'Inversion entry', ['Unrecorded', 'Confirmed', 'Absent'], t.inversion)+
    field('entryReason','Reason for entry',t.entryReason)+field('exitReason','Reason for exit',t.exitReason)+field('mistake','Mistake tag',t.mistake)+
    '<details class="wide"><summary>Fills, contract specification & reconciliation</summary><div class="fields">'+
    field('refEntry','Reference entry',t.refEntry,'number','step="any"')+field('refExit','Reference exit',t.refExit,'number','step="any"')+field('refQty','Reference size in selected units',t.refQty,'number','step="any"')+field('refGross','Reference gross P&L (USD)',t.refGross,'number','step="any"')+field('tickSize','Tick size',t.tickSize,'number','step="any"')+field('tickValue','Value per tick per size unit',t.tickValue,'number','step="any"')+
    field('currency','Point-value currency',t.currency||'USD')+field('fx','USD per currency unit',t.fx,'number','step="any"')+
    field('swap','Signed swap (USD)',t.swap,'number','step="any"')+field('importNet','Broker net for reconciliation',t.importNet,'number','step="any"')+
    area('fills','Entry fills · one size, price per line',t.fills)+area('exits','Partial exits · one size, price per line',t.exits)+'</div></details>'+
    area('lesson', 'Mistakes, violations and lessons', t.lesson)+
    fileField('before', 'Before screenshot')+
    fileField('after', 'After screenshot')+
    fileField('backtest','Backtest screenshot')+photo(t.backtest)+
    photo(t.before)+
    photo(t.after)+area('annotations', 'Screenshot annotations', t.annotations)+
    '</div><output id="estimate"></output>', async v => {
    if(v.kind==='Missed'){
      const owner=scope,before=await imageStore(v.before,t.before),after=await imageStore(v.after,t.after),backtest=await imageStore(v.backtest,t.backtest);
      if(owner!==scope)throw Error('Workspace changed.');
      put('trade~'+t.id,{...existing,...v,legacyOriginal:existing?.legacyOriginal||(existing&&!existing.version?existing:null),id:t.id,version:2,planId:t.planId||'',planSnapshot:t.planSnapshot||null,before,after,backtest,netValue:null,risk:null,updatedAt:new Date().toISOString()});localStorage.removeItem(dk);return;
    }
    const a = db['account~'+v.account], other = journal().filter(x => x.id !== t.id), calc = tradeCalc(v, a, other,existing?.risk);
    if (!calc.valid)throw Error(calc.error);
    if(t.planId && v.account!==t.account)throw Error('A linked trade must use the plan account.');
    if (liveTrade(v) && db['day~'+v.date]?.noTrade)throw Error('This date has a saved no-trade declaration. Check the trade date.');
    const workspace=scope;
    const before = await imageStore(v.before, t.before), after = await imageStore(v.after, t.after);
    const backtest=await imageStore(v.backtest,t.backtest);
    if(workspace!==scope)throw Error('Account changed.');
    put('trade~'+t.id, {
      ...existing,...v,legacyOriginal:existing?.legacyOriginal||(existing&&!existing.version?existing:null),version:2,planId:t.planId||'',planSnapshot:t.planSnapshot||null,
      netValue:calc.realized,remainingQty:calc.remaining,remainingRisk:calc.remainingRisk,entry:calc.entry,qty:calc.qty,
      executionAt:new Date((v.executionDate||v.date)+'T'+v.time+':00+05:30').toISOString(),updatedAt:new Date().toISOString(),
      id: t.id,
      before,backtest,
      after,
      risk: calc.amount,
      riskPct: existing?.riskPct ?? calc.percent,
      plannedRR: existing?.plannedRR ?? calc.rr,
      initialTerms:existing?.initialTerms||{entry:calc.entry,stop:v.stop,target:v.target,qty:calc.qty,estimatedCosts:v.estimatedCosts,preBalance:v.preBalance,point:calc.point,unit:v.unit},
      flags: calc.flags,
      accountSnapshot: {size: a.size, stage: a.stage, firm: a.firm}
    })
    localStorage.removeItem(dk);
  }, () => {
    draftForm(dk);
    const f = modal.querySelector('form');
    function update(){
      const missed=f.elements.kind.value==='Missed';
      for(const name of ['source','entry','stop','target','preBalance'])f.elements[name].required=!missed;
      f.elements.entry.required=!missed&&!f.elements.fills.value.trim();
      if(missed){f.querySelector('output').textContent='Missed setup · excluded from live totals.';return}
      const v = Object.fromEntries(new FormData(f)), a = db['account~'+v.account], c = tradeCalc(v, a, journal().filter(x => x.id !== t.id),existing?.risk);
      if(!c.valid){f.querySelector('output').textContent=c.error;return}
      f.querySelector('output').classList.toggle('risk-alert',!!c.flags.length);
      f.querySelector('output').textContent = 'Estimated risk '+cash(c.amount)+' · '+pct2(c.percent)+' · planned '+num(c.rr)+' R'+(c.realized !== null && c.amount>0 ? ' · realized '+num(c.realized/c.amount)+' R': '')+(
        c.flags.length ? ' · '+c.flags.join(' · '): '')
    }
    f.oninput = update;
    f.elements.account.onchange = () => {
      f.elements.point.value='';f.elements.source.value='';f.elements.preBalance.value=db['account~'+f.elements.account.value].balance||db['account~'+f.elements.account.value].size;
      update()
    };
    update()
  })
}
const pct2 = n => num(n)+'%';
function drawdownFloor(a){
  const points=a.observations||[];
  const eod=Object.entries(Object.fromEntries(points.map(o=>[today(new Date(o.at)),o.equity]))).filter(([k])=>k<today()).map(([,v])=>v);
  const reference=a.mode==='End-of-day trailing'?eod:a.mode==='Trailing recorded equity'?points.map(o=>o.equity):[];
  return Math.max(+a.size,...reference)-a.size*a.dd/100
}
function tradeCalc(v,a,other,frozen){
  let result;try{result=execution(v,frozen)}catch(e){return {valid:false,error:e.message,flags:[]}}
  const {amount,percent}=result,b=risk(a,other,v.date),flags=[];
  if(result.discrepancy)flags.push('Broker net differs from fills');
  if (Math.max(percent,100*Number(v.actualRisk||0)/a.size)>a.per)flags.push('Oversized risk');
  if (Math.max(amount,Number(v.actualRisk||0))>b.left)flags.push('Daily budget exceeded');
  if (other.filter(t => t.date === v.date && t.session === v.session && t.account === a.id).length >= a.max)flags.push('Session trade limit');
  const gross = stats(other.filter(t => t.account === a.id && t.date === v.date)).sum+(result.realized || 0);
  if (-gross>=a.size*a.loss/100)flags.push('Daily loss limit');
  const floor = drawdownFloor(a);
  if(a.alert!=='Off' && Math.max(percent,100*Number(v.actualRisk||0)/a.size)>=parseFloat(a.alert||'1%'))flags.push('Risk warning · '+(a.alert||'1%'));
  if (a.equity !== '' && a.equity != null && a.equity<=floor)flags.push('Equity below drawdown floor');
  return {...result,valid:true,flags}
}
function pair(k){
  const p = db['pair~'+k] || {id: id()};
  dialog('Execution review', '<label>Actual trade<select name="trade"><option value="">Missed setup</option>'+
    scopedRows().filter(liveTrade).map(t => '<option value="'+t.id+'" '+(t.id === p.trade ? 'selected': '')+'>'+esc(t.date+' · '+t.instrument+' · '+t.time)+'</option>').join('')+
    '</select></label>'+
    field('model', 'Backtested setup', p.model, 'text', 'required')+
    field('r', 'Hypothetical R', p.r, 'number', 'step="any" required')+
    field('accuracy','Checklist adherence (%)',p.accuracy,'number','min="0" max="100"')+
    sel('deviation','Deviation',['None','Missed entry','Premature exit','Emotion','Rule violation','Other'],p.deviation)+
    area('plan', 'Planned execution', p.plan)+
    area('lesson', 'Violations, missed setups and lessons', p.lesson)+
    fileField('image', 'Backtest screenshot')+
    photo(p.image), async v => put('pair~'+p.id, {...v, account:deskAccount()?.id||'', id: p.id, image: await imageStore(v.image, p.image)}))
}
function goal(k){
  const g = db['goal~'+k] || {id: id(), progress: 0};
  dialog('Goal & milestone', field('name', 'Milestone', g.name, 'text', 'required')+sel('category', 'Category', ['Trading progression', 'Financial', 'Academic', 'Personal', 'Fitness', 'Reading','Japan relocation','Habits','Weekly','Monthly'], g.category)+sel('status','Status',['Active','Archived'],g.status)+
    field('deadline', 'Deadline', g.deadline, 'date', 'required')+
    field('target', 'Target', g.target, 'number', 'required min=".0001" step="any"')+
    field('progress', 'Progress', g.progress, 'number', 'required min="0" step="any"')+(
    g.history?.length ? '<details><summary>Progress history</summary>'+g.history.slice().reverse().map(h => line(esc(today(new Date(h.at))), num(h.progress)+(h.completed ? ' · completed': ''))).join('')+
    '</details>': ''), v => put('goal~'+g.id, {
    ...v,
    id: g.id,
    history: [...(g.history || []), {at: new Date().toISOString(), progress: +v.progress, completed: +v.progress >= +v.target}]
  }))
}
function saveRoutine(groups){
  if (day !== today())throw Error('Open today’s protocols to edit the routine.');
  put('template', groups);
}
function routine(groupIndex = 0){
  const source = tmpl();
  const g = source[groupIndex] || {name:'', start:'07:00', end:'08:00', weight:10, days:'0123456', tasks:[]};
  dialog('Routine editor', '<label>Protocol<select id="editGroup">'+source.map((v, i) => '<option value="'+i+'" '+(groupIndex === i ? 'selected': '')+'>'+esc(v.name)+'</option>').join('')+
    '<option value="'+source.length+'" '+(groupIndex >= source.length ? 'selected' : '')+'>New protocol</option></select></label>'+
    (source[groupIndex] ? '<div class="actions"><button type="button" data-protocol="duplicate">Duplicate</button>'+
      '<button type="button" data-protocol="delete">Delete</button><button type="button" data-protocol="up" '+(groupIndex === 0 ? 'disabled' : '')+'>Move up</button>'+
      '<button type="button" data-protocol="down" '+(groupIndex === source.length-1 ? 'disabled' : '')+'>Move down</button></div>' : '')+
    '<div class="fields">'+field('name','Name',g.name,'text','required maxlength="65"')+
    sel('zone','Time zone',['IST','New York'],g.zone || (g.name === 'Trading' ? 'New York' : 'IST'))+
    field('start', 'Start', g.start, 'time', 'required')+
    field('end', 'End', g.end, 'time', 'required')+
    field('weight', 'Protocol weight', g.weight, 'number', 'required min="1" step="any"')+
    '</div><div class="actions">'+
    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((l, i) => '<label><input type="checkbox" name="wd'+i+'" '+(g.days.includes(i) ? 'checked': '')+'>'+l+'</label>').join('')+
    '</div><div id="editTasks"></div><button type="button" id="addTask">+ Task</button><small>Changes apply from tomorrow. Historical snapshots retain their original tasks and weights.</small>', v => {
    if (v.end === v.start)throw Error('Start and end must differ. Earlier end times cross midnight.');
    const tasks = [...modal.querySelectorAll('.editor')].map(el => ({
      id: el.dataset.id,
      name: el.querySelector('[data-name]').value.trim(),
      weight: +el.querySelector('[data-weight]').value,
      priority: el.querySelector('select').value
    }));
    if (tasks.some(t => !t.name))throw Error('Task names are required.');
    const name = v.name.trim();
    if (!name || source.some((group,i) => i !== groupIndex && group.name.toLowerCase() === name.toLowerCase()))
      throw Error('Enter a unique protocol name.');
    const updated = [...source];
    updated[groupIndex] = {...g, name, start:v.start, end:v.end, zone:v.zone, weight:+v.weight,
      market:g.market ?? ['Trading','Pre-market','Post-market'].includes(g.name),
      days:Array.from({length:7},(_,i) => v['wd'+i] ? i : '').join(''), tasks};
    saveRoutine(updated);
    if (g.name !== name && prefs().reminders?.includes(g.name))
      setPref({reminders:prefs().reminders.map(n => n === g.name ? name : n)});
  }, () => {
    const box = modal.querySelector('#editTasks');
    function add(t){
      const el = document.createElement('div');
      el.className = 'editor';
      el.dataset.id = t.id;
      el.innerHTML = '<input aria-label="Task name" data-name required value="'+esc(t.name)+'"><input aria-label="Task weight" data-weight type="number" min=".01" step="any" required value="'+esc(t.weight)+
        '"><select aria-label="Priority">'+
        opts(['Normal', 'High', 'Low'], t.priority)+
        '</select><details class="task-options"><summary aria-label="Task actions">⋯</summary><div class="actions">'+
        '<button type="button" data-task="up" aria-label="Move task up">↑</button><button type="button" data-task="down" aria-label="Move task down">↓</button>'+
        '<button type="button" data-task="duplicate">Copy</button><button type="button" data-task="delete">Remove</button></div></details>';
      el.onclick = e => {
        const action = e.target.dataset.task;
        if (action === 'delete' && confirm('Remove this task from the routine?'))el.remove();
        if (action === 'up' && el.previousElementSibling)box.insertBefore(el,el.previousElementSibling);
        if (action === 'down' && el.nextElementSibling)box.insertBefore(el.nextElementSibling,el);
        if (action === 'duplicate')add({id:id(), name:el.querySelector('[data-name]').value,
          weight:el.querySelector('[data-weight]').value, priority:el.querySelector('select').value});
      };
      box.append(el);
    }
    g.tasks.forEach(add);
    modal.querySelector('#addTask').onclick = () => add({id: id(), name: '', weight: 1, priority: 'Normal'});
    modal.querySelector('#editGroup').onchange = e => routine(+e.target.value);
    modal.querySelectorAll('[data-protocol]').forEach(control => control.onclick = () => {
      const action = control.dataset.protocol, updated = [...source];
      let position = groupIndex;
      if (action === 'delete'){
        if (!confirm('Remove this protocol from tomorrow onward?'))return;
        updated.splice(groupIndex,1);
        position = Math.max(0,groupIndex-1);
      } else if (action === 'duplicate'){
        let name = g.name+' copy', suffix = 2;
        while (updated.some(group => group.name === name))name = g.name+' copy '+suffix++;
        position = groupIndex+1;
        updated.splice(position,0,{...g,name,tasks:g.tasks.map(t => ({...t,id:id()}))});
      } else {
        position = groupIndex+(action === 'up' ? -1 : 1);
        [updated[position],updated[groupIndex]] = [updated[groupIndex],updated[position]];
      }
      try { saveRoutine(updated); routine(position) } catch (error){ report(error) }
    });
  })
}
function exportData(type, entries=journal()){
  let data;
  if (type === 'JSON')data = JSON.stringify({version:2,exportedAt: new Date().toISOString(), records: db}, null, 2);else{
    const cols = ['ticket','kind','planId','date','time','account','instrument','direction','model','session','entry','exit','qty','stop','target','risk','actualRisk','plannedRR','pnl','fees','slippage','net','rules','entryReason','exitReason','lesson'];
    const csv = v => '"'+(numeric(v)!==null?String(v):String(v ?? '').replace(/^[=+@-]/, m => "'"+m)).replaceAll('"', '""')+'"';
    data = [cols, ...entries.map(t => cols.map(k => k === 'net' ? net(t): k==='ticket' ? t.brokerTicket||t.id : t[k]))].map(r => r.map(csv).join(',')).join('\r\n')
  }
  const url = URL.createObjectURL(new Blob([data], {type: type === 'JSON' ? 'application/json': 'text/csv'}));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'valdraex-'+today()+'.'+type.toLowerCase();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function protocolReminders(){
  const {alertsEnabled, reminders} = prefs();
  return alertsEnabled === undefined && !reminders?.length ? tmpl().map(g => g.name) : (reminders || []);
}
function notificationMode(){
  if (location.protocol === 'file:' || !('Notification' in window) || !isSecureContext)return 'unsupported';
  return Notification.permission;
}
async function systemReminder(title, body, tag){
  if (notificationMode() !== 'granted')return;
  const registration = await navigator.serviceWorker?.getRegistration();
  if (registration?.active && registration.showNotification){
    await registration.showNotification(title,{body,tag,icon:'/os/icon-192.png'});
  } else {
    const notification = new Notification(title,{body,tag,icon:'/os/icon-192.png'});
    notification.onclick = () => { window.focus(); notification.close() };
  }
}
function remindersPanel(){
  const p = prefs(), groups = tmpl(), selected = new Set(protocolReminders());
  const activitiesWithAlerts = list('activity').filter(a => !a.deleted && a.remind && (a.repeat !== 'Once' || a.date >= today()))
    .sort((a,b) => a.time.localeCompare(b.time));
  const mode = notificationMode();
  const status = {
    unsupported:'In-app alerts while this page is open.',
    denied:'System alerts are blocked in this browser. In-app alerts are available.',
    default:'Allow system notifications to see alerts outside the app window.',
    granted:'System notifications are allowed on this device.',
  }[mode];
  dialog('Reminders',
    '<div class="alert-settings"><label class="alert-switch"><span><strong>Timed reminders</strong><small>While this app is open · India time</small></span>'+
    '<input name="enabled" type="checkbox" role="switch" '+(p.alertsEnabled !== false ? 'checked' : '')+'></label>'+
    '<div class="alert-delivery"><p>'+status+'</p><div class="actions">'+
    (mode === 'default' ? '<button type="button" class="glass-button" data-alert-permission>Enable system alerts</button>' : '')+
    '<button type="button" class="glass-button" data-alert-test>Send test</button>'+
    '</div></div><div class="alert-section"><div class="spread"><h3>Custom times</h3><button type="button" class="glass-button" data-alert-edit="">Add reminder</button></div>'+
    (activitiesWithAlerts.map(a => '<button type="button" class="alert-entry" data-alert-edit="'+esc(a.id)+'"><span><b>'+esc(a.title)+'</b><small>'+esc(a.repeat)+' · '+esc(a.date)+'</small></span><time class="time-chip">'+esc(a.time)+'</time></button>').join('') ||
      '<p class="muted">No custom times set.</p>')+
    '</div><details class="alert-section"><summary>Protocol alerts and quiet hours</summary><div class="alert-checks">'+
    groups.map((g,i) => '<label><input type="checkbox" name="rem'+i+'" '+(selected.has(g.name) ? 'checked' : '')+'>'+esc(g.name)+'</label>').join('')+
    '</div><div class="fields">'+field('reflectionTime','Daily reflection (IST)',p.reflectionTime,'time')+field('weeklyTime','Sunday review (IST)',p.weeklyTime,'time')+'<label><input type="checkbox" name="deadlineAlerts" '+(p.deadlineAlerts?'checked':'')+'>Grace and deadline alerts</label>'+field('quietStart','Quiet hours start (IST)',p.quietStart,'time')+
    field('quietEnd','Quiet hours end (IST)',p.quietEnd,'time')+'</div></details></div>', v => {
    if (Boolean(v.quietStart) !== Boolean(v.quietEnd) || (v.quietStart && v.quietStart === v.quietEnd))
      throw Error('Set two different times for quiet hours, or clear both.');
    setPref({reflectionTime:v.reflectionTime,weeklyTime:v.weeklyTime,deadlineAlerts:!!v.deadlineAlerts,alertsEnabled:Boolean(v.enabled), reminders:groups.filter((_,i) => v['rem'+i]).map(g => g.name),
      quietStart:v.quietStart, quietEnd:v.quietEnd});
  }, () => {
    modal.querySelectorAll('[data-alert-edit]').forEach(control => control.onclick = () => editActivity(control.dataset.alertEdit,true));
    modal.querySelector('[data-alert-test]').onclick = () => {
      modal.close();
      reminderBanner('Test reminder',istTime(new Date(clockNow())));
      void systemReminder('VALDRÆX test reminder','Timed alerts are ready to use.','valdraex-test').catch(() => {});
    };
    const enable = modal.querySelector('[data-alert-permission]');
    if (enable)enable.onclick = async () => {
      try {
        await Notification.requestPermission();
        if (modal.open && enable.isConnected){
          modal.querySelector('.alert-delivery p').textContent = notificationMode() === 'granted'
            ? 'System notifications are allowed on this device.' : notificationMode() === 'denied'
              ? 'System alerts are blocked in this browser. In-app alerts are available.' : 'System notification permission is still pending.';
          if (notificationMode() !== 'default')enable.remove();
        }
      }catch{ if (enable.isConnected)modal.querySelector('.alert-delivery p').textContent = 'In-app alerts are available.' }
    };
  });
}
function settings(){
  const p = prefs();
  dialog('Workspace settings', sel('theme', 'Appearance', ['Dark', 'Light'], p.theme)+field('threshold', 'Successful day threshold (%)', p.threshold, 'number', 'min="1" max="100" required')+
    field('name', 'Display name', p.name, 'text', 'maxlength="54"')+
    sel('motion', 'Animation intensity', ['Full Anime','Balanced','Reduced'], p.motion)+
    sel('progression','Voyage & celebrations',['On','Map only','Off'],p.progression)+
    sel('scoring','Scoring from tomorrow',['Daily completion','Timed credit'],p.scoring)+
    sel('weighting','Task credit from tomorrow',['Equal','Weighted'],p.weighting)+
    field('lateCredit','Timed mode grace credit from tomorrow (%)',p.lateCredit??75,'number','min="0" max="100" required')+
    field('fitnessGoal', 'Weekly workout goal', p.fitnessGoal, 'number', 'min="0" max="7"')+
    '<label>Active account<select name="active">'+
    accountOptions(p.active)+
    '</select></label><div class="actions"><button type="button" class="glass-button" data-open-reminders>Reminders</button><button type="button" data-export="JSON">Export JSON</button><button type="button" data-export="CSV">Trades CSV</button></div><small>JSON includes records and image references. Back up screenshots separately.</small><div id="authArea"></div>', async v => {
    if (opening)throw Error('Wait for the cloud workspace to open before editing preferences.');
    setPref({theme:v.theme, active:v.active, threshold:+v.threshold, name:v.name, motion:v.motion,progression:v.progression,scoring:v.scoring,weighting:v.weighting,lateCredit:+v.lateCredit, fitnessGoal:v.fitnessGoal});

  }, () => {
    modal.querySelector('[data-open-reminders]').onclick = () => {if (!opening)remindersPanel()};
    modal.querySelectorAll('[data-export]').forEach(b => b.onclick = () => exportData(b.dataset.export));
    const area = modal.querySelector('#authArea');
    if (window.vxAuth && window.vxAuthMethod === 'email' && (!window.vxAuthenticated || window.vxAuthMode)){
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = window.vxAuthMode || 'Sign in or create account';
      b.onclick = () => authDialog(window.vxAuthMode || 'Sign in');
      area.append(b)
    }else if (window.vxAuth){
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = window.vxAuthenticated || cloud ? 'Sign out': 'Sign in with Google';
      b.onclick = async() => {
        try{
          await window.vxAuth();
          modal.close()
        }catch (e){
          report(e)
        }
      };
      area.append(b)
    }else area.textContent = 'Device-only workspace · cloud sign-in requires the configured Next.js app.'
  })
}
function authDialog(mode){
  const reset = mode === 'Reset password', update = mode === 'Update password';
  dialog(mode,
    '<p class="auth-description">'+(reset ? 'We’ll send a password reset link to your email.' :
      update ? 'Choose a new password with at least 8 characters.' :
      mode === 'Create account' ? 'Create a cloud workspace. Use at least 8 characters and confirm your email.' :
      'Sign in to sync your workspace across devices. Records saved only on this device stay separate.')+'</p>'+
    (update ? '' : field('email', 'Email address', '', 'email', 'required autocomplete="email"'))+
    (reset ? '' : field('password', update ? 'New password' : 'Password', '', 'password',
      mode === 'Sign in' ? 'required autocomplete="current-password"' : 'required minlength="8" autocomplete="new-password"'))+
    '<p class="auth-error red" role="alert"></p><div class="actions auth-options"></div>', null, () => {
    const form = modal.querySelector('form');
    const submit = document.createElement('button');
    submit.className = 'primary';
    submit.textContent = mode;
    form.querySelector('.auth-options').before(submit);
    form.querySelector('input').focus();
    if (!update)for (const option of ['Sign in', 'Create account', 'Reset password'].filter(v => v !== mode)){
      const link = document.createElement('button');
      link.type = 'button';
      link.textContent = option;
      link.onclick = () => {
        const email = form.elements.email.value;
        authDialog(option);
        modal.querySelector('[name=email]').value = email;
      };
      form.querySelector('.auth-options').append(link);
    }
    form.onsubmit = async e => {
      e.preventDefault();
      if (submit.disabled)return;
      submit.disabled = true;
      submit.textContent = 'Please wait…';
      const message = form.querySelector('.auth-error');
      message.textContent = '';
      try {
        const result = await window.vxAuth({...Object.fromEntries(new FormData(form)), mode});
        if (form.isConnected)modal.close();
        if (result)notice(result);
      } catch (error) { message.textContent = error.message || 'Could not connect. Please try again.' }
      finally { submit.disabled = false; submit.textContent = mode }
    };
  })
}
async function changeState(key,val){
  const d=rec(), select=document.activeElement?.dataset.state===key, owner=scope;
  try{
    if(!d.rules)throw Error('Historical snapshot is sealed.');
    if(cloud?.recordTask)await cloud.recordTask(day,key,val);
    else persistDay(recordTask(d,key,val));
    if(owner!==scope)return;
    render();
    const entry=rec()?.groups.find(g=>g.tasks.some(t=>t.id===key));
    if(entry&&val==='Done'){
      const status=evaluateGroup(rec(),entry);
      const task=status.tasks.find(t=>t.id===key);
      notice((task.state==='late'?'Recovered · ':'Completed · ')+task.credit+'% credit');
      if(status.done===status.count)celebrate(status.late?'Recovered':'Victory',entry.name,1);
    }
  }catch(e){report(e);render()}
  const target=CSS.escape(key);
  root.querySelector(select?'[data-state="'+target+'"]':'[data-act=check][data-arg="'+target+'"]')?.focus({preventScroll:true})
}
function go(n, reveal=false, taskId){
  const update = () => {
    if(!classic&&(n==='Reports'||location.hash==='#reports')&&['','#reports'].includes(location.hash)){
      const target=n==='Reports'?'#reports':'';
      if(location.hash!==target)window.history.replaceState(null,'',location.pathname+location.search+target);
    }
    screen = n;
    if (n !== 'Calendar')day = today();
    render();
    scrollTo(0,0);
    if(taskId){
      const row = root.querySelector('[data-task-id="'+CSS.escape(taskId)+'"]');
      row?.focus({preventScroll:true});
      row?.scrollIntoView({block:'center'});
    } else if(reveal)root.querySelector('.quest[open] summary')?.scrollIntoView({block:'nearest'});
  };
  if (classic && screen !== n && document.startViewTransition && prefs().motion !== 'Reduced' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches){
    const transition=document.startViewTransition(update);
    transition.ready.catch(err=>{
      // A resize or another navigation can cancel the animation after the view has changed.
      if(err.name!=='AbortError'&&!/viewport size changed/i.test(err.message))report(err);
    });
  }
  else update();
}
root.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || prefs().motion === 'Reduced')return;
  const control = e.target.closest('.glass-button, nav button, aside footer button');
  if (!control)return;
  const box = control.getBoundingClientRect();
  control.style.setProperty('--x', (e.clientX - box.left)+'px');
  control.style.setProperty('--y', (e.clientY - box.top)+'px');
});
root.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b)return;
  handleAction(b.dataset.act,b.dataset.arg,b);
});
function handleAction(action,k,b){
  try{
    switch (action){
      case 'shortcuts':controls.shortcuts();break;
      case 'focus':controls.focus();break;
      case 'haki': playHaki();break;
      case 'formula':
        dialog('How scoring works','<p>Each applicable task has one vote. Weighted mode divides a protocol’s weight among its tasks. Daily completion divides completed tasks by all applicable tasks. Timed credit awards 100% on time and the saved rate in grace (default 75%). Skips and misses earn 0%.</p><p>In timed mode, unfinished tasks enter the provisional score at the scheduled end. The window locks one hour later. Scheduled rest days and non-applicable tasks are excluded. Weekly and monthly figures average elapsed scored days. Missing required days count as zero.</p><p>Streaks require the saved daily threshold. Settings and schedule changes apply tomorrow. Device records use your local clock. Only cloud submissions use server time.</p>');break;
      case 'correct':{
        const d=db['day~'+day], tasks=d.groups.filter(g=>applicable(d,g)).flatMap(g=>g.tasks);
        if(d.key>=today()||!tasks.length||!evaluateDay(d).final)throw Error('Only closed scheduled days can be corrected.');
        dialog('Correct '+day,'<p>Adjust personal statistics only. The original record and earned rank stay intact.</p><label>Task<select name="task">'+tasks.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('')+'</select></label>'+sel('value','Corrected status',['Done','Incomplete','Skipped','Original'])+field('reason','Reason','','text','required maxlength="240"'),v=>{
          if(!v.reason.trim())throw Error('Enter a reason.');
          put('correction~'+d.key+'~'+v.task,{...v,date:d.key,name:tasks.find(t=>t.id===v.task).name,at:clockNow()});
        });break}
      case 'reading':{
        const saved=db['reading~'+k];
        dialog(books[k],field('page','Current page',saved?.page,'number','min="0" required')+field('total','Total pages',saved?.total,'number','min="1"'),v=>{
          if(v.total&&+v.page>+v.total)throw Error('Progress exceeds the book length.');
          put('reading~'+k,{...v,date:today()});
          if(+v.total>0&&+v.page===+v.total&&(!saved?.total||+saved.page<+saved.total))celebrate('Book complete',books[k],2);
        });break}
      case 'review':editEntry('',k);break;
      case 'island':showIsland(+k);break;
      case 'restoreTrade':{
        const t=db['trade~'+k];
        if(db['day~'+t.date]?.noTrade)throw Error('A no-trade declaration exists for this date.');
        put('trade~'+k,{...t,deleted:false});render();notice('Trade restored');break}
      case 'deleteTrade':
        if(confirm('Remove this trade from your journal and performance totals?')){
          put('trade~'+k,{...db['trade~'+k],deleted:true});render();notice('Trade removed');
        }break;
      case 'shareReview':shareReview(b.closest('.line'),k).catch(report);break;
      case 'lifeMode':sessionStorage.removeItem('valdraex.classic');location.reload();break;
      case 'nav':
        go(k);
        break;
      case 'desk':
        section = 'Trades';
        go('Trading');
        break;
      case 'task':{
        const group=controlsGroup(k);
        expanded=group?.name||'';
        go('Protocols',false,group?k:undefined);
        break;
      }
      case 'group':
        expanded = k;
        go('Protocols',true);
        break;
      case 'reflect':
        reflect(k||today());
        break;
      case 'entry':
        editEntry(k);
        break;
      case 'savedReflection': {
        const d = db['day~'+k];
        reflect(k);
        break;
      }
      case 'fitnessLog':
        editFitness(k);
        break;
      case 'useWorkout':
        editFitness(today(), db['workout~'+k]);
        break;
      case 'workout':
        editWorkout(k);
        break;
      case 'dashboard':
        editDashboard();
        break;
      case 'scene':
        chooseScene();
        break;
      case 'login':authDialog('Sign in');break;
      case 'futureRest':
        if(k>today())dialog('Plan '+k,sel('kind','Schedule',['Scheduled','Rest','Market holiday'],db['schedule~'+k]?.kind),v=>put('schedule~'+k,v))
        break;
      case 'activity':
        editActivity(k);
        break;
      case 'settings':
        settings();
        break;
      case 'reminders':
        remindersPanel();
        break;
      case 'collapse':
        setPref({slim: !prefs().slim});
        render();
        break;
      case 'tradeDetails':tradeDetails(k);break;
      case 'usePlan':editPlan('',db['plan~'+k]);break;
      case 'editPlan':editPlan(k);break;
      case 'fromPlan':trade('',db['plan~'+k]);break;
      case 'csvImport':importBroker();break;
      case 'deskExport':exportData('CSV',scopedRows().filter(t=>allDates||t.date===dateAtDesk()));break;
      case 'askReview':reviewQuestion=k;render();break;
      case 'blunt':bluntReview=!bluntReview;render();break;
      case 'section':
        section = k;
        render();
        break;
      case 'account':
        account(k);
        break;
      case 'premarket':
        premarket(k);
        break;
      case 'trade':
        trade(k);
        break;
      case 'pair':
        pair(k);
        break;
      case 'goal':
        goal(k);
        break;
      case 'check':
        changeState(k, rec().states[k] === 'Done' ? 'Incomplete': 'Done');
        break;
      case 'kind':
        go('Calendar');
        break;
      case 'noTrade':
        {
          const d = db['day~'+today()];
          if (journal().some(t => t.date === today()))throw Error('A trade is already recorded for today.');
          dialog('No-trade day', sel('decision', 'Session decision', ['No valid setup', 'Clear declaration'], d.noTrade ? 'Clear declaration': 'No valid setup')+area('reason', 'Why did you stand aside?', d.noTradeReason), v => {
            if (v.decision === 'No valid setup' && !v.reason.trim())throw Error('Record your reason.');
            const active = v.decision === 'No valid setup', states = {...d.states};
            persistDay({
              ...d,
              states,
              noTrade: active,
              noTradeReason: v.reason,
              autoExcluded: active ? [...new Set([...(d.autoExcluded || []), ...Object.keys(states).filter(k => states[k] === 'N/A' && d.states[k] !== 'N/A')])]: []
            })
          });
          break
        }
      case 'template':
        routine();
        break;
      case 'range':
        range = +k;
        render();
        break;
      case 'openDate':day=k;go('Calendar');break;
      case 'date':
        day = k;
        render();
        break;
      case 'datedProtocol':
        screen = 'Protocols';
        render();
        break;
      case 'calMode':
        calMode = k;
        render();
        break;
      case 'calJump':
        if (calMode === 'Day')day = offset(day, Number(k));
        else if (calMode === 'Week')day = offset(day, 7*Number(k));else{
          const d = new Date(day.slice(0, 7)+'-01T12:00Z');
          d.setUTCMonth(d.getUTCMonth()+Number(k));
          day = d.toISOString().slice(0, 10)
        }
        render();
        break
    }
  }catch (err){
    report(err)
  }
}
root.addEventListener('toggle', e => {
  if (e.target.tagName === 'DETAILS' && e.target.open){
    expanded = e.target.querySelector('summary').firstChild.textContent.trim()
  }
}, true);
root.addEventListener('change', e => {
  if(e.target.id==='deskRange'){allDates=e.target.value==='All dates';render();return}
  if(e.target.id==='deskAccount'){accountFilter=e.target.value;setPref({active:accountFilter});render();return}
  if(e.target.id==='deskDate'){deskDate=e.target.value;render();return}
  if(e.target.id==='tradeSort'){sortTrades=e.target.value;document.querySelector('#tradeRows').innerHTML=tradeRows()}
  if (e.target.dataset.state)changeState(e.target.dataset.state, e.target.value);
  if (e.target.id === 'accountFilter'){
    accountFilter = e.target.value;
    render()
  }
  if (e.target.id === 'journalDate'){
    journalDate = e.target.value;
    document.querySelector('#entryRows').innerHTML = entryRows();
  }
});
root.addEventListener('input', e => {
  if (e.target.id === 'query'){
    query = e.target.value;
    document.querySelector('#tradeRows').innerHTML = tradeRows()
  }
  if (e.target.id === 'journalQuery'){
    journalQuery = e.target.value;
    document.querySelector('#entryRows').innerHTML = entryRows();
  }
});
let previousCheck = Date.now()-60000;
function checkClock(){
  const date = new Date(clockNow()), instant = date.getTime(), k = today(date);
  if (clockDay !== k && !opening){
    const old = clockDay;
    clockDay = k;
    if (day === old)day = k;
    if(cloud?.recordTask&&!db['day~'+k]){opening=true;cloud.refresh();render();return}
    ensure();
    render()
  }
  const now = istTime(date);
  const t = document.querySelector('#clock');
  if (t)t.textContent = now+' IST';
  updateScene();
  if(!classic&&!opening&&['Home','Week','Reports'].includes(screen)&&life.refresh())render();
  const next = document.querySelector('#upNext');
  if (next && next.dataset.minute !== now && !next.contains(document.activeElement)){
    next.dataset.minute = now;
    next.innerHTML = upcoming();
  }
  const earliest = Math.max(previousCheck, instant-180000);
  previousCheck = instant;
  if (opening || prefs().alertsEnabled === false)return;
  const {quietStart,quietEnd} = prefs(), names = new Set(protocolReminders());
  const isQuiet = time => quietStart && quietEnd && (quietStart < quietEnd
    ? quietStart <= time && time < quietEnd : time >= quietStart || time < quietEnd);
  if (isQuiet(now))return;
  for (const key of [offset(k,-1),k]){
    const d = db['day~'+key];
    const scheduled = [
      ...(d?.rules ? d.groups : []).filter(g => applicable(d,g) && names.has(g.name)).flatMap(g=>{
        const info=evaluateGroup(d,g);
        if(info.done===info.count)return [];
        const events=[[info.start,'']];
        if(prefs().deadlineAlerts)events.push([info.end,' · grace begins'],[info.lock-900000,' · locks in 15 min'],[info.lock,' · closed']);
        return events.map(([at,suffix])=>({id:'protocol.'+g.name+suffix,title:g.name+suffix,time:istTime(new Date(at)),at}));
      }),
      ...(prefs().reflectionTime?[{id:'reflection',title:'Daily reflection',time:prefs().reflectionTime}]:[]),
      ...(prefs().weeklyTime&&weekday(key)===0?[{id:'weekly',title:'Weekly review',time:prefs().weeklyTime}]:[]),
      ...activities(key).filter(a => a.remind),
    ];
    for (const item of scheduled){
      const scheduledAt = item.at??Date.parse(key+'T'+item.time+':00+05:30');
      if (scheduledAt < earliest || scheduledAt > instant || !Number.isFinite(scheduledAt) || isQuiet(item.time))continue;
      const owner = scope, storageKey = 'valdraex.reminder.'+owner+'.'+item.id;
      const deliver = () => {
        if (scope !== owner || prefs().alertsEnabled === false || localStorage.getItem(storageKey) === key)return;
        localStorage.setItem(storageKey,key);
        reminderBanner(item.title,item.time);
        void systemReminder(item.title,'Scheduled VALDRÆX reminder.',storageKey+key).catch(() => {});
      };
      if (navigator.locks)void navigator.locks.request(storageKey,deliver).catch(deliver);
      else deliver();
    }
  }
}
setInterval(checkClock,15000);
document.addEventListener('visibilitychange',() => {if (!document.hidden)checkClock()});
window.vxClock=setClock;
window.vxSwitch = (uid, adapter, records, readOnly = false) => {
  if (modal.open)modal.close();
  document.querySelector('.zoom')?.close();priorScore=undefined;
  syncIssue=false;
  cloud = adapter;
  opening = readOnly;
  scope = uid || 'device';
  previousCheck = Date.now()-60000;
  document.querySelector('#reminderBanner').replaceChildren();
  journalQuery = '';
  journalDate = '';
  load();
  if (records)for (const [k, v] of Object.entries(records)){
    db[k] = v;
    localStorage.setItem(prefix()+k, JSON.stringify(v))
  }
  clockDay=day=today();
  query = '';
  accountFilter = '';
  if (!opening)ensure();
  render();
  window.dispatchEvent(new Event('vx-cover-session'));
};
window.vxMerge = (uid, records) => {
  if (scope !== uid)return;
  let changed = syncIssue;syncIssue=false;
  for (const [k, v] of Object.entries(records)){
    if (JSON.stringify(db[k]) === JSON.stringify(v))continue;
    db[k] = v;
    localStorage.setItem(prefix()+k, JSON.stringify(v));
    changed = true;
  }
  if(opening && db['day~'+today()]){opening=false;day=today();clockDay=day;changed=true}
  if (changed && !modal.open)render();
};
window.vxUpdate = (uid, k, v) => {
  if (scope !== uid)return;
  db[k] = v;
  localStorage.setItem(prefix()+k, JSON.stringify(v));
  if (!modal.open)render()
};
window.addEventListener('storage', e => {
  if (e.key?.startsWith(prefix())){
    load();
    if (!modal.open)render()
  }
});
if (location.protocol !== 'file:' && 'serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js', {scope: '/'}).catch (report);
const books=['Trading in the Zone','Think and Grow Rich'];
const tone=s=>s==null?'neutral':s>=90?'emerald':s>=75?'amber':s>=50?'orange':'crimson';
function countdown(until){
  const secs=Math.max(0,Math.ceil((until-clockNow())/1000));
  return [Math.floor(secs/3600),Math.floor(secs/60)%60,secs%60].map(n=>String(n).padStart(2,'0')).join(':');
}
function statusLabel(info,compact=false){
  const type=info.status.replaceAll(' ','');
  const label=compact&&type==='CompletedOnTime'?'On time':compact&&type==='CompletedLate'?'Late':info.status;
  const ticking=!info.closed&&Number.isFinite(info.next)&&info.next>clockNow()&&info.count!==info.done;
  return '<span class="phase '+type+'">'+label+(ticking?'<small data-until="'+info.next+'">'+(compact?'':!info.active?'Opens in ':type==='GracePeriod'?'Locks in ':'Ends in ')+countdown(info.next)+'</small>':'')+'</span>';
}
function routeStrip(r){
  const next=distances[r.rank+1], name=ranks[r.rank+1];
  const sailed=r.days-distances[r.rank],distance=next?next-distances[r.rank]:1;
  const fraction=next?sailed/distance:1;
  return button('<b>'+ranks[r.rank]+'</b><span>'+r.days*100+' XP</span><span class="sea-trail" style="--sailed:'+(fraction*100)+'%"><progress aria-label="Rank progress" value="'+(next?sailed:1)+'" max="'+distance+'"></progress>'+icon('Ship')+'</span><span>'+(next?next-r.days+((next-r.days)===1?' day to ':' days to ')+name:'Voyage complete')+'</span>'+icon('ChevronRight'),'nav','Voyage','route-strip');
}
function voyageMap(){
  if(prefs().progression==='Off')return card('Voyage paused','Change your progression setting to show the map.',button('Settings','settings'));
  const r=voyage(rawDays(),journal()), p=periods();
  const coords=[[10,70],[21,33],[33,56],[43,24],[54,66],[67,35],[78,70],[90,22]];
  const path=coords.map(v=>v.join(',')).join(' ');
  const route='<div class="ocean"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+path+'"/><polyline class="sailed" points="'+coords.slice(0,r.rank+1).map(v=>v.join(',')).join(' ')+'"/></svg>'+
    coords.map(([x,y],i)=>'<button data-act="island" data-arg="'+i+'" style="left:'+x+'%;top:'+y+'%" class="island '+(i<=r.rank?'reached':'')+'">'+icon(i===r.rank?'Ship':i<r.rank?'Flag':'LockKeyhole')+'<small>'+ranks[i]+'</small></button>').join('')+'</div>';
  const passed=p.rows.filter(x=>x.pass), week=offset(today(),-((weekday(today())+6)%7));
  const medals=[['First watch',p.best>=1],['Seven-day streak',p.best>=7],['Rule keeper',journal().some(t=>t.rules==='Followed'&&!t.flags?.length)],...books.map((b,i)=>[b,db['reading~'+i]?.total>0&&+db['reading~'+i].page>=+db['reading~'+i].total])];
  return routeStrip(r)+route+card('Captain’s missions',line('Today · reach '+db['day~'+today()].threshold+'%',pct(score(db['day~'+today()])))+line('This week · 5 successful days',passed.filter(x=>x.k>=week).length+' / 5')+line('This month · 20 successful days',passed.filter(x=>x.k.startsWith(today().slice(0,7))).length+' / 20')+'<p>Each qualifying day earns 100 XP once. Ranks use finalized original records that meet the daily threshold without recorded rule or risk violations. Trading profit and manual corrections earn no XP.</p>')+
    card('Achievements',medals.map(([name,on])=>line(esc(name),on?icon('Trophy')+' Earned':'In progress')).join('')+r.milestones.map((k,i)=>k?line(ranks[i],k):'').join(''));
}
function showIsland(i){
  const r=voyage(rawDays(),journal());
  if(i<=r.rank && celebrate(ranks[i],r.milestones[i]||'Your voyage begins',2))return;
  dialog(ranks[i],line('Qualifying days',r.days+' / '+distances[i])+line('Reached',r.milestones[i]||(i?'In progress':'Starting port')));
}
function celebrate(title,sub,level){
  if(document.body.dataset.motion==='minimal'||['Off','Map only'].includes(prefs().progression))return false;
  document.querySelector('.victory')?.remove();
  const el=document.createElement('button');el.className='victory';el.setAttribute('aria-label','Dismiss celebration');
  el.innerHTML=icon(level>1?'Trophy':'Flag')+'<strong>'+esc(title)+'</strong><span>'+esc(sub)+'</span><small>Tap to dismiss</small>';
  document.body.append(el);el.onclick=()=>el.remove();setTimeout(()=>el.remove(),1800);return true;
}
let priorScore,lastPage;
function animateView(){
  const full=document.body.dataset.motion==='full', dial=root.querySelector('.dial b');
  const hero=root.querySelector('.today-view .heading');
  if(hero&&document.body.dataset.scene==='voyage'&&full&&location.protocol!=='file:'){
    const video=document.createElement('video');
    video.muted=true;video.autoplay=true;video.loop=true;video.playsInline=true;video.setAttribute('aria-hidden','true');
    video.src='/os/wind.mp4';hero.append(video);
    hero.onpointermove=e=>hero.style.setProperty('--sway',(e.offsetX/hero.clientWidth-0.5)*6+'px');
  }
  if(lastPage!==screen&&document.body.dataset.motion!=='minimal'){
    if(location.protocol!=='file:'&&!navigator.connection?.saveData&&!hakiSheet.src)hakiSheet.src='/os/haki.webp';
    root.querySelector('main').classList.add('enter');
    animateHeadline();
  }
  lastPage=screen;
  if(dial||screen==='Protocols'){
    const n=Math.round(score(rec())??NaN),old=priorScore;priorScore=n;
    if(dial&&!customElements.get('vx-counter')&&full&&Number.isFinite(n)&&Number.isFinite(old)&&n!==old){
      const start=performance.now();
      const frame=t=>{const f=Math.min(1,(t-start)/360);dial.textContent=Math.round(old+(n-old)*f)+'%';if(f<1&&dial.isConnected)requestAnimationFrame(frame)};
      requestAnimationFrame(frame);
    }
  }
  if(prefs().progression!=='Off'){
    const r=voyage(rawDays(),journal()), key=prefix()+'seenRank';
    const previous=Number(db.seenRank||0);
    const streakKey='seenStreak',record=periods().best;
    if(record>=3&&record>(db[streakKey]||0)){
      db[streakKey]=record;localStorage.setItem(prefix()+streakKey,JSON.stringify(record));
      if([3,7,14,30,60,100,180,365].includes(record))celebrate('New streak',record+' qualifying days',2);
    }
    if(r.rank>previous){localStorage.setItem(key,JSON.stringify(r.rank));db.seenRank=r.rank;celebrate(ranks[r.rank],'Rank unlocked',2)}
  }
}
function completionRates(from){
  const reports=Object.values(days()).filter(d=>d.key>=from&&d.key<=today()&&d.rules).map(d=>evaluateDay(d));
  const counts=['onTime','late','missed'].map(k=>reports.reduce((sum,d)=>sum+d[k],0)),total=counts.reduce((s,n)=>s+n,0);
  return total?counts.map((n,i)=>line(['On time','Grace period','Missed or skipped'][i],n+' · '+pct(100*n/total))).join(''):empty('No resolved tasks in this period.');
}
function tradeBreakdown(ts){
  const s=stats(ts), monday=offset(today(),-((weekday(today())+6)%7));
  const results=from=>{const a=stats(ts.filter(t=>t.date>=from));return a.count?cash(a.sum):'—'};
  const reviews=list('pair').filter(p=>ts.some(t=>t.id===p.trade));
  const accuracy=(a,b)=>average(reviews.filter(p=>p.accuracy!==''&&p.accuracy!=null&&ts.some(t=>t.id===p.trade&&t.date>=a&&t.date<b)).map(p=>({v:+p.accuracy})));
  return line('Average winner',cash(s.avgWin))+line('Average loss',cash(s.avgLoss))+line('This week in range',results(monday))+line('This month in range',results(today().slice(0,7)+'-01'))+
    line('Execution accuracy this week',pct(accuracy(monday,offset(today(),1))))+line('Previous week in range',pct(accuracy(offset(monday,-7),monday)))+
    line('Matched actual R',num(stats(ts.filter(t=>reviews.some(p=>p.trade===t.id))).r))+line('Hypothetical average R',num(average(reviews.map(p=>({v:+p.r})))));
}
async function shareReview(el,key){
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=900;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#090f17';ctx.fillRect(0,0,1600,900);
  ctx.fillStyle='#ffc44d';ctx.font='700 48px Cinzel, serif';ctx.fillText('VALDRÆX   /   Execution review',60,80);
  const p=db['pair~'+key],t=journal().find(t=>t.id===p.trade);
  const values=[t&&t.risk>0&&net(t)!=null?num(net(t)/t.risk):'—',num(+p.r)];
  for(const [i,a] of [...el.querySelectorAll('article')].entries()){
    const x=60+i*765,img=a.querySelector('img');
    ctx.fillStyle=i?'#ffc44d':'#4ce3da';ctx.font='bold 30px sans-serif';
    ctx.fillText((i?'HYPOTHETICAL':'ACTUAL')+'   '+values[i]+' R',x,165);
    ctx.fillStyle='#fff6df';ctx.fillText(a.querySelector('h3').textContent,x,215,700);
    if(img){
      await img.decode();const scale=Math.min(700/img.naturalWidth,495/img.naturalHeight);
      ctx.drawImage(img,x,250,img.naturalWidth*scale,img.naturalHeight*scale);
    }else ctx.fillText('No chart',x,450);
  }
  ctx.font='26px sans-serif';ctx.fillText('Adherence   '+(t?.rules||'Unrated')+'     /     '+(p.deviation||'No deviation recorded'),60,830,1480);
  const link=document.createElement('a');link.download='VALDRAEX-review.png';link.href=canvas.toDataURL();link.click();
}
function enlarge(img){
  if(!img.naturalWidth)return;
  const panel=document.createElement('dialog'),frame=document.createElement('canvas');
  panel.className='zoom';panel.innerHTML='<button aria-label="Close">×</button><button>Zoom</button><button>Download PNG</button>';
  frame.width=img.naturalWidth;frame.height=img.naturalHeight;frame.getContext('2d').drawImage(img,0,0);
  panel.append(frame);document.body.append(panel);
  panel.querySelector('button').onclick=()=>panel.close();panel.querySelector('button+button').onclick=()=>frame.classList.toggle('native');
  panel.lastElementChild.previousElementSibling.onclick=()=>{
    const link=document.createElement('a');link.href=frame.toDataURL();link.download='VALDRAEX-chart.png';link.click()
  };
  panel.onclose=()=>panel.remove();panel.showModal();
}
document.addEventListener('click',e=>{if(e.target.matches('img.preview'))enlarge(e.target)});
document.addEventListener('keydown',e=>{if(e.target.matches('img.preview')&&e.key==='Enter')enlarge(e.target)});
modal.addEventListener('dragover',e=>{if(e.target.closest('label')?.querySelector('input[type=file]'))e.preventDefault()});
modal.addEventListener('drop',e=>{
  const input=e.target.closest('label')?.querySelector('input[type=file]');
  if(!input)return;
  e.preventDefault();
  if(e.dataTransfer.files.length!==1)return notice('Drop one image at a time.');
  input.files=e.dataTransfer.files;input.dispatchEvent(new Event('change',{bubbles:true}));
});
modal.addEventListener('change',e=>{
  const input=e.target,file=input.files?.[0];if(!file)return;
  input.parentNode.querySelector('img')?.remove();
  if(file.size>5242880||!['image/png','image/webp','image/jpeg'].includes(file.type)){input.value='';notice('Choose a PNG, WebP or JPEG up to 5 MB.');return}
  const img=document.createElement('img'),u=URL.createObjectURL(file);img.className='preview';img.tabIndex=0;img.alt='Selected image';
  img.onload=img.onerror=()=>URL.revokeObjectURL(u);img.src=u;input.parentNode.append(img);
});
const quietMedia=matchMedia('(prefers-reduced-motion: reduce)'),hakiSheet=new Image();
function quietMotion(){
  return quietMedia.matches||document.body.dataset.motion==='minimal'||document.querySelector('#cover.still');
}
function animateHeadline(){
  const title=root.querySelector('.heading h1');
  if(!title||quietMotion()||!title.animate)return;
  window.dispatchEvent(new Event('vx-enter'));
  // Preserve the actual text, shaping, line breaks and accessible heading.
  title.animate([
    {opacity:.35,clipPath:'polygon(-10% -20%,3% -20%,-10% 120%,-10% 120%)',translate:'-6px 0'},
    {opacity:1,clipPath:'polygon(-10% -20%,125% -20%,110% 120%,-10% 120%)',translate:'0 0'}
  ],{duration:530,easing:'cubic-bezier(.2,.7,.15,1)'});
}
function hakiArc(host,x,y,width,duration){
  const spark=document.createElement('i');
  spark.className='haki-arc';spark.setAttribute('aria-hidden','true');
  Object.assign(spark.style,{left:x+'px',top:y+'px',width:width+'px'});
  host.append(spark);
  const frames=Array.from({length:16},(_,i)=>({
    backgroundPosition:(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%',offset:i/15
  }));
  if(spark.animate){
    const animation=spark.animate(frames,{duration,easing:'steps(15, end)',fill:'forwards'});
    animation.onfinish=animation.oncancel=()=>spark.remove();
  }
  setTimeout(()=>spark.remove(),duration+120);
}
function strike(control){
  if(quietMotion()||!control||control.disabled||control.closest('[data-pause]')||!control.isConnected)return;
  const r=control.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const mount=control.closest('dialog[open]')||document.body;
  // A fixed layer avoids shifting the layout or clipping at the button edge.
  mount.querySelectorAll(':scope > .haki-arc').forEach(node=>node.remove());
  const big=control.matches('.primary,.embark,.haki-trigger');
  const size=Math.min(innerWidth*.88,Math.max(big?230:121,Math.min(270,r.width*1.9)))*
    (document.body.dataset.motion==='balanced' ? .8 : 1);
  hakiArc(mount,r.left+r.width/2,r.top+r.height/2,size,big?560:395);
}
// Capture before an action replaces the button. Keyboard activation has no pointer event.
document.addEventListener('pointerdown',e=>{
  if(e.isPrimary&&e.button===0)strike(e.target.closest('button,summary,input[type=checkbox]'));
},{capture:true,passive:true});
document.addEventListener('click',e=>{
  if(e.detail===0)strike(e.target.closest('button,summary,input[type=checkbox]'));
},true);
function playHaki(){
  const hero=root.querySelector('.today-view .heading');
  if(!hero)return;
  hero.querySelector('.haki-cut')?.remove();
  const cut=document.createElement('div');
  cut.className='haki-cut';cut.setAttribute('aria-hidden','true');
  cut.innerHTML='<div class="haki-portrait"></div><div class="haki-rays"></div><div class="haki-copy"><small>覇王色</small><b>Conqueror’s</b><strong>Haki</strong></div>';
  hero.append(cut);
  if(!quietMotion()){
    const width=hero.clientWidth,height=hero.clientHeight;
    hakiArc(cut,width*.53,height*.47,width*1.16,950);
    if(document.body.dataset.motion==='full'){
      const video=document.createElement('video');
      video.muted=true;video.playsInline=true;video.src='/os/zoro.mp4';
      cut.firstElementChild.append(video);
      video.play().catch(()=>video.remove());
    }
  }
  setTimeout(()=>{cut.querySelector('video')?.pause();cut.remove()},1850);
}
quietMedia.addEventListener('change',e=>{
  if(!e.matches)return;
  document.querySelectorAll('.haki-arc,.haki-cut').forEach(n=>n.remove());
});
setInterval(()=>{
  if(document.hidden||opening)return;
  if(!classic&&screen==='Home')life.tickClock();
  const video=root.querySelector('video');
  if(video){if(document.getElementById('cover')||video.getBoundingClientRect().bottom<0)video.pause();else if(video.paused)video.play().catch(()=>{})}
  let expired=false;
  for(const el of root.querySelectorAll('[data-until]')){
    const ms=Number(el.dataset.until);
    if(clockNow()>=ms)expired=true;
    else el.textContent=el.textContent.replace(/\d+:\d+:\d+$/,countdown(ms));
  }
  if(expired&&!modal.open&&!root.querySelector('input:focus,select:focus'))render();
},1000);

// First-visit cover. Keep the workspace and authentication lifecycle independent.
const covers=['dawn','zoro','crew'];
const coverKey='valdraex.cover.v1';
function showCover(){
  if(document.getElementById('cover')||window.vxAuthMode)return;
  const el=document.createElement('dialog');
  el.id='cover';
  el.setAttribute('aria-labelledby','cover-title');
  el.innerHTML='<div class="front">'+
    '<div class="cover-art" aria-hidden="true"></div><div class="glints" aria-hidden="true">'+
    Array.from({length:17},(_,i)=>'<i style="--left:'+((i*37)%100)+'%;--wait:-'+(i*.8)+'s;--speed:'+(6+i%5)+'s"></i>').join('')+'</div>'+
    '<div class="mast"><span><img alt="" src="/os/icon.svg">Discipline &amp; Trading OS</span>'+
    '<button type="button" data-sign hidden>Sign in '+icon('Profile')+'</button></div>'+
    '<div class="cover-copy"><div class="edition">Pirate King Edition</div>'+
    '<h1 id="cover-title">VALDRÆX</h1><p>Discipline. Consistency. Freedom.</p>'+
    '<button type="button" class="embark" autofocus>Enter dashboard '+icon('Arrow')+'</button></div>'+
    '<div class="cover-foot"><div class="frame-label" aria-live="polite"></div>'+
    '<div class="frames" role="group" aria-label="Cover artwork">'+covers.map((key,i)=>'<button type="button" aria-label="'+scenes[key]+'" data-frame="'+i+'" class="frame '+key+'"></button>').join('')+'</div>'+
    '<button type="button" data-pause></button></div></div>';
  document.body.append(el);
  const stage=el.querySelector('.cover-art'), pause=el.querySelector('[data-pause]'),login=el.querySelector('[data-sign]');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  let position=Math.max(0,covers.indexOf(prefs().scene)),paused=document.body.dataset.motion==='minimal'||navigator.connection?.saveData===true;
  function syncLogin(){login.hidden=!window.vxAuth||window.vxAuthMethod!=='email'||window.vxAuthenticated||opening}
  function motion(){
    el.classList.toggle('still',paused);
    pause.innerHTML=(paused?'▶':'Ⅱ')+'<span>'+(paused?'Play':'Pause')+' motion</span>';
    pause.setAttribute('aria-label',paused?'Play motion':'Pause motion');
    if(covers[position]!=='zoro')return;
    let video=stage.querySelector('video');
    if(document.hidden||paused){video?.pause();return}
    if(!video){
      video=document.createElement('video');
      video.muted=true;video.loop=true;video.playsInline=true;
      video.src='/os/zoro.mp4';
      stage.append(video);
    }
    video.play().catch(()=>{if(!paused&&el.open&&video.isConnected&&!document.hidden){paused=true;motion()}});
  }
  function paint(i){
    position=(i+covers.length)%covers.length;
    const key=covers[position];
    stage.querySelector('video')?.pause();
    stage.replaceChildren();
    stage.className='cover-art '+key;
    el.querySelectorAll('[data-frame]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.frame===position)));
    el.querySelector('.frame-label').innerHTML='<b>0'+(position+1)+'</b><i></i>'+scenes[key];
    if(!paused&&stage.animate)stage.animate([{opacity:.3,transform:'scale(1.04)'},{opacity:1,transform:'none'}],{duration:520,easing:'ease-out'});
    motion();
  }
  function finish(){
    localStorage.setItem(coverKey,'seen');
    el.close();
    destroy();
    animateHeadline();
  }
  function destroy(){
    stage.querySelector('video')?.pause();
    window.removeEventListener('vx-auth-ready',syncLogin);
    window.removeEventListener('vx-recover',finish);
    window.removeEventListener('vx-cover-session',syncLogin);
    document.removeEventListener('visibilitychange',motion);
    media.removeEventListener('change',reduce);
    el.remove();
  }
  function reduce(){if(media.matches){paused=true;motion()}}
  el.oncancel=e=>{e.preventDefault();finish()};
  el.querySelector('.embark').onclick=finish;
  login.onclick=()=>{finish();authDialog('Sign in')};
  pause.onclick=()=>{paused=!paused;motion()};
  el.querySelectorAll('[data-frame]').forEach(b=>b.onclick=()=>paint(+b.dataset.frame));
  el.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();paint(position+(e.key==='ArrowLeft'?-1:1))}
  };
  let x=0;
  stage.ontouchstart=e=>{x=e.touches[0].clientX};
  stage.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>48)paint(position-Math.sign(dx))};
  window.addEventListener('vx-auth-ready',syncLogin);
  window.addEventListener('vx-recover',finish);
  window.addEventListener('vx-cover-session',syncLogin);
  document.addEventListener('visibilitychange',motion);
  media.addEventListener('change',reduce);
  syncLogin();el.showModal();paint(position);
}
function controlsGroup(taskId){
  const d=db['day~'+today()];
  return d?.groups.find(g=>applicable(d,g)&&g.tasks.some(t=>t.id===taskId));
}
const controls = createControls({
  root,modal,dialog,notice,icon,esc,today,notificationMode,systemReminder,open:handleAction,owner:()=>scope,
  pages:()=>[...navs,...extraNavs].map(id=>({id,name:navLabel(id)})),
  groups:()=>{
    const d=db['day~'+today()];
    return (d?.groups||[]).filter(g=>applicable(d,g)).map(g=>{
      const info=evaluateGroup(d,g);
      return {name:g.name,icon:protocolIcon(g.name),tasks:info.tasks,available:info.active?info.tasks.filter(t=>t.state==='pending'):[]};
    });
  }
});
const life=createLife({root,modal,prefs,setPref,db:()=>db,list,put,today,clockNow,istTime,nyTime,evaluateGroup,applicable,days,activities,tmpl,dialog,field,sel,area,esc,id,symbols,button,go,render,notice,pct,journal,stats,cash,exportData,phase,owner:()=>scope,open:handleAction,
  desk:k=>{section=k;deskDate=today();go('Trading')},status:()=>cloud?pending?'Syncing':syncIssue?'Sync paused':'Cloud workspace':'On this device'});
window.addEventListener('hashchange',()=>{if(!classic&&location.hash==='#reports')go('Reports');else if(!classic&&!location.hash&&screen==='Reports')go('Home')});
window.addEventListener('vx-auth-ready', render);
window.addEventListener('vx-recover', () => authDialog('Update password'));
init();
if(classic&&!localStorage.getItem(coverKey)&&!location.hash.includes('type=recovery'))showCover();
window.dispatchEvent(new Event('vx-ready'));
