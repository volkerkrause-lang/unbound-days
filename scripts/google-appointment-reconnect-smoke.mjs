// Synthetic local regression: never sends a real Google request or uses personal records.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const userId='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+userId;
const user={id:userId,email:'synthetic-account@example.test',app_metadata:{provider:'google',providers:['google']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const day='2026-12-20',id='google:primary:original-event';
const original={id:'original-event',summary:'Synthetic theatre',start:{date:day},end:{date:'2026-12-21'},etag:'original-etag'};
const cached={id,title:original.summary,date:day,lastDate:day,endDate:day,time:'',endTime:'',category:'personal',repeat:'none',google:{id:'original-event',calendar:'primary',etag:'original-etag'},location:'',notes:'',reminder:''};
const calendars=[{id:'primary',summary:'Synthetic Calendar',accessRole:'owner',primary:true}];
const seed={version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],cachedGoogle:[cached],googleCalendars:calendars,googleFetchedYear:2026,settings:{cover:0,favorites:[],selectedCalendars:['primary'],dayScheduleMode:'timeline',defaultCalendar:'primary'}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['mobile',390,844],['ipad-portrait',834,1194],['ipad-landscape',1194,834]]){
  if(process.env.UNBOUND_TEST_LAYOUT&&name!==process.env.UNBOUND_TEST_LAYOUT)continue;
  let connected=false,writes=[],cloud=null,errors=[],renewals=0,rejectNextPatch=false,remote={...original};
  const page=await browser.newPage({viewport:{width,height},timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  page.on('pageerror',error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date(day+'T16:00:00Z'));
  await page.addInitScript(({key,session,seed})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
   localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },{key,session,seed});
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url()),method=r.request().method();
   if(u.origin===new URL(url).origin)return r.continue();
   const reply=data=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(data)});
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
    if(u.pathname==='/auth/v1/user')return reply(user);
    if(u.pathname==='/rest/v1/profiles')return reply({role:'user'});
    if(u.pathname==='/functions/v1/google-connection')return reply(connected?{accessToken:'synthetic-token-'+(++renewals),account:'synthetic-google',expiresIn:3600,scopes:[]}:{status:'reconnect'});
    if(u.pathname==='/rest/v1/notebooks')return reply(cloud?[cloud]:[]);
    if(u.pathname==='/rest/v1/rpc/save_notebook'){cloud={data:r.request().postDataJSON().p_data,revision:1};return reply({revision:1});}
   }
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname.endsWith('/original-event')&&method==='PATCH'){
     if(rejectNextPatch){rejectNextPatch=false;return r.fulfill({status:401,contentType:'application/json',body:'{}'});}
     const data=r.request().postDataJSON();
     // Model Google's nested PATCH semantics instead of replacing the whole
     // start/end object; conflicting date + dateTime fields are rejected.
     const merge=(base,patch)=>Object.fromEntries(Object.entries({...base,...patch}).filter(([,v])=>v!==null));
     const start=merge(remote.start,data.start),end=merge(remote.end,data.end);
     if(Boolean(start.date)===Boolean(start.dateTime)||Boolean(end.date)===Boolean(end.dateTime))return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:{message:'Invalid start time.'}})});
     writes.push({path:u.pathname,data,headers:r.request().headers()});remote={...remote,...data,start,end,etag:'updated-etag'};return reply(remote);
    }
    if(u.pathname.includes('calendarList'))return reply({items:calendars});
    if(u.pathname.endsWith('/events'))return reply({items:[remote],nextSyncToken:'synthetic'});
   }
   return r.abort();
  });
  try{
   await page.goto(url);
   await page.locator('[data-action="open"]').click();
   await page.locator('.bookmark-today').click();
   await page.locator('.day-spread').waitFor();
   const edit=page.locator('[data-edit-event="'+id+'"]');
   await edit.waitFor();await edit.click();
   const form=page.locator('#event-form');
   await form.waitFor();
   await form.locator('[name=time]').fill('2015');
   assert.equal(await form.locator('[name=time]').inputValue(),'20:15');
   assert.equal(await form.locator('[name=time]').getAttribute('inputmode'),'numeric');
   await form.getByRole('button',{name:'1½ hr',exact:true}).click();
   assert.equal(await form.locator('[name=endTime]').inputValue(),'21:45');
   await form.getByRole('button',{name:'All day',exact:true}).click();
   assert.equal(await form.locator('[name=time]').inputValue(),'');
   assert.equal(await form.locator('[name=endTime]').inputValue(),'');
   await form.locator('[name=time]').fill('2015');await form.locator('[name=endTime]').fill('2230');
   assert.equal(await form.locator('[name=endTime]').inputValue(),'22:30');
   assert.ok(await form.locator('.event-quick-time').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await form.getByRole('button',{name:'Save appointment'}).click();
   await page.waitForFunction(()=>/disconnected/i.test(document.querySelector('#form-error')?.textContent||''));
   assert.equal(writes.length,0);
   assert.equal(await form.locator('[name=time]').inputValue(),'20:15');
   connected=true;
   await form.getByRole('button',{name:'Reconnect Google Calendar'}).click();
   await form.getByText(/Google Calendar is connected/).waitFor();
   assert.equal(await form.locator('[name=endTime]').inputValue(),'22:30');
   await form.getByRole('button',{name:'Save appointment'}).click();
   await form.waitFor({state:'hidden'});
   assert.equal(writes.length,1);
   assert.equal(writes[0].path,'/calendar/v3/calendars/primary/events/original-event');
   assert.equal(writes[0].headers['if-match'],'original-etag');
   assert.equal(writes[0].data.start.dateTime,day+'T20:15:00.000Z');assert.equal(writes[0].data.end.dateTime,day+'T22:30:00.000Z');
   assert.equal(Object.hasOwn(writes[0].data,'reminders'),false);
   assert.equal(writes[0].data.start.date,null);assert.equal(writes[0].data.end.date,null);
   // Model returning to the same signed-in tab after the consent redirect,
   // with the temporary account-scoped draft written before navigation.
   await page.evaluate(({key,userId,id})=>sessionStorage.setItem(key+'-event-reconnect-draft',JSON.stringify({account:userId,at:Date.now(),id,etag:'updated-etag',values:{time:'20:45',endTime:'23:00',date:'2026-12-20',endDate:'2026-12-20'}})),{key,userId,id});
   await page.reload();
   await form.waitFor();
   assert.equal(await form.locator('[name=time]').inputValue(),'20:45');
   assert.equal(await form.locator('[name=endTime]').inputValue(),'23:00');
   assert.equal(writes.length,1,'recovered draft is never submitted without Save');
   await page.waitForFunction(()=>document.querySelector('[data-event-connection]')?.hidden===true);
   const before=renewals;
   rejectNextPatch=true;
   await form.getByRole('button',{name:'Save appointment'}).click();
   await form.waitFor({state:'hidden'});
   assert.equal(writes.length,2,'expired access is renewed and the exact edit succeeds without reconnect');
   assert.ok(renewals>before);
   assert.equal(writes[1].data.start.dateTime,day+'T20:45:00.000Z');
   assert.deepEqual(errors,[]);
   console.log(name+': timeline, blocked edit retained, in-editor reconnect, exact times sent once to original event');
  }finally{await page.close();}
 }
}finally{await browser.close();}
