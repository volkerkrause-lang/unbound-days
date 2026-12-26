// Keep complete appointment titles readable, with delete aligned alongside.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const key='unbound-days-v1',day='2026-12-26',long='Royal Academy of Music Milo 11:45',huge='An exceptionally long appointment title that needs to remain readable and wrap rather than disappearing or being cut off';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true],['ipad-portrait',834,1194,true],['ipad-landscape',1194,834,true],['desktop',1440,1000,false]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Europe/London'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.clock.setFixedTime(new Date(day+'T12:00:00Z'));
  await page.addInitScript(({key,day,long,huge})=>{localStorage.setItem(key+'-backup-onboarding','deferred');if(localStorage.getItem(key))return;
   localStorage.setItem(key,JSON.stringify({version:1,events:[{id:'one',title:long,date:day,category:'personal'},{id:'two',title:'Short appointment',date:day,category:'personal'},{id:'three',title:huge,date:day,category:'personal',time:'13:00'}],tasks:[{id:'task',title:'A readable task',date:day,done:false,listId:'local'}],notes:[],habits:[{id:'water',title:'Drink water',frequency:'daily',startDate:day,checks:[]}],entries:{},ink:{},settings:{cover:0,favorites:[],dayScheduleMode:'list',dayPrioritiesCollapsed:true,dayTasksCollapsed:true},trash:[],bookmarks:[]}));},{key,day,long,huge});
  await page.goto(url);await page.locator('[data-action=open]').click();await page.locator('.bookmark-today').click();
  await page.locator('.agenda-item').first().waitFor();await page.evaluate(()=>document.fonts.ready);
  const headings=await page.locator('.day-spread .day-writing-head .small-heading,.daily-rituals header strong,.day-task-heading .small-heading,.day-agenda-header .small-heading,.day-meal-heading .small-heading').evaluateAll(els=>els.map(e=>parseFloat(getComputedStyle(e).fontSize)));
  const details=await page.locator('.agenda-item').evaluateAll(els=>els.map(e=>{const b=e.querySelector('button:not(.quick-delete)'),d=e.querySelector('.quick-delete'),r=b.getBoundingClientRect(),dr=d?.getBoundingClientRect(),s=getComputedStyle(b);return{title:b.textContent,size:parseFloat(s.fontSize),height:e.getBoundingClientRect().height,lineHeight:parseFloat(s.lineHeight),buttonHeight:r.height,overflow:b.scrollWidth>b.clientWidth+2,buttonFull:b.scrollHeight<=b.clientHeight+2,deleteAligned:!dr||Math.abs((dr.top+dr.height/2)-(r.top+r.height/2))<3};}));
  assert.equal(details[0].title,long);assert.equal(details[2].title,huge);
  const phone=width<=600||width<=950&&height<=480;
  if(phone){assert.ok(headings.every(n=>n===16),JSON.stringify(headings));assert.ok(details.every(d=>d.size>=16&&!d.overflow&&d.buttonFull&&d.deleteAligned),JSON.stringify(details));assert.ok(details[0].height<65,JSON.stringify(details[0]));assert.ok(details[1].height<48,JSON.stringify(details[1]));}
  else assert.ok(headings.every(n=>n===19),JSON.stringify(headings));
  assert.deepEqual(errors,[]);console.log(name,JSON.stringify({headings,rows:details.map(({title,...d})=>d)}));
  await page.locator('.day-agenda-section').scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/rb417-density-'+name+'.png'});await page.close();
 }
}finally{await browser.close()}
