import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const user={id:'00000000-0000-4000-8000-000000000042',email:'conflict@example.test',app_metadata:{provider:'email'},user_metadata:{},aud:'authenticated'};
 const token={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',expires_at:Math.floor(Date.now()/1000)+3600,user};
 const key='unbound-days-v1-account-'+user.id;
 const empty=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{cover:0,favorites:[],selectedCalendars:[],ink:'#313a41'}});
 const base={...empty(),entries:{private:'Prior writing','form:private-demo:name':'Old name'},settings:{...empty().settings,navigationOrder:['calendar','goals','tasks','launchpad']}};
 const local={...structuredClone(base),entries:{private:'Phone draft contents','form:private-demo:name':'Phone title'},settings:{...base.settings,navigationOrder:['goals','calendar','tasks','launchpad']},_cloud:{revision:8,base}};
 const cloud={...structuredClone(base),entries:{private:'Cloud draft contents','form:private-demo:name':'Cloud title'},settings:{...base.settings,navigationOrder:['calendar','tasks','goals','launchpad']}};
 let cloudWrites=0;
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.origin===new URL(url).origin)return r.continue();
  if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
   if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});
   if(u.pathname==='/rest/v1/notebooks')return r.fulfill({json:[{data:cloud,revision:10}]});
   if(u.pathname==='/rest/v1/rpc/save_notebook')cloudWrites++;
  }
  return r.abort();
 });
 await page.addInitScript(({key,local,token})=>{
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(token));
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(local));
 },{key,local,token});
 await page.goto(url);
 await page.locator('#account-open').click();
 await page.getByRole('button',{name:'Sync Summary',exact:true}).click();
 const report=await page.locator('#account-share-summary').inputValue();
 for(const line of ['Device revision: 8','Cloud revision: 10','Conflicting fields: 3','Forms: 1','Notebook pages: 1','Notebook tabs: 1'])assert.ok(report.includes(line),report);
 for(const secret of [user.email,user.id,'private','Phone title','Cloud title','Phone draft contents','Cloud draft contents'])assert.equal(report.includes(secret),false);
 await page.getByRole('button',{name:'Back to My Account',exact:true}).click();
 await page.getByRole('button',{name:'Review Changes',exact:true}).waitFor();
 await page.locator('#modal button[data-action="close-modal"]').first().click();
 const cover=page.locator('[data-action=open]');if(await cover.isVisible())await cover.click();
 await page.locator('.section-tabs [data-section=goals]').click();
 await page.locator('#planner-catalogue').waitFor();
 await page.locator('#planner-catalogue [data-planner-category=learning]').click();
 await page.getByRole('button',{name:'Pin to tabs: Flashcard Studio',exact:true}).click();
 const tab=page.locator('.section-tabs [data-nav-tab-id="tool:learning"]');
 assert.equal(await tab.evaluate(tab=>{
  const right=tab.closest('.section-tabs').getBoundingClientRect().right;
  return tab.getBoundingClientRect().right<=right+1;
 }),true,'new pin is revealed within the scrollable tab strip');
 const persisted=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 assert.equal(persisted.settings.plannerToolTabs.learning,'visible');
 assert.equal(persisted.entries.private,'Phone draft contents');
 assert.equal(cloud.entries.private,'Cloud draft contents');
 assert.equal(cloudWrites,0,'pin is local until the cloud conflict can be safely resolved');
 assert.deepEqual(errors,[]);
 console.log('Conflict report is private and read-only; a pin remains locally visible and no cloud data is overwritten.');
}finally{await browser.close();}
