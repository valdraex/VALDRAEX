import test from 'node:test';
import assert from 'node:assert/strict';
import {mondayOf,parseSlot,executionScore,slotState,occursOn,finalizedAverage,scoreTone,parseSetup,dateRange} from '../public/os/planner.mjs';
import {nyTime,istTime} from '../public/os/core.mjs';

test('week crosses year boundary and parser requires confirmation for missing times',()=>{
  assert.equal(mondayOf('2027-01-03'),'2026-12-28');
  assert.deepEqual(parseSlot('Backtest NAS100 Tuesday 8am.','2027-01-04'),{date:'2027-01-05',time:'08:00',title:'Backtest NAS100'});
  assert.equal(parseSlot('Reading','2027-01-04').time,null);
  assert.equal(dateRange('2027-01-01',365).at(-1),'2027-12-31');
});
test('US open follows daylight saving in India',()=>{
  assert.deepEqual(['2027-03-12','2027-03-15','2027-11-05','2027-11-08'].map(k=>istTime(nyTime(k,'09:30'))),['20:00','19:00','19:00','20:00']);
});
test('recurrence, grace, excuses and missed cutoff are independent',()=>{
  const b={date:'2027-01-01',time:'09:00',duration:180,grace:60,repeat:'Weekdays'};
  assert.equal(occursOn(b,'2027-01-02'),false);assert.equal(occursOn(b,'2027-01-04'),true);
  const state=(time,mark)=>slotState(b,b.date,Date.parse(b.date+'T'+time+':00+05:30'),mark).state;
  assert.deepEqual(['08:59','09:00','12:00','12:59','13:00'].map(t=>state(t)),['Upcoming','Active','Grace','Grace','Missed']);
  assert.equal(state('13:00','Excused'),'Excused');
});
test('weighted daily, monthly and weekly scores omit pending days and rest days from finalized aggregates',()=>{
  const row=executionScore([{state:'Done',weight:3},{state:'pending'},{state:'Excused',weight:5},{state:'N/A'}]);
  assert.equal(row.value,75);assert.equal(executionScore([]).value,null);
  for(const n of [7,31]){
    const days=Array.from({length:n},(_,i)=>({value:i===0?null:i===n-1?0:75,final:i<n-1}));
    assert.equal(finalizedAverage(days),75);
  }
  assert.deepEqual([null,39,40,70,90].map(scoreTone),['neutral','low','fair','good','high']);
});
test('setup rejects malformed versions and invalid fields',()=>{
  assert.throws(()=>parseSetup('{"version":2}'));assert.throws(()=>parseSetup('{"version":1,"theme":"Obsidian"}'));
});
