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

import nspell from 'nspell';
import dictionary from 'dictionary-en-gb';
import {offlineProofread} from '../writing-proofreader-rules.js';
const spell=nspell(dictionary);
test('local dictionary corrects omitted letters, common misspellings and run-on statements without AI',()=>{
 const result=offlineProofread('we were celbrating a birthday at home this is quite unusual the children will be joining later',spell);
 assert.equal(result.text,'We were celebrating a birthday at home. This is quite unusual. The children will be joining later.');
 assert.equal(result.spelling,1);assert.equal(result.punctuation,true);
});
test('local rules fix clear commas and capitals, preserve paragraphs, list items, names and URLs',()=>{
 const result=offlineProofread('however we had a lovely time but we were tired\nI think this is a good idea\nI spoke to Dr Llewellyn today\n- an existing list item\nhttps://example.invalid/teh',spell);
 assert.equal(result.text,'However, we had a lovely time, but we were tired.\nI think this is a good idea.\nI spoke to Dr Llewellyn today.\n- an existing list item\nhttps://example.invalid/teh');
});
test('ambiguous spelling suggestions preserve words and British English',()=>{
 assert.equal(offlineProofread('The colour is beautiful.',spell).text,'The colour is beautiful.');
 const result=offlineProofread('color is a valid American spelling',spell);assert.equal(result.text,'Color is a valid American spelling.');
 assert.deepEqual(offlineProofread('x'.repeat(25001),spell),{text:'x'.repeat(25001),spelling:0,punctuation:false,uncertain:[],limited:true});
});
