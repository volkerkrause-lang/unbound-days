// Scoped guest privacy contract: a new disposable Chromium context opens the
// notebook, adds a task, and saves a link in Reading Room without connecting
// an account. Service workers are blocked; provider-link navigation, optional
// connections, installed/offline operation and other tools are separate tests.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.ok(base.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(base.hostname),'Use an isolated loopback test server only.');
const task='Synthetic guest privacy task',book='Synthetic guest privacy book';
const bookLink='https://www.audible.co.uk/pd/Synthetic-Guest-Privacy-Book-Audiobook/B012345678';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
try{
 for(const [width,height] of [[390,844],[1440,1000]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  try{
   let outside=0,api=0,nonStaticWrites=0,webSockets=0,pageErrors=0;
   // Do not retain or report request bodies, URLs, cookie values, storage
   // contents, or error messages. Stop outbound traffic before it can leave.
   await context.route('**/*',route=>{
    const req=route.request(),url=new URL(req.url());
    if(url.origin!==base.origin){outside++;return route.abort();}
    if(url.pathname==='/api'||url.pathname.startsWith('/api/')){
     api++;return route.fulfill({status:503,json:{error:'Synthetic blocked API'}});
    }
    if(!['GET','HEAD'].includes(req.method())){nonStaticWrites++;return route.abort();}
    return route.continue();
   });
   await context.routeWebSocket('**/*',ws=>{webSockets++;ws.close();});
   const page=await context.newPage();page.setDefaultTimeout(20000);
   page.on('pageerror',()=>pageErrors++);
   // Defer optional backup onboarding only. No account, provider, notebook
   // contents, consent, session or cookies are seeded into the guest context.
   await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
   await page.clock.setFixedTime(new Date('2027-01-04T08:00:00Z'));
   const openToday=async()=>{
    await page.locator('header.app-bar:not([inert])').waitFor();
    await page.locator('[data-action=open]').click();
    await page.locator('.bookmark-today').click();
   };
   const openReadingRoom=async()=>{
    await page.locator('.section-tabs [data-section=goals]').click();
    await page.locator('[data-library-open=reading-room]').click();
   };
   assert.equal((await context.cookies()).length,0,'a fresh guest context starts without cookies');
   await page.goto(base.href);await openToday();
   const form=page.locator('#task-form');
   await page.locator('.day-task-heading>.text-action').click();
   await form.locator('[name=title]').fill(task);
   await form.locator('[type=submit]').click();await form.waitFor({state:'hidden'});
   const taskRow=page.locator('.day-spread .task-row').filter({hasText:task});
   await taskRow.waitFor();
   await openReadingRoom();
   const rr=page.locator('[data-reading-room]');
   await rr.getByRole('button',{name:'+ Add a book',exact:true}).click();
   await rr.locator('[data-provider=audible]').click();
   await rr.locator('[name=url]').fill(bookLink);await rr.locator('[name=url]').blur();
   await rr.locator('[name=title]').fill(book);
   await rr.getByRole('button',{name:'Save book',exact:true}).click();
   await rr.getByText('Book saved.',{exact:true}).waitFor();
   // Reload the same isolated browser to verify the synthetic data really
   // persisted locally, instead of merely appearing in an in-memory form.
   await page.reload();await openToday();await taskRow.waitFor();
   await openReadingRoom();await rr.getByText(book,{exact:true}).first().waitFor();
   await page.waitForTimeout(1000); // catch deferred work in these flows
   const counts={outside,api,nonStaticWrites,webSockets,cookies:(await context.cookies()).length,pageErrors};
   assert.deepEqual(counts,{outside:0,api:0,nonStaticWrites:0,webSockets:0,cookies:0,pageErrors:0},'guest task and saved Reading Room link must remain local');
   console.log(JSON.stringify({width,height,...counts,result:'guest task and book saved and reopened without optional network or cookies'}));
  }finally{await context.close();}
 }
}finally{await browser.close();}
