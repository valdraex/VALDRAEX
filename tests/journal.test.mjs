import test from 'node:test';
import assert from 'node:assert/strict';
import {execution,csvRows} from '../public/os/journal.mjs';
import {stats,risk,net} from '../public/os/core.mjs';
const trade={direction:'Long',entry:100,stop:80,target:140,point:10,qty:.5,preBalance:5000,estimatedCosts:2,fees:2,pnl:200};
test('USD fixture and frozen initial denominator',()=>{
 const v=execution(trade);assert.equal(v.amount,102);assert.equal(v.percent,2.04);assert.equal(v.realizedR.toFixed(2),'1.94');
 assert.equal(execution({...trade,stop:90},102).amount,102);
});
test('tick validation, partial exits, currency, short fills and reconciliation',()=>{
 assert.throws(()=>execution({...trade,valuation:'Tick specification',tickSize:.25}),/tick value/);
 assert.throws(()=>execution({...trade,stop:101}),/correct sides/);
 const v=execution({...trade,direction:'Short',fills:'1,100\n1,102',stop:110,target:95,exits:'0.5,99',currency:'EUR',fx:1.2,point:2,swap:-1,slippage:4,importNet:8});
 assert.equal(v.entry,101);assert.equal(v.remaining,1.5);assert.ok(Math.abs(v.realized+.6)<1e-10);assert.ok(v.discrepancy);
 assert.throws(()=>execution({...trade,exits:'1,110'}),/exceeds/);
});
test('account and simulated records isolated, legacy amounts unchanged',()=>{
 const old={account:'a',date:'2026-12-18',time:'20:00',pnl:-10,fees:1,risk:20};
 assert.equal(net(old),-11);
 const data=[old,{...old,kind:'Backtested',pnl:90},{...old,account:'b',pnl:-70}];
 assert.equal(stats(data.slice(0,2)).sum,-11);assert.equal(risk({id:'a',daily:1,size:5000},data,old.date).left,39);
 const partial={...old,version:2,netValue:2,remainingRisk:15,remainingQty:1};
 assert.equal(stats([partial]).count,0);assert.equal(risk({id:'a',size:5000,daily:1},[partial],old.date).left,35);
});
test('CSV quoted instruments, date validation and repeated ticket identity',()=>{
 const data=csvRows('ticket,date,instrument,net\r\n1,2026-12-18,"NAS, cash",-2.5\r\n1,2026-12-18,"NAS, cash",-2.5');
 assert.equal(data[0].instrument,'NAS, cash');assert.equal(new Set(data.map(v=>v.ticket)).size,1);
 assert.throws(()=>csvRows('ticket,date,instrument,net\na,2026-02-30,NAS,12'));
});

import {legacyCopy} from '../scripts/journal-rollback.mjs';
test('rollback copy retains old records and excludes simulated trades from legacy totals',()=>{
 const old={id:'a',pnl:42,fees:2};const source={records:{'trade~a':{version:2,legacyOriginal:old},'trade~b':{version:2,kind:'Backtested'},'trade~c':{version:2,kind:'Actual',netValue:-10},'plan~1':{period:'Daily'},prefs:{active:'x'}}};
 const before=structuredClone(source),restored=legacyCopy(source);
 assert.deepEqual(source,before);assert.deepEqual(restored.records['trade~a'],old);assert.equal(restored.records['trade~b'],undefined);assert.equal(restored.records['trade~c'].pnl,-10);assert.deepEqual(restored.records.prefs,{active:'x'});
});

test('completed statement calibration and a full exit price',()=>{
 const v=execution({...trade,point:'',valuation:'Completed reference',refEntry:100,refExit:120,refQty:.5,refGross:100,exit:140,pnl:'',slippage:6});
 assert.equal(v.point,10);assert.equal(v.amount,102);assert.equal(v.realized,198);assert.equal(v.remaining,0);
});
