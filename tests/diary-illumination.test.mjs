import test from 'node:test';
import assert from 'node:assert/strict';
import {illuminationStyles,normalizeIllumination,effectiveIllumination,illuminatedLetter,diaryPrefs,newDiaryEntry,normalizeDiaryEntry} from '../diary-book.js';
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
