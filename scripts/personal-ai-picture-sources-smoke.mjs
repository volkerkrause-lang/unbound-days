import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox'],...(proxy?{proxy:{server:proxy}}:{})});
const asset={name:'sample.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aJJ0AAAAASUVORK5CYII=','base64')};
try{
 for(const [width,height] of [[390,844],[820,1180],[1366,930]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(16000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,tasks:[],events:[],habits:[],
    notes:[{id:'idea-1',idea:true,title:'Illustration test',createdAt:'2026-12-18T09:00:00Z'}],
    entries:{},ink:{},settings:{cover:0,favorites:[]},
    travel:{trips:[{id:'trip-1',name:'Rome',destination:'Rome',sections:{},currency:'GBP'}],bookings:[{id:'booking-1',tripId:'trip-1',type:'Accommodation',title:'Demo hotel',name:'Demo hotel',date:'2027-04-14'}],attachments:[]}
   }));
  });
  const goto=query=>page.goto(new URL(query,base).href,{waitUntil:'domcontentloaded'});
  const by=(name,root=page)=>root.getByRole('button',{name,exact:true});
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  const ai=async(root,name='Create image with AI')=>{
   await by(name,root).click();
   const dialog=page.locator('.personal-ai-dialog[open]');
   await dialog.waitFor();
   await by('Already have an image?',dialog).click();
   await dialog.getByLabel('Choose saved image').setInputFiles(asset);
   await dialog.waitFor({state:'hidden'});
  };
  await goto('?shopping=1');
  await by('Add cover photo').click();
  await ai(page.locator('[data-shopping-cover-editor]'));
  await page.getByRole('img',{name:'Shopping list cover',exact:true}).waitFor();
  assert.match((await read()).entries['shopping:cover-photo:v1'],/^\/9j\//);
  await goto('?quickCapture=1');
  await ai(page.locator('.quick-capture'));
  await page.locator('[data-qc-photo-wrap]').waitFor();
  await page.locator('[data-qc-text]').fill('A caption for the generated image');
  await page.locator('[data-qc-action=save]').click();
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).notes.some(n=>n.quickCapture));
  assert.ok(Object.entries((await read()).entries).some(([k,v])=>k.endsWith(':attachments')&&String(v).includes('image/jpeg')));
  await goto('');
  await page.locator('[data-action=open]').waitFor();
  if(width===390){
   await page.locator('.cover-controls [data-action=gallery]').click();
   const library=page.locator('.cover-library');
   await library.waitFor();
   assert.ok(await library.locator('.library-toolbar').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await ai(library);
   await page.locator('#upload-form').waitFor();
   await by('Close',page.locator('#modal')).click();
  }
  if(width!==390){
   await by('Choose desk background').click();
   await ai(page.locator('.desk-menu'));
   await page.locator('body.desk-custom').waitFor();
   await page.locator('.cover-controls [data-action=gallery]').click();
   await ai(page.locator('.cover-library'));
   await page.locator('#upload-form').waitFor();
   assert.notEqual((await read()).settings.cover,'custom','cover is only staged before confirmation');
   await by('Use this cover').click();
   assert.equal((await read()).settings.cover,'custom');
   const cover=page.locator('[data-action=open]'),tabs=page.locator('.section-tabs');
   if(await cover.isVisible())await cover.click();
   await tabs.locator('[data-section=launchpad]').click();
   await ai(page.locator('.idea-editor-head').locator('..'));
   const idea=page.locator('[data-note-title]').first();
   const id=await idea.getAttribute('data-note-title');
   const added=JSON.parse((await read()).entries['idea:'+id+':attachments']);
   assert.ok(added.some(x=>x.name==='AI illustration.jpg'));
   await ai(page.locator('.launchpad-layout'),'Create paper with AI');
   assert.ok(Object.entries((await read()).entries).some(([k,v])=>k.includes(id)&&k.endsWith(':custom')&&String(v).startsWith('data:image/jpeg')));
   const planning=async(category,tool)=>{
    await tabs.locator('[data-section=goals]').click();
    const forms=page.locator('[data-planner-choice=forms]'),leave=page.getByRole('button',{name:'Back to Categories',exact:true});
    if(!await forms.isVisible()&&await leave.isVisible())await leave.click();
    if(await forms.isVisible())await forms.click();
    await page.locator('[data-planner-category='+category+']').click();
    await page.locator('[data-planner-choice='+tool+']').click();
   };
   await planning('health','meals');
   const cookbook=page.locator('.meal-planner [data-mp-view=cookbook]').first();
   if(!await page.locator('.meal-planner [data-mp-form=recipe]').first().isVisible())await cookbook.click();
   await page.locator('.meal-planner [data-mp-form=recipe]').first().click();
   const recipe=page.locator('[data-mp-recipe-form]');
   await recipe.locator('[name=title]').fill('Demo rice');
   await recipe.locator('[name=ingredients]').fill('1 cup rice');
   await ai(recipe);
   await recipe.locator('[data-mp-staged-image]:visible img').waitFor();
   await by('Save recipe',recipe).click();
   await page.locator('.mp-detail-image').waitFor();
   assert.match(await page.locator('.mp-detail-image').getAttribute('src'),/^data:image\/jpeg/);
   await goto('');
   await cover.or(tabs.locator('[data-section=goals]')).first().waitFor();
   if(await cover.isVisible())await cover.click();
   // The notebook remembers its last section, but planning catalogue is still reachable.
   await tabs.locator('[data-section=goals]').click();
   const back=page.getByRole('button',{name:'Back to Health and Fitness',exact:true});
   if(await back.isVisible())await back.click();
   const previous=page.getByRole('button',{name:'Back to Categories',exact:true});
   if(await previous.isVisible())await previous.click();
   if(await page.locator('[data-planner-choice=forms]').isVisible())await page.locator('[data-planner-choice=forms]').click();
   await page.locator('[data-planner-category=travel]').click();
   await page.locator('[data-planner-choice=travel]').click();
   await page.getByRole('button',{name:/My Trips/}).click();
   await page.locator('[data-travel-open="trip-1"]').click();
   const attachment=page.locator('[data-travel-attach="booking-1"]');
   if(!await attachment.isVisible())await page.getByRole('button',{name:/Bookings/}).click();
   await attachment.click();
   const travel=page.locator('#travel-attachment');
   await ai(travel);
   await travel.getByText('Illustration only, not a booking document.',{exact:true}).waitFor();
   assert.equal((await read()).travel.attachments.length,0,'travel illustration is not uploaded automatically');
   await by('Remove',travel).click();
   assert.ok(!await by('Save illustration to cloud',travel).isVisible());
  }
  assert.deepEqual(errors,[]);
  console.log(width+'×'+height+': image handoff in Shopping and Quick Notes'+(width!==390?', covers, desk, Ideas, recipes and Travel':'')+' passed.');
  await page.close();
 }
}finally{await browser.close();}
