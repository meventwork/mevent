import test from 'node:test';
import assert from 'node:assert/strict';
import {playbackFrame,FRAME_COUNT} from '../src/playback.mjs';
test('sample detects two omissions then restores both',()=>{
 assert.equal(playbackFrame(0).received,1);
 assert.equal(playbackFrame(18).missing,2);
 assert.equal(playbackFrame(19).missing,1);
 assert.equal(playbackFrame(21).missing,0);
 assert.equal(playbackFrame(21).received,18);
 assert.deepEqual(playbackFrame(FRAME_COUNT),playbackFrame(0));
});
test('every frame accounts for the inspected events',()=>{
 for(let i=0;i<FRAME_COUNT;i++){const f=playbackFrame(i);assert.equal(f.received+f.missing,f.inspected);assert.equal(f.states.length,18);}
 assert.throws(()=>playbackFrame(-1));
});
