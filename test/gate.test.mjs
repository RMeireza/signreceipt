import test from 'node:test'; import assert from 'node:assert';
import {classifySegment, classifyAll, canExport, resolveRegion, receiptLines, normalizeScore, highStakesKinds, HOLD_TEXT, sha256Hex} from '../lib/gate.mjs';
test('high-stakes locks amber even when green',()=>{
  const r=classifySegment({text:'I have no allergies',score:0.99});
  assert.equal(r.level,'amber'); assert.ok(r.kinds.includes('negation')); assert.ok(r.kinds.includes('allergy'));
});
test('low score red, unknown amber, clean high green',()=>{
  assert.equal(classifySegment({text:'hello there',score:0.3}).level,'red');
  assert.equal(classifySegment({text:'hello there',score:null}).level,'amber');
  assert.equal(classifySegment({text:'please write it down',score:0.95}).level,'green');
});
test('whole-request score applies when no per-segment (v1 policy)',()=>{
  const rs=classifyAll([{text:'check in please'},{text:'three days'}],0.62);
  assert.equal(rs[0].level,'amber'); assert.equal(rs[1].level,'amber');
});
test('export blocked until resolved or held',()=>{
  let rs=classifyAll([{text:'no allergies',score:0.99},{text:'thank you',score:0.95}]);
  assert.equal(canExport(rs),false);
  rs[0]=resolveRegion(rs[0],'hold');
  assert.equal(canExport(rs),true);
  assert.equal(receiptLines(rs)[0].text,HOLD_TEXT);
});
test('chip correction marks signer-corrected',()=>{
  let r=classifySegment({text:'hurt for three days',score:0.9});
  r=resolveRegion(r,'chip','hurt for 3 days');
  assert.equal(receiptLines([r])[0].badge,'SIGNER-CORRECTED');
});
test('log confidence normalize',()=>{ assert.ok(Math.abs(normalizeScore(-0.35,{log:true})-0.7047)<0.001); assert.equal(normalizeScore(2),1); });
test('kinds detect dosage/body',()=>{ const k=highStakesKinds('take 2 tablets, chest pain'); assert.ok(k.includes('dosage')&&k.includes('body-part')&&k.includes('number')); });
test('sha256 stable',async()=>{ assert.equal((await sha256Hex('abc')).length,64); });
