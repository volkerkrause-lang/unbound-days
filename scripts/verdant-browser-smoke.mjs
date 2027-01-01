// Synthetic data only. Verify the actual Unbound entry point, clean startup,
// all Plant by Plant actions, adaptive scheduling, and recovery after reload.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const payload={common:'Test peace lily',scientific:'Spathiphyllum wallisii',toxicity:'Potential toxicity to pets; verify species',light:'Bright indirect',humidity:'Moderate',temperature:'18–24°C',soil:'Free draining',growth:'Moderate',waterDays:7,feedDays:28,mistDays:0,repot:'Spring if required',candidates:[{common:'Test peace lily',scientific:'Spathiphyllum wallisii',confidence:60},{common:'Anthurium',scientific:'Anthurium andraeanum',confidence:25},{common:'Calla',scientific:'Zantedeschia aethiopica',confidence:15}]};
const originalNotebook={version:1,events:[],tasks:[],notes:[],habits:[],entries:{sentinel:'keep me'},settings:{cover:0,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]};
async function navigate(page){
 const cover=page.locator('[data-action=open]');if(await cover.isVisible())await cover.click();
 await page.locator('.section-tabs [data-section=goals]').click();
 const forms=page.locator('[data-planner-choice=forms]').first();if(await forms.isVisible())await forms.click();
 const home=page.locator('[data-planner-category=home]').first();if(await home.isVisible())await home.click();
 await page.locator('[data-planner-choice=verdant]').click();
 await page.locator('.verdant').getByRole('heading',{name:'Today’s tasks',exact:true}).waitFor();
}
const read=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
try{
 for(const [width,height] of [[390,844],[844,390],[834,1194],[1194,834],[1440,1024]].filter(([w])=>!process.env.VERDANT_VIEWPORT||w===Number(process.env.VERDANT_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.type()==='prompt'?d.accept(new Date().toLocaleDateString('en-CA')):d.accept());
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(seed=>{const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},originalNotebook);
  // Fake only the platform handoff, never contact or authorise a real AI.
  await page.addInitScript(()=>{
    window.__plantHandoff={clipboard:'',shared:null,opened:null};
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async value=>{window.__plantHandoff.clipboard=value},readText:async()=>window.__plantHandoff.clipboard}});
    Object.defineProperty(navigator,'canShare',{configurable:true,value:data=>!!data.files?.length});
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__plantHandoff.shared={text:data.text,files:data.files.map(f=>({type:f.type,size:f.size}))}}});
    window.open=(url)=>{window.__plantHandoff.opened=url;return null};
  });
  await page.goto(origin);await page.locator('#app .cover-book').waitFor();
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/verdant.js'))),false,'Plant by Plant lazy loads only after opening');
  await navigate(page);const vd=page.locator('.verdant');
  assert.equal(await vd.locator('.vd-nav [data-vd-tab=tasks]').getAttribute('aria-current'),'page');
  assert.equal(await vd.locator('.vd-preview-plant').count(),0,'garden starts empty');
  assert.equal(await vd.locator('[data-vd-fold=home-identify]').getAttribute('open'),null);
  assert.equal(await vd.locator('[data-vd-fold=home-diagnose]').getAttribute('open'),null);
  if(width===390)await page.screenshot({path:'/tmp/verdant343-today.png',fullPage:false});
  assert.equal(await vd.locator('details[data-vd-fold=today-upcoming]').getAttribute('open'),null,'upcoming collapsed by default');
  await vd.locator('details[data-vd-fold=today-upcoming] > summary').click();
  assert.notEqual(await vd.locator('details[data-vd-fold=today-upcoming]').getAttribute('open'),null);
  await vd.locator('details[data-vd-fold=today-upcoming] > summary').click();

  await vd.locator('[data-vd-action=add-plant-menu]').click();
  await vd.locator('[data-vd-action=add-manual]').click();
  await vd.locator('[data-vd-edit=name]').fill('My own plant');
  await vd.locator('[data-vd-edit=location]').fill('Living room');
  await vd.locator('[data-vd-action=save-plant]').click();
  await vd.getByRole('heading',{name:'My own plant'}).waitFor();
  await vd.locator('[data-vd-action=back-garden]').click();
  assert.equal(await vd.locator('.vd-plant').count(),1,'only my plant');

  await vd.locator('details[data-vd-zone=room] > summary').click();
  assert.equal(await vd.locator('.vd-plant').first().isVisible(),false);
  await vd.locator('details[data-vd-zone=room] > summary').click();
  assert.ok(await vd.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'no planner horizontal overflow');
  if(width===390){assert.equal(await page.locator('.task-widget').isVisible(),false,'quick tasks must not obscure plant navigation');}
  if(width===390)await page.screenshot({path:'/tmp/verdant339-phone.png',fullPage:false});
  await vd.locator('[data-vd-action=open-match]').click();
  await vd.getByRole('heading',{name:'Find my perfect plant'}).waitFor();
  await vd.locator('[data-vd-match=location]').selectOption('balcony');
  await vd.locator('[data-vd-match=light]').selectOption('full-sun');
  await vd.locator('[data-vd-match=petSafe]').check();
  await vd.locator('[data-vd-action=find-matches]').click();
  assert.ok(await vd.locator('.vd-match-card').count()>0);
  // Choose a real plant from the catalogue, not a demo.
  await vd.locator('[data-vd-action=add-match]').first().click();
  assert.equal(await vd.locator('[data-vd-edit=zone]').inputValue(),'balcony');
  assert.equal(await vd.locator('[data-vd-edit=showInCalendar]').isChecked(),true);
  await vd.locator('[data-vd-edit=name]').fill('Test balcony plant');
  await vd.locator('[data-vd-edit=location]').fill('South balcony');
  await vd.locator('[data-vd-action=save-plant]').click();
  await vd.getByRole('heading',{name:'Test balcony plant'}).waitFor();
  await vd.locator('[data-vd-action=back-garden]').click();
  await vd.locator('[data-vd-action=garden-filter][data-vd-zone=balcony]').click();
  assert.equal(await vd.locator('.vd-plant').count(),1);
  assert.match(await vd.locator('.vd-garden-zone').innerText(),/South balcony/);
  assert.ok(await vd.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'no gallery overflow');
  await vd.locator('[data-vd-action=garden-filter][data-vd-zone=all]').click();
  assert.equal(await vd.locator('.vd-plant').count(),2);
  await vd.locator('.vd-nav [data-vd-tab=identify]').click();
  await vd.locator('[data-vd-action=ai][data-vd-mode=identify]').click();
  await page.waitForFunction(()=>window.__plantHandoff.opened);
  const handoff=await page.evaluate(()=>window.__plantHandoff);assert.match(handoff.opened,/chatgpt\.com/);assert.match(new URL(handoff.opened).searchParams.get('q'),/Once received, answer directly/);assert.match(handoff.clipboard,/actual plant photo/);
  assert.equal(await vd.getByText('Download photo',{exact:true}).count(),0);
  const base64=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=240;c.height=180;const x=c.getContext('2d');x.fillStyle='green';x.fillRect(10,10,180,120);return c.toDataURL('image/png').split(',')[1]});
  const file={name:'synthetic-leaf.png',mimeType:'image/png',buffer:Buffer.from(base64,'base64')};
  await vd.locator('[data-vd-fold=identify-photos] > summary').click();await vd.locator('[data-vd-file=identify]').last().setInputFiles(file);
  await vd.locator('.vd-photo img').waitFor();await vd.locator('[data-vd-part=identify]').selectOption('Leaf');
  await vd.locator('[data-vd-action=share-ai]').click();const shared=await page.evaluate(()=>window.__plantHandoff.shared);assert.equal(shared.files[0].type,'image/jpeg');assert.ok(shared.files[0].size>0);assert.match(shared.text,/"photoTypes":\["Leaf"\]/);
  await vd.locator('[data-vd-fold=identify-demo] > summary').click();await vd.locator('[data-vd-sample=identify]').selectOption('monstera');await vd.locator('[data-vd-action=demo]').click();
  await vd.locator('.vd-result').getByText('Swiss cheese plant',{exact:true}).first().waitFor();
  assert.equal(await vd.locator('.vd-progress').count(),3);assert.match(await vd.locator('.vd-result').innerText(),/Example profile only/);
  await vd.locator('[data-vd-action=add-identified]').click();await vd.locator('[data-vd-edit=name]').fill('My test Monstera');
  await vd.locator('[data-vd-fold=edit-plan] > summary').click();const oldPlan=await vd.locator('[data-vd-plan-preview]').innerText();
  await vd.locator('[data-vd-edit=season]').selectOption('spring/summer');await vd.locator('[data-vd-edit=potMaterial]').selectOption('terracotta');await vd.locator('[data-vd-edit=potSize]').fill('8');
  assert.notEqual(await vd.locator('[data-vd-plan-preview]').innerText(),oldPlan);
  await vd.locator('[data-vd-action=save-plant]').click();await vd.getByRole('heading',{name:'My test Monstera'}).waitFor();await page.screenshot({path:'/tmp/rb415-plant-'+width+'.png',fullPage:false});assert.ok(await vd.locator('.vd-task-text').first().evaluate(e=>e.getBoundingClientRect().width>100),'care text must remain readable on tablets');
  const records=()=>read(page).then(n=>Object.entries(n.entries).filter(([k])=>k.startsWith('verdant:plant:')).map(([k,v])=>JSON.parse(v)));
  const planted=(await records()).find(p=>p.name==='My test Monstera');assert.equal(planted.photos[0].type,'Leaf');assert.match(planted.photos[0].photoId,/^[a-f0-9]{64}$/);assert.ok(!JSON.stringify(planted).includes('base64'));await vd.locator('.vd-plant-detail img[data-garden-image]').waitFor();await page.waitForFunction(()=>document.querySelector('.vd-plant-detail img[data-garden-image]')?.src.startsWith('blob:'));
  const water=vd.locator(`[data-vd-action=care-snooze][data-vd-kind=water][data-vd-id="${planted.id}"]`);await water.click();
  await page.waitForFunction(id=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:'+id]).dueOverrides.water,planted.id);
  let next=(await records()).find(p=>p.id===planted.id);const snoozed=next.dueOverrides.water;
  await vd.locator(`[data-vd-fold="plant-${planted.id}-upcoming"] > summary`).click();await vd.locator(`[data-vd-action=care-reschedule][data-vd-kind=water][data-vd-id="${planted.id}"]`).click();await vd.locator(`[data-vd-action=care-checked][data-vd-kind=water][data-vd-id="${planted.id}"]`).click();await page.waitForFunction(id=>!JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries['verdant:plant:'+id]).dueOverrides.water,planted.id);
  next=(await records()).find(p=>p.id===planted.id);assert.ok(next.lastCare.water);assert.notEqual(next.lastCare.water,snoozed);assert.equal(next.history.length,3);assert.equal(next.history.at(-1).action,'checked');
  await vd.locator(`[data-vd-fold="plant-${planted.id}-journal"] > summary`).click();await vd.locator('[data-vd-journal-note]').fill('New leaf today');await vd.locator('[data-vd-journal-photo]').last().setInputFiles(file);await vd.getByText('Journal photo ready.',{exact:true}).waitFor();await vd.locator('[data-vd-action=journal-save]').click();await vd.getByText('New leaf today',{exact:true}).waitFor();
  await vd.locator('[data-vd-journal-note]').fill('Second photo');await vd.locator('[data-vd-journal-photo]').last().setInputFiles(file);await vd.getByText('Journal photo ready.',{exact:true}).waitFor();await vd.locator('[data-vd-action=journal-save]').click();await vd.getByRole('heading',{name:'Compare recent photos'}).waitFor();assert.equal(await vd.locator('.vd-compare img').count(),2);
  await vd.getByText('Journal entry saved.',{exact:true}).waitFor();
  const photoJournal=Object.entries((await read(page)).entries).filter(([k])=>k.startsWith('verdant:journal:')).map(([,v])=>JSON.parse(v)).filter(j=>j.plantId===planted.id);
  assert.equal(photoJournal.length,2);assert.deepEqual(photoJournal.map(j=>j.note).sort(),['New leaf today','Second photo']);
  assert.ok(photoJournal.every(j=>/^[a-f0-9]{64}$/.test(j.photoId)),'both consecutive photos saved outside notebook');
  assert.equal(photoJournal[0].photoId,photoJournal[1].photoId,'same photo content deduplicates');
  assert.equal(await vd.locator('[data-vd-journal-note]').inputValue(),'');
  await vd.locator('.vd-nav [data-vd-tab=diagnose]').click();await vd.locator('[data-vd-fold=diagnose-context] > summary').click();await vd.locator('[data-vd-context=soil]').selectOption('Damp / wet');await vd.locator('[data-vd-fold=diagnose-demo] > summary').click();await vd.locator('[data-vd-action=demo]').click();await vd.locator('.vd-result').getByText(/Overwatering or poor drainage/).waitFor();
  await page.evaluate(()=>window.__plantHandoff.clipboard='A possible diagnosis:\n'+JSON.stringify({cause:'Possible root stress',confidence:'40%',actions:['Inspect drainage'],prevention:['Monitor soil moisture'],evidence:'Leaf discolouration'})+'\nCopy this.');
  await vd.locator('[data-vd-action=paste-ai][data-vd-mode=diagnose]').click();await vd.getByRole('heading',{name:'Possible root stress'}).waitFor();await vd.locator('[data-vd-diagnosis-plant]').selectOption(planted.id);await vd.locator('[data-vd-action=save-diagnosis]').click();await vd.getByText('Advice saved to your plant journal.',{exact:true}).waitFor();await vd.getByText('Inspect drainage',{exact:true}).waitFor();
  await vd.locator('.vd-nav [data-vd-tab=identify]').click();await page.evaluate(p=>window.__plantHandoff.clipboard='Your plant:\n'+JSON.stringify(p)+'\nCopy this.',payload);await vd.locator('[data-vd-action=paste-ai][data-vd-mode=identify]').click();await vd.locator('.vd-result').getByRole('heading',{name:'Test peace lily'}).waitFor();assert.match(await vd.locator('.vd-result').innerText(),/AI-suggested identity/);assert.match(await vd.locator('.vd-result').innerText(),/Care at a glance/);await vd.getByText('Plant added to My Garden.',{exact:true}).waitFor();
  await vd.locator('.vd-nav [data-vd-tab=tasks]').click();await vd.getByRole('heading',{name:'Today’s tasks'}).waitFor();
  assert.ok(await vd.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'no task overflow');
  await page.reload();await page.locator('#app .cover-book').or(page.locator('.section-tabs')).first().waitFor();await navigate(page);await vd.locator('.vd-nav [data-vd-tab=garden]').click();assert.equal(await vd.locator('.vd-plant').count(),4);
  assert.ok(await vd.locator('[data-vd-zone=balcony].vd-garden-zone').isVisible());
  await vd.locator(`.vd-plant-link[data-vd-action=open-plant][data-vd-id="${planted.id}"]`).click();assert.notEqual(await vd.locator(`[data-vd-fold="plant-${planted.id}-journal"]`).getAttribute('open'),null,'journal preference restored');await vd.getByText('New leaf today',{exact:true}).waitFor();assert.equal((await read(page)).entries.sentinel,'keep me');
  await page.locator('.section-tabs [data-section=calendar]').click();
  const daySwitch=page.locator('.view-switch [data-view=day]');if(await daySwitch.isVisible())await daySwitch.click();
  const calendar=page.locator('#day-task-list'),group=calendar.locator('[data-verdant-task-group]');await group.waitFor();assert.equal(await group.evaluate(e=>e.open),false,'calendar garden folded by default');
  assert.equal(await calendar.isVisible(),true,'plant checks make Things to do visible');
  assert.equal(await page.locator('[data-garden-calendar-panel]').count(),0,'plant care is not a separate section');
  await page.locator('[data-action=toggle-day-tasks]').click();assert.equal(await calendar.isVisible(),false);
  await page.locator('[data-action=toggle-day-tasks]').click();assert.equal(await calendar.isVisible(),true);
  await group.locator(':scope > summary').click();await calendar.locator('[data-verdant-open]').first().click();await vd.locator('.vd-plant-profile').waitFor();
  assert.deepEqual(errors,[]);console.log(width+'px Plant by Plant photo, sample, AI import, care, snooze, journal, reload and existing data passed');await page.close();
 }
}finally{await browser.close()}
