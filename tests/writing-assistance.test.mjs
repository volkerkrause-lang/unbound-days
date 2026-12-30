import {test} from 'node:test';
import assert from 'node:assert/strict';
import {basicTidyText,proofreadingPrompt,proofreadOnDevice,isWritingField,isProofreadableField} from '../writing-assistance.js';
test('basic tidy is deliberately limited and preserves paragraphs',()=>{
 assert.equal(basicTidyText('hello , i like this. it works\nnext line'),'Hello, I like this. It works.\nNext line');
 assert.equal(basicTidyText('mispeled name'),'Mispeled name');
 assert.equal(basicTidyText('this is a longer thought'),'This is a longer thought.');
 assert.equal(basicTidyText('- an existing list item'),'- an existing list item');
});
test('proofreading prompt preserves private source as text',()=>{
 const source='Synthetic note\nSecond line';assert.ok(proofreadingPrompt(source).endsWith(source));
});
test('on-device model is never created when not already ready',async()=>{
 for(const availability of ['downloadable','downloading','unavailable']){
  assert.equal(await proofreadOnDevice('note',{availability:async()=>availability,create:async()=>assert.fail('unexpected model creation')}),null);
 }
});
test('on-device correction uses correctedInput and destroys the session',async()=>{
 let destroyed=false;
 assert.equal(await proofreadOnDevice('synthetic',{availability:async()=> 'available',create:async()=>({proofread:async value=>{assert.equal(value,'synthetic');return {correctedInput:'Synthetic.'};},destroy:()=>destroyed=true})}),'Synthetic.');
 assert.equal(destroyed,true);
});
function field(attributes={},match=true,closest=false){
 return {name:attributes.name||'',id:attributes.id||'',autocomplete:attributes.autocomplete||'',placeholder:attributes.placeholder||'',disabled:attributes.disabled||false,readOnly:attributes.readOnly||false,matches:()=>match,closest:()=>closest,getAttribute:key=>attributes[key]||null};
}
test('writing fields exclude private credentials and structured fields',()=>{
 for(const name of ['pin','code','recoveryCode','access_token','password','clientId','url','email','otp'])assert.equal(isWritingField(field({name})),false,name);
 for(const inputmode of ['numeric','decimal','email','url','tel'])assert.equal(isWritingField(field({inputmode})),false,inputmode);
 assert.equal(isWritingField(field({readOnly:true})),false);
 assert.equal(isWritingField(field({name:'title'})),true);assert.equal(isWritingField(field({name:'search'})),true);assert.equal(isWritingField(field({id:'diary-pin'})),false);assert.equal(isWritingField(field({id:'api-token'})),false);
 assert.equal(isWritingField(field({},true,true)),false);
});
