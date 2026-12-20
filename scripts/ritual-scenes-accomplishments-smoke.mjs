// Local synthetic notebook only. Inspect all 104 SVGs and the actual completion
// buttons, without touching Google or the user's notebook.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {ritualScenes,dayRitualArt} from '../day-rituals.js';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4218/';
const dates=Array.from({length:52},(_,i)=>new Date(Date.UTC(2025,11,29)+i*7*86400000).toISOString().slice(0,10));
try{
 const catalogue=await browser.newPage({viewport:{width:1200,height:900},reducedMotion:'reduce'});
 const scenes=dates.flatMap((d,i)=>['open','close'].map(mode=>({name:ritualScenes[i][0],mode,svg:dayRitualArt(mode,d)})));
 const errors=await catalogue.evaluate(s=>s.flatMap(({name,mode,svg})=>{
  const doc=new DOMParser().parseFromString(svg,'image/svg+xml');return doc.querySelector('parsererror')?[name+' '+mode]:[];
 }),scenes);assert.deepEqual(errors,[]);
 const sample=[1,9,11,14,16,21,23,28,35,41,43,51];
 const css=await readFile(new URL('../day-rituals.css',import.meta.url),'utf8');
 await catalogue.setContent('<style>'+css+'body{margin:12px;font:12px system-ui;background:#efece5}.gallery{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.cell{background:#f3e8cc;color:#443b30;border:1px solid #bdb9ad;border-radius:8px;overflow:hidden}.cell.night{background:#41547a;color:#ffffef}.cell svg{width:100%;height:115px}.cell b{display:block;padding:4px 8px}</style><div class="gallery">'+sample.flatMap(i=>['open','close'].map(mode=>{const s=scenes[i*2+(mode==='close'?1:0)];return '<div class="cell '+(mode==='close'?'night':'')+'">'+s.svg+'<b>'+s.name+' · '+mode+'</b></div>'})).join('')+'</div>');
 await catalogue.screenshot({path:'/tmp/ritual-seasonal-contact-sheet.png',fullPage:true});await catalogue.close();
 console.log('All 104 seasonal SVGs parse correctly');
 for(const [name,width,height,touch] of [['mobile',390,800,true],['desktop',1440,1000,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  page.on('pageerror',e=>{throw e});await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date('2026-12-20T18:00:00Z'));
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[{id:'calendar-tick',title:'Calendar accomplishment',date:'2026-12-20',done:false},{id:'undated-tick',title:'Undated accomplishment',date:'',done:false},{id:'old-tick',title:'Overdue accomplishment',date:'2026-12-19',done:false}],notes:[],events:[],habits:[],entries:{'day:2026-12-20:priority:1':'Priority accomplishment'},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]}));
  });
  await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  await page.locator('[data-task-check="calendar-tick"]').check();
  await page.locator('[data-priority-done="day:2026-12-20:priority:1:done"]').click();
  await page.locator('.section-tabs [data-section=tasks]').click();
  await page.locator('[data-task-done="undated-tick"]').click();
  await page.locator('[data-task-done="old-tick"]').click();
  await page.locator('.bookmark-today').click();
  await page.locator('[data-action=close-day-ritual]').click();
  const sheet=page.locator('[data-day-ritual-sheet]');
  for(const name of ['Calendar accomplishment','Undated accomplishment','Overdue accomplishment','Priority accomplishment'])await sheet.locator('.ritual-done-row').getByText(name,{exact:true}).waitFor();
  assert.match(await sheet.locator('.ritual-summary').textContent(),/3 tasks ticked off/);
  assert.equal(await sheet.locator('.ritual-landscape').getAttribute('data-ritual-scene'),'50');
  await sheet.locator('[data-action=close-modal]').click();
  await page.locator('[data-action=next]').click();
  await page.locator('[data-action=open-day-ritual]').click();
  assert.equal(await sheet.locator('.ritual-landscape').getAttribute('data-ritual-scene'),'51');
  await sheet.locator('[data-action=close-modal]').click();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Open today',exact:true}).click();
  await page.locator('[data-action=close-day-ritual]').click();
  await sheet.locator('.ritual-done-row').getByText('Undated accomplishment',{exact:true}).waitFor();
  await sheet.locator('[data-action=close-modal]').click();
  await page.locator('[data-task-check="calendar-tick"]').uncheck();
  await page.locator('[data-action=close-day-ritual]').click();
  assert.equal(await sheet.locator('.ritual-done-row').getByText('Calendar accomplishment',{exact:true}).count(),0);
  console.log(name+': real task ticks, overdue and undated tasks, priority, reload, uncheck and weekly rotation passed');
  await page.close();
 }
}finally{await browser.close();}
