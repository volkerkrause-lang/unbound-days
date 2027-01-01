import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('test-results',{recursive:true});
for(const [name,width,height] of [['s23',412,915],['small',360,780],['ipad-portrait',820,1180],['ipad-landscape',1180,820],['desktop',1440,1000]]){
if(process.env.UNBOUND_DEVICE&&process.env.UNBOUND_DEVICE!==name)continue;const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_EXECUTABLE_PATH&&process.platform==='linux'?['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']:[]});
try{
 const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{window.SpeechRecognition=class {start(){this.onstart?.();this.onresult?.({resultIndex:0,results:[Object.assign([{transcript:'dictated test'}],{isFinal:true})]});}stop(){this.onend?.();}};});
 page.setDefaultTimeout(30000);
 await page.route('**/*',route=>['localhost','127.0.0.1'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());await page.goto(process.env.UNBOUND_TEST_URL||'http://localhost:4173/',{waitUntil:'domcontentloaded'});
 await page.evaluate(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'form:legacy-holiday:type':'holiday','form:legacy-holiday:title':'Existing holiday plan','form:legacy-holiday:flow-context':'Original notes'},settings:{cover:0,backupPromptSeen:true,taskLists:Array.from({length:12},(_,i)=>({id:'test-'+i,title:'List '+i,colour:'#516d83'}))},ink:{},trash:[],bookmarks:[]}));});
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action="open"]').click();if(await page.locator('[data-action="backup-later"]').isVisible())await page.locator('[data-action="backup-later"]').click();
 assert.equal(await page.locator('.shared-write-tools:visible').count(),0);
 const toggle=page.locator('[data-action=toggle-day-priorities][aria-expanded=false]');if(await toggle.count())await toggle.click();
 const field=page.locator('.priorities textarea').first();await field.focus();await page.locator('.shared-write-tools:visible').waitFor();
 const priorityColours=await page.locator('.priorities .priority-input').evaluateAll(rows=>rows.map(r=>getComputedStyle(r).borderLeftColor));assert.equal(priorityColours.length,3);assert.equal(new Set(priorityColours).size,3,'Each priority retains its own colour while writing controls appear');
 const geometry=await page.locator('.shared-write-tools:visible').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,labelDisplay:getComputedStyle(el.querySelector('.writing-tool-label')).display,labels:[...el.querySelectorAll('button')].filter(b=>!b.hidden&&b.getClientRects().length).map(b=>getComputedStyle(b,'::after').content.replaceAll('"',''))}});
 assert.ok(geometry.width<200&&geometry.x>=0&&geometry.right<=width+1,JSON.stringify(geometry));assert.equal(geometry.labelDisplay,'none');assert.deepEqual(geometry.labels,['Pen','Dictate','Type']);assert.deepEqual(await page.locator('.shared-write-tools:visible button:visible').evaluateAll(ns=>ns.map(n=>n.getAttribute('aria-label'))),['Pen','Dictate','Type']);
 await page.locator('.shared-write-tools:visible [data-action="pencil"]').click();assert.equal(await field.evaluate(el=>el===document.activeElement),true);
 await page.locator('.shared-write-tools:visible [data-action="dictate"]').click();assert.match(await field.inputValue(),/Dictated test/);
 await field.blur();assert.equal(await page.locator('.shared-write-tools:visible').count(),1);await page.locator('.book-head').click();assert.equal(await page.locator('.shared-write-tools:visible').count(),0);
 await page.locator('[data-section="tasks"]').first().click();
 for(const type of ['task','ritual']){
  const toggle=page.locator(`[data-task-panel="${type}"][aria-expanded="false"]`);if(await toggle.isVisible())await toggle.click();
 }
 // The empty mobile toolbar slot is collapsed. Opening it once must not
 // change card sizes or internal field positions; switching fields is stable.
 const cards=page.locator('.task-entry-split');
 const cardGeometry=()=>cards.evaluate(el=>{const base=el.getBoundingClientRect();return [...el.querySelectorAll('form')].map(f=>{const r=f.getBoundingClientRect(),i=f.querySelector('input[name=title]').getBoundingClientRect();return [f.id,r.x-base.x,r.y-base.y,r.width,r.height,i.x-r.x,i.y-r.y,i.width].map(v=>typeof v==='number'?Math.round(v*10)/10:v);});});
 const baseline=await cardGeometry();let activeGeometry=null;
 for(const type of ['task','ritual','task']){
  const card=page.locator(`#${type}-quick`),input=card.locator('input[name=title]');await input.click();
  const toolbar=card.locator('.shared-write-tools:visible');await toolbar.waitFor();
  const currentGeometry=await cardGeometry();
  if(width<=650){
   if(!activeGeometry){activeGeometry=currentGeometry;assert.deepEqual(currentGeometry.map(r=>[r[0],r[1],r[2]-52,...r.slice(3)]),baseline,'Shared slot opens only for active writing');}
   else assert.deepEqual(currentGeometry,activeGeometry,'Switching active fields preserves card positions');
  }else assert.deepEqual(currentGeometry,baseline,`${type} focus preserves all three card and title positions`);
  assert.equal(await cards.locator(':scope > *').count(),2);
  const box=await toolbar.boundingBox(),field=await input.boundingBox(),panel=await card.boundingBox();
  assert.ok(box.x>=panel.x-1&&box.x+box.width<=panel.x+panel.width+1,`${type} controls stay within card width`);
  assert.ok(box.y+box.height<=field.y+1,`${type} controls stay above the field`);
  if(width<=650){
   const group=await cards.boundingBox();assert.ok(box.y>=group.y-1&&box.y+box.height<=group.y+60+1,`${type} phone controls stay in the reserved slot: ${JSON.stringify({box,group})}`);
   const overlap=(a,b)=>a.x<b.x+b.width-1&&b.x<a.x+a.width-1&&a.y<b.y+b.height-1&&b.y<a.y+a.height-1;
   const others=await page.locator('.task-entry-panel input[name=title],.task-entry-panel .primary,.task-entry-panel select:visible,.task-list-strip button:visible').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height};}));
   assert.ok(others.every(r=>!overlap(box,r)),`${type} toolbar never covers another field, submit button or task menu: ${JSON.stringify({box,overlaps:others.filter(r=>overlap(box,r)),field,panel})}`);
  }
  assert.equal(await page.locator('.shared-write-tools:visible').count(),1);
 }
 const reminder=page.locator('#task-quick input[name=title]');await reminder.fill('Synthetic reminder');await page.locator('#task-quick button[type=submit]').click();
 await page.locator('#task-form').waitFor();assert.equal(await page.locator('#task-form input[name=title]').inputValue(),'Synthetic reminder');
 await page.locator('#task-form [data-action=close-modal]').click();await page.locator('#task-form').waitFor({state:'hidden'});
 assert.deepEqual(await cardGeometry(),baseline,'closing reminder editor preserves the cards');
 await page.locator('.task-ribbon-scroll').evaluate(el=>{el.scrollLeft=400;el.dispatchEvent(new Event('scroll'));});
 const left=await page.locator('.task-ribbon-scroll').evaluate(el=>el.scrollLeft);
 await page.locator('#task-quick input[name="title"]').fill('Tab persistence check');await page.locator('#task-quick button[type=submit]').click();await page.locator('#task-form [type=submit]').click();await page.locator('#task-form').waitFor({state:'hidden'});
 assert.ok(Math.abs(await page.locator('.task-ribbon-scroll').evaluate(el=>el.scrollLeft)-left)<2);
 await page.screenshot({path:`test-results/refinements-${name}-tasks.png`,fullPage:true});
 await page.locator('[data-section="goals"]').first().click();await page.locator('#planner-catalogue').waitFor();await page.locator('[data-planner-manage]').click();
 await page.locator('[data-template-new-folder]').click();await page.locator('[name="name"]').fill('Work');await page.locator('#template-library-form [type="submit"]').click();
 await page.locator('.folder-art').waitFor();await page.screenshot({path:`test-results/refinements-${name}-folders.png`,fullPage:true});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.locator('[data-planner-manage-back]').click();
 await page.locator('#planner-search').fill('holiday');
 await page.locator('#planner-catalogue [data-planner-choice="travel"]').waitFor();
 assert.equal(await page.locator('[data-planner-template="holiday"]').count(),1);
 await page.locator('[data-library-saved]>summary').click();await page.locator('[data-planner-open="legacy-holiday"]').first().click();
 await page.locator('.planner-table').waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 await page.screenshot({path:`test-results/refinements-${name}-form.png`,fullPage:true});
 assert.deepEqual(errors,[]);console.log(name+' toolbar, pencil target, task scroll, folders and overflow passed');
}finally{await browser.close();}}
