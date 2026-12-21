import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {for(const [width,height] of [[390,844],[820,1180],[1180,820],[1366,900]]){
 const page=await browser.newPage({viewport:{width,height},permissions:['clipboard-read','clipboard-write'],serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.addInitScript(()=>{
  window.open=url=>sessionStorage.setItem('openedKitchenAI',url);
  localStorage.setItem('unbound-learning-ai-provider-v1','chatgpt');
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{keep:'test writing','meal-planner:data':JSON.stringify({recipes:[{id:'toast',title:'Toast',category:'Breakfast',yield:2,ingredients:[{raw:'2 slices bread'}],instructions:['Toast.']},{id:'paste',title:'Homemade Thai Red Curry Paste',yield:2,ingredients:[{raw:'2 chillies'}],instructions:['Pound.']}],meals:[{id:'m',recipeId:'toast',date:'2026-12-21',slot:'Breakfast',portions:2}],pantry:['eggs','rice']})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Open today',exact:true}).click();
 await page.locator('.section-tabs [data-section=goals]').click();
 await page.locator('[data-planner-choice=forms]').click();
 await page.locator('[data-planner-category=cooking]').click();
 await page.locator('[data-planner-choice=shopping]').click();
 await page.getByRole('button',{name:'Back to Cooking & Food',exact:true}).click();
 await page.locator('[data-planner-choice=shopping]').waitFor();
 await page.locator('[data-planner-choice=meals]').click();
 const mp=page.locator('.meal-planner');
 await mp.locator('.mp-recipe-card[data-category=breakfast]').waitFor();
 assert.equal(await mp.locator('.mp-food-art').first().innerText(),'☀');
 const photo=mp.locator('.mp-recipe-card').filter({hasText:'Homemade Thai Red Curry Paste'}).locator('img');
 await photo.waitFor();await page.waitForFunction(()=>Array.from(document.querySelectorAll('.mp-recipe-card img')).every(i=>i.complete&&i.naturalWidth>0));
 await mp.locator('[data-mp-view=week]').click();
 assert.equal(await mp.locator('.mp-slot[data-slot=breakfast]').count(),7);
 await mp.locator('[data-mp-view=shopping]').click();
 assert.equal(await mp.getByRole('button',{name:'Copy list text'}).count(),0);
 assert.equal(await mp.getByText(/Share a tickable list of the remaining ingredients/).count(),0);
 assert.ok(await mp.locator('.mp-shop-group[data-shop-category]').count()>0);
 await mp.getByRole('button',{name:'Share list',exact:true}).click();
 // Signed out: sign-in prompt, not a JavaScript error for a missing calendar form.
 await page.getByText('Sign in to Unbound first to create a shared checklist.').waitFor();
 await page.locator('#modal .modal-head [data-action=close-modal]').click();
 await mp.locator('[data-mp-view=kitchen]').click();
 assert.ok(await mp.getByText('Food already cooked',{exact:true}).isVisible());
 await mp.getByRole('button',{name:/Find recipes with these ingredients using AI/}).click();
 const ai=mp.locator('[data-meal-ai-pantry]');await ai.waitFor();assert.equal(await ai.getAttribute('open'),'');
 assert.equal(await mp.locator('[data-mp-search]').count(),0);
 assert.ok(await mp.getByRole('link',{name:/BBC Good Food/}).isVisible());
 await ai.getByRole('button',{name:'Copy recipe prompt & open AI',exact:true}).click();
 const prompt=new URL(await page.evaluate(()=>sessionStorage.getItem('openedKitchenAI'))).searchParams.get('q');
 assert.match(prompt,/breakfast, lunch or dinner/);assert.match(prompt,/five distinct/);assert.match(prompt,/generate and display an actual appetising photograph-style image/);assert.match(prompt,/\["eggs","rice"\]/);
 await page.evaluate(()=>navigator.clipboard.writeText(JSON.stringify({title:'Egg fried rice',yield:2,ingredients:['2 eggs','150 g rice'],instructions:['Cook rice and fry with eggs.']})));
 await ai.getByRole('button',{name:'Paste recipe',exact:true}).click();
 const pastePhoto=ai.getByRole('button',{name:'Paste meal photo',exact:true});
 await pastePhoto.waitFor();
 // Test the image clipboard as a separate user-initiated paste.
 await pastePhoto.click();await ai.getByRole('status').filter({hasText:/no image on the clipboard/i}).waitFor();
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=120;canvas.height=100;
  canvas.getContext('2d').fillStyle='#c49d45';canvas.getContext('2d').fillRect(0,0,120,100);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);
 });
 await pastePhoto.click();await ai.locator('[data-meal-ai-image-preview]').waitFor();
 assert.match(await ai.locator('[data-meal-ai-image-preview]').getAttribute('src'),/^data:image\/jpeg;base64,/);
 await ai.getByRole('button',{name:'Save to My cookbook',exact:true}).click();
 await mp.getByRole('heading',{name:'Egg fried rice',exact:true}).waitFor();
 await mp.locator('.mp-detail-image').waitFor();
 assert.match(await mp.locator('.mp-detail-image').getAttribute('src'),/^data:image\/jpeg;base64,/);
 assert.match(await page.evaluate(()=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['meal-planner:data']).recipes.find(r=>r.title==='Egg fried rice').image),/^data:image\/jpeg;base64,/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'test writing');
 assert.deepEqual(errors,[]);console.log(width+'px category, curry photo, shopping share, kitchen AI selection and import passed');await page.close();
}}finally{await browser.close()}
