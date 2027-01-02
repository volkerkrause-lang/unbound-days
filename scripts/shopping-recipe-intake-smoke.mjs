import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{for(const [width,height] of [[320,690],[390,844],[834,1194],[1440,1000]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,isMobile:width<600,serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Europe/London'});const errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(14000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
 await page.clock.setFixedTime(new Date('2027-01-02T12:00:00Z'));
 await page.addInitScript(()=>{
  const k='unbound-days-v1',day='2027-01-02',listId='shopping-meal-'+day;
  localStorage.setItem(k+'-backup-onboarding','deferred');if(localStorage.getItem(k))return;
  const img=color=>{const c=document.createElement('canvas');c.width=c.height=12;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,12,12);return c.toDataURL('image/jpeg');};
  localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[{id:'old-potato',title:'potatoes',shoppingQuantity:'500 g',shoppingOriginKey:'potatoes|g',listId,archived:true,done:false},{id:'old-rice',title:'rice',shoppingQuantity:'100 g',shoppingOriginKey:'rice|g',listId,archived:true,done:true}],notes:[],habits:[],ink:{},settings:{cover:45,favorites:[],taskLists:[{id:listId,title:'Meals · Sat 2 Jan',shoppingSource:'meal',shoppingMealDay:day,shoppingCoverRecipeId:'potato'}]},entries:{['meal-shopping-hidden:'+day]:'true','meal-planner:data':JSON.stringify({recipes:[{id:'potato',title:'Potato bake',image:img('#a65a2a'),yield:2,ingredients:[{raw:'500 g potatoes'}],instructions:['Bake.']},{id:'curry',title:'Coconut curry',image:img('#278a32'),yield:2,ingredients:[{raw:'100 g rice'},{raw:'200 g fish'},{raw:'200 ml coconut milk'}],instructions:['Simmer.']}],meals:[],pantry:[]})}}));
 });
 const openDay=async()=>{await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();};
 await page.goto(url.href);await openDay();
 const meal=page.getByRole('button',{name:'Plan a meal',exact:true}),form=page.locator('#event-form'),row=page.getByRole('button',{name:'Meal shopping list',exact:true}),list=page.locator('.shopping-sheet'),read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
 const addRecipe=async id=>{await meal.click();await form.locator('[data-meal-pick-recipe='+id+']').click();await form.getByRole('button',{name:'Add ingredients to Shopping List',exact:true}).click();await form.getByRole('button',{name:/✓ (Added|Saved) to Shopping List/}).waitFor();assert.equal(await row.count(),1,'Day row present before meal is saved');await form.getByRole('button',{name:'Cancel',exact:true}).click();await form.waitFor({state:'hidden'});};
 assert.equal(await row.count(),0,'previous hidden list');
 await addRecipe('curry');await row.click();
 const curryImage=JSON.parse((await read()).entries['meal-planner:data']).recipes.find(r=>r.id==='curry').image;
 assert.equal(await list.getByRole('img',{name:'Shopping list cover'}).getAttribute('src'),curryImage);
 assert.ok(await list.getByRole('checkbox',{name:'rice · 100 g',exact:true}).isVisible());
 assert.equal(await list.getByRole('checkbox',{name:'rice · 100 g',exact:true}).isChecked(),false);
 assert.ok(await list.getByRole('checkbox',{name:'fish · 200 g',exact:true}).isVisible());
 assert.equal(await list.getByRole('checkbox',{name:/potatoes/}).count(),0);
 assert.ok(await list.getByRole('button',{name:'Clear list',exact:true}).isEnabled());
 assert.equal((await read()).events.length,0);
 await list.getByRole('button',{name:'Back to Today'}).click();
 await page.reload();await openDay();await row.click();
 assert.ok(await list.getByRole('checkbox',{name:'coconut milk · 200 ml',exact:true}).isVisible(),'explicit unscheduled recipe survives reload');
 await list.getByRole('button',{name:'Back to Today'}).click();await addRecipe('potato');await row.click();
 assert.equal(await list.locator('.shopping-recipe-covers img').count(),2);
 assert.ok(await list.getByRole('img',{name:'Coconut curry'}).isVisible());assert.ok(await list.getByRole('img',{name:'Potato bake'}).isVisible());
 assert.ok(await list.getByRole('checkbox',{name:'potatoes · 500 g',exact:true}).isVisible(),'explicit new recipe can add previously cleared ingredients');
 assert.equal((await read()).events.length,0);
 await list.getByRole('button',{name:'Clear list',exact:true}).click();await page.locator('[data-shopping-clear-confirm]').click();assert.equal(await list.getByRole('checkbox').count(),0);
 await list.getByRole('button',{name:'Back to Today'}).click();await addRecipe('curry');await row.click();
 assert.equal(await list.getByRole('img',{name:'Shopping list cover'}).getAttribute('src'),curryImage);
 assert.equal(await list.getByRole('checkbox',{name:/potatoes/}).count(),0);
 assert.ok(await list.getByRole('checkbox',{name:'rice · 100 g',exact:true}).isVisible());
 assert.equal((await read()).events.length,0);
 // An unscheduled recipe opened from Planning Tools uses the same calendar list,
 // defaulting to today, rather than making a disconnected general shopping list.
 await page.getByRole('button',{name:'Home — show notebook cover'}).click();await page.locator('.cover-tab[data-section="goals"]').click();await page.locator('[data-planner-category="cooking"]').click();await page.locator('[data-planner-choice="meals"]').click();
 await page.locator('.mp-card-main').filter({hasText:'Potato bake'}).click();
 await page.getByRole('button',{name:'Add ingredients to Shopping List',exact:true}).click();
 await page.getByRole('button',{name:/✓ (Added|Saved) to Shopping List/}).waitFor();
 await page.getByRole('button',{name:'Home — show notebook cover'}).click();await page.locator('.cover-tab[data-section="calendar"]').click();await page.locator('.bookmark-today').click();await row.click();
 assert.ok(await list.getByRole('checkbox',{name:'potatoes · 500 g',exact:true}).isVisible());
 assert.equal(await list.locator('.shopping-recipe-covers img').count(),2);assert.equal((await read()).events.length,0);
 assert.deepEqual(errors,[]);
 await page.close();console.log(width+'px single-tap unscheduled recipe, hidden row recovery, clear/readd, correct photo and combined covers passed');
}}finally{await browser.close();}
