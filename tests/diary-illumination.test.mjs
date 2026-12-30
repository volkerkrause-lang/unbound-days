import test from 'node:test';
import assert from 'node:assert/strict';
import {illuminationStyles,normalizeIllumination,effectiveIllumination,illuminatedLetter,splitIlluminatedText,illuminatedBody,initialArtwork,diaryPrefs,newDiaryEntry,normalizeDiaryEntry} from '../diary-book.js';
test('ten original styles plus off and legacy defaults',()=>{
 assert.equal(Object.keys(illuminationStyles).length,11);
 assert.equal(new Set(Object.values(illuminationStyles).filter(s=>s.art).map(s=>s.art)).size,10);
 assert.deepEqual(diaryPrefs().illumination,{style:'off',paper:'none',frequency:'entry'});
 assert.deepEqual(normalizeIllumination({style:'<svg>',paper:'__proto__',frequency:'x'}),diaryPrefs().illumination);
});
test('entry override, inherit and off with retained paper do not alter diary content',()=>{
 const prefs=diaryPrefs({illumination:{style:'royal',paper:'royal',frequency:'page'}});
 const e=newDiaryEntry('2026-12-30',prefs,'test-entry');
 e.title='Memo';e.pages[0].text='  “Élan is lovely.”';e.pages[0].media=[{id:'test-photo',name:'Test photo',type:'image/png'}];
 e.pages[0].ink={id:'test-ink',name:'Test drawing',type:'application/json'};
 e.pages.push({...e.pages[0],id:'second-page',text:'Second page'});
 assert.equal(effectiveIllumination(prefs,e).style,'royal');
 assert.equal(illuminatedLetter(e,0,prefs.illumination),'É');
 assert.equal(illuminatedLetter(e,1,prefs.illumination),'S');
 assert.equal(illuminatedLetter(e,1,{...prefs.illumination,frequency:'entry'}),'');
 e.illumination={style:'off',paper:'royal',frequency:'page'};
 const loaded=normalizeDiaryEntry(structuredClone(e),prefs);
 assert.deepEqual(effectiveIllumination(prefs,loaded),e.illumination);
 assert.equal(illuminatedLetter(loaded,0,loaded.illumination),'');
 assert.equal(loaded.pages[0].text,e.pages[0].text);
 assert.equal(loaded.pages[0].media[0].id,e.pages[0].media[0].id);
 assert.equal(loaded.pages[0].ink.id,e.pages[0].ink.id);
 assert.equal(loaded.pages[0].paper,e.pages[0].paper);
 loaded.illumination=null;assert.equal(effectiveIllumination(prefs,loaded).style,'royal');
});

test('drop cap substitutes only the opening letter in the reading mirror, never the saved body',()=>{
 const setting={style:'royal',paper:'royal',frequency:'page'},text='  “Élan & <a lovely day>”';
 assert.deepEqual(splitIlluminatedText(text),{prefix:'  “',letter:'É',rest:'lan & <a lovely day>”'});
 const markup=illuminatedBody(text,setting);
 assert.match(markup,/data-illumination-initial/);
 assert.match(markup,/>É<\/text>/);
 assert.match(markup,/class="rb-illumination-continuation">lan &amp; &lt;a lovely day&gt;”<\/span>/);
 assert.doesNotMatch(markup,/Élan/);
 assert.equal(illuminatedBody('2026: News',setting),'2026: News');
 assert.equal(illuminatedBody('éclair',{...setting,style:'off'}),'éclair');
 assert.equal(illuminatedLetter({title:'No body',pages:[{text:''}]},0,setting),'');
 assert.equal(illuminatedLetter({pages:[{text:'e\u0301lan'}]},0,setting),'E\u0301');
});
test('original richly patterned artwork escapes arbitrary initials and contains multiple motifs',()=>{
 for(const id of Object.keys(illuminationStyles).filter(id=>id!=='off')){
  const art=initialArtwork(id,'A');
  assert.match(art,/viewBox="0 0 100 100"/);
  assert.ok((art.match(/<(?:path|circle|ellipse|rect)\b/g)||[]).length>=12,id);
  assert.equal((art.match(/<text\b/g)||[]).length,1,id);
  assert.ok(art.includes('<linearGradient')&&art.includes('<pattern'),id);
  assert.doesNotMatch(initialArtwork(id,'<script>'),/<script>/);
 }
});
