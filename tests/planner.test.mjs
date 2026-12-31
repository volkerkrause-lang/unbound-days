import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {compactFormToolbar,pinTabButton} from '../planning-builder.js';
import * as templates from '../templates.js';
const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
function harness(entries={}){const ctx={...templates,KEY:'test',localStorage:{getItem:()=>null,setItem:()=>{}},packingTripReturn:null,compactFormToolbar,pinTabButton,structuredClone,accountLocked:false,pendingNotebookPatch:null,storageCorrupt:false,externalChange:false,Gym:{createGymController:()=>({})},confirmAction:()=>{},snapshot:()=>{},download:()=>{},PackGo:{createPackingController:()=>({})},MealPlanner:{createMealPlanner:()=>({render:()=>'',handle:()=>false,recipeOptions:()=>'',addCalendarMeals:()=>{},addCalendarMeal:()=>null})},document:{addEventListener:()=>{},querySelector:()=>null,querySelectorAll:()=>[]},id:()=>'',openModal:()=>{},closeModal:()=>{},state:{entries,settings:{}},entry:k=>entries[k]||'',esc:String,ruled:(key,label)=>`<textarea data-entry="${key}">${entries[key]||''}</textarea>`,save:()=>{},render:()=>{},toast:()=>{}};ctx.saveNotebookPatch=async(changes,settings)=>{Object.assign(ctx.state.entries,changes);Object.assign(ctx.state.settings,settings);return true;};vm.createContext(ctx);vm.runInContext("\nlet plannerPage='old',plannerCategory=null,plannerSearch='',plannerPinned=false,plannerMode='forms',plannerManagingForms=false,section='goals',closed=false;\n"+source.slice(source.indexOf('function plannerRecords()'),source.search(/document\.addEventListener\(\s*['"]input['"],\s*\(?e\)?\s*=>\s*\{\s*if\s*\(\s*e\.target\.id\s*===\s*['"]planner-search['"]/)),ctx);return ctx;}
test('all 43 forms include a dedicated moving planner without changing saved answers and retain existing answers under original labels',()=>{const entries={'form:old:type':'normal-day','form:old:title':'My routine','form:old:section-0':'Existing personal writing','form:old:cell-0-0':'Existing row'};const original=JSON.stringify(entries);const c=harness(entries);assert.equal(vm.runInContext('plannerTemplates.length',c),43);assert.equal(vm.runInContext('plannerTemplates.filter(t=>t.id!=="moving-planner").every(t=>plannerFlows[t.id]?.columns.length===4)',c),true);assert.equal(vm.runInContext('plannerTemplates.find(t=>t.id==="moving-planner").title.includes("Moving Planner")',c),true);const html=vm.runInContext('renderPlanner()',c);assert.ok(html.includes('Your previous answers'));assert.ok(html.includes('Existing personal writing'));assert.ok(html.includes('Existing row'));assert.ok(html.includes('flow-cell-0-0'));assert.equal(JSON.stringify(entries),original);});
test('pinning, completing and archiving a form preserve writing and round-trip as string entries',()=>{const entries={'form:old:type':'holiday','form:old:flow-context':'Keep me','form:old:flow-cell-0-1':'Berlin'};const c=harness(entries);vm.runInContext("plannerClick({plannerPin:'old'});plannerClick({plannerDone:'0'});plannerClick({plannerRow:''});plannerClick({plannerArchive:'old'});",c);assert.equal(entries['form:old:pinned'],'yes');assert.equal(entries['form:old:flow-done-0'],'yes');assert.equal(entries['form:old:rows'],'5');assert.equal(entries['form:old:archived'],'yes');assert.equal(entries['form:old:flow-context'],'Keep me');assert.equal(entries['form:old:flow-cell-0-1'],'Berlin');const restored=JSON.parse(JSON.stringify(entries));assert.deepEqual(restored,entries);vm.runInContext("plannerPinned=true;plannerPage=null",c);assert.ok(!vm.runInContext('renderPlanner()',c).includes('data-planner-open="old"'));});

test('unified application library preserves all routes and original artwork',()=>{
 const c=harness();c.shoppingIcon=()=>'<svg></svg>';
 assert.equal(templates.availableApplications.length,18);
 assert.equal(templates.availableApplications.filter(tool=>tool.picture).length,18);
 assert.equal(new Set(templates.availableApplications.map(tool=>tool.picture)).size,18);
 assert.deepEqual(templates.plannerCategories.map(c=>c.title),['Food & Cooking','Home & Garden','Travel','Finances','Health & Fitness','Learning','Planning & Projects']);
 const html=vm.runInContext('Object.values(plannerCatalogue()).join("")',c);
 assert.equal((html.match(/data-library-open=/g)||[]).length,18);
 for(const tool of templates.availableApplications){
  assert.ok(html.includes('data-library-open="'+tool.id+'"'));
  if(tool.picture){const bytes=fs.readFileSync(new URL('../'+tool.picture,import.meta.url));assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.ok(bytes.length<80000);assert.ok(html.includes(tool.picture));}
 }
 assert.equal((html.match(/data-library-favourite=/g)||[]).length,18);
 assert.equal(templates.legacyPlanningForms.length,38);
 assert.ok(!html.includes('My Favourites')&&!html.includes('Recently Used'));
});
test('search across categories, filters and shared membership',()=>{
 for(const [query,id] of [['watering','verdant'],['flowers','verdant'],['dinner','meal-week'],['budgeting','household-budget'],['saving money','savings-finder'],['memorising','learning-trainer'],['journal','diary'],['mindfulness','meditation']]){
  assert.ok(templates.libraryApplications(query).some(t=>t.id===id),query);
 }
 assert.ok(templates.libraryApplications('', 'home').some(t=>t.id==='diy-workshop'));
 assert.ok(templates.libraryApplications('', 'learning').some(t=>t.id==='diy-workshop'));
 assert.equal(templates.libraryApplications('').filter(t=>t.id==='diy-workshop').length,1);
 assert.equal(templates.libraryCategory('skills'),'home');
 assert.equal(templates.libraryCategory('surveys'),'planning');
 assert.ok(templates.plannerCategories.every(c=>c.templates.length));
});
test('personalisation validates IDs, retains order, and sorts without changing notebook content',()=>{
 const entries={'form:old:type':'normal-day','form:old:title':'Keep routine','form:old:flow-context':'Original writing'};
 const c=harness(entries),before=JSON.stringify(entries);c.shoppingIcon=()=>'<svg></svg>';
 vm.runInContext("setLibraryPreferences({favourites:['verdant','verdant','missing']});recordLibraryUse('gym');recordLibraryUse('verdant');recordLibraryUse('gym');setLibraryPreferences({sort:'recent'});",c);
 assert.deepEqual(Array.from(vm.runInContext('getLibraryPreferences().favourites',c)),['verdant']);
 assert.deepEqual(Array.from(vm.runInContext('getLibraryPreferences().recent',c)),['gym','verdant']);
 assert.equal(vm.runInContext("libraryApplications('',null,getLibraryPreferences())[0].id",c),'gym');
 const html=vm.runInContext('Object.values(plannerCatalogue()).join("")',c);assert.match(html,/My Favourites/);assert.match(html,/Recently Used/);
 assert.equal(JSON.stringify(entries),before);
});

test('every legacy form has an actual editable flow and a nonempty category',()=>{
 for(const form of templates.legacyPlanningForms){
  assert.ok(templates.plannerFlows[form.id]?.contextTitle);
  assert.ok(templates.plannerCategories.some(c=>c.id===form.category));
 }
});
test('all eighteen illustrated applications retain their dedicated routes',()=>{
 const expected={'reading-room':'reading-room',meditation:'meditation',nightfall:'nightfall',verdant:'verdant','savings-finder':'savings','diy-workshop':'diy','learning-trainer':'learning','shopping-list':'shopping','travel-planner':'travel','meal-week':'meals',diary:'diary'};
 for(const [id,mode] of Object.entries(expected))assert.equal(templates.applicationRegistry.find(t=>t.id===id).route.mode,mode);
 for(const id of ['pack-go','moving-planner','household-budget','gym'])assert.equal(templates.applicationRegistry.find(t=>t.id===id).route.template,id);
 assert.equal(templates.applicationRegistry.find(t=>t.id==='survey-studio').route.href,'./surveys.html');
 assert.equal(templates.applicationRegistry.filter(t=>t.picture).length,18);
 assert.deepEqual(templates.applicationRegistry.find(t=>t.id==='custom').route,{mode:'custom'});
 assert.deepEqual(templates.applicationRegistry.find(t=>t.id==='shared-notes').route,{shared:true});
 for(const [id,asset] of Object.entries({custom:'build-your-own',meditation:'meditation','reading-room':'reading-room','shared-notes':'shared-notes','survey-studio':'survey-studio'}))assert.equal(templates.applicationRegistry.find(t=>t.id===id).picture,'./assets/planner-art/'+asset+'.webp?art=20261230');
});
test('preferences reject unknown and duplicated IDs as well as malformed values',()=>{
 assert.deepEqual(templates.libraryPreferences({favourites:['none','gym','gym'],recent:['gym',null],sort:'bad',savedOpen:1}),{favourites:['gym'],recent:['gym'],sort:'alphabetical',savedOpen:false,controlsOpen:true});
 assert.equal(templates.libraryPreferences({controlsOpen:false}).controlsOpen,false);
 assert.deepEqual(templates.libraryPreferences(null),{favourites:[],recent:[],sort:'alphabetical',savedOpen:false,controlsOpen:true});
});
test('search and category filters never alter legacy notebook content',()=>{
 const c=harness({'form:old:type':'normal-day','form:old:flow-context':'Keep'});
 c.shoppingIcon=()=>'<svg></svg>';
 vm.runInContext("plannerSearch='watering';plannerCategory='home';plannerCatalogue();plannerClick({plannerCategory:'money'});",c);
 assert.equal(c.state.entries['form:old:flow-context'],'Keep');
});
