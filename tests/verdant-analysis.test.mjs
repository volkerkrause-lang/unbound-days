import test from 'node:test';
import assert from 'node:assert/strict';
import {samplePlants,analyzePlantImage,buildPlantPrompt,parsePlantAI} from '../verdant-analysis.js';

test('sample profiles are distinct and have useful care fields and cited guides', () => {
  assert.ok(samplePlants.length>=6);
  assert.equal(new Set(samplePlants.map(p=>p.id)).size,samplePlants.length);
  for(const p of samplePlants){
    for(const key of ['common','scientific','toxicity','light','humidity','temperature','soil','growth','repot']) assert.ok(p[key]);
    assert.ok(p.waterDays>0);
    assert.ok(p.sources.every(s=>s.startsWith('https://')));
  }
});
test('demo requires an explicit sample; photos alone never imply identification',async()=>{
  await assert.rejects(analyzePlantImage({photos:['photo']}),/Choose an example plant/);
  const a=await analyzePlantImage({sampleId:'monstera',photos:['a']});
  const b=await analyzePlantImage({sampleId:'monstera',photos:['b']});
  assert.deepEqual(a,b);
  assert.equal(a.source,'demo');
  assert.equal(a.candidates.length,3);
  assert.equal(a.candidates.reduce((sum,c)=>sum+c.confidence,0),100);
  assert.match(a.caveat,/not been analysed/);
  assert.match(a.toxicity,/Toxic/);
});
test('diagnostic demo responds to entered context without claims of visual analysis',async()=>{
  const wet=await analyzePlantImage({mode:'diagnose',context:{soil:'damp'}});
  const dry=await analyzePlantImage({mode:'diagnose',context:{soil:'dry'}});
  const uncertain=await analyzePlantImage({mode:'diagnose'});
  assert.match(wet.cause,/Overwatering/);
  assert.match(dry.cause,/dry compost/);
  assert.equal(uncertain.confidence,0);
  assert.equal(wet.source,'demo');
  assert.match(wet.caveat,/not a diagnosis/);
});
test('AI handoff prompt asks user to attach the images and includes structured requirements',()=>{
  const p=buildPlantPrompt({photoTypes:['Leaf'],context:{soil:'damp'}});
  assert.match(p,/not automatically transferred/);
  assert.match(p,/"photoTypes":\["Leaf"\]/);
  assert.match(p,/Never infer edibility/);
  assert.match(p,/candidates/);
  assert.match(buildPlantPrompt({mode:'diagnose'}),/prevention/);
});
test('structured AI results are normalized, labelled as uncertain, and validated',async()=>{
  const demo=await analyzePlantImage({sampleId:'spider-plant'});
  const {id,source,caveat,...result}=demo;
  const safe=parsePlantAI(JSON.stringify({...result,source:'demo',icon:'<script>'}));
  assert.equal(safe.source,'ai');
  assert.equal(safe.icon,'🌿');
  assert.match(safe.toxicity,/AI estimate/);
  assert.throws(()=>parsePlantAI(JSON.stringify({...result,waterDays:-1})),/waterDays/);
  assert.throws(()=>parsePlantAI(JSON.stringify({...result,candidates:[result.candidates[0],result.candidates[0],result.candidates[0]]})),/distinct/);
  assert.throws(()=>parsePlantAI('invalid JSON'),/Could not read/);
});
test('diagnosis parsing accepts fenced JSON and rejects missing advice or out-of-range confidence',()=>{
  const result={cause:'Possible root stress',confidence:35,actions:['Inspect drainage'],prevention:['Monitor soil moisture']};
  const fence=String.fromCharCode(96).repeat(3);
  const read=parsePlantAI(fence+'json\n'+JSON.stringify(result)+'\n'+fence+'\nDone','diagnose');
  assert.equal(read.source,'ai');
  assert.equal(read.confidence,35);
  assert.throws(()=>parsePlantAI(JSON.stringify({...result,confidence:101}),'diagnose'),/confidence/);
  assert.throws(()=>parsePlantAI(JSON.stringify({...result,actions:[]}),'diagnose'),/actions/);
});

test('photo handoff stays short enough to prefill and asks to analyse directly once photo arrives',()=>{
 const prompt=buildPlantPrompt({mode:'identify',photoTypes:['Full Plant','Leaf']});
 const url=new URL('https://chatgpt.com/');url.searchParams.set('q',prompt);
 assert.ok(url.href.length<2500);assert.match(prompt,/Once received, answer directly/);assert.match(prompt,/needsBetterPhoto/);
});
test('AI result can include prose and percent strings without losing evidence',async()=>{
 const sample=await analyzePlantImage({sampleId:'spider-plant'});
 const result={...sample,candidates:sample.candidates.slice(0,2).map(x=>({...x,confidence:x.confidence+'%'})),evidence:'Leaf shape {and colour} with "bright" stripes.'};
 const parsed=parsePlantAI('Here is your plant:\n'+JSON.stringify(result)+'\nCopy this.');
 assert.equal(parsed.candidates.length,2);assert.equal(parsed.candidates[0].confidence,92);assert.equal(parsed.evidence,result.evidence);
 assert.throws(()=>parsePlantAI(JSON.stringify(result)+'\n'+JSON.stringify(result)),/only the plant result/);
});
test('inadequate photo gives clear retry advice without inventing a care profile',()=>{
 for(const mode of ['identify','diagnose']){
  const r=parsePlantAI(JSON.stringify({needsBetterPhoto:true,photoAdvice:'Please take a clear close-up of the leaf.'}),mode);
  assert.equal(r.needsBetterPhoto,true);assert.equal(r.waterDays,undefined);assert.equal(r.actions,undefined);
 }
});
