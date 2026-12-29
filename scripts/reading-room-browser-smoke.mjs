import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {dateKey} from '../calendar.js';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const fixture={version:1,events:[],tasks:[{id:'keep-task',title:'Keep existing task'}],notes:[],habits:[],entries:{'original-writing':'Keep unchanged'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
function wav(seconds=24){
 const rate=8000,frames=rate*seconds,buffer=Buffer.alloc(44+frames*2);buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(1,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*2,28);buffer.writeUInt16LE(2,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(frames*2,40);return buffer;
}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  if(process.env.READING_TEST_WIDTHS&&!process.env.READING_TEST_WIDTHS.split(',').map(Number).includes(width))continue;
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:process.env.READING_OFFLINE?'allow':'block',timezoneId:'Europe/London'});
  const page=await context.newPage();page.setDefaultTimeout(30000);page.on('dialog',d=>d.accept());const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(width,e.message);});
  await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin||r.request().url().startsWith('blob:')?r.continue():r.abort());
  await page.addInitScript(f=>{if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(f));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');window.__opened=[];window.open=(target)=>{window.__opened.push(target);return null;};},fixture);
  async function openTool(){await page.goto(url);await page.locator('[data-action=open]').first().waitFor();await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('[data-library-open=reading-room]').click();await page.locator('.rr-banner').waitFor();}
  await openTool();
  const rr=page.locator('[data-reading-room]');
  await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();
  await rr.locator('[data-provider=audible]').click();
  assert.ok(await rr.getByRole('link',{name:'Open Audible ↗'}).isVisible());
  assert.equal(await rr.locator('[name=author]').isVisible(),false);
  assert.equal(await rr.locator('[name=narrator]').isVisible(),false);
  await rr.locator('[name=url]').fill('https://www.audible.co.uk/pd/B012345678');await rr.locator('[name=title]').fill('Test Audiobook');await rr.locator('.rr-more summary').click();await rr.locator('[name=author]').fill('Sample Author');await rr.getByRole('button',{name:'Save book',exact:true}).click();
  await rr.getByRole('heading',{name:'Test Audiobook',exact:true}).waitFor();
  await rr.getByRole('button',{name:'Schedule',exact:true}).click();
  const date=dateKey(new Date()),form=rr.locator('[data-rr-form=schedule]');
  await form.locator('[name=date]').fill(date);await form.locator('[name=time]').fill('18:00');await form.locator('.rr-more summary').click();await form.locator('[name=minutes]').fill('20');await form.locator('[name=repeat]').selectOption('weekly');await form.locator('[name=reminder]').selectOption('5');
  await form.getByRole('button',{name:'Save to Calendar'}).click();await rr.getByText('Session saved to Calendar.').waitFor();
  assert.ok(await rr.locator('.rr-session').count()>=1);
  await rr.locator('.rr-session').first().getByRole('button',{name:'Calendar',exact:true}).click();
  const entry=page.locator('[data-open-reading-event]').first();await entry.waitFor();await entry.click();
  await page.locator('#modal[open]').getByText('Listening session',{exact:false}).waitFor();
  assert.equal(await page.evaluate(()=>window.__opened.at(-1)),'https://www.audible.co.uk/pd/B012345678');
  await page.getByRole('button',{name:'Log progress',exact:true}).click();
  const log=rr.locator('[data-rr-form=log]');await log.waitFor();await log.locator('[name=minutes]').fill('20');await log.locator('[name=chapter]').fill('Chapter 2');await log.getByRole('button',{name:'Save progress'}).click();await rr.getByText('Progress saved.').waitFor();
  await rr.getByRole('button',{name:'Progress',exact:true}).click();assert.ok(await rr.getByText('20 of 120 min').isVisible());
  await rr.getByRole('button',{name:'Library',exact:true}).click();await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();
  await rr.locator('[data-provider=localAudio]').click();const editor=rr.locator('[data-rr-form=book]');await editor.locator('[name=title]').fill('Local test audio');await editor.locator('[name=media]').setInputFiles({name:'fixture.wav',mimeType:'audio/wav',buffer:wav()});await editor.getByRole('button',{name:'Save book',exact:true}).click();
  await rr.getByRole('button',{name:'Play inside Ringbound'}).click();await rr.locator('[data-rr-position]:not([disabled])').waitFor();
  const range=rr.locator('[data-rr-position]');await range.evaluate(el=>{el.value='8';el.dispatchEvent(new Event('change',{bubbles:true}));});await rr.locator('[data-rr-player]').getByRole('button',{name:'Pause',exact:true}).click();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1-reading-room-v1')));const local=saved.books.find(b=>b.title==='Local test audio');assert.ok(local.position>=7&&local.position<12,JSON.stringify(local));assert.ok(local.mediaId);assert.doesNotMatch(JSON.stringify(saved),/base64|blob:/);
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.equal(state.entries['original-writing'],'Keep unchanged');assert.equal(state.tasks[0].title,'Keep existing task');assert.equal(state.events.filter(e=>e.source==='reading-room'&&!e.deleted).length,1);
  await openTool();await rr.locator('.rr-book').filter({hasText:'Local test audio'}).getByRole('button',{name:'Details',exact:true}).click();await rr.getByRole('button',{name:'Play inside Ringbound'}).click();await rr.locator('[data-rr-position]:not([disabled])').waitFor();assert.ok(Number(await rr.locator('[data-rr-position]').inputValue())>=7);
  await rr.locator('[data-rr-player]').getByRole('button',{name:'Stop',exact:true}).click();
  if(width===1440){
   await rr.getByRole('button',{name:'Schedule',exact:true}).click();
   await rr.locator('[data-rr-form=schedule] [name=date]').fill(date);
   await rr.locator('[data-rr-form=schedule] [name=time]').fill('19:00');
   await rr.locator('[data-rr-form=schedule]').getByRole('button',{name:'Save to Calendar'}).click();
   await rr.locator('.rr-session').filter({hasText:'Local test audio'}).first().getByRole('button',{name:'Calendar',exact:true}).click();
   await page.locator('[data-open-reading-event]').filter({hasText:'Local test audio'}).click();
   await rr.locator('[data-rr-position]:not([disabled])').waitFor();
   assert.ok(Number(await rr.locator('[data-rr-position]').inputValue())>=7);
   await rr.locator('[data-rr-player]').getByRole('button',{name:'Stop',exact:true}).click();
   await rr.getByRole('button',{name:'Library',exact:true}).click();
   await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();
   await rr.locator('[data-provider=ringbound]').click();
   await rr.locator('[name=ringboundId]').selectOption('nightfall-bookshop');
   await rr.getByRole('button',{name:'Save book',exact:true}).click();
   await rr.getByRole('button',{name:'Play inside Ringbound'}).click();
   await rr.locator('[data-rr-position]:not([disabled])').waitFor();
   assert.ok(Number(await rr.locator('[data-rr-position]').getAttribute('max'))>600);
   await rr.locator('[data-rr-player]').getByRole('button',{name:'Stop',exact:true}).click();
   // Use a fresh test browser only: same file ID under different synthetic accounts.
   const isolation=await page.evaluate(async()=>{
    const {readingMediaStore}=await import('./reading-room.js?v=0.4.470');
    const {eraseAccountDeviceData}=await import('./account-device-cleanup.js?v=0.4.470');
    const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const a=readingMediaStore('unbound-days-v1-account-'+A),b=readingMediaStore('unbound-days-v1-account-'+B);
    await a.put('same-id',new Blob(['first']));await b.put('same-id',new Blob(['second']));
    const before=[await (await a.get('same-id')).text(),await (await b.get('same-id')).text()];
    const result=await eraseAccountDeviceData(A);
    return {before,complete:result.complete,removed:!(await a.get('same-id')),other:await (await b.get('same-id')).text()};
   });
   assert.deepEqual(isolation,{before:['first','second'],complete:true,removed:true,other:'second'});
   console.log('Desktop · local calendar launch, original Ringbound Nightfall playback and isolated account media deletion passed');
  }
  await rr.getByRole('button',{name:'Library',exact:true}).click();await rr.locator('[data-rr-query]').fill('audible');assert.equal(await rr.locator('.rr-book').count(),1);
  await rr.locator('[data-rr-query]').fill('');
  const fits=await rr.evaluate(el=>({root:el.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth,doc:document.documentElement.scrollWidth,viewport:innerWidth}));assert.ok(fits.scroll<=fits.client+2&&fits.doc<=fits.viewport+2,JSON.stringify(fits));
  await page.screenshot({path:'/tmp/ringbound-reading-'+width+'.png',fullPage:true});
  assert.deepEqual(errors,[]);console.log(width+'x'+height+' · provider calendar launch, actual local file playback, saved resume after reload, logging, search, no existing data changes, responsive layout passed');
  if(process.env.READING_OFFLINE){
   await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await context.setOffline(true);await openTool();
   await rr.locator('.rr-book').filter({hasText:'Local test audio'}).getByRole('button',{name:'Details',exact:true}).click();
   await rr.getByRole('button',{name:'Play inside Ringbound'}).click();
   await rr.locator('[data-rr-position]:not([disabled])').waitFor();
   assert.ok(Number(await rr.locator('[data-rr-position]').inputValue())>=7);
   await rr.locator('[data-rr-player]').getByRole('button',{name:'Stop',exact:true}).click();
   await context.setOffline(false);console.log(width+' local audio and library resumed with real network disconnected');
  }
  await context.close();
 }
}finally{await browser.close();}
