// Mock Microsoft authentication and Graph only. No real sign-in or requests.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const ROOT=new URL(origin).origin;
const ID='12345678-1234-1234-1234-123456789abc';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[390,844],[834,1194],[1194,834],[1440,1024]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  let auth=0,read=0,mutations=0,Google=0;const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const now=new Date(),today=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===ROOT)return r.continue();
   const cors={'access-control-allow-origin':ROOT,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'authorization, prefer, content-type'};
   if(r.request().method()==='OPTIONS'&&['login.microsoftonline.com','graph.microsoft.com'].includes(u.hostname))return r.fulfill({status:204,headers:cors});
   if(u.hostname==='login.microsoftonline.com'){
    if(u.pathname.endsWith('/authorize')){
     auth++;assert.match(u.searchParams.get('scope'),/Calendars.ReadBasic/);assert.ok(!u.searchParams.get('scope').includes('ReadWrite'));
     const callback=u.searchParams.get('redirect_uri');return r.fulfill({status:302,headers:{location:callback+'#code=synthetic&state='+u.searchParams.get('state')}});
    }
    if(u.pathname.endsWith('/token')){
     const data=new URLSearchParams(r.request().postData());assert.equal(data.get('grant_type'),'authorization_code');assert.ok(data.get('code_verifier'));
     return r.fulfill({headers:cors,json:{access_token:'synthetic-token',refresh_token:'synthetic-refresh',scope:'Calendars.ReadBasic',expires_in:3600}});
    }
   }
   if(u.hostname==='graph.microsoft.com'){
    read++;if(r.request().method()!=='GET'){mutations++;return r.fulfill({status:403})}
    assert.equal(r.request().headers().authorization,'Bearer synthetic-token');
    if(u.pathname.endsWith('/calendars'))return r.fulfill({headers:cors,json:{value:[{id:'cal1',name:'Synthetic Outlook',isDefaultCalendar:true}]}});
    return r.fulfill({headers:cors,json:{value:[{id:'evt1',subject:'Synthetic Outlook appointment',type:'singleInstance',start:{dateTime:today+'T10:00:00',timeZone:'UTC'},end:{dateTime:today+'T11:00:00',timeZone:'UTC'},iCalUId:'synthetic-1',location:{displayName:'Example place'},webLink:'https://outlook.office.com/calendar/'}]}});
   }
   if(u.hostname.includes('googleapis.com'))Google++;
   return r.abort();
  });
  await page.addInitScript(({today})=>{const k='unbound-days-v1';if(!localStorage.getItem(k)){localStorage.setItem(k+'-backup-onboarding','deferred');localStorage.setItem(k,JSON.stringify({version:1,events:[{id:'local-one',title:'Local appointment intact',date:today,time:'08:00',repeat:'none',category:'personal'}],tasks:[],notes:[],habits:[],entries:{sentinel:'intact'},settings:{cover:45,favorites:[],selectedCalendars:[]},ink:{},trash:[],bookmarks:[]}));}}, {today});
  await page.goto(origin);await page.locator('#app .cover-book').waitFor();await page.locator('[data-action=settings]').first().click();
  const ms=page.locator('#microsoft-calendar-settings');await ms.waitFor();
  await page.locator('#samsung-calendar-settings').waitFor();assert.equal(auth,0);assert.equal(read,0);
  await page.getByRole('button',{name:'Use Samsung Calendar',exact:true}).click();
  await page.getByText('One calendar, two apps').waitFor();assert.equal(read,0);
  await page.getByRole('button',{name:'Back to calendar connections'}).click();
  await ms.getByRole('button',{name:'Connect Microsoft Calendar',exact:true}).click();
  await page.getByLabel('Registered application (client) ID').fill(ID);
  await page.getByRole('button',{name:'Save application ID'}).click();assert.equal(auth,0,'configuring does not connect');
  if(width===390){await ms.scrollIntoViewIfNeeded();await page.screenshot({path:'/tmp/microsoft-calendar-settings.png'});}
  await ms.getByRole('button',{name:'Connect Microsoft Calendar',exact:true}).click();await page.waitForURL(u=>u.origin===ROOT&&!u.pathname.endsWith('microsoft-calendar-return.html'));
  await page.locator('#app .cover-book').waitFor();await page.getByRole('button',{name:'Open today',exact:true}).click();
  const event=page.getByRole('button',{name:/Synthetic Outlook appointment/}).first();await event.waitFor({timeout:30000});
  assert.ok(await page.getByText('Local appointment intact').first().isVisible());await event.click();
  await page.getByText(/View only. To change or delete/).waitFor();
  assert.equal(await page.locator('#event-form').count(),0);
  assert.equal(await page.locator('#modal [data-delete-event]').count(),0);
  await page.getByRole('button',{name:'Close',exact:true}).click();await page.locator('[data-action=settings]').first().click();
  await ms.getByRole('button',{name:'Disconnect',exact:true}).click();await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector('[data-open-microsoft-event]'));
  assert.equal(await page.getByRole('button',{name:/Synthetic Outlook appointment/}).count(),0);
  assert.equal(auth,1);assert.equal(mutations,0);assert.equal(Google,0);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(saved.entries.sentinel,'intact');assert.equal(saved.events.length,1);assert.equal(saved.events[0].id,'local-one');
  assert.ok(!JSON.stringify(saved).includes('synthetic-token'));assert.deepEqual(errors,[]);
  console.log(width+'px: no automatic authorisation, mocked PKCE/read-only calendar, disconnect and untouched notebook passed');await page.close();
 }
}finally{await browser.close()}
