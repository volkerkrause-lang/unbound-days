// Synthetic provider links only; external services never contacted.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height,touch] of [[320,720,true],[390,844,true],[834,1194,true],[1440,1000,false]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>{if(new URL(r.request().url()).origin===new URL(base).origin)return r.continue();external.push(r.request().url());return r.abort();});
  await p.addInitScript(()=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));});
  await p.goto(base);await p.locator('[data-action=open]').click();await p.locator('.section-tabs [data-section=goals]').click();await p.locator('[data-library-open=reading-room]').click();
  const rr=p.locator('[data-reading-room]');await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();
  for(const provider of ['audible','spotify','libby','kindle','apple','google'])assert.ok(await rr.locator('[data-provider='+provider+']').isVisible());
  await rr.locator('[data-provider=audible]').click();
  assert.equal(await rr.getByRole('link',{name:'Open Audible ↗'}).getAttribute('href'),'https://www.audible.co.uk/library/titles');
  assert.ok(await rr.getByText('1. Choose your book').isVisible());assert.equal(await rr.locator('[name=author]').isVisible(),false);
  await rr.locator('[name=url]').fill('https://www.audible.co.uk/library/titles');await rr.getByRole('button',{name:'Add & schedule',exact:true}).click();assert.match(await rr.locator('[data-rr-notice]').textContent(),/not the library homepage/);
  if(width===390){await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{configurable:true,value:{readText:async()=> 'https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678?source_code=tracking'}}));await rr.getByRole('button',{name:'Paste',exact:true}).click();}
  else await rr.locator('[name=url]').fill('https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678?source_code=tracking');
  await rr.locator('[name=url]').blur();assert.equal(await rr.locator('[name=title]').inputValue(),'Quiet Book');
  await rr.getByRole('button',{name:'Add & schedule',exact:true}).click();
  const schedule=rr.locator('[data-rr-form=schedule]');await schedule.waitFor();
  assert.ok(await schedule.locator('[name=date]').isVisible());assert.ok(await schedule.locator('[name=time]').isVisible());assert.equal(await schedule.locator('[name=reminder]').isVisible(),false);assert.equal(await schedule.locator('[name=reminder]').inputValue(),'0');
  await schedule.locator('[name=date]').fill('2027-01-04');await schedule.locator('[name=time]').fill('20:15');await schedule.locator('[name=repeat]').selectOption('daily');
  await schedule.getByRole('button',{name:'Save to Calendar'}).click();await rr.getByText('Session saved to Calendar.').waitFor();
  const state=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.equal(state.events[0].readingTitle,'Quiet Book');assert.equal(state.events[0].reminder,'0');assert.equal(state.events[0].readingURL,'https://www.audible.co.uk/pd/Quiet-Book-Audiobook/B012345678');
  // Native share route: choose Reading Room explicitly, without saving a note.
  const u=new URL(base);u.hash='ringboundShare&'+new URLSearchParams({title:'A Shared Library Book',url:'https://share.libbyapp.com/title/123456'});
  await p.goto(u.href);await p.reload();await p.getByRole('button',{name:'Add to Reading Room',exact:true}).click();
  await rr.locator('[data-rr-form=book]').waitFor();assert.equal(await rr.locator('[name=provider]').inputValue(),'libby');assert.equal(await rr.locator('[name=title]').inputValue(),'A Shared Library Book');assert.equal(await rr.locator('[name=url]').inputValue(),'https://share.libbyapp.com/title/123456');
  await rr.getByRole('button',{name:'Add & schedule',exact:true}).click();await schedule.waitFor();await schedule.getByRole('button',{name:'Save to Calendar'}).click();await rr.getByText('Session saved to Calendar.').waitFor();
  const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));assert.equal(after.notes.length,0);assert.equal(after.events.length,2);
  assert.ok(await rr.evaluate(e=>e.scrollWidth<=e.clientWidth+2&&document.documentElement.scrollWidth<=innerWidth+2));assert.deepEqual(errors,[]);
  assert.ok(!external.some(s=>/audible|spotify|libbyapp/i.test(s)),JSON.stringify(external));console.log(width,height,'guided provider pick, auto title, schedule defaults, explicit share handoff, no external fetch passed');await p.close();
 }
}finally{await browser.close();}
