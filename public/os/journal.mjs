// All monetary inputs and results are in account currency unless explicitly marked.
export function numeric(value) {
  if (value == null || String(value).trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export function parseLegs(text) {
  const lines = String(text || '').trim();
  if (!lines) return [];
  return lines.split(/\r?\n/).map(line => {
    const values = line.split(',').map(numeric);
    if (values.length !== 2 || values.some(v => v == null || v <= 0)) throw Error('Enter each fill as positive size, price.');
    return {qty:values[0], price:values[1]};
  });
}

export function execution(v, frozenRisk) {
  const required = (key, label) => {
    const n = numeric(v[key]);
    if (!(n > 0)) throw Error('Enter '+label+'.');
    return n;
  };
  const fx = v.currency && v.currency !== 'USD' ? required('fx','the USD conversion rate') : 1;
  const referencePoint = () => {
    const distance=Math.abs(required('refExit','reference exit')-required('refEntry','reference entry'));
    const gross=numeric(v.refGross);
    if(!distance || gross===null || gross===0)throw Error('A completed reference needs nonzero gross P&L and price movement.');
    return Math.abs(gross)/(distance*required('refQty','reference trade size')*fx);
  };
  const point = v.valuation === 'Completed reference' ? referencePoint() : v.valuation === 'Tick specification'
    ? required('tickValue','tick value') / required('tickSize','tick size')
    : required('point','verified value per full point per size unit');
  const fills = parseLegs(v.fills);
  const qty = fills.length ? fills.reduce((s,x)=>s+x.qty,0) : required('qty','position size');
  const entry = fills.length ? fills.reduce((s,x)=>s+x.qty*x.price,0)/qty : required('entry','entry price');
  const direction = v.direction === 'Short' ? -1 : 1;
  const stopDistance = (entry-required('stop','stop price'))*direction;
  const rewardDistance = (required('target','target price')-entry)*direction;
  if (stopDistance <= 0 || rewardDistance <= 0) throw Error('Stop and target must be on the correct sides of the entry.');
  const budget = numeric(v.estimatedCosts);
  const fees = numeric(v.fees) ?? 0, swap = numeric(v.swap) ?? 0;
  if ((budget ?? 0)<0 || fees<0) throw Error('Costs must be zero or positive. Enter swap as a signed amount.');
  const priceRisk = stopDistance*qty*point*fx;
  const amount = frozenRisk ?? priceRisk+(budget??0);
  if (!(amount>0) || !Number.isFinite(amount)) throw Error('Original risk must be a finite positive amount.');
  const exits = parseLegs(v.exits);
  if(!exits.length && numeric(v.exit)!==null)exits.push({qty,price:required('exit','exit price')});
  const closedQty = exits.reduce((s,x)=>s+x.qty,0);
  if (closedQty > qty+1e-8) throw Error('Exit size exceeds filled size.');
  const fillGross = exits.length ? exits.reduce((s,x)=>s+(x.price-entry)*direction*x.qty*point*fx,0) : null;
  const manual = numeric(v.pnl);
  const gross = fillGross ?? manual;
  const realized = gross===null ? null : gross-fees+swap-(exits.length?0:numeric(v.slippage)??0);
  const remaining = exits.length ? Math.max(0,qty-closedQty) : manual!==null ? 0 : qty;
  const balance = required('preBalance','pre-trade balance');
  const imported = numeric(v.importNet);
  return {amount,percent:100*amount/balance,rr:(rewardDistance*qty*point*fx-(budget??0))/amount,
    point,qty,entry,gross,realized,remaining,remainingRisk:amount*remaining/qty,
    realizedR:realized===null?null:realized/amount,
    discrepancy:imported!==null && realized!==null && Math.abs(imported-realized)>.01};
}

export function csvRows(text) {
  const rows=[]; let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted && text[i+1]==='"'){cell+='"';i++}else quoted=!quoted}
    else if(!quoted && c===','){row.push(cell);cell=''}
    else if(!quoted && c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}
    else cell+=c;
  }
  if(quoted)throw Error('Unclosed quotation mark in CSV.');
  row.push(cell.replace(/\r$/,''));rows.push(row);
  const header=rows.shift().map(v=>v.trim().replace(/^\uFEFF/,''));
  if(!['ticket','date','instrument','net'].every(k=>header.includes(k)))throw Error('Required columns: ticket, date, instrument, net.');
  return rows.filter(r=>r.some(v=>v.trim())).map((r,i)=>{
    const t=Object.fromEntries(header.map((k,j)=>[k,r[j]?.trim()||'']));
    if(!t.ticket || !t.instrument || !/^\d{4}-\d{2}-\d{2}$/.test(t.date) ||
      !Number.isFinite(Date.parse(t.date+'T12:00Z')) || new Date(t.date+'T12:00Z').toISOString().slice(0,10)!==t.date ||
      numeric(t.net)===null || (t.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(t.time)))throw Error('Invalid trade on CSV row '+(i+2)+'.');
    return t;
  });
}
export const liveTrade=t=>!t.deleted && (!t.kind || ['Actual','Unplanned'].includes(t.kind));
