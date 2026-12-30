import test from 'node:test';
import assert from 'node:assert/strict';
import { createDayDisclosurePreferences, dayRitualTasks, ritualTaskDate, dayRitualKeys, unfinishedRitualPriorities, ritualPriorityMovePatch, dailyDiarySections, dailyDiaryText, dayRitualLine, ritualPriorityPatch, dayRitualArt, dayRitualStepIcon, ritualWeekday, ritualWeekGlance, ritualStripPrefs, ritualSceneFor, ritualScenes } from '../day-rituals.js';

test('daily pages use exact scheduled dates and exclude archived/deleted items, without mutating tasks',()=>{
 const day='2026-12-20', tasks=[
  {id:'a',date:'2026-12-19',done:false,title:'Earlier',listId:'work'},
  {id:'b',date:day,done:false,title:'Today'},
  {id:'c',date:day,done:true,title:'Ticked'},
  {id:'d',date:'2026-12-19',done:true},{id:'e',date:day,archived:true},
  {id:'f',date:day,deleted:true},{id:'g',date:'2026-12-18'},
 ];
 const copy=structuredClone(tasks),r=dayRitualTasks(tasks,day);
 assert.deepEqual(r.yesterday.map(t=>t.id),['a']);assert.deepEqual(r.unfinished.map(t=>t.id),['b']);
 assert.deepEqual(r.completed.map(t=>t.id),['c']);assert.deepEqual(tasks,copy);
});
test('only a currently unfinished task on the correct source date can be rescheduled, including month/year boundaries',()=>{
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31'},'2027-01-01','open'),'2027-01-01');
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31'},'2026-12-31','close'),'2027-01-01');
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31',done:true},'2026-12-31','close'),null);
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-30'},'2026-12-31','close'),null);
 assert.equal(ritualTaskDate({id:'a',date:'2026-12-31',deleted:true},'2026-12-31','close'),null);
});
test('daily intentions and reflections keep separate date-bound keys and reuse current priority keys',()=>{
 assert.deepEqual(dayRitualKeys('2026-12-20'),{priorities:['day:2026-12-20:priority:1','day:2026-12-20:priority:2','day:2026-12-20:priority:3'],intention:'day:2026-12-20:intention',evening:'day:2026-12-20:evening-note',opened:'day:2026-12-20:ritual-opened',closed:'day:2026-12-20:ritual-closed'});
 assert.equal(dayRitualKeys('2026-02-30'),null);
 assert.equal(dayRitualKeys('bad'),null);
});

test('calm original daily prompts are deterministic, distinct and date-bound',()=>{
 const day='2026-12-20';assert.ok(dayRitualLine(day,'open').length>15);
 assert.notEqual(dayRitualLine(day,'open'),dayRitualLine(day,'close'));
 assert.equal(dayRitualLine(day,'open'),dayRitualLine(day,'open'));
 assert.equal(dayRitualLine('bad','open'),'');
});
test('prioritising uses only a vacant slot and never changes or duplicates the original task',()=>{
 const day='2026-12-20',keys=dayRitualKeys(day),task={id:'a',date:day,title:'Collect parcel',done:false,listId:'local'};
 const entries={[keys.priorities[0]]:'Existing priority','unrelated':'Keep me'};
 const patch=ritualPriorityPatch(task,day,entries);assert.deepEqual(patch,{[keys.priorities[1]]:'Collect parcel',[keys.priorities[1]+':done']:'false',[keys.priorities[1]+':taskId']:'a'});
 assert.equal(entries[keys.priorities[0]],'Existing priority');assert.equal(entries[keys.priorities[1]],undefined);assert.equal(task.done,false);
 assert.equal(ritualPriorityPatch(task,day,{...entries,...patch}),null);
 assert.equal(ritualPriorityPatch({...task,done:true},day,entries),null);
 assert.equal(ritualPriorityPatch(task,'2026-12-21',entries),null);
 assert.deepEqual(ritualPriorityPatch(task,day,Object.fromEntries(keys.priorities.map(k=>[k,'Filled']))),{['day:'+day+':priority-count']:'4',['day:'+day+':priority:4']:task.title,['day:'+day+':priority:4:done']:'false',['day:'+day+':priority:4:taskId']:task.id});
});

test('morning and evening illustrations are distinct, decorative inline vectors',()=>{
 const dawn=dayRitualArt('open'),night=dayRitualArt('close');
 assert.notEqual(dawn,night);
 for(const art of [dawn,night,...[1,2,3].flatMap(n=>[dayRitualStepIcon('open',n),dayRitualStepIcon('close',n)])]){
  assert.match(art,/^<svg/);assert.match(art,/aria-hidden="true"/);assert.doesNotMatch(art,/https?:|<script|<image|href=/i);
 }
 assert.notEqual(dayRitualStepIcon('open',1),dayRitualStepIcon('close',1));
});

test('Monday glance deduplicates spanning events and skips reminders and meal plans',()=>{
 const mon='2026-12-21',shared={id:'holiday',title:'Family visit'};
 const items={ [mon]:[shared,{id:'meal',title:'Dinner',mealPlannerRecipeId:'recipe'}], '2026-12-22':[shared,{id:'work',title:'Meeting',time:'09:00'},{id:'reminder',title:'Reminder',source:'notebook-reminder'}] };
 const result=ritualWeekGlance(mon,day=>items[day]||[]);
 assert.equal(result.count,2);
 assert.deepEqual(result.highlights.map(e=>[e.title,e.date]),[['Family visit',mon],['Meeting','2026-12-22']]);
 assert.equal(ritualWeekGlance('2026-12-22',()=>[]),null);
});
test('Friday carry is explicit, only moves an unfinished task to Monday, and crosses years correctly',()=>{
 const fri='2027-12-31',task={id:'report',date:fri,listId:'work',title:'Report'};
 assert.equal(ritualWeekday(fri),5);
 assert.equal(ritualTaskDate(task,fri,'close'),'2028-01-01');
 assert.equal(ritualTaskDate(task,fri,'close','monday'),'2028-01-03');
 assert.equal(ritualTaskDate({...task,done:true},fri,'close','monday'),null);
 assert.equal(ritualTaskDate({...task,date:'2027-12-30'},'2027-12-30','close','monday'),null);
 assert.equal(task.date,fri);
});
test('optional strips have separate morning and evening defaults and hide rather than delete',()=>{
 const prefs={open:{weather:false},close:{reflection:false,tomorrow:false}};
 assert.deepEqual(ritualStripPrefs('open',prefs),{meal:true,habits:true,weekly:true});
 assert.deepEqual(ritualStripPrefs('close',prefs),{meal:true,habits:true,tomorrow:false,reflection:false});
 assert.equal(prefs.open.weather,false);
});

test('52 seasonal pairs are unique, deterministic and stable during each ISO week',()=>{
 const seen=new Set(),art=new Set();
 for(let i=0;i<52;i++){
  const monday=new Date(Date.UTC(2026,0,5)+i*7*86400000);
  // 2026 has 53 ISO weeks; use week 1's actual Monday below instead.
  monday.setUTCDate(monday.getUTCDate()-7);
  const day=monday.toISOString().slice(0,10),scene=ritualSceneFor(day);
  assert.equal(scene.week,i+1);seen.add(scene.name);
  for(let offset=1;offset<7;offset++){
   const other=new Date(monday.getTime()+offset*86400000).toISOString().slice(0,10);
   assert.deepEqual(ritualSceneFor(other),scene);
  }
  for(const mode of ['open','close']){
   const svg=dayRitualArt(mode,day);art.add(svg);
   assert.match(svg,/^<svg/);assert.match(svg,/aria-hidden="true"/);
   assert.match(svg,new RegExp('data-ritual-scene="'+i+'"'));
   assert.doesNotMatch(svg,/https?:|<script|<image|href=/i);
  }
 }
 assert.equal(ritualScenes.length,52);assert.equal(seen.size,52);assert.equal(art.size,104);
 assert.notEqual(ritualSceneFor('2026-12-21').name,ritualSceneFor('2026-12-28').name);
 assert.notEqual(ritualSceneFor('2026-12-28').name,ritualSceneFor('2027-01-04').name);
});

test('actual completion day includes overdue, undated and archived ticks; excludes deleted and other dates',()=>{
 const day='2026-12-20',tasks=[
  {id:'legacy',date:day,done:true},
  {id:'overdue',date:'2026-12-19',done:true,completedOn:day},
  {id:'undated',done:true,completedOn:day},
  {id:'archived',date:'2026-12-19',done:true,completedOn:day,archived:true},
  {id:'deleted',date:day,done:true,completedOn:day,deleted:true},
  {id:'early',date:day,done:true,completedOn:'2026-12-19'},
  {id:'undone',date:day,done:false,completedOn:day},
 ];
 assert.deepEqual(dayRitualTasks(tasks,day).completed.map(t=>t.id),['legacy','overdue','undated','archived']);
 assert.deepEqual(dayRitualTasks(tasks,'2026-12-19').completed.map(t=>t.id),['early']);
});

test('completion helper records the actual day, reopening clears it and undo preserves original fields',async()=>{
 const {setTaskDone,duplicateTask}=await import('../tasks.js');
 const task={id:'x',date:'2026-12-19'},before=structuredClone(task);
 const undo=setTaskDone(task,true,'2026-12-20');assert.equal(task.completedOn,'2026-12-20');assert.equal(task.done,true);
 assert.equal(duplicateTask(task,'copy').completedOn,undefined);
 const undoOpen=setTaskDone(task,false,'2026-12-21');assert.equal(task.completedOn,undefined);
 undoOpen();assert.equal(task.completedOn,'2026-12-20');
 undo();assert.deepEqual(task,before);
});

test('priority link refers to the same dated task; returned and overdue tasks are never lost',async()=>{
 const {priorityTaskSlot,priorityTaskFor,taskHiddenByPriority}=await import('../tasks.js');
 const day='2026-12-20',t={id:'linked',title:'Focus task',date:day,done:false},entries=ritualPriorityPatch(t,day,{});
 assert.equal(priorityTaskSlot(t,entries),'day:2026-12-20:priority:1');
 assert.equal(priorityTaskFor([t],entries,'day:2026-12-20:priority:1'),t);
 assert.equal(taskHiddenByPriority(t,entries,day),true);
 assert.equal(taskHiddenByPriority(t,entries,'2026-12-21'),false,'overdue unfinished task returns to view');
 assert.equal(taskHiddenByPriority({...t,date:'2026-12-21'},entries,day),false);
 assert.equal(priorityTaskFor([t],{},'day:2026-12-20:priority:1'),null);
 assert.equal(t.done,false);assert.equal(t.date,day);
});

test('weekly worlds have unique focal compositions, seasonal movement and an independent evening effect',()=>{
 const motifs=new Set(),objects=new Set(),compositions=new Set(),nightEffects=new Set(),palettes=new Set();
 for(let i=0;i<52;i++){
  const d=new Date(Date.UTC(2025,11,29)+i*7*86400000).toISOString().slice(0,10),scene=ritualSceneFor(d);
  motifs.add(scene.motif);objects.add(scene.objects);palettes.add(scene.palette);nightEffects.add(scene.nightMotion);
  const day=dayRitualArt('open',d),night=dayRitualArt('close',d);
  assert.ok(day.includes('data-scene-composition="'+scene.motif+'"'));
  // Compare actual visible SVG geometry, not the metadata or palette.
  const composition=day.slice(day.indexOf('data-scene-composition'),day.indexOf('</svg>')).replace(/data-scene-composition="[^"]+"/g,'').replace(/#[0-9a-f]{3,8}/gi,'#colour').replace(/--scene-delay:-[\d.]+s/g,'--scene-delay:0s');
  compositions.add(composition);
  assert.match(day,/ritual-scene-motion/);assert.match(night,/ritual-scene-motion/);
  assert.ok(night.includes('data-night-motion="'+scene.nightMotion+'"'));
  if(scene.season==='winter'){assert.equal(scene.motion,'snow');assert.match(day,/ritual-motion-snow/);assert.match(night,/ritual-motion-snow/);}
  if(i>=8&&i<=20)assert.equal(scene.season,'spring');
  if(i>=21&&i<=33)assert.equal(scene.season,'summer');
  if(i>=34&&i<=46)assert.equal(scene.season,'autumn');
 }
 assert.equal(motifs.size,52);assert.equal(objects.size,52);assert.equal(compositions.size,52);
 assert.ok(palettes.size>=16);assert.ok(nightEffects.size>=8);
 assert.equal(ritualSceneFor('2026-12-21').motif,'christmas-square');
 assert.equal(ritualSceneFor('2026-12-14').motif,'winter-aurora');
 assert.equal(ritualSceneFor('2026-12-28').motif,'new-year');
});


import {appointmentLookahead,appointmentLookaheadItems,countdownDays,countdownPins,countdownPinKey,resolveCountdownPin} from '../day-rituals.js';
import {eventOnDate} from '../calendar.js';
test('lookahead supports 7, 30 and custom dates across new year and DST',()=>{
 assert.deepEqual(appointmentLookahead('2026-12-23'),{start:'2026-12-23',end:'2026-12-29',mode:'week'});
 assert.equal(appointmentLookahead('2026-12-23','month').end,'2027-01-21');
 assert.equal(appointmentLookahead('2026-12-23','custom','2027-03-27','2027-03-29').end,'2027-03-29');
 assert.equal(appointmentLookahead('2026-12-23','custom','2028-01-01','2027-01-01'),null);
 assert.equal(appointmentLookahead('2026-12-23','custom','2027-01-01','2028-01-02'),null);
 assert.equal(countdownDays('2027-03-29','2027-03-27'),2);
 assert.equal(countdownDays('2027-01-01','2026-12-31'),1);
 assert.equal(countdownDays('2026-12-25','2026-12-25'),0);
 assert.equal(countdownDays('2026-12-25','2026-12-26'),-1);
});
test('lookahead distinguishes repeat occurrences, deduplicates multi-day events, skips tasks and meal reminders',()=>{
 const events=[{id:'xmas',title:'Christmas',date:'2026-12-25',lastDate:'2026-12-26'},{id:'call',title:'Call',date:'2026-12-23',repeat:'daily'},{id:'reminder',title:'Remember',date:'2026-12-23',source:'notebook-reminder'},{id:'meal',title:'Dinner',date:'2026-12-23',mealPlannerRecipeId:'test'},{id:'deleted',title:'Deleted',date:'2026-12-24',deleted:true}];
 const rows=appointmentLookaheadItems(appointmentLookahead('2026-12-23'),d=>events.filter(e=>eventOnDate(e,d)));
 assert.equal(rows.length,8);
 assert.equal(rows.filter(e=>e.id==='xmas').length,1);
 assert.equal(new Set(rows.map(e=>e.key)).size,8);
 assert.equal(rows[0].date,'2026-12-23');
});
test('countdown pins are independent notebook strings, track edit date, and never revive deleted local events',()=>{
 const e={id:'xmas',title:'Christmas',date:'2026-12-25',recurring:false,external:false},key=countdownPinKey(e);
 assert.equal(countdownPins({[key]:JSON.stringify(e),bad:'ignore'}).length,1);
 assert.equal(resolveCountdownPin(e,[e],'2026-12-23').days,2);
 for(const [day,expected] of [['2026-12-22',3],['2026-12-24',1],['2026-12-25',0],['2026-12-26',-1]])assert.equal(resolveCountdownPin(e,[e],day).days,expected);
 assert.equal(resolveCountdownPin(e,[{...e,date:'2026-12-26'}],'2026-12-23').days,3);
 assert.equal(resolveCountdownPin(e,[],'2026-12-23').unavailable,true);
 assert.equal(resolveCountdownPin({...e,external:true},[],'2026-12-23').savedDate,true);
 const r={...e,recurring:true};
 assert.equal(resolveCountdownPin(r,[{...e,repeat:'yearly',exdates:['2026-12-25']}],'2026-12-23').unavailable,true);
 assert.equal(countdownPinKey(r)!==key,true);
});


test('extended priority slots are backward compatible, keep full titles and link tasks without duplication',async()=>{
 const {prioritySlotCount,priorityTaskSlot,priorityTaskFor,taskHiddenByPriority,isPrioritySlot}=await import('../tasks.js');
 const day='2026-12-20',prefix='day:'+day+':priority:',entries={[prefix+1]:'First',[prefix+2]:'Second',[prefix+3]:'Third'};
 const task={id:'extra',date:day,title:'A long priority '+ 'with all the details '.repeat(15),done:false};
 const patch=ritualPriorityPatch(task,day,entries);Object.assign(entries,patch);
 assert.equal(prioritySlotCount(day,entries),4);assert.equal(entries[prefix+4],task.title.trim());
 assert.equal(dayRitualKeys(day,entries).priorities.length,4);
 assert.equal(priorityTaskSlot(task,entries),prefix+4);assert.equal(priorityTaskFor([task],entries,prefix+4),task);
 assert.equal(taskHiddenByPriority(task,entries,day),true);assert.equal(ritualPriorityPatch(task,day,entries),null);
 delete entries['day:'+day+':priority-count'];assert.equal(prioritySlotCount(day,entries),4,'existing extra priorities survive missing count metadata');
 assert.equal(isPrioritySlot(prefix+50),true);assert.equal(isPrioritySlot(prefix+51),false);
 assert.equal(prioritySlotCount('2026-12-21',entries),3,'another date starts with three slots');
});

test('Diary copies date-bound notes and live intention/reflection without overwriting or duplicating free writing',()=>{
 const day='2026-12-25',entries={'day:2026-12-25:intention':'Enjoy the day','day:2026-12-25:notes':'My original note','day:2026-12-25:evening-note':'Good dinner','day:2026-12-26:intention':'Different date'};
 assert.deepEqual(dailyDiarySections(day,entries).map(x=>x.label),['Morning intention','Notes','Evening reflection']);
 assert.equal(dailyDiaryText(day,entries),'Morning intention\nEnjoy the day\n\nNotes\nMy original note\n\nEvening reflection\nGood dinner');
 entries['day:2026-12-25:intention']='Updated intention';assert.match(dailyDiaryText(day,entries,true),/Updated intention[\s\S]*Handwritten notes remain/);assert.equal(entries['day:2026-12-25:notes'],'My original note');
 assert.equal(dailyDiaryText('2026-12-24',entries),'');
});

test('evening review includes written and linked unfinished priorities without reviving stale links',()=>{
 const day='2026-12-31',target='2027-01-01',keys=dayRitualKeys(day).priorities,base='day:'+day+':priority:',entries={
 [keys[0]]:'Written priority',[keys[1]]:'Old title',[keys[1]+':taskId']:'linked',[keys[2]]:'Finished',[keys[2]+':done']:'true',
 [base+'4']:'Stale',[base+'4:taskId']:'stale',[base+'5']:'Fifth priority',
 ['day:'+target+':priority:1']:'Keep existing text',
 };
 const tasks=[{id:'linked',date:day,title:'Updated title',googleTask:{id:'g'},done:false},{id:'stale',date:target,title:'Moved elsewhere'}];
 assert.deepEqual(unfinishedRitualPriorities(day,tasks,entries).map(row=>row.title),['Written priority','Updated title','Fifth priority']);
 const moved=ritualPriorityMovePatch(keys[1],day,target,tasks,entries);
 assert.equal(moved.task,tasks[0]);assert.deepEqual(moved.patch,{[keys[1]]:undefined,[keys[1]+':done']:undefined,[keys[1]+':taskId']:undefined,['day:'+target+':priority:2']:'Updated title',['day:'+target+':priority:2:done']:'false',['day:'+target+':priority:2:taskId']:'linked'});
 assert.equal(ritualPriorityMovePatch(base+'4',day,target,tasks,entries),null);
 assert.equal(ritualPriorityMovePatch(keys[0],day,'2027-02-30',tasks,entries),null);
 assert.equal(ritualPriorityMovePatch(keys[0],day,day,tasks,entries),null);
 assert.equal(entries['day:'+target+':priority:1'],'Keep existing text');
 assert.equal(tasks[0].date,day);
});

test('day disclosures follow actual contents, isolate day/account, and honour manual choices until occupancy changes',()=>{
 const data=new Map(),storage=()=>({getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)});
 const p=createDayDisclosurePreferences({storage}),a='fixture-a',b='fixture-b',day='2026-12-30',tomorrow='2026-12-31';
 for(const section of ['day-priorities','day-tasks','rituals','day-reminders']){
  assert.equal(p.collapsed(a,day,section,false),true);assert.equal(p.collapsed(a,tomorrow,section,true),false);
  p.remember(a,day,section,false,false);assert.equal(p.collapsed(a,day,section,false),false);
  assert.equal(p.collapsed(b,day,section,false),true);assert.equal(p.collapsed(a,tomorrow,section,false),true);
  const reopened=createDayDisclosurePreferences({storage});assert.equal(reopened.collapsed(a,day,section,false),false);
  assert.equal(p.collapsed(a,day,section,true),false);
  p.remember(a,day,section,true,true);assert.equal(p.collapsed(a,day,section,true),true);
  assert.equal(p.collapsed(a,day,section,false),true);
  assert.equal(p.collapsed(a,day,section,true),false);
 }
});
test('day disclosure preferences remain usable if storage is unavailable or corrupt, and bounded',()=>{
 const p=createDayDisclosurePreferences({storage:()=>{throw Error('Storage disabled')},limit:2});
 p.remember('fixture','2026-12-28','day-tasks',true,true);
 p.remember('fixture','2026-12-29','day-tasks',true,true);
 p.remember('fixture','2026-12-30','day-tasks',true,true);
 assert.equal(p.collapsed('fixture','2026-12-28','day-tasks',true),false);
 assert.equal(p.collapsed('fixture','2026-12-30','day-tasks',true),true);
 const corrupt=createDayDisclosurePreferences({storage:()=>({getItem:()=>'{bad',setItem:()=>{}})});
 assert.equal(corrupt.collapsed('fixture','2026-12-30','rituals',false),true);
});
