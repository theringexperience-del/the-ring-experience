import test from 'node:test';
import assert from 'node:assert/strict';
import {readWave,voiceContour,waveRing} from '../public-studio/showroom/wave.js';
import {mergeWave} from '../public-studio/showroom/together.js';
import {encodePass,decodePass} from '../public-studio/designer/pass.js';

const original=()=>[{metal:'silver',stone:0,knots:[0,0,0]},{metal:'silver',stone:1,knots:[0,0,0]}];

test('wave passes keep both editable silhouettes and their independent materials',async()=>{
 const pair=original();
 pair[0].metal='rose';
 pair[1].knots[0]=65;
 pair[0].contour=voiceContour(Float32Array.from({length:1024},(_,i)=>Math.sin(i/2)*i/1024));
 const models=pair.map(waveRing);
 const {rings}=await decodePass(await encodePass({rings:models}));
 assert.equal(rings[0].c.metal,'rose');
 assert.equal(rings[0].c.gems.length,0);
 assert.equal(rings[1].c.gems[0].name,'Blue sapphire');
 assert.equal(rings[1].c.setting,'flush');
 for(const [i,{c}] of rings.entries()){
  assert.deepEqual(c.nestCurve,models[i].c.nestCurve);
  assert.equal(c.nestCurve.length,128);
  assert.notDeepEqual(c.nestCurve,original().map(waveRing)[i].c.nestCurve)
 }
 assert.throws(()=>voiceContour(new Float32Array(2048)))
});

test('wave links admit only known controls and short sampled outlines',()=>{
 const pair=original();
 for(const extra of [{knots:[1,2,101]},{metal:'__proto__'},{metal:['silver']},{stone:9},{stone:'1'},{contour:Array(16).fill(null)},{knots:[]}]){
  assert.equal(readWave([{...pair[0],...extra},pair[1]]),null)
 }
 assert.deepEqual(readWave([{...pair[0],photo:'drop',text:'drop'},pair[1]]),pair);
 assert.equal(readWave([pair[0]]),null)
});

test('concurrent edits to opposite rings and different curve handles survive a stale revision',()=>{
 const initial=original(),mine=original(),theirs=original();
 initial[0].contour=Array(16).fill(30);
 mine[0].metal='white';mine[1].knots[2]=30;
 theirs[0].stone=4;theirs[1].knots[1]=-75;theirs[0].contour=initial[0].contour.slice();
 const together=mergeWave(initial,mine,theirs);
 assert.equal(together[0].metal,'white');assert.equal(together[0].stone,4);
 assert.deepEqual(together[1].knots,[0,-75,30]);
 assert.equal(together[0].contour,undefined);
 assert.deepEqual(readWave(together),together)
});
