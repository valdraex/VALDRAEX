import test from 'node:test';
import assert from 'node:assert/strict';
import {template, newDay, today, offset, score, history, streak, stats, risk, nyTime, istTime} from '../public/os/core.mjs';
const day = () => newDay('2026-12-11', template(), 80);
test('protocol contribution and snapshot isolation', () => {
  const d = day();
  assert.equal(score(d), 0);
  for (const t of d.groups[0].tasks)d.states[t.id] = 'Done';
  assert.ok(Math.abs(score(d)-20)<1e-8);
  d.pnl = 450;
  assert.ok(Math.abs(score(d)-20)<1e-8);
  const old = day();
  d.groups[0].weight = 80;
  assert.equal(old.groups[0].weight, 20)
});
test('rest, exclusions and zero denominators', () => {
  const d = day();
  d.kind = 'Rest';
  assert.equal(score(d), null);
  d.kind = 'Scheduled';
  for (const g of d.groups)for (const t of g.tasks)d.states[t.id] = 'N/A';
  assert.equal(score(d), null);
  d.states['0-0'] = 'Done';
  assert.equal(score(d), 100)
});
test('IST midnight and both NY offsets', () => {
  assert.equal(today(new Date('2026-12-11T18:30Z')), '2026-12-12');
  assert.equal(offset('2027-01-01', -1), '2026-12-31');
  assert.equal(istTime(nyTime('2026-12-11', '09:30')), '20:00');
  assert.equal(istTime(nyTime('2026-06-11', '09:30')), '19:00')
});
test('missing days break streaks and rest days preserve them', () => {
  const d = day();
  for (const g of d.groups)for (const t of g.tasks)d.states[t.id] = 'Done';
  const rows = history({'2026-12-08': d, '2026-12-09': {...d, kind: 'Rest'}, '2026-12-11': d}, '2026-12-08', '2026-12-11');
  assert.deepEqual(rows.map(r => r.pass), [true, false, true]);
  assert.deepEqual(streak(rows), {current: 1, best: 1})
});
test('fees, open trades, realized drawdown and limits', () => {
  const ts = [{pnl: 100, fees: 5, risk: 50}, {pnl: -40, fees: 5, risk: 40}, {pnl: '', risk: 20}].map((t, i) => ({...t, date: '2026-12-11', time: '20:0'+i, account: 'a'}));
  const s = stats(ts);
  assert.equal(s.count, 2);
  assert.equal(s.sum, 50);
  assert.equal(s.win, 50);
  assert.equal(s.dd, 45);
  assert.equal(s.pf, 95/45);
  assert.equal(risk({id: 'a', size: 5000, daily: 2}, ts, '2026-12-11').left, 35);
  assert.equal(stats([]).win, null);
  assert.equal(stats([]).pf, null)
})

import {timedDay,evaluateGroup,evaluateDay,windowFor,recordTask,adjusted,voyage,net} from '../public/os/core.mjs';
const scheduled=rules=>timedDay('2026-12-11',template().slice(0,1),80,rules);
test('legacy checklists on their original IST date stay sealed and never schedule a redraw',()=>{
  const d=newDay(today(), template(), 80);
  d.states['0-0']='Done';
  const before=structuredClone(d),original=score(d),g=d.groups[0];
  const {start,end,lock}=windowFor(g,d.key);
  for(const now of [start-1,start,end,lock,lock+1000]){
    const row=evaluateGroup(d,g,now);
    assert.equal(row.active,false);
    assert.equal(row.closed,true);
    assert.equal(row.next,null);
    assert.equal(row.status,'Locked');
    assert.equal(score(d,now),original);
  }
  assert.deepEqual(d,before);
});
test('timed groups only schedule future boundaries and stop at lock',()=>{
  const d=scheduled({daily:true}),g=d.groups[0],{start,end,lock}=windowFor(g,d.key);
  for(const [now,next] of [[start-1,start],[start,end],[end,lock],[lock-1,lock],[lock,null],[lock+1,null]]){
    assert.equal(evaluateGroup(d,g,now).next,next);
  }
});
test('deadlines use half-open windows and immutable completion timestamps',()=>{
  const d=scheduled({}),g=d.groups[0],{start,end,lock}=windowFor(g,d.key);
  assert.throws(()=>recordTask(d,'0-0','Done',start-1));
  assert.equal(score(d,start),null);
  const n=recordTask(d,'0-0','Done',start);
  assert.equal(score(n,start),100);
  assert.throws(()=>recordTask(n,'0-0','Skipped',end));
  const m=recordTask(n,'0-1','Done',end);
  assert.equal(evaluateGroup(m,g,end).status,'Grace Period');
  assert.equal(evaluateDay(m,lock).missed,12);
  assert.equal(score(m,lock),12.5);
  assert.throws(()=>recordTask(n,'0-1','Done',lock));
  assert.equal(evaluateDay(m,lock).final,true);
});
test('daily denominator, skips, corrections and rest days',()=>{
  const d=scheduled({daily:true}),{end,lock}=windowFor(d.groups[0],d.key);
  const n=recordTask(recordTask(d,'0-0','Done',end),'0-1','Skipped',end);
  assert.equal(score(n,end),7.142857);
  assert.equal(score(adjusted(n,[{task:'0-1',value:'Done'}]),lock),14.285714);
  assert.equal(n.states['0-1'],'Skipped');
  assert.equal(score({...n,kind:'Rest'},lock),null);
  assert.equal(evaluateDay(n,lock).late,1);
});
test('weights, rank deduplication, violations and custom night overlap',()=>{
  const d=scheduled({weighted:true,daily:true});
  d.groups[0].tasks[0].weight=13;
  d.states['0-0']='Done';
  assert.equal(score(d),50);
  d.threshold=50;
  assert.equal(voyage({[d.key]:d},[],Date.parse('2027-01-01')).days,1);
  assert.equal(voyage({[d.key]:d},[{date:d.key,rules:'Violated'}],Date.parse('2027-01-01')).days,0);
  const r=template();r[5].end='12:00';
  const adjustedNight=timedDay(d.key,r,80,{}).groups.at(-1);
  assert.equal(istTime(new Date(adjustedNight.opens)),'22:30');
});
test('profit, loss and account isolation include slippage once',()=>{
  const t={date:'2026-12-11',time:'19:45',account:'a',pnl:25,fees:1,slippage:2};
  assert.equal(net(t),22);
  const other={...t,account:'b',pnl:-3};
  assert.equal(stats([t,other]).avgWin,22);
  assert.equal(stats([t,other]).avgLoss,-6);
  assert.equal(risk({id:'a',daily:1,size:1000},[t,other],t.date).left,10);
});

