import test from 'node:test';
import assert from 'node:assert/strict';
import {auditBlockLinks} from '../src/workbench.mjs';
const hash=s=>'0x'+s.repeat(64);
const row=(number,h,p)=>({number,hash:hash(h),parentHash:hash(p)});
const audit=rows=>auditBlockLinks(JSON.stringify(rows));
test('valid adjacent supplied links, order independent and unauthenticated',()=>{
 const r=audit([row('0x2','b','a'),row('1','a','0')]);assert.equal(r.consistent,true);assert.equal(r.checkedLinks,1);assert.equal(r.authenticated,false);
});
test('broken link and missing interval are distinct',()=>{
 const r=audit([row('1','a','0'),row('2','b','f'),row('5','c','b')]);assert.equal(r.brokenLinks.length,1);assert.deepEqual(r.gaps,[{first:'3',last:'4'}]);assert.equal(r.consistent,false);
});
test('competing headers, repeated headers and contradictory parent records are flagged',()=>{
 const r=audit([row('1','a','0'),row('2','b','a'),row('2','c','a'),row('2','b','f')]);assert.equal(r.forks.length,1);assert.equal(r.duplicates[0].conflictingParent,true);assert.equal(r.ambiguousLinks.length,1);assert.equal(r.consistent,false);
});
test('single header is insufficient, reused hash is detected and malformed input rejected',()=>{
 assert.equal(audit([row('1','a','0')]).consistent,false);assert.equal(audit([row('1','a','0'),row('2','a','a')]).reusedHashes.length,1);
 assert.throws(()=>audit([]));assert.throws(()=>audit([{number:'1',hash:'bad',parentHash:hash('0')}]));assert.throws(()=>audit([row('18446744073709551616','a','0')]));
});
