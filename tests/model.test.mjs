import test from 'node:test';import assert from 'node:assert/strict';import {reference,reconcile,simulate,recover} from '../src/model.mjs';
test('missing fixture events are detected',()=>assert.deepEqual(reconcile(reference,simulate()).missing.map(e=>e.id),[1007,1012]));
test('recovery restores all expected events',()=>assert.equal(reconcile(reference,recover(reference,simulate())).consistent,true));
test('conflicting payload never becomes verified',()=>{const data=reference.map(e=>({...e}));data[0].payload='tampered';assert.deepEqual(reconcile(reference,data).conflicts,[1001]);assert.equal(reconcile(reference,recover(reference,data)).consistent,false)});
test('duplicate and unexpected entries are flagged',()=>{const r=reconcile(reference,[...reference,reference[0],{...reference[0],id:9000}]);assert.deepEqual(r.duplicates,[1001]);assert.deepEqual(r.unexpected,[9000]);});
