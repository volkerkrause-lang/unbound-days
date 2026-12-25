import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiary, mergeDiaryNote, diaryDate, findDiaryEntries, diaryMonthDays} from '../diary.js';
test('date validation rejects impossible days',()=>{assert.equal(diaryDate('2026-02-29'),false);assert.equal(diaryDate('2028-02-29'),true);});
test('calendar snapshots update separately, preserving diary writing and unrelated copies',async()=>{
 let state={entries:{'2026-12-25':{text:'Own text'}}};let writes=0;
 const diary=createDiary({getDiary:()=>state,saveEntry:async(date,entry)=>{state.entries[date]=entry;writes++;}});
 const spec={date:'2026-12-25',sourceId:'source-1',title:'Day note',text:'The first version'};
 await diary.copyNote(spec);await diary.copyNote(spec);
 const result=await diary.copyNote({...spec,text:'Updated day note'});
 assert.equal(result,true);assert.equal(writes,2);
 assert.equal(state.entries[spec.date].text,'Own text');assert.equal(state.entries[spec.date].snapshots.length,1);
 assert.equal(findDiaryEntries(state,{query:'updated DAY',month:'2026-12'}).length,1);
 assert.equal(findDiaryEntries(state,{query:'updated DAY',month:'2026-11'}).length,0);
});
test('no save is reported when writing fails',async()=>{const diary=createDiary({getDiary:()=>({}),saveEntry:()=>false});await assert.rejects(diary.copyNote({date:'2026-12-25',text:'Hello',sourceId:'id'}),/could not be saved/);});


test('calendar grid uses Monday-first order and real month boundaries',()=>{const days=diaryMonthDays('2026-12');assert.equal(days[0],null);assert.equal(days[1],'2026-12-01');assert.equal(days.at(-1),'2026-12-31');assert.equal(diaryMonthDays('2026-13').length,0);assert.equal(diaryMonthDays('2028-02').at(-1),'2028-02-29');});
