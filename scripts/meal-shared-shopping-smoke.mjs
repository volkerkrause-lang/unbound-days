import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const source=`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/meal-planner.css"><link rel="stylesheet" href="/shared-notes.css"><main id="app"></main><section data-shopping-day-hub="2026-12-21" data-local-shopping="false" hidden><div data-shared-shopping-day="2026-12-21"></div></section><div data-shared-day="2026-12-21" hidden></div><dialog id="modal"></dialog>
<script type="module">
import {createMealPlanner,parseRecipeIngredient} from '/meal-planner.js';
import {createSharedNotes} from '/shared-notes.js';
const modal=document.querySelector('#modal'),notes=new Map(),calls=[];let nextItem=0;
window.fixture={notes,calls,prefs:{}};
window.SpeechRecognition=class{constructor(){window.fixture.mic=this;}start(){}abort(){this.aborted=true;}};
Object.defineProperty(navigator,'canShare',{value:()=>true,configurable:true});
Object.defineProperty(navigator,'share',{value:async payload=>{window.fixture.shared={text:payload.text,files:payload.files.map(f=>({type:f.type,size:f.size}))}},configurable:true});
const accounts={user:{id:'fixture'},client:{async rpc(name,{a,p}){
 calls.push({name,a,p});
 if(name==='unbound_shared_guest_link'&&a==='create'){return {data:{token:'a'.repeat(64),access:p.access,expires:new Date(Date.now()+86400000).toISOString()}};}
 if(a==='create'){const id='note'+(notes.size+1);notes.set(id,{id,title:p.title,owner:true,mode:'note',members:[],entries:[],jpeg:p.jpeg||null});return {data:{id}};}
 if(a==='list')return {data:[...notes.values()]};
 const n=notes.get(p.id);
 if(name==='unbound_shared_cover'&&a==='read')return {data:{jpeg:n.jpeg}};
 if(a==='read')return {data:structuredClone(n)};
 if(a==='pin'){n.mode=p.mode;n.day=p.day;return {data:{id:p.id}};}
 if(a==='details')return {data:{mode:'note',blocks:{},parents:{}}};
 if(a==='add'){n.entries.push({id:'item'+(++nextItem),kind:p.kind,body:p.body,done:false,version:1});return {data:{id:p.id}};}
 if(a==='delete_entry'){const idx=n.entries.findIndex(x=>x.id===p.entry&&x.version===p.version);if(idx<0)return {error:{message:'conflict'}};n.entries.splice(idx,1);return {data:{id:p.id,receipt:'receipt1'}};}
 if(a==='tick'){const e=n.entries.find(x=>x.id===p.entry);if(e.version!==p.version)return {error:{message:'conflict'}};e.done=p.done;e.version++;return {data:{id:p.id}};}
 if(a==='status')return {data:{}};
 if(name==='unbound_shared_cover')return {data:{jpeg:null}};
 return {data:{}};
}}};
const shared=createSharedNotes({accounts,modal,getPantry:()=>['tomatoes'],getFavourites:()=>[{id:'fav',name:'Essentials',items:[{title:'Rice'},{title:'Milk'}]}],getShoppingPreference:note=>window.fixture.prefs[note]||{},saveShoppingPreference:(note,prefs)=>{window.fixture.prefs[note]=prefs;return true;},openModal(title,body){modal.innerHTML='<h2>'+title+'</h2>'+body;if(!modal.open)modal.showModal()}});
window.fixture.openShoppingNote=()=>shared.openShoppingShare('note1');
window.fixture.openDefault=()=>shared.openChecklist('Shopping List',['Rice'],{day:'2026-12-21'});
const canvas=document.createElement('canvas');canvas.width=240;canvas.height=120;const ctx=canvas.getContext('2d');ctx.fillStyle='#d6ac52';ctx.fillRect(0,0,240,120);
const recipe={id:'curry',title:'Thai red curry',image:canvas.toDataURL('image/jpeg'),yield:2,ingredients:['400 g chicken','1 tbsp oil','2 tomatoes'].map(parseRecipeIngredient),instructions:['Cook'],prepTime:10};
const state={entries:{'meal-planner:data':JSON.stringify({recipes:[recipe],pantry:[],meals:[{recipeId:'curry',portions:4}],shoppingChecked:{'oil|tbsp':true},manualShopping:['Milk','Cheddar','Haribo','USB-C cable','Apples'],view:'cookbook',selectedRecipe:'curry'})}};
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const planner=createMealPlanner({getState:()=>state,save(){},render(){document.querySelector('#app').innerHTML=planner.render()},esc,makeId:()=>crypto.randomUUID(),toast(){},onOpenShoppingLists:()=>{window.fixture.centralOpened=true},onShoppingIngredients:()=>new Promise(resolve=>setTimeout(()=>resolve(3),800)),onShareIngredients:(title,items,options)=>shared.openChecklist(title,items,{...options,day:"2026-12-21"})});
document.querySelector('#app').innerHTML=planner.render();
document.querySelector('#app').addEventListener('click',e=>{const b=e.target.closest('button');if(b&&Object.keys(b.dataset).some(k=>k.startsWith('mp')))void planner.handle(b.dataset)});
</script>`;
try{for(const [width,height] of [[320,690],[390,844],[820,1180],[1180,820],[1366,900]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route('https://unbound.example/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path==='/')return route.fulfill({contentType:'text/html',body:source});
  try{return route.fulfill({body:readFileSync('.'+path),contentType:path.endsWith('.css')?'text/css':path.endsWith('.webp')?'image/webp':'text/javascript'});}catch{return route.fulfill({status:404,body:'Not found'});}
 });await page.route('**/*',r=>new URL(r.request().url()).hostname==='unbound.example'?r.fallback():r.abort());
 await page.goto('https://unbound.example/');const actions=page.locator('.mp-primary-actions button[data-mp-plan], .mp-primary-actions button[data-meal-shopping]');await actions.first().waitFor();
 const rects=await actions.evaluateAll(bs=>bs.map(b=>({w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height})));
 assert.equal(rects.length,2);assert.ok(Math.abs(rects[0].w-rects[1].w)<1&&Math.abs(rects[0].h-rects[1].h)<1,JSON.stringify(rects));
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await page.getByRole('button',{name:'Add ingredients to Shopping List',exact:true}).click();
 await page.getByRole('button',{name:'Save pending',exact:true}).waitFor();
 await page.getByRole('button',{name:'✓ Saved to Shopping List'}).waitFor();
 await page.getByRole('button',{name:'Share meal shopping list',exact:true}).click();
 assert.equal(await page.locator('.shared-copy-preview li').count(),3);assert.ok(await page.locator('.shared-checklist-cover-preview').isVisible());assert.equal(await page.evaluate(()=>window.fixture.notes.size),0);
 await page.locator('[data-shared-include-recipe]').check();
 await page.getByRole('button',{name:'Create shared checklist'}).click();
 await page.locator('.shared-check-card').first().waitFor();assert.equal(await page.locator('.shared-check-card').count(),3);
 assert.equal(await page.locator('[data-shared-panel=share]').getAttribute('open'),'');
 const created=await page.evaluate(()=>({notes:[...window.fixture.notes.values()],calls:window.fixture.calls}));
 assert.equal(created.notes.length,1);assert.equal(created.notes[0].mode,'date');assert.equal(created.notes[0].day,'2026-12-21');await page.locator('[data-shared-shopping-day] [data-shopping-pin-details]').waitFor({state:'attached'});assert.equal(created.notes[0].title,'Thai red curry · shopping list');assert.match(created.notes[0].jpeg,/^\/9j\//);assert.ok(created.calls.some(x=>x.name==='unbound_shared_cover'&&x.a==='create'));
 assert.deepEqual(created.notes[0].entries.filter(x=>x.kind==='check').map(x=>x.body),['400 g chicken','1 tbsp oil','2 tomatoes']);assert.ok(created.notes[0].entries.filter(x=>x.kind==='check').every(x=>!x.done));assert.ok(!created.calls.some(x=>x.name==='unbound_shared_guest_link'&&x.a==='create'));
 await page.getByRole('button',{name:'Create guest link',exact:true}).click();
 const guest=page.locator('[data-guest-url]');await guest.waitFor({state:'attached'});
 const link=await guest.inputValue();
 assert.equal(new URL(link).hash,'#'+'a'.repeat(64));
 const wa=page.getByRole('link',{name:'WhatsApp · link only',exact:true}),email=page.getByRole('link',{name:'Email · link only',exact:true});
 assert.equal(await wa.isVisible(),false);assert.equal(await email.isVisible(),false);
 await page.getByText('Other sharing options',{exact:true}).click();assert.ok(await wa.isVisible()&&await email.isVisible());
 assert.equal(new URL(await wa.getAttribute('href')).searchParams.get('text'),link);
 assert.equal(new URL(await email.getAttribute('href')).searchParams.get('body'),link);
 await page.getByText('Other sharing options',{exact:true}).click();
 assert.equal(await page.evaluate(()=>window.fixture.calls.find(x=>x.name==='unbound_shared_guest_link'&&x.a==='create').p.access),'edit');
 await page.locator('[data-owner-cover]').waitFor();
 await page.locator('[data-invitation-picture][src^="data:image/png"]').waitFor();
 await page.getByRole('button',{name:'Share photo + link',exact:true}).click();
 const sent=await page.evaluate(()=>window.fixture.shared);assert.equal(sent.text,link);assert.equal(sent.files[0].type,'image/png');assert.ok(sent.files[0].size>100);
 await page.evaluate(()=>document.querySelector('#modal').close());
 await page.locator('[data-shopping-pin-details] > summary').click();
 await page.locator('[data-shared-shopping-tick][data-entry-id=item1]').check();
 await page.waitForFunction(()=>window.fixture.notes.get('note1').entries[0].done===true);
 await page.locator('.daily-shared-recipe > summary').click();
 assert.ok(await page.locator('.daily-shared-recipe img').isVisible());
 assert.ok(await page.locator('.daily-shared-recipe').textContent().then(t=>t.includes('Recipe: Thai red curry')));
 await page.locator('[data-shared-unpin]').click();await page.locator('[data-shopping-day-hub]').waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>window.fixture.notes.get('note1').mode),'none');assert.equal(await page.evaluate(()=>window.fixture.notes.get('note1').entries.filter(x=>x.kind==='check').length),3);
 await page.evaluate(()=>window.fixture.openShoppingNote());
 await page.locator('.shared-shopping-tools').waitFor();
 assert.ok(await page.locator('.shared-shopping-aisle[data-aisle=produce]').getByText('2 tomatoes').isVisible());
 assert.ok(await page.locator('.shared-shopping-aisle[data-aisle=produce]').getByText('In Pantry').isVisible());
 await page.getByLabel('Hide completed items',{exact:true}).check();
 assert.equal(await page.locator('.shared-shopping-aisle[data-aisle=protein]').getByText('400 g chicken').count(),0);
 await page.getByLabel('Hide completed items',{exact:true}).uncheck();
 assert.ok(await page.locator('#modal').getByText('400 g chicken',{exact:true}).isVisible());
 const cat=page.locator('.shared-check-card').filter({hasText:'1 tbsp oil'}).locator('.shared-shopping-category');
 await cat.locator('summary').click();await cat.locator('select').selectOption('household');
 assert.ok(await page.locator('.shared-shopping-aisle[data-aisle=household]').getByText('1 tbsp oil').isVisible());
 page.once('dialog',dialog=>dialog.accept());
 await page.getByRole('button',{name:/Remove Pantry items/}).click();
 await page.waitForFunction(()=>!window.fixture.notes.get('note1').entries.some(x=>x.body==='2 tomatoes'));
 assert.equal(await page.locator('.shared-check-card').getByText('2 tomatoes',{exact:true}).count(),0);
 await page.getByRole('button',{name:'Voice tick-off',exact:true}).click();
 await page.evaluate(()=>window.fixture.mic.onresult({resultIndex:0,results:[Object.assign([{transcript:'1 tbsp oil'}],{isFinal:true})]}));
 await page.waitForFunction(()=>window.fixture.notes.get('note1').entries.find(x=>x.body==='1 tbsp oil')?.done);
 await page.getByRole('button',{name:'Stop listening'}).click();
 await page.locator('.shared-shopping-tools details summary').click();
 await page.getByRole('button',{name:'Review items'}).click();await page.locator('[data-shared-add-favourite] [name=item-1]').uncheck();
 page.once('dialog',dialog=>dialog.accept());await page.getByRole('button',{name:'Add selected to shared list'}).click();
 await page.waitForFunction(()=>window.fixture.notes.get('note1').entries.some(x=>x.body==='Rice'));
 assert.ok(await page.evaluate(()=>!window.fixture.notes.get('note1').entries.some(x=>x.body==='Milk')));
 await page.locator('.shared-check-card').getByText('Rice',{exact:true}).waitFor();
 await page.waitForFunction(()=>!document.querySelector('[data-shared-add-favourite] button[type=submit]')?.disabled);
 const clear=page.locator('[data-s-note=clearList][data-parent=""]');
 page.once('dialog',async dialog=>{assert.match(dialog.message(),/Clear the whole shopping list/);await dialog.dismiss();});
 await clear.click();assert.equal(await page.evaluate(()=>window.fixture.notes.get('note1').entries.filter(x=>x.kind==='check').length),3);
 page.once('dialog',async dialog=>{assert.match(dialog.message(),/Everyone with access/);await dialog.accept();});
 await clear.click();await page.waitForFunction(()=>window.fixture.notes.get('note1').entries.every(x=>x.kind!=='check'));

 await page.evaluate(()=>document.querySelector('#modal').close());
 await page.locator('[data-mp-recipe-category]').selectOption('Dinner');
 await page.getByRole('button',{name:'Back to Meal Planner'}).click();
 await page.locator('[data-mp-category=dinner]').click();assert.equal(await page.locator('.mp-recipe-card:visible').count(),1);
 await page.locator('[data-mp-category=desserts]').click();assert.equal(await page.locator('.mp-recipe-card:visible').count(),0);
 assert.ok(await page.locator('[data-mp-filter-empty]').isVisible());
 await page.getByRole('button',{name:'Shopping Lists',exact:true}).click();
 assert.ok(await page.evaluate(()=>window.fixture.centralOpened===true));
 await page.evaluate(()=>window.fixture.openDefault());
 assert.match(await page.locator('[data-shared-checklist-preview]').getAttribute('src'),/assets\/planner-art\/shopping-list\.webp$/);
 await page.getByRole('button',{name:'Create shared checklist'}).click();await page.locator('.shared-check-card').first().waitFor();
 assert.match(await page.evaluate(()=>window.fixture.notes.get('note2').jpeg),/^\/9j\//);
 assert.equal(await page.evaluate(()=>window.fixture.notes.get('note2').mode),'date');
 await page.evaluate(()=>Object.defineProperty(navigator,'canShare',{value:()=>false,configurable:true}));
 await page.getByRole('button',{name:'Create guest link',exact:true}).click();
 await page.locator('[data-native-share-fallback]').waitFor();
 assert.equal(await page.getByRole('link',{name:'WhatsApp · link only',exact:true}).isVisible(),false);
 assert.deepEqual(errors,[]);console.log(width+'px recipe and planner shopping copies, edit link, WhatsApp/email passed');await page.close();
}}finally{await browser.close()}
