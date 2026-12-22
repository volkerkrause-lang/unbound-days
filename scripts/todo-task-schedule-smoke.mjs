import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height,touch] of [['desktop',1366,1024,false],['tablet',820,1180,true],['phone',390,844,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-12-31T18:00:00Z'));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(sessionStorage.getItem('todo-schedule-fixture'))return;
   sessionStorage.setItem('todo-schedule-fixture','yes');
   const settings={cover:0,favorites:[],taskLists:[{id:'this-week',title:'This Week'},{id:'gt:shop',title:'Shopping Google',googleList:{account:'test',id:'shop'}}]};
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings,trash:[],bookmarks:[]}));
  });
  await page.goto(url);await page.locator('[data-action="open"]').click();
  await page.locator('.section-tabs [data-section="tasks"]').click();
  const form=page.locator('#task-quick'),date=form.locator('[name="date"]'),schedule=form.getByLabel('Schedule task');
  assert.match(await schedule.evaluate(el=>getComputedStyle(el).fontFamily),/^Caveat/);
  const titleSize=await form.getByLabel('New task title').evaluate(el=>getComputedStyle(el).fontSize);
  for(const selector of ['.task-quick-schedule label','[name="schedule"]','[name="date"]']){
   assert.equal(await form.locator(selector).first().evaluate(el=>getComputedStyle(el).fontSize),titleSize);
  }
  if(width<=650)assert.ok(await schedule.evaluate(el=>el.getBoundingClientRect().height>=44));
  const list=id=>page.locator(`.task-ribbon[data-tlist="${id}"]`).click();
  const cases=[
   ['local','No calendar date','',''],
   ['local','Task for today','today','2026-12-31'],
   ['this-week','Task for tomorrow','tomorrow','2027-01-01'],
   ['gt:shop','Task on chosen date','custom','2027-01-02']
  ];
  for(const [id,title,mode,day] of cases){
   await list(id);assert.equal(await schedule.inputValue(),'');
   assert.equal(await date.isVisible(),false);
   await form.getByLabel('New task title').fill(title);
   if(mode)await schedule.selectOption(mode);
   if(mode==='custom'){
    assert.equal(await date.isVisible(),true);
    assert.match(await date.evaluate(el=>getComputedStyle(el).fontFamily),/^Caveat/);
    await form.getByRole('button',{name:'Add task'}).click();
    assert.equal(await date.evaluate(input=>input.validity.valueMissing),true);
    assert.equal(await page.getByRole('button',{name:'Edit '+title,exact:true}).count(),0);
    await date.fill(day);
   }
   await form.getByRole('button',{name:'Add task'}).click();
   await page.getByRole('button',{name:'Edit '+title,exact:true}).waitFor();
  }
  const rows=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks);
  for(const [listId,title,mode,date] of cases){
   const matches=rows.filter(t=>t.title===title);
   assert.equal(matches.length,1);
   assert.equal(matches[0].listId,listId);
   assert.equal(matches[0].date,date);
  }
  await page.reload();await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  for(let i=1;i<cases.length;i++){
   const row=page.locator('.day-spread .task-row');
   await row.filter({hasText:cases[i][1]}).waitFor();
   assert.deepEqual(await row.locator('[data-edit-task]').allTextContents(),[cases[i][1]]);
   if(i<cases.length-1)await page.locator('[data-action="next"]').click();
  }
  assert.deepEqual(errors,[]);
  console.log(name+': optional scheduling, all dates and exact lists preserved; Calendar verified after reload.');
  await page.close();
 }
}finally{await browser.close();}
