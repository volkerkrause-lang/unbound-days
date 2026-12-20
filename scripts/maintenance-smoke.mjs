// Isolated browser fixture: no personal data, no external service access.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin = process.env.UNBOUND_TEST_URL || 'http://127.0.0.1:4191/';
const proxy = process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox'],...(proxy?{proxy:{server:proxy}}:{})});
try {
 for (const [label,width,height] of [['desktop',1440,1000],['iPad portrait',834,1194],['iPad landscape',1194,834],['phone',390,844]]) {
  const context=await browser.newContext({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce',ignoreHTTPSErrors:!!proxy});
  await context.addInitScript(()=>{
   const key='unbound-days-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[{id:'synthetic-task',title:'Keep this task',done:false}],notes:[],collections:[],habits:[],entries:{'synthetic-writing':'Keep this writing'},ink:{},trash:[],bookmarks:[],settings:{cover:0,ink:'#313a41',favorites:[],selectedCalendars:[],taskLists:[]},cachedGoogle:[],googleCalendars:[]}));
   localStorage.setItem(key+'-backup-onboarding','deferred');
  });
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.goto(origin,{waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'Personalise cover',exact:true}).waitFor();
  const desk=await page.evaluate(async()=>{const image=new Image();image.src=new URL('a_clean_warmly_lit_top_down_angled_overhead_stil.webp',location.href);await image.decode();return [image.naturalWidth,image.naturalHeight];});
  assert.deepEqual(desk,[1536,1024]);
  const catalogue=new URL(origin);catalogue.searchParams.set('planning','categories');
  await page.goto(catalogue.href,{waitUntil:'domcontentloaded'});
  await page.locator('#planner-search').waitFor();
  await page.getByText('Money and Finances',{exact:true}).click();
  await page.getByText('Savings Finder',{exact:true}).first().waitFor();
  await page.getByText('Budget Planner',{exact:true}).first().waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('#planner-search').waitFor();
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(stored.tasks[0].id,'synthetic-task');
  assert.equal(stored.entries['synthetic-writing'],'Keep this writing');
  assert.equal(stored.settings.cover,0);
  assert.deepEqual(errors,[]);
  console.log(label+': desk WebP decoded, planner categories and tools visible, stable cover/tasks/writing after reload.');
  await context.close();
 }
}finally{await browser.close();}
