import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',timezoneId:'Europe/London',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-conditional-fixture'))return;
   sessionStorage.setItem('form-conditional-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Habit plan',[{id:'existing',type:'note',title:'Existing notes'}]);
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.clock.setFixedTime(new Date('2026-03-27T12:00:00Z'));
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]');
  await page.locator('[data-custom-add="habit-tracker"]').click();
  const card=canvas.locator('[data-habit-tracker]'),tick=day=>card.locator(`[data-habit-day="${day}"]`);
  const output=()=>card.locator('output').textContent();
  const nav=name=>card.getByRole('button',{name});
  const habitData=async()=>Object.fromEntries(Object.entries(await entries()).filter(([key])=>key.includes(':habit-')));
  assert.equal(await output(),'0 of 7 days checked');
  assert.deepEqual(await habitData(),{});
  assert.equal(await tick('2026-03-28').isDisabled(),true);
  assert.equal(await tick('2026-03-27').getAttribute('aria-current'),'date');
  await tick('2026-03-26').click();
  await tick('2026-03-27').click();
  assert.equal(await output(),'2 of 7 days checked');
  assert.equal(await tick('2026-03-27').getAttribute('aria-pressed'),'true');
  const saved=await habitData();
  await nav('Previous habit week').click();
  assert.equal(await output(),'0 of 7 days checked');
  assert.equal(await tick('2026-03-20').count(),1);
  await nav('Next habit week').click();
  assert.equal(await output(),'2 of 7 days checked');
  assert.deepEqual(await habitData(),saved,'browsing makes no writes');
  await page.getByRole('button',{name:'Use',exact:true}).click();
  await page.reload();await library();await open('sample');
  assert.equal(await output(),'2 of 7 days checked');
  await page.clock.setFixedTime(new Date('2026-03-29T23:30:00Z'));
  await canvas.evaluate(el=>el.dispatchEvent(new Event('notebook-content-updated')));
  assert.equal(await tick('2026-03-30').getAttribute('aria-current'),'date');
  assert.equal(await output(),'0 of 7 days checked');
  assert.deepEqual(await habitData(),saved,'rollover makes no writes');
  await nav('Previous habit week').click();
  assert.equal(await output(),'2 of 7 days checked','past checks survive rollover');
  await tick('2026-03-26').click();
  assert.equal(await output(),'1 of 7 days checked');
  const data=await habitData();
  assert.ok(Object.entries(data).some(([key,value])=>key.endsWith(':habit-day:2026-03-26')&&value==='no'));
  assert.ok(Object.entries(data).some(([key,value])=>key.endsWith(':habit-zone')&&value==='Europe/London'));
  const def=JSON.parse((await entries())['form:sample:custom-definition']);
  assert.equal(def.components.some(c=>c.type==='habit-tracker'),true);
  assert.ok(!JSON.stringify(def).includes('2026-03-26'));
  assert.equal(await card.evaluate(node=>node.scrollWidth<=node.clientWidth+1),true);
  assert.deepEqual(errors,[]);
  console.log(name+': weekly ticks, history, reload and daylight-saving rollover passed.');
  await page.close();
 }
}finally{await browser.close();}
