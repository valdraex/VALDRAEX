import test from 'node:test';
import assert from 'node:assert/strict';
import {recordPatch, decodeRecord} from '../lib/records.ts';

test('routine templates round-trip as Firestore documents', () => {
  const template = [{name:'Night', tasks:[{id:'1', name:'Read'}]}];
  assert.deepEqual(decodeRecord('template', recordPatch('template', template, undefined, () => null)), template);
});

test('fresh cloud days support checkboxes before the first completion', () => {
  const day = {key:'2026-12-12', groups:[], states:{}, threshold:80};
  const patch = recordPatch('day~2026-12-12', day, undefined, () => null);
  assert.deepEqual(decodeRecord('day~2026-12-12', patch), day);
});

test('independent state changes do not replace the whole checklist', () => {
  const before = {states:{a:'Done', b:'N/A'}, note:'a'};
  const after = {states:{a:'Done', c:'Done'}, note:'a'};
  assert.deepEqual(recordPatch('day~1', after, before, () => 'delete'), {states:{b:'delete',c:'Done'}});
});
