// Synthetic account only: no live contacts, appointments or notebook data.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4218/';
const id='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+id;
const user={id,email:'synthetic@example.test',app_metadata:{provider:'google',providers:['google']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const seed={version:1,events:[{id:'local-birthday',title:"Avery's birthday",date:'2026-01-15',repeat:'yearly',time:'',endTime:'',category:'personal'}],tasks:[],notes:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],cachedGoogle:[],googleCalendars:[],settings:{cover:0,favorites:[],selectedCalendars:['primary'],defaultCalendar:'primary'}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 let cloud=null,revision=0,failContacts=false,reads=0,googleWrites=0,errors=[];
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
 await page.clock.setFixedTime(new Date('2026-01-15T12:00:00Z'));
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({key,seed,session})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
 },{key,seed,session});
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url()),method=r.request().method();
  if(u.origin===new URL(url).origin)return r.continue();
  const reply=(data,status=200)=>r.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){
   if(u.pathname==='/auth/v1/user')return reply(user);
   if(u.pathname==='/rest/v1/profiles')return reply({role:'user'});
   if(u.pathname==='/functions/v1/google-connection')return reply({accessToken:'synthetic-token',account:'synthetic-google',expiresIn:3600,scopes:['https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly','https://www.googleapis.com/auth/contacts.readonly']});
   if(u.pathname==='/rest/v1/notebooks')return reply(cloud?[cloud]:[]);
   if(u.pathname==='/rest/v1/rpc/save_notebook'){const q=r.request().postDataJSON();cloud={data:q.p_data,revision:++revision,last_request:q.p_request_id};return reply({revision,last_request:q.p_request_id});}
   if(u.pathname.includes('/rpc/'))return reply([]);
  }
  if(u.hostname==='www.googleapis.com'){
   if(method!=='GET')googleWrites++;
   if(u.pathname.includes('calendarList'))return reply({items:[{id:'primary',summary:'Synthetic Calendar',accessRole:'owner',primary:true}]});
   if(u.pathname.endsWith('/events'))return reply({items:[],nextSyncToken:'synthetic'});
  }
  if(u.hostname==='people.googleapis.com'){
   reads++;assert.equal(u.searchParams.get('personFields'),'names,birthdays');
   if(failContacts)return reply({error:{message:'People API has not been used in the project or it is disabled.',status:'PERMISSION_DENIED'}},403);
   return reply({connections:[{resourceName:'people/c1',names:[{displayName:'Avery'}],birthdays:[{date:{year:1940,month:1,day:15}}]}]});
  }
  return r.abort();
 });
 await page.goto(url);await page.locator('#account-open').waitFor();await page.waitForFunction(()=>!document.querySelector('.app-bar')?.inert);
 await page.locator('[data-action=open]').click();await page.locator('[data-mobile-view=day]').click();
 await page.locator('[data-edit-event=local-birthday]').waitFor();
 assert.equal(await page.locator('[data-edit-event=local-birthday] .birthday-age').count(),0);
 await page.getByRole('button',{name:'Settings',exact:true}).click();
 const importButton=page.locator('[data-action=birthday-connect]');await page.waitForFunction(()=>document.querySelector('[data-action=birthday-connect]')?.textContent.includes('Refresh contact'));
 await importButton.click();await page.waitForFunction(()=>document.querySelector('[data-birthday-import-status]')?.textContent.includes('1 new birth years'));
 await page.locator('#modal .modal-head [data-action=close-modal]').click();
 assert.equal(await page.locator('[data-edit-event=local-birthday] .birthday-age').textContent(),'86');
 await page.reload({waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').click();await page.locator('[data-mobile-view=day]').click();
 assert.equal(await page.locator('[data-edit-event=local-birthday] .birthday-age').textContent(),'86');
 failContacts=true;await page.getByRole('button',{name:'Settings',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[data-action=birthday-connect]')?.textContent.includes('Refresh contact'));await page.locator('[data-action=birthday-connect]').click();
 await page.waitForFunction(()=>document.querySelector('[data-birthday-import-status]')?.textContent.includes('People API is not enabled'));
 await page.locator('#modal .modal-head [data-action=close-modal]').click();
 assert.equal(await page.locator('[data-edit-event=local-birthday] .birthday-age').textContent(),'86');
 assert.ok(reads>=2);assert.equal(googleWrites,0);
 for(const tab of ['tasks','goals','launchpad']){
  const control=page.locator('.section-tabs [data-section='+tab+']');if(await control.count())await control.click();
  const rect=await page.locator('#app>.book-shell>.book').evaluate(el=>({left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right,width:innerWidth,bg:getComputedStyle(document.body).backgroundImage}));
  assert.ok(rect.left<=1&&rect.width-rect.right<=1,JSON.stringify(rect));assert.equal(rect.bg,'none');
 }
 await page.getByRole('button',{name:'Close notebook and show cover',exact:true}).click();
 await page.locator('.cover-book').waitFor();
 assert.notEqual(await page.evaluate(()=>getComputedStyle(document.body).backgroundImage),'none');
 assert.deepEqual(errors,[]);console.log('Contact birthday import, age persistence, failed Google permission recovery, no writes to Google, phone notebook pages and cover passed.');
}finally{await browser.close();}
