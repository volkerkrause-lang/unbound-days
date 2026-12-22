import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {compactFormToolbar,pinTabButton} from '../planning-builder.js';
import * as templates from '../templates.js';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
function harness(entries={}){const ctx={...structuredClone({...templates}),packingTripReturn:null,compactFormToolbar,pinTabButton,structuredClone,accountLocked:false,pendingNotebookPatch:null,storageCorrupt:false,externalChange:false,Gym:{createGymController:()=>({})},confirmAction:()=>{},snapshot:()=>{},download:()=>{},PackGo:{createPackingController:()=>({})},MealPlanner:{createMealPlanner:()=>({render:()=>'',handle:()=>false,recipeOptions:()=>'',addCalendarMeals:()=>{},addCalendarMeal:()=>null})},document:{addEventListener:()=>{},querySelector:()=>null,querySelectorAll:()=>[]},id:()=>'',openModal:()=>{},closeModal:()=>{},state:{entries,settings:{}},entry:k=>entries[k]||'',esc:String,ruled:(key,label)=>`<textarea data-entry="${key}">${entries[key]||''}</textarea>`,save:()=>{},render:()=>{},toast:()=>{}};ctx.saveNotebookPatch=async(changes,settings)=>{Object.assign(ctx.state.entries,changes);Object.assign(ctx.state.settings,settings);return true;};vm.createContext(ctx);vm.runInContext("\nlet plannerPage='old',plannerCategory=null,plannerSearch='',plannerPinned=false,plannerMode='forms',plannerManagingForms=false,section='goals',closed=false;\n"+source.slice(source.indexOf('function plannerRecords()'),source.search(/document\.addEventListener\(\s*['"]input['"],\s*\(?e\)?\s*=>\s*\{\s*if\s*\(\s*e\.target\.id\s*===\s*['"]planner-search['"]/)),ctx);return ctx;}
test('all 43 forms include a dedicated moving planner without changing saved answers and retain existing answers under original labels',()=>{const entries={'form:old:type':'normal-day','form:old:title':'My routine','form:old:section-0':'Existing personal writing','form:old:cell-0-0':'Existing row'};const original=JSON.stringify(entries);const c=harness(entries);assert.equal(vm.runInContext('plannerTemplates.length',c),43);assert.equal(vm.runInContext('plannerTemplates.filter(t=>t.id!=="moving-planner").every(t=>plannerFlows[t.id]?.columns.length===4)',c),true);assert.equal(vm.runInContext('plannerTemplates.find(t=>t.id==="moving-planner").title.includes("Moving Planner")',c),true);const html=vm.runInContext('renderPlanner()',c);assert.ok(html.includes('Your previous answers'));assert.ok(html.includes('Existing personal writing'));assert.ok(html.includes('Existing row'));assert.ok(html.includes('flow-cell-0-0'));assert.equal(JSON.stringify(entries),original);});
test('pinning, completing and archiving a form preserve writing and round-trip as string entries',()=>{const entries={'form:old:type':'holiday','form:old:flow-context':'Keep me','form:old:flow-cell-0-1':'Berlin'};const c=harness(entries);vm.runInContext("plannerClick({plannerPin:'old'});plannerClick({plannerDone:'0'});plannerClick({plannerRow:''});plannerClick({plannerArchive:'old'});",c);assert.equal(entries['form:old:pinned'],'yes');assert.equal(entries['form:old:flow-done-0'],'yes');assert.equal(entries['form:old:rows'],'5');assert.equal(entries['form:old:archived'],'yes');assert.equal(entries['form:old:flow-context'],'Keep me');assert.equal(entries['form:old:flow-cell-0-1'],'Berlin');const restored=JSON.parse(JSON.stringify(entries));assert.deepEqual(restored,entries);vm.runInContext("plannerPinned=true;plannerPage=null",c);assert.ok(!vm.runInContext('renderPlanner()',c).includes('data-planner-open="old"'));});

test('the catalogue adds Savings Finder and the other dedicated planners without changing the 43 existing form definitions',()=>{
 const c=harness();
 assert.deepEqual(Array.from(vm.runInContext('plannerCategories.map(c=>c.title)',c)),['Create a Survey','Self Improvement','Skills','Relationship','Friends and Family','Holiday and Travel','Money and Finances','Home','Cooking & Food','Health and Fitness','Career','Learning']);
 assert.equal(vm.runInContext('new Set(plannerCategories.flatMap(c=>c.templates)).size',c),12);
 assert.equal(vm.runInContext('plannerCategories.flatMap(c=>c.templates).length',c),12);
 assert.equal(vm.runInContext('new Set(Object.values(plannerIcons)).size',c),12);
 assert.equal(vm.runInContext('new Set(plannerTemplates.map(t=>t.id)).size',c),43);
 vm.runInContext("plannerCategory='skills';plannerSearch=''",c);
 assert.match(vm.runInContext('plannerCatalogue()',c),/data-planner-choice="diy"/);
 assert.equal(vm.runInContext('plannerCategories.find(c=>c.templates.includes("diy-workshop")).id',c),'skills');
 vm.runInContext("plannerCategory='money';plannerSearch=''",c);
 const html=vm.runInContext('plannerCatalogue()',c);
 assert.ok(html.includes('data-planner-template="household-budget"'));
 assert.ok(html.includes('data-planner-choice="savings"'));
 assert.ok(!html.includes('data-planner-template="holiday"'));
 vm.runInContext("plannerCategory='surveys';plannerSearch=''",c);
 assert.match(vm.runInContext('plannerCatalogue()',c),/href="\.\/surveys\.html"/);
 vm.runInContext("plannerSearch='whatsapp'",c);
 assert.match(vm.runInContext('plannerCatalogue()',c),/class="planner-card-open">Open tool/);
 c.shoppingIcon=()=>'<svg></svg>';
 vm.runInContext("plannerCategory='home';plannerSearch=''",c);
 const home=vm.runInContext('plannerCatalogue()',c);
 assert.doesNotMatch(home,/data-planner-choice="shopping"/);
 assert.match(home,/data-planner-template="moving-planner"/);
 assert.match(home,/data-planner-choice="verdant"/);
});
test('search crosses sections and saved answers are unaffected by navigation',()=>{const entries={'form:old:type':'normal-day','form:old:title':'Keep routine','form:old:flow-context':'Original writing'};const before=JSON.stringify(entries),c=harness(entries);vm.runInContext("plannerCategory='money';plannerSearch='packing'",c);const html=vm.runInContext('plannerCatalogue()',c);assert.ok(html.includes('data-planner-template="pack-go"'));assert.ok(html.includes('across all sections'));vm.runInContext("plannerClick({plannerCategory:'travel'});plannerClick({plannerCategories:''});",c);assert.equal(vm.runInContext('plannerCategory',c),null);assert.equal(JSON.stringify(entries),before);});

test('Holiday & Travel catalogue exposes only Travel Planner and Packing List',()=>{const c=harness();vm.runInContext("plannerCategory='travel';plannerSearch=''",c);const html=vm.runInContext('plannerCatalogue()',c);assert.equal((html.match(/class="planner-card"/g)||[]).length,2);assert.ok(html.includes('data-planner-choice="travel"'));assert.ok(html.includes('data-planner-template="pack-go"'));for(const label of ['Plan a Holiday Itinerary','Travel and Bookings','Plan Conference or Course Attendance','Plan a Day Out or Weekend Activities','Plan a Family Visit or Reunion'])assert.ok(!html.includes(label),label);});

test('Cooking & Food opens the existing Meal & Recipe Planner; Health retains Gym',()=>{const c=harness();c.shoppingIcon=()=>'<svg></svg>';vm.runInContext("plannerCategory='cooking';plannerSearch=''",c);const html=vm.runInContext('plannerCatalogue()',c);assert.ok(html.includes('data-planner-choice=\"meals\"'));assert.ok(!html.includes('data-planner-template=\"meal-week\"'));assert.match(html,/Cooking & Food/);assert.match(html,/data-planner-choice="shopping"/);vm.runInContext("plannerCategory='health'",c);assert.doesNotMatch(vm.runInContext('plannerCatalogue()',c),/data-planner-choice="meals"/);assert.match(vm.runInContext('plannerCatalogue()',c),/Gym Workout Planner/);vm.runInContext("plannerNew('meal-week')",c);assert.equal(vm.runInContext('plannerMode',c),'meals');assert.equal(vm.runInContext('section',c),'goals');});

test('catalogue search reaches integrated tools and empty categories send users to Build Your Own',()=>{
 const c=harness();
 for(const [search,mode] of [['travel','travel'],['recipe','meals'],['flashcard','learning'],['diy','diy'],['freecycle','savings'],['plant','verdant']]){
  vm.runInContext(`plannerSearch=${JSON.stringify(search)}`,c);
  assert.ok(vm.runInContext('plannerCatalogue()',c).includes(`data-planner-choice="${mode}"`));
 }
 vm.runInContext("plannerSearch='';plannerCategory='relationship'",c);
 assert.match(vm.runInContext('plannerCatalogue()',c),/No pre-made tools[\s\S]*data-planner-choice="custom"/);
});

test('illustrated catalogue has twelve distinct local lightweight images without changing tool identity',()=>{
 const c=harness();c.shoppingIcon=()=>'<svg></svg>';
 const expected={learning:['learning-trainer'],health:['gym'],cooking:['meal-week','shopping-list'],home:['moving-planner','verdant'],money:['household-budget','savings-finder'],travel:['travel-planner','pack-go'],skills:['diy-workshop'],surveys:['survey-studio']};
 for(const [category,ids] of Object.entries(expected)){
  vm.runInContext(`plannerCategory=${JSON.stringify(category)};plannerSearch=''`,c);
  const html=vm.runInContext('plannerCatalogue()',c);
  for(const id of ids){const path='assets/planner-art/'+id+'.webp';assert.ok(html.includes(path));const bytes=fs.readFileSync(new URL('../'+path,import.meta.url));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.ok(bytes.length<80000);}
  assert.equal((html.match(/data-illustrated/g)||[]).length,ids.length);
  assert.equal((html.match(/class="planner-card-open">Open tool/g)||[]).length,ids.length);
  assert.equal((html.match(/class="planner-card-footer"/g)||[]).length,ids.length);
 }
});
