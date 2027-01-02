import {test} from 'node:test';
import assert from 'node:assert/strict';
import {basicTidyText,proofreadingPrompt,proofreadOnDevice,isWritingField,isProofreadableField,isReviewableField,prepareOfflineCorrection} from '../writing-assistance.js';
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

test('offline review separates independent clauses with contracted pronouns and removes unmistakable stutters',()=>{
 const r=offlineProofread("we were late i'll call tomorrow it's it's a useful plan",spell);
 assert.equal(r.text,"We were late. I'll call tomorrow. It's a useful plan.");
 assert.equal(r.repetitions,1);
 assert.equal(offlineProofread("when we arrived home i was tired",spell).text,"When we arrived home, I was tired.");
});
test('conservative spelling does not strip a letter from valid contemporary vocabulary or rewrite grammatical repetition',()=>{
 assert.equal(offlineProofread('The old ecommerce website is useful',spell).text,'The old ecommerce website is useful.');
 assert.equal(offlineProofread('I had had a busy day',spell).text,'I had had a busy day.');
 assert.equal(offlineProofread('I know that that is true',spell).text,'I know that that is true.');
 assert.equal(offlineProofread('It was very very cold',spell).text,'It was very very cold.');
 assert.equal(offlineProofread('We should check whether it is correct',spell).text,'We should check whether it is correct.');
 assert.equal(offlineProofread('I was thinking she is right',spell).text,'I was thinking she is right.');
 assert.equal(offlineProofread('we travelled to london on monday',spell).text,'We travelled to London on Monday.');
});

// Synthetic 77-case stress corpus; 72 exact/valid corrections or unchanged safeguards,
// five explicit limitations. No private user writing is used.
const stressCases=[
 {"type":"typo","input":"i was celbrating my birthday with a freind","expected":"I was celebrating my birthday with a friend.","partial":null},
 {"type":"typo","input":"we definately need to recieve a seperate letter","expected":"We definitely need to receive a separate letter.","partial":null},
 {"type":"typo","input":"the weather was beutiful and we enjoyed the journay","expected":"The weather was beautiful and we enjoyed the journey.","partial":"The weather was beautiful and we enjoyed the journay."},
 {"type":"typo","input":"we met at the libary yesterday and had a coffee","expected":"We met at the library yesterday and had a coffee.","partial":null},
 {"type":"typo","input":"i apreciate your help with the arrangments","expected":"I appreciate your help with the arrangements.","partial":null},
 {"type":"typo","input":"the resturant was lovely and the accomodation was excellent","expected":"The restaurant was lovely and the accommodation was excellent.","partial":null},
 {"type":"typo","input":"i realy enjoyed the walk","expected":"I really enjoyed the walk.","partial":null},
 {"type":"apostrophe","input":"i dont think we should leave yet","expected":"I don't think we should leave yet.","partial":null},
 {"type":"apostrophe","input":"i havnt finished the work yet","expected":"I haven't finished the work yet.","partial":null},
 {"type":"punctuation","input":"when we arrived home i was tired","expected":"When we arrived home, I was tired.","partial":null},
 {"type":"punctuation","input":"we had a lovely time but we were tired","expected":"We had a lovely time, but we were tired.","partial":null},
 {"type":"punctuation","input":"however we decided to stay another night","expected":"However, we decided to stay another night.","partial":null},
 {"type":"punctuation","input":"today we went to the park we had a picnic then we walked home","expected":"Today we went to the park. We had a picnic, then we walked home.","partial":null},
 {"type":"punctuation","input":"we went to the shops i bought some fruit we had a lovely lunch","expected":"We went to the shops. I bought some fruit. We had a lovely lunch.","partial":null},
 {"type":"punctuation","input":"i went to the supermarket and bought apples pears and oranges","expected":"I went to the supermarket and bought apples, pears and oranges.","partial":"I went to the supermarket and bought apples pears and oranges."},
 {"type":"capitalisation","input":"i will travel to london on monday in january","expected":"I will travel to London on Monday in January.","partial":null},
 {"type":"punctuation","input":"where are we going tomorrow","expected":"Where are we going tomorrow?","partial":null},
 {"type":"grammar","input":"she go to the gym every morning","expected":"She goes to the gym every morning.","partial":null},
 {"type":"grammar","input":"they was waiting for the bus","expected":"They were waiting for the bus.","partial":null},
 {"type":"grammar","input":"i has a lot of work to do","expected":"I have a lot of work to do.","partial":null},
 {"type":"grammar","input":"we have went to the museum","expected":"We have gone to the museum.","partial":null},
 {"type":"grammar","input":"i seen a beautiful bird yesterday","expected":"I saw a beautiful bird yesterday.","partial":null},
 {"type":"grammar","input":"i should of called her yesterday","expected":"I should have called her yesterday.","partial":null},
 {"type":"grammar","input":"it's a lovely day and its a pleasure to be outside","expected":"It's a lovely day and it's a pleasure to be outside.","partial":null},
 {"type":"grammar","input":"their going to visit us tomorrow","expected":"They're going to visit us tomorrow.","partial":"Their going to visit us tomorrow."},
 {"type":"preserve","input":"I had had a long day.","expected":"I had had a long day.","partial":null},
 {"type":"preserve","input":"I know that that is true.","expected":"I know that that is true.","partial":null},
 {"type":"preserve","input":"I think she is right.","expected":"I think she is right.","partial":null},
 {"type":"preserve","input":"My neighbour organised a colourful theatre programme.","expected":"My neighbour organised a colourful theatre programme.","partial":null},
 {"type":"preserve","input":"We visited Glyndebourne with Llewellyn.","expected":"We visited Glyndebourne with Llewellyn.","partial":null},
 {"type":"preserve","input":"The ecommerce website and the podcast were excellent.","expected":"The ecommerce website and the podcast were excellent.","partial":null},
 {"type":"preserve","input":"I was very, very tired.","expected":"I was very, very tired.","partial":null},
 {"type":"preserve","input":"The doctor said I had been waiting too long.","expected":"The doctor said I had been waiting too long.","partial":null},
 {"type":"preserve","input":"I enjoyed the cake. It was delicious.","expected":"I enjoyed the cake. It was delicious.","partial":null},
 {"type":"preserve","input":"- milk\n- apples\n- breakfast rolls\nhttps://example.invalid/teh","expected":"- milk\n- apples\n- breakfast rolls\nhttps://example.invalid/teh","partial":null},
 {"type":"preserve","input":"The train leaves at 09:30. It costs £12.50.","expected":"The train leaves at 09:30. It costs £12.50.","partial":null},
 {"type":"preserve","input":"We went to the park and when we arrived it was raining.","expected":"We went to the park and when we arrived it was raining.","partial":null},
 {"type":"long","input":"yesterday i went to london with a freind we were celbrating a birthday the weather was lovely when we arrived at the hotel we had a cup of tea however we were tired so we went to bed early i dont think we will forget our trip","expected":"Yesterday I went to London with a friend. We were celebrating a birthday. The weather was lovely. When we arrived at the hotel, we had a cup of tea. However, we were tired so we went to bed early. I don't think we will forget our trip.","partial":"Yesterday I went to London with a friend. We were celebrating a birthday. The weather was lovely when we arrived at the hotel we had a cup of tea however we were tired so we went to bed early I don't think we will forget our trip."},
 {"type":"preserve","input":"If she were here, we could go.","expected":"If she were here, we could go.","partial":null},
 {"type":"preserve","input":"I suggest she go home.","expected":"I suggest she go home.","partial":null},
 {"type":"preserve","input":"I know why they went there.","expected":"I know why they went there.","partial":null},
 {"type":"preserve","input":"I was told that he have the option.","expected":"I was told that he have the option.","partial":null},
 {"type":"preserve","input":"We went home because we were tired.","expected":"We went home because we were tired.","partial":null},
 {"type":"preserve","input":"What we have learned is important.","expected":"What we have learned is important.","partial":null},
 {"type":"preserve","input":"The company has its own website.","expected":"The company has its own website.","partial":null},
 {"type":"preserve","input":"She said, “They was waiting”, and laughed.","expected":"She said, “They was waiting”, and laughed.","partial":null},
 {"type":"preserve","input":"We walked to the park where we met a friend.","expected":"We walked to the park where we met a friend.","partial":null},
 {"type":"preserve","input":"My sister said she went to the park.","expected":"My sister said she went to the park.","partial":null},
 {"type":"preserve","input":"I left at 10:15 and paid £8.75.","expected":"I left at 10:15 and paid £8.75.","partial":null},
 {"type":"preserve","input":"I know she has a plan and they are ready.","expected":"I know she has a plan and they are ready.","partial":null},
 {"type":"preserve","input":"The dog was happy wagging its tail.","expected":"The dog was happy wagging its tail.","partial":null},
 {"type":"preserve","input":"“where are you going” she asked.","expected":"“where are you going” she asked.","partial":null},
 {"type":"preserve","input":"The meeting with Dr Singh was on Friday.","expected":"The meeting with Dr Singh was on Friday.","partial":null},
 {"type":"grammar","input":"we was lucky to catch the train","expected":"We were lucky to catch the train.","partial":null},
 {"type":"grammar","input":"he do his homework every day","expected":"He does his homework every day.","partial":null},
 {"type":"grammar","input":"she have finished the painting","expected":"She has finished the painting.","partial":null},
 {"type":"grammar","input":"we had took the wrong turn","expected":"We had taken the wrong turn.","partial":null},
 {"type":"grammar","input":"i could of asked for directions","expected":"I could have asked for directions.","partial":null},
 {"type":"grammar","input":"its been a long day","expected":"It's been a long day.","partial":null},
 {"type":"punctuation","input":"how did we get here","expected":"How did we get here?","partial":null},
 {"type":"punctuation","input":"i came home we ate dinner","expected":"I came home. We ate dinner.","partial":null},
 {"type":"typo","input":"we havnt recieved any letters yet","expected":"We haven't received any letters yet.","partial":null},
 {"type":"long","input":"yesterday i travelled to edinburgh with a freind we were celbrating a special occasion when we arrived we had lunch however the journey had been tiring","expected":"Yesterday I travelled to Edinburgh with a friend. We were celebrating a special occasion. When we arrived, we had lunch. However, the journey had been tiring.","partial":"Yesterday I travelled to Edinburgh with a friend. We were celebrating a special occasion when we arrived we had lunch however the journey had been tiring."},
 {"type":"preserve","input":"She read the book yesterday.","expected":"She read the book yesterday.","partial":null},
 {"type":"preserve","input":"I have saw blades in my shed.","expected":"I have saw blades in my shed.","partial":null},
 {"type":"preserve","input":"We met the people we were looking for.","expected":"We met the people we were looking for.","partial":null},
 {"type":"preserve","input":"We met the people we were looking for","expected":"We met the people we were looking for.","partial":null},
 {"type":"preserve","input":"I found the book you were looking for","expected":"I found the book you were looking for.","partial":null},
 {"type":"preserve","input":"I bought the tickets we had discussed","expected":"I bought the tickets we had discussed.","partial":null},
 {"type":"preserve","input":"We were looking at the photos we had taken","expected":"We were looking at the photos we had taken.","partial":null},
 {"type":"punctuation","input":"What did we do yesterday. I don't remember","expected":"What did we do yesterday. I don't remember.","partial":null},
 {"type":"punctuation","input":"how are you","expected":"How are you?","partial":null},
 {"type":"preserve","input":"We will help however we can.","expected":"We will help however we can.","partial":null},
 {"type":"preserve","input":"We will help however we can","expected":"We will help however we can.","partial":null},
 {"type":"preserve","input":"She said, 'They was waiting', and laughed.","expected":"She said, 'They was waiting', and laughed.","partial":null},
 {"type":"grammar","input":"They was waiting in the rain.","expected":"They were waiting in the rain.","partial":null},
 {"type":"long","input":"yesterday i travelled to edinburgh with a freind we were celbrating a special occasion we had a lovely lunch\nwhen we arrived home i was tired. I apreciate your help with the arrangments. We had a lovely time but we were tired\nshe have finished the painting. They was waiting at the station. I could of called earlier. I had had a busy day. My neighbour organised a colourful theatre programme. however we decided to stay another night","expected":"Yesterday I travelled to Edinburgh with a friend. We were celebrating a special occasion. We had a lovely lunch.\nWhen we arrived home, I was tired. I appreciate your help with the arrangements. We had a lovely time, but we were tired.\nShe has finished the painting. They were waiting at the station. I could have called earlier. I had had a busy day. My neighbour organised a colourful theatre programme. However, we decided to stay another night.","partial":null}
];
for(const [index,c] of stressCases.entries())test('offline stress '+(index+1)+' '+c.type+(c.partial?' (known limitation)':''),()=>{
 const result=offlineProofread(c.input,spell);assert.equal(result.text,c.partial||c.expected);
 if(c.partial)assert.notEqual(result.text,c.expected);
 if(c.input.includes('journay'))assert.ok(result.uncertain.some(x=>x.word==='journay'&&x.suggestions.includes('journey')));
});

test('direct offline correction prepares exact field changes before applying',async()=>{
 const target={...field({name:'text'}),closest:selector=>selector.includes('[data-diary]'),value:'teh note',isConnected:true,maxLength:100};
 const result=await prepareOfflineCorrection(target,{review:async text=>({text:text.replace('teh','The')})});
 assert.equal(result.status,'ready');assert.equal(result.original,'teh note');assert.equal(result.corrected,'The note');assert.equal(target.value,'teh note');
});
test('direct offline correction discards delayed results on edit, field switch, account change or failure',async()=>{
 const target={...field({name:'text'}),closest:selector=>selector.includes('[data-diary]'),value:'teh note',isConnected:true,maxLength:100};let resolve;let current=true;
 const pending=prepareOfflineCorrection(target,{isCurrent:()=>current,review:()=>new Promise(r=>resolve=r)});
 current=false;resolve({text:'The note'});assert.equal((await pending).status,'stale');assert.equal(target.value,'teh note');
 current=true;const changed=prepareOfflineCorrection(target,{review:async()=>{target.value='new note';return {text:'The note'};}});assert.equal((await changed).status,'stale');
 assert.equal((await prepareOfflineCorrection(target,{review:async()=>{throw Error('offline');}})).status,'unavailable');
 target.maxLength=3;assert.equal((await prepareOfflineCorrection(target,{review:async()=>({text:'Too long'} )})).status,'unavailable');
});

test('note editors retain writing and clear eligibility but disable proofreading',async()=>{
 const target={...field({name:'notes'}),value:'teh note',isConnected:true,maxLength:100};
 assert.equal(isWritingField(target),true);
 assert.equal(isProofreadableField(target),true);
 assert.equal(isReviewableField(target),false);
 assert.equal((await prepareOfflineCorrection(target,{review:async()=>assert.fail('note review must not execute')})).status,'stale');
});
