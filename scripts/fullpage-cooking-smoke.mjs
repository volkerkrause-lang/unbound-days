// Synthetic saved recipe: full-page planner and cooking guide, no external APIs.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height,touch] of [[320,720,true],[390,844,true],[844,390,true],[834,1194,true],[1194,834,true],[1440,900,false]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',locale:'en-GB',serviceWorkers:'block',reducedMotion:'reduce'});p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await p.addInitScript(()=>{
   const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(localStorage.getItem(key))return;
   localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],habits:[],notes:[],entries:{'meal-planner:data':JSON.stringify({recipes:[{id:'fixture',title:'Garden vegetable supper',yield:2,prepTime:10,cookTime:20,image:'/assets/recipe-thai-red-curry-paste.jpg',ingredients:[{raw:'200 g potatoes'},{raw:'2 carrots, sliced'}],instructions:['Peel and chop the potatoes.','Pre-boil the potatoes for 5 minutes.','Preheat oven to 180°C.','Simmer for 2 seconds.','Slice the cooked carrots and serve.']},{id:'dessert-fixture',title:'Orchard pudding',yield:2,ingredients:[{raw:'2 pears'}],instructions:['Bake the pears for 5 minutes.','Rest for 5 seconds.']}],meals:[],pantry:[]})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  await p.goto(url);await p.locator('[data-action=open]').click();await p.locator('.bookmark-today').click();await p.locator('[data-action=add-calendar-meal]:visible').first().click();
  const meal=p.locator('#modal'),form=meal.locator('#event-form'),guide=p.locator('dialog.cg-screen');
  const full=async(dialog)=>{const g=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,innerW:innerWidth,innerH:innerHeight,scroll:e.scrollWidth,client:e.clientWidth}});assert.ok(Math.abs(g.x)<=1&&Math.abs(g.y)<=1&&Math.abs(g.w-g.innerW)<=2&&Math.abs(g.h-g.innerH)<=2&&g.scroll<=g.client+1,JSON.stringify(g));};
  await full(meal);
  await form.locator('[data-meal-pick-recipe=fixture]').click();assert.equal(await form.locator('[data-meal-preview-fold]').evaluate(e=>e.open),true);
  assert.equal(await form.locator('.mp-calendar-photo-fold').evaluate(e=>e.open),false);
  await form.locator('.mp-calendar-photo-fold summary').click();assert.ok(await form.locator('[data-meal-calendar-photo-ai]').isVisible());await form.locator('.mp-calendar-photo-fold summary').click();
  await form.locator('[name=mealPortions]').fill('4');await form.locator('[name=mealSlot]').selectOption('Lunch');await form.locator('[name=time]').fill('12:30');
  await form.locator('[data-cg-launch]').click();await guide.waitFor();await full(guide);assert.equal(await meal.evaluate(e=>e.open),true);
  assert.equal(await guide.locator('h2').textContent(),'Garden vegetable supper');
  assert.deepEqual(await guide.locator('[data-cg-section]').evaluateAll(els=>els.map(e=>e.dataset.cgSection)),['ingredients','equipment','prep','process']);
  assert.match(await guide.locator('[data-cg-section=ingredients]').innerText(),/400 g potatoes/);
  await guide.locator('[data-cg-check=ingredients-0]').check();assert.match(await guide.locator('[data-cg-check-progress=ingredients]').innerText(),/1 of 2 ready/);
  assert.match(await guide.locator('[data-cg-section=equipment]').innerText(),/Oven/);
  assert.match(await guide.locator('[data-cg-section=prep]').innerText(),/Pre-boil the potatoes for 5 minutes/);
  assert.equal(await guide.locator('[data-cg-section=prep] [data-cg-timer]').count(),1);
  await guide.locator('[data-cg-jump=process]').click();assert.equal(await guide.locator('[data-cg-step]:visible').count(),1);
  assert.match(await guide.locator('[data-cg-step]:visible').innerText(),/Simmer for 2 seconds/);
  await guide.locator('[data-cg-step]:visible [data-cg-timer]').click();await guide.locator('[data-cg-running]').waitFor();
  await guide.locator('[data-cg-next]').click();assert.match(await guide.locator('[data-cg-progress]').innerText(),/Step 2 of 2/);
  assert.match(await guide.locator('[data-cg-step]:visible').innerText(),/Slice the cooked carrots and serve/);
  await guide.locator('[data-cg-mode=timeline]').click();assert.equal(await guide.locator('[data-cg-step]:visible').count(),2);
  if(width===390){await p.waitForFunction(()=>document.querySelector('.cg-screen [data-cg-alarm]')?.textContent.includes('Timer finished'));}
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  assert.equal(await form.locator('[name=mealRecipeId]').inputValue(),'fixture');assert.equal(await form.locator('[name=mealPortions]').inputValue(),'4');assert.equal(await form.locator('[name=mealSlot]').inputValue(),'Lunch');assert.equal(await form.locator('[name=time]').inputValue(),'12:30');
  await form.locator('[data-cg-launch]').click();await guide.waitFor();assert.equal(await guide.locator('[data-cg-check=ingredients-0]').isChecked(),true);assert.equal(await guide.locator('[data-cg-mode=timeline]').getAttribute('aria-pressed'),'true');
  await guide.getByRole('button',{name:'Close cooking guide'}).click();await guide.waitFor({state:'detached'});
  // Start a long timer in one recipe, switch to another without losing the
  // countdown or its Stop button. Editing the other recipe must remain possible.
  await form.locator('[data-cg-launch]').click();await guide.waitFor();
  await p.waitForFunction(()=>!document.querySelector('.cg-screen [data-cg-running]:not([hidden])'));
  await guide.locator('[data-cg-section=prep] [data-cg-timer]').click();
  const active=guide.locator('[data-cg-running]');
  await active.getByRole('button',{name:'Stop Garden vegetable supper Preparation 2 timer'}).waitFor();
  await guide.locator('[data-cg-edit=equipment]').click();
  assert.equal(await guide.locator('.cg-edit-form').count(),0,'Same recipe cannot be edited while its timer runs');
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  await form.locator('[data-cg-running]').getByRole('button',{name:'Stop Garden vegetable supper Preparation 2 timer'}).waitFor();
  await form.locator('[data-meal-picker-disclosure] summary').click();await form.locator('[data-meal-pick-recipe=dessert-fixture]').click();
  await form.locator('[data-cg-launch]').click();await guide.waitFor();
  assert.equal(await guide.locator('h2').textContent(),'Orchard pudding');
  const stopA=active.getByRole('button',{name:'Stop Garden vegetable supper Preparation 2 timer'});
  await stopA.waitFor();assert.match(await active.innerText(),/Garden vegetable supper.*Preparation 2/s);
  const countdown=await active.locator('output').textContent();assert.ok(/^0[0-4]:[0-5]\d$/.test(countdown)||countdown==='05:00','Original countdown is retained');
  await guide.locator('[data-cg-edit=equipment]').click();await guide.locator('.cg-edit-form textarea').fill('Baking dish');
  await guide.locator('.cg-edit-form').getByRole('button',{name:'Save to recipe'}).click();await guide.locator('.cg-edit-form').waitFor({state:'detached'});
  assert.match(await guide.locator('[data-cg-section=equipment]').innerText(),/Baking dish/);await stopA.waitFor();
  await guide.locator('[data-cg-step]:visible [data-cg-timer]').click();
  assert.equal(await active.locator('[data-cg-stop]').count(),2);
  assert.ok(await active.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Timer strip fits current viewport');
  await stopA.click();assert.equal(await active.locator('[data-cg-stop]').count(),1);
  await guide.locator('[data-cg-edit=ingredients]').click();assert.equal(await guide.locator('.cg-edit-form').count(),0);
  await active.getByRole('button',{name:'Stop Orchard pudding Step 1 timer'}).click();
  assert.equal(await active.isVisible(),false);
  // A timer finish from the other recipe is announced in the foreground.
  await guide.locator('[data-cg-next]').click();await guide.locator('[data-cg-step]:visible [data-cg-timer]').click();
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  await form.locator('[data-meal-picker-disclosure] summary').click();await form.locator('[data-meal-pick-recipe=fixture]').click();await form.locator('[name=mealPortions]').fill('4');await form.locator('[data-cg-launch]').click();await guide.waitFor();
  await p.waitForFunction(()=>document.querySelector('.cg-screen [data-cg-alarm]')?.textContent.includes('Orchard pudding'));
  assert.equal(await active.isVisible(),false);
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  // A refresh of the original preview must not interrupt this cooking session.
  await form.locator('[data-cg-launch]').click();await guide.waitFor();
  await form.locator('[name=mealPortions]').evaluate(el=>el.dispatchEvent(new Event('input',{bubbles:true})));
  await p.waitForTimeout(50);assert.ok(await guide.isVisible(),'same-account preview refresh leaves cooking guide open');
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});

  await form.locator('[data-cg-launch]').click();await guide.waitFor();
  // Existing timer from the previous session must finish before altering steps.
  await p.waitForFunction(()=>!document.querySelector('.cg-screen [data-cg-running]:not([hidden])'));
  const change=async(kind,value)=>{
    await guide.locator('[data-cg-edit='+kind+']').click();const editor=guide.locator('.cg-edit-form');await editor.waitFor();
    assert.ok(await editor.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await editor.locator('textarea').fill(value);await editor.getByRole('button',{name:'Save to recipe'}).click();
    await editor.waitFor({state:'detached'});
  };
  await change('ingredients','250 g potatoes\n2 carrots, sliced\n1 onion');
  assert.match(await guide.locator('[data-cg-section=ingredients]').innerText(),/500 g potatoes/);
  await change('equipment','Saucepan\nWooden spoon');assert.match(await guide.locator('[data-cg-section=equipment]').innerText(),/Wooden spoon/);assert.equal(await guide.locator('[data-cg-section=equipment]').getByText('Oven',{exact:true}).count(),0);
  await change('prep','Wash the vegetables.\nParboil potatoes for 4 minutes.');
  assert.match(await guide.locator('[data-cg-section=prep]').innerText(),/Parboil potatoes for 4 minutes/);
  await change('process','Simmer gently for 10 minutes.\nServe.');
  assert.match(await guide.locator('[data-cg-step]:visible').innerText(),/Simmer gently for 10 minutes/);
  await guide.locator('[data-cg-edit=ingredients]').click();await guide.locator('.cg-edit-form textarea').fill('This edit is cancelled');await guide.locator('[data-cg-edit-cancel]').click();
  await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  assert.equal(await form.locator('[name=mealPortions]').inputValue(),'4');assert.equal(await form.locator('[name=time]').inputValue(),'12:30');
  const updated=await p.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['meal-planner:data']).recipes.find(r=>r.id==='fixture'));
  assert.deepEqual(updated.ingredients.map(x=>x.raw),['250 g potatoes','2 carrots, sliced','1 onion']);
  assert.deepEqual(updated.guideLayout.equipment,['Saucepan','Wooden spoon']);
  assert.deepEqual(updated.instructions,['Wash the vegetables.','Parboil potatoes for 4 minutes.','Simmer gently for 10 minutes.','Serve.']);
  await form.locator('[data-cg-launch]').click();await guide.waitFor();assert.match(await guide.locator('[data-cg-section=equipment]').innerText(),/Wooden spoon/);await guide.getByRole('button',{name:'Back to recipe'}).click();await guide.waitFor({state:'detached'});
  await form.getByRole('button',{name:'Save meal',exact:true}).click();await meal.waitFor({state:'hidden'});
  const saved=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.equal(saved.events.filter(e=>e.mealPlannerRecipeId==='fixture').length,1);assert.equal(saved.events[0].mealPlannerPortions,4);assert.equal(await p.locator('#day-agenda-content [data-edit-event]').filter({hasText:'Garden vegetable supper'}).count(),0);assert.match(await p.locator('.day-planned-meal').innerText(),/Lunch/);
  assert.deepEqual(errors,[]);console.log(width,height,'full-page recipe, four stages, timers, back & save passed');await p.close();
 }
 const p=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await p.goto(url);
 await p.evaluate(async()=>{const m=await import('./cook-guide.js');const frame=document.createElement('iframe');document.body.append(frame);const doc=frame.contentDocument;window.fixtureCookScope='synthetic-a';doc.body.innerHTML=m.renderCookGuide({id:'shared-fixture',title:'Account A synthetic recipe',ingredients:['1 carrot'],instructions:['Simmer for 2 minutes.']});m.installCookGuide(doc,{getScope:()=>window.fixtureCookScope});doc.querySelector('[data-cg-launch]').click();doc.querySelector('[data-cg-check]').click();doc.querySelector('[data-cg-timer]').click();});
 const frame=p.frameLocator('iframe');await frame.locator('dialog.cg-screen').waitFor();
 await p.evaluate(()=>{window.fixtureCookScope='synthetic-b';const doc=document.querySelector('iframe').contentDocument;doc.body.append(document.createElement('span'));});
 await frame.locator('dialog.cg-screen').waitFor({state:'detached'});
 await p.evaluate(async()=>{const m=await import('./cook-guide.js');const doc=document.querySelector('iframe').contentDocument;doc.body.innerHTML=m.renderCookGuide({id:'shared-fixture',title:'Account B synthetic recipe',ingredients:['1 carrot'],instructions:['Simmer for 2 minutes.']});doc.querySelector('[data-cg-launch]').click();});
 await frame.locator('dialog.cg-screen').waitFor();assert.equal(await frame.locator('[data-cg-check]').first().isChecked(),false);assert.equal(await frame.locator('dialog [data-cg-running]').isVisible(),false);assert.equal(await frame.locator('dialog [data-cg-alarm]').textContent(),'');assert.equal(await frame.locator('dialog h2').textContent(),'Account B synthetic recipe');await p.close();console.log('Account-scope change closes the old cooking view and clears progress.');
}finally{await browser.close();}
