import test from 'node:test';
import assert from 'node:assert/strict';
import {compareDatasets,analyzeRange,payloadDigest} from '../src/workbench.mjs';
const json=JSON.stringify;
test('dataset comparison identifies all anomaly classes and never authenticates',()=>{
 const a={id:'a',payload:'one'},b={id:'b',payload:'two'};
 const r=compareDatasets(json([a,a,b]),json([{...a,payload:'x'},{...a,payload:'x'},{id:'c',payload:'x'}]));
 assert.deepEqual(r.missing,['b']);assert.deepEqual(r.referenceDuplicates,['a']);assert.deepEqual(r.duplicates,['a']);assert.deepEqual(r.conflicts,['a','a']);assert.deepEqual(r.unexpected,['c']);assert.equal(r.authenticated,false);assert.equal(r.consistent,false);
});
test('clean datasets and invalid JSON or shape',()=>{
 assert.equal(compareDatasets('[]','[]').consistent,true);
 assert.throws(()=>compareDatasets('[{}]','[]'));
 assert.throws(()=>compareDatasets('bad','[]'));
});
test('range analysis detects gaps, duplicates and outliers',()=>{
 const r=analyzeRange('10','15','10, 12, 12, 15, 16');
 assert.deepEqual(r.gaps,[{first:'11',last:'11'},{first:'13',last:'14'}]);assert.equal(r.missing,'3');assert.deepEqual(r.duplicates,['12']);assert.deepEqual(r.outside,['16']);
});
test('range endpoints are exact even for uint64 limits',()=>{
 const r=analyzeRange('0','18446744073709551615','0 18446744073709551615');
 assert.equal(r.expected,'18446744073709551616');assert.equal(r.missing,'18446744073709551614');
 assert.throws(()=>analyzeRange('2','1',''));assert.throws(()=>analyzeRange('0','18446744073709551616',''));
});
test('SHA-256 matches published abc test vector',async()=>{
 const r=await payloadDigest('abc');assert.equal(r.digest,'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');assert.equal(r.bytes,3);
});
