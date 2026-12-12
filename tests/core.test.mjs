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
