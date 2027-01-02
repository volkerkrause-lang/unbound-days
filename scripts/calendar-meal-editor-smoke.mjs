import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({proxy:proxy?{server:proxy}:undefined,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['desktop',1366,1024,false],['tablet landscape',1180,820,true],['tablet portrait',820,1180,true],['phone',390,844,true],['narrow phone',320,640,true],['phone landscape',844,390,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   const key='unbound-days-v1';
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'lentils',title:'Lentil stew',yield:2,ingredients:[{raw:'200 g lentils'},{raw:'1 onion'},{raw:'1 tsp salt'}],instructions:['Simmer.']},{id:'paste',title:'Thai red curry paste',yield:3,ingredients:[{raw:'2 shallots'}],instructions:['Pound.']},{id:'salad',title:'Berry salad',yield:2,ingredients:[{raw:'150 g strawberries'}],instructions:['Mix.']}],meals:[],pantry:['salt']})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const openDay=async()=>{await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();};
  await page.goto(url,{waitUntil:'domcontentloaded'});await openDay();
  const ordinary=page.getByRole('button',{name:'Add an appointment',exact:true});
  const meal=page.getByRole('button',{name:'Plan a meal',exact:true});
  const modal=page.getByRole('dialog');
  const form=modal.locator('#event-form');
  const fields=form.locator('.event-meal-fields');
  const agenda=page.locator('[data-action=toggle-day-agenda]');if(await agenda.getAttribute('aria-expanded')==='false')await agenda.click();
  await ordinary.click();
  assert.equal(await fields.count(),0,'standard appointment has no meal fields');
  await form.locator('[name=title]').fill('Ordinary appointment');
  await form.getByLabel('Location',{exact:true}).waitFor({state:'visible'});
  assert.ok(await form.getByLabel('Location',{exact:true}).isVisible());
  assert.ok(await form.getByLabel('Description',{exact:true}).isVisible());
  assert.equal(await form.locator('[name="mealRecipeId"]').count(),0);
  await form.getByRole('button',{name:'Save appointment',exact:true}).click();
  await form.waitFor({state:'hidden'});
  await page.locator('[data-action="next"]').click();
  await meal.click();
  await modal.getByRole('heading',{name:'Meal Planner',exact:true}).waitFor();
  const tomorrow=await page.evaluate(()=>{const d=new Date();d.setDate(d.getDate()+1);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
  assert.equal(await form.locator('[name="date"]').inputValue(),tomorrow);
  assert.equal(await form.locator('[name=mealRecipeId]').getAttribute('required'),'');
  assert.deepEqual(await form.locator('[name=mealRecipeId] option').allTextContents(),['Choose a saved recipe','Lentil stew','Thai red curry paste','Berry salad']);
  assert.ok(await form.locator('.mp-cookbook-choice').isVisible());
  assert.ok(await fields.getByLabel('Meal type').isVisible());
  assert.equal(await fields.getByLabel('Meal portions').inputValue(),'2');
  assert.ok(await modal.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'modal has no horizontal overflow');
  const timing=await form.evaluate(el=>['date','time'].map(name=>{const r=el.elements[name].getBoundingClientRect();return {width:r.width,height:r.height,top:r.top};}));
  assert.ok(Math.abs(timing[0].width-timing[1].width)<=1 && Math.abs(timing[0].height-timing[1].height)<=1 && Math.abs(timing[0].top-timing[1].top)<=1, name+': timing fields match '+JSON.stringify(timing));
  const footer=await form.locator('.modal-footer').evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,buttons:[...el.querySelectorAll('button')].map(b=>{const r=b.getBoundingClientRect();return {top:r.top,bottom:r.bottom,height:r.height};})}));
  assert.ok(footer.scrollWidth<=footer.width+1,name+': footer fits');
  assert.ok(footer.buttons.every(b=>Math.abs(b.top-footer.buttons[0].top)<=1 && b.height>=43),name+': all buttons one row '+JSON.stringify(footer));
  // The persistent action bar occupies its own row, not a layer on top of
  // the scrollable fields. Scroll both directions on a three-recipe phone.
  const separate=await form.evaluate(el=>{const scroller=el.querySelector('.event-editor-grid'),f=el.querySelector('.modal-footer');scroller.scrollTop=0;const a=scroller.getBoundingClientRect(),b=f.getBoundingClientRect();scroller.scrollTop=scroller.scrollHeight;const date=el.elements.date.getBoundingClientRect(),time=el.elements.time.getBoundingClientRect();return {bottom:a.bottom,footer:b.top,date:date.bottom,time:time.bottom,scroll:scroller.scrollTop,max:scroller.scrollHeight-scroller.clientHeight};});
  assert.ok(separate.bottom<=separate.footer+1 && separate.date<=separate.footer+1 && separate.time<=separate.footer+1,name+': no field obscured by save bar '+JSON.stringify(separate));
  if(name==='phone'||name==='narrow phone'||name==='phone landscape')assert.ok(separate.max===0||separate.scroll>0,name+': form independently scrolls');


  if(name==='desktop'||name==='phone')await page.screenshot({path:'/tmp/rb-meal-new-'+name+'.png'});
  await form.locator('[data-meal-ai-calendar] > summary').click();assert.ok(await form.locator('[data-meal-ai-launch]').isVisible());await form.locator('[data-meal-ai-calendar] > summary').click();
  await form.locator('[data-meal-web-calendar] > summary').click();assert.ok(await form.locator('[data-meal-web-paste]').isVisible());await form.locator('[data-meal-web-calendar] > summary').click();
  assert.equal(await form.locator('[name="location"],[name="notes"],[name="category"],[name="titleColour"]').count(),0);
  assert.equal(await form.locator('[name=time]').isVisible(),true);
  assert.equal(await form.locator('[name=time]').inputValue(),'');
  await form.locator('[name=time]').fill('12:30');
  assert.equal(await form.locator('[name=endDate]').isVisible(),false);
  assert.equal(await form.locator('[name=reminder]').isVisible(),false);
  assert.equal(await form.locator('[name=repeat]').isVisible(),false);
  assert.ok(await form.locator('[data-meal-picker-disclosure]').evaluate(el=>el.open));
  const rows=form.locator('[data-meal-pick-recipe]');
  assert.equal(await rows.count(),3);
  await rows.filter({hasText:'Lentil stew'}).click();
  assert.equal(await form.locator('[name=mealRecipeId]').inputValue(),'lentils');
  assert.equal(await form.locator('[data-meal-picker-title]').textContent(),'Lentil stew');
  assert.ok(await form.locator('[data-meal-preview-fold]').evaluate(el=>el.open),'selected recipe opens automatically');
  for(const [helpId,copy] of [['recipe-shopping-add',/main Shopping List/],['recipe-shopping-share',/this meal only/]]){
   await form.locator('[data-feature-help='+helpId+']').click();
   const help=page.locator('.feature-help-panel');await help.waitFor();assert.match(await help.innerText(),copy);
   await help.getByRole('button',{name:'Close explanation'}).click();await help.waitFor({state:'detached'});
  }
  await form.locator('[data-meal-calendar-photo-file]').setInputFiles({name:'recipe.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJJ0AAAAASUVORK5CYII=','base64')});
  await form.locator('.mp-calendar-photo').waitFor();
  await fields.getByLabel('Meal type').selectOption('Lunch');
  await fields.getByLabel('Meal portions').fill('4');
  if(name==='desktop'){
   // Simulate a full compatibility localStorage cache. The IndexedDB
   // recovery copy must actually contain the added items before Saved appears.
   await page.evaluate(()=>{window.originalStorageSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(this===localStorage&&key==='unbound-days-v1')throw new DOMException('fixture quota','QuotaExceededError');return window.originalStorageSet.call(this,key,value)};});
   await form.getByRole('button',{name:'Add ingredients to Shopping List',exact:true}).click();
   await form.getByRole('button',{name:'✓ Saved to Shopping List',exact:true}).waitFor();
   const durable=await page.evaluate(async()=>{const {readMirror}=await import('./storage.js');const s=await readMirror('unbound-days-v1');return {tasks:s.tasks.map(t=>t.title),photo:s.entries['shopping:cover-photo:v1']};});
   assert.ok(durable.tasks.includes('400 g lentils'));assert.match(durable.photo,/^\/9j\//);
   await page.evaluate(()=>{Storage.prototype.setItem=window.originalStorageSet;});
  }else{
   await form.getByRole('button',{name:'Add ingredients to Shopping List',exact:true}).click();
   await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['shopping:cover-photo:v1']?.startsWith('/9j/'));
  }
  await form.getByRole('button',{name:'Save meal',exact:true}).click();
  await form.waitFor({state:'hidden'});
  const data=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const before=await data();
  const plain=before.events.find(item=>item.title==='Ordinary appointment');
  assert.ok(plain);
  assert.equal(Object.hasOwn(plain,'mealPlannerRecipeId'),false);
  const [linked]=before.events.filter(item=>item.title==='Lentil stew');
  assert.equal(linked.date,tomorrow);
  assert.equal(linked.mealPlannerRecipeId,'lentils');
  assert.equal(linked.mealPlannerSlot,'Lunch');
  assert.equal(linked.mealPlannerPortions,4);
  assert.equal(linked.time,'12:30');
  assert.equal(linked.repeat,'none');
  assert.ok(!linked.reminder);
  const shop=page.getByRole('button',{name:'Meal shopping list',exact:true});
  assert.equal(await shop.count(),1);
  assert.ok(await shop.evaluate(el=>!!el.closest('.daily-shopping-hub')));
  const shoppingGeometry=await shop.evaluate(el=>{
   const hub=el.closest('.daily-shopping-hub'),title=el.querySelector('.shopping-day-label .small-heading'),reference=document.querySelector('.day-spread .day-meal-heading .small-heading');
   const labelStyle=getComputedStyle(title),referenceStyle=getComputedStyle(reference),row=el.closest('.daily-meal-shopping-row'),rect=title.getBoundingClientRect();
   return {text:title.textContent,hubText:hub.innerText,height:row.getBoundingClientRect().height,overflow:row.scrollWidth>row.clientWidth+2,matchingFont:labelStyle.fontFamily===referenceStyle.fontFamily&&labelStyle.fontSize===referenceStyle.fontSize,actionWidths:[...row.querySelectorAll('.shopping-day-action')].map(a=>a.getBoundingClientRect().width),titleVisible:rect.width>0&&rect.width<=title.parentElement.clientWidth+1};
  });
  assert.equal(shoppingGeometry.text,'Shopping List');
  assert.doesNotMatch(shoppingGeometry.hubText,/Planned meal ingredients/);
  assert.ok(shoppingGeometry.height<=46,JSON.stringify(shoppingGeometry));
  assert.ok(!shoppingGeometry.overflow&&shoppingGeometry.matchingFont&&shoppingGeometry.titleVisible,JSON.stringify(shoppingGeometry));
  assert.ok(shoppingGeometry.actionWidths.every(w=>w>=44),JSON.stringify(shoppingGeometry));

  await shop.click();
  await modal.getByRole('img',{name:'Meal shopping list cover',exact:true}).waitFor();
  const lentils=modal.getByRole('checkbox',{name:'400 g lentils',exact:true});
  assert.equal(await modal.getByRole('checkbox').count(),2,'pantry salt is excluded');
  await lentils.check();
  await page.waitForFunction(()=>Object.entries(JSON.parse(localStorage.getItem('unbound-days-v1')).entries).some(([k,v])=>k.startsWith('meal-shopping:')&&v==='true'));
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  assert.ok(linked.mealPlannerId);
  assert.equal(JSON.parse(before.entries['meal-planner:data']).meals.length,1);
  assert.match(JSON.parse(before.entries['meal-planner:data']).recipes.find(r=>r.id==='lentils').image,/^data:image\/jpeg;base64,/);
  await page.reload();await openDay();await page.locator('[data-action="next"]').click();
  await shop.click();
  assert.ok(await lentils.isChecked(),'the shopping tick persists after reload');
  await modal.getByRole('button',{name:'Share shopping list',exact:true}).click();
  await modal.getByText('Sign in to Ringbound first to create a shared checklist.').waitFor();
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  await page.locator('[data-action="next"]').click();
  assert.equal(await shop.count(),0,'no list on a date without meals');
  await page.locator('[data-action="prev"]').click();
  await page.getByRole('button',{name:'Lentil stew',exact:true}).click();
  assert.equal(await form.locator('[name=mealRecipeId]').inputValue(),'lentils');
  await form.getByRole('heading',{name:'Lentil stew',exact:true}).waitFor();
  await form.locator('.mp-calendar-photo').waitFor();
  await form.locator('.mp-change-recipe > summary').click();
  await form.locator('[data-meal-picker-disclosure] summary').click();
  await form.locator('[data-meal-pick-recipe=lentils] img').waitFor();
  await form.locator('[data-meal-picker-disclosure] summary').click();
  await form.locator('.mp-change-recipe > summary').click();
  await form.getByRole('heading',{name:'Ingredients & shopping list',exact:true}).waitFor();
  await form.locator('.mp-recipe-method > summary').waitFor();
  assert.equal(await form.locator('.mp-recipe-method').getAttribute('open'),null);
  await form.locator('.mp-recipe-method > summary').click();
  assert.ok(await form.locator('.mp-recipe-method ol').isVisible());
  assert.equal(await fields.getByLabel('Meal type').inputValue(),'Lunch');
  assert.equal(await fields.getByLabel('Meal portions').inputValue(),'4');
  await fields.getByLabel('Meal portions').fill('3');
  await form.getByRole('button',{name:'Save meal',exact:true}).click();
  await form.waitFor({state:'hidden'});
  const after=await data();
  const [storedMeal]=JSON.parse(after.entries['meal-planner:data']).meals;
  assert.equal(JSON.parse(after.entries['meal-planner:data']).meals.length,1);
  assert.equal(storedMeal.portions,3);
  assert.equal(storedMeal.eventId,linked.mealPlannerId);
  await shop.click();
  assert.ok(await modal.getByRole('checkbox',{name:'300 g lentils',exact:true}).isVisible(),'edited portions update the shopping list');
  await modal.getByRole('button',{name:'Close',exact:true}).click();
  await meal.click();
  await form.locator('[data-meal-pick-recipe=lentils]').click();
  await fields.getByLabel('Meal type').selectOption('Breakfast');
  await form.getByRole('button',{name:'Save & add another',exact:true}).click();
  await form.locator('[data-meal-pick-recipe=lentils]').waitFor();
  assert.equal(await form.locator('[name=date]').inputValue(),tomorrow);
  assert.equal(await fields.getByLabel('Meal type').inputValue(),'Dinner');
  assert.match(await form.locator('[data-meal-day-summary]').innerText(),/Breakfast/);
  await form.locator('[data-meal-pick-recipe=lentils]').click();
  await form.getByRole('button',{name:'Save meal',exact:true}).click();
  await form.waitFor({state:'hidden'});
  const meals=(await data()).events.filter(x=>x.mealPlannerRecipeId);
  assert.deepEqual(meals.map(x=>x.mealPlannerSlot).sort(),['Breakfast','Dinner','Lunch']);
  assert.equal(new Set(meals.map(x=>x.id)).size,3);
  assert.ok(meals.every(x=>x.date===tomorrow));
  assert.equal(await page.locator('.day-planned-meal').count(),3);
  assert.deepEqual(await page.locator('.day-planned-meal-slot').allTextContents(),['Breakfast','Lunch · 12:30','Dinner']);
  await shop.click();const boxes=modal.locator('.mp-day-shopping input[type=checkbox]');
  assert.ok(await boxes.count()>0);const tickedValue=await boxes.first().getAttribute('value');await boxes.first().check();
  await page.waitForFunction(()=>!document.querySelector('.mp-day-shopping input:disabled'));
  await modal.getByRole('button',{name:'Move meal shopping to another date'}).click();
  const move=modal.locator('#meal-shopping-date-form');await move.waitFor();
  const today=await page.evaluate(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');});
  await move.locator('[name=date]').fill(today);await move.getByRole('button',{name:'Save shopping day'}).click();await move.waitFor({state:'hidden'});
  assert.equal(await shop.count(),0);assert.equal(await page.locator('.day-planned-meal').count(),3);assert.equal(await page.locator('.day-meal-shopping-schedule').count(),1);
  await page.locator('[data-action=prev]').click();assert.equal(await shop.count(),1);assert.equal(await page.locator('.day-planned-meal').count(),0);
  await shop.click();assert.ok(await modal.locator('.mp-day-shopping input[type=checkbox]').evaluateAll((els,v)=>els.some(x=>x.value===v&&x.checked),tickedValue));
  await modal.getByRole('button',{name:'Move meal shopping to another date'}).click();await move.waitFor();
  await move.locator('[name=date]').fill(tomorrow);await move.getByRole('button',{name:'Save shopping day'}).click();await move.waitFor({state:'hidden'});
  assert.equal(await shop.count(),0);await page.locator('[data-action=next]').click();assert.equal(await shop.count(),1);assert.equal(await page.locator('.day-planned-meal').count(),3);
  const moved=await data();assert.deepEqual(moved.events.filter(x=>x.mealPlannerRecipeId),meals);assert.equal(moved.entries['meal-shopping-date:'+tomorrow],tomorrow);

  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': ordinary event stays intact; meal scheduling, portions and persistent day-specific checklists pass.');
 }
}finally{await browser.close();}
