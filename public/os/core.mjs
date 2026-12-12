export const groups = [
  [
    'Morning',
    '06:30',
    '09:00',
    20,
    'Wake up on time|Hydrate and freshen up|Make bed|Yoga, meditation or prayer|Exercise for 30–45 minutes|Shower and healthy breakfast|Review previous trading session|Identify mistakes and rule violations|Backtest previous setups|Screenshot and annotate charts|Review daily priorities|Avoid unnecessary social media'
  ],
  [
    'Study & growth',
    '09:00',
    '12:30',
    7.5,
    'Attend college or complete academic responsibilities|Complete priority academic tasks|Study trading concepts|Limit unnecessary scrolling'
  ],
  [
    'Afternoon',
    '12:30',
    '18:30',
    7.5,
    'Lunch and rest|Personal development|Complete academic work|Backtest and develop trading skills|Study the market|Finish pending tasks|Prepare mentally for trading'
  ],
  [
    'Pre-market',
    '19:00',
    '19:30',
    15,
    'Mental reset|Review economic calendar|Identify high-impact news|Mark daily and 4H bias|Analyze 1H structure|Identify 15M points of interest|Mark internal and external liquidity|Check correlated assets and SMT|Define primary and alternative scenarios|Define daily risk limit|Confirm readiness'
  ],
  [
    'Trading',
    '09:30',
    '11:30',
    25,
    'Wait for opening conditions|Confirm liquidity sweep|Confirm SMT if required|Confirm directional alignment|Identify displacement and inversion|Confirm entry, stop and target|Calculate position size and risk|Avoid impulsive entries|Avoid revenge trading|Respect daily loss limit|Stop at predefined conditions'
  ],
  [
    'Post-market',
    '22:00',
    '22:15',
    15,
    'Record executed trades|Upload screenshots|Annotate entries and exits|Evaluate rule adherence|Identify psychological mistakes|Compare actual and planned execution|Write lessons learned|Close trading platforms'
  ],
  [
    'Night',
    '22:00',
    '23:00',
    10,
    'Read Trading in the Zone or Think and Grow Rich|Record reading progress|Review discipline|Write a reflection|Prepare tomorrow’s priorities|Reduce screen exposure|Maintain consistent sleep schedule'
  ]
];
export const today = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
export const offset = (key, n) => new Date(Date.parse(key+'T12:00Z')+86400000*n).toISOString().slice(0, 10);
export const weekday = k => new Date(k+'T12:00Z').getUTCDay();
export function template(){
  const keys = ['0','1','6','2','3','4','5'];
  return groups.map(([name, start, end, weight, items], i) => ({
    name,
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
export function score(d){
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
export const net = t => t.pnl === '' || t.pnl == null ? null: Number(t.pnl)-Number(t.fees || 0);
export function stats(trades){
  const closed = trades.filter(t => net(t) !== null).sort((a, b) => (a.date+a.time).localeCompare(b.date+b.time));
  let profit = 0, loss = 0, sum = 0, peak = 0, dd = 0, wins = 0;
  const curve = [0], rs = [];
  for (const t of closed){
    const p = net(t);
    sum += p;
    peak = Math.max(peak, sum);
    dd = Math.max(dd, peak-sum);
    profit += Math.max(0, p);
    loss += Math.max(0, -p);
    wins += p>0;
    if (t.risk>0)rs.push(p/t.risk);
    curve.push(sum)
  }
  return {
    count: closed.length,
    sum,
    dd,
    curve,
    win: closed.length ? 100*wins/closed.length: null,
    pf: loss ? profit/loss: profit ? Infinity: null,
    r: rs.length ? rs.reduce((a, b) => a+b, 0)/rs.length: null
  }
}
export function risk(a, rows, date){
  const ts = rows.filter(t => t.account === a.id && t.date === date);
  const used = ts.reduce((s, t) => s+(net(t) === null ? Number(t.risk): Math.max(0, -net(t))), 0);
  return {used, left: a.size*a.daily/100-used, count: ts.length}
}
