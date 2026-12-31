// First-use synthetic customer journey. No requests to real providers or real accounts.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['phone',390,844],['phone-landscape',844,390],['ipad',834,1194],['ipad-landscape',1194,834],['desktop',1440,1000]]){
  const user={id:'00000000-0000-4000-8000-000000000071',email:'beta-fixture@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:new Date().toISOString(),email_confirmed_at:new Date().toISOString()};
  const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-beta-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
  const key='unbound-days-v1-account-'+user.id, taskTitle='Synthetic first-day task';
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',timezoneId:'Europe/London',serviceWorkers:'block',acceptDownloads:true});
  const page=await context.newPage(),errors=[],external=new Set();page.on('pageerror',e=>errors.push(e.message));
  let signupCalls=0,loginCalls=0,resendCalls=0,offline=false,cloudCalls=0;
  await context.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin===origin.origin)return route.continue();
   if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co'){external.add(u.hostname);return route.abort();}
   if(u.pathname==='/auth/v1/signup'){
    signupCalls++;assert.equal(req.postDataJSON().email,user.email);
    return route.fulfill({json:{...user,email_confirmed_at:null,confirmed_at:null}});
   }
   if(u.pathname==='/auth/v1/token'&&u.searchParams.get('grant_type')==='password'){
    loginCalls++;return route.fulfill(loginCalls===1?{status:400,headers:{'x-supabase-api-version':'2024-01-01'},json:{code:'email_not_confirmed',msg:'Email not confirmed'}}:{json:session});
   }
   if(u.pathname==='/auth/v1/resend'){resendCalls++;assert.equal(req.postDataJSON().email,user.email);assert.equal(req.postDataJSON().type,'signup');return route.fulfill(resendCalls===1?{status:429,json:{code:'over_email_send_rate_limit',msg:'email rate limit exceeded'}}:{json:{}});}
   if(u.pathname==='/auth/v1/user')return route.fulfill(offline?{status:402,json:{message:'Synthetic quota reached'}}:{json:user});
   if(u.pathname==='/rest/v1/profiles')return route.fulfill({json:{role:'user'}});
   if(u.pathname==='/functions/v1/google-connection')return route.fulfill({json:{status:'disconnected'}});
   if(u.pathname==='/rest/v1/notebooks'||u.pathname.startsWith('/rest/v1/rpc/'))cloudCalls++;
   return route.fulfill({status:402,json:{message:'Synthetic quota reached'}});
  });
  const ready=()=>page.locator('header.app-bar:not([inert])').waitFor({timeout:25000});
  const noOverflow=async selector=>assert.ok(await page.locator(selector).evaluate(e=>e.scrollWidth<=e.clientWidth+2),name+' '+selector+' must fit');
  const start=new Date();await page.clock.setFixedTime(start);
  const coldStart=Date.now();await page.goto(origin.href);await ready();
  const coldMs=Date.now()-coldStart;
  if(await page.locator('#modal[open]').count())await page.locator('#modal').evaluate(d=>d.close());
  await page.locator('#account-open').click();await page.locator('#account-signup').click();
  await noOverflow('#modal');
  const form=page.locator('#account-form');
  await form.locator('[name=email]').fill(user.email);await form.locator('[name=password]').fill('synthetic-password-123');
  await form.getByRole('button',{name:'Create account',exact:true}).click();
  await page.getByText('Check your email to verify your account.',{exact:true}).waitFor();
  assert.equal(signupCalls,1);
  const resend=page.locator('#account-resend-confirmation');await resend.click();
  await page.getByText('Please wait a minute',{exact:false}).waitFor();assert.equal(resendCalls,0);
  await page.locator('#account-signup').click();
  const login=async()=>{await form.locator('[name=email]').fill(user.email);await form.locator('[name=password]').fill('synthetic-password-123');await form.getByRole('button',{name:'Log in',exact:true}).click();};
  await login();await page.getByText('Email not confirmed',{exact:false}).waitFor();
  assert.equal(await page.locator('#account-open').textContent(),'Log In');
  await page.clock.setFixedTime(new Date(start.getTime()+61000));await resend.click();
  await page.getByText('Too many email requests.',{exact:false}).waitFor();assert.equal(resendCalls,1);
  await resend.click();await page.getByText('Please wait a minute',{exact:false}).waitFor();assert.equal(resendCalls,1);
  await page.clock.setFixedTime(new Date(start.getTime()+122000));await resend.click();
  await page.getByText('If confirmation is needed, an email has been requested.',{exact:false}).waitFor();assert.equal(resendCalls,2);
  await login();
  await page.getByRole('heading',{name:'Make Ringbound yours'}).waitFor({timeout:25000});
  await noOverflow('#modal');await page.getByRole('button',{name:'Done / set up later'}).click();
  assert.equal(loginCalls,2);
  await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();
  await page.locator('.day-spread [data-action="add-task"]').click();
  await page.locator('#task-form [name=title]').fill(taskTitle);await page.locator('#task-form').getByRole('button',{name:'Save task'}).click();
  const row=page.locator('.day-spread .task-row').filter({hasText:taskTitle});await row.waitFor();
  const tasks=()=>page.evaluate(({key,taskTitle})=>JSON.parse(localStorage.getItem(key)||'{}').tasks?.filter(t=>t.title===taskTitle)||[],{key,taskTitle});
  assert.equal((await tasks()).length,1);
  offline=true;
  const warmStart=Date.now();await page.reload();await ready();
  const warmMs=Date.now()-warmStart;
  assert.equal(await page.getByRole('heading',{name:'Make Ringbound yours'}).count(),0);
  await page.locator('[data-action="open"]').click();await page.locator('.bookmark-today').click();await row.waitFor();
  assert.equal((await tasks()).length,1);
  await row.getByRole('checkbox').check();assert.equal((await tasks())[0].done,true);
  await page.locator('#account-open').click();await page.locator('#account-export').waitFor();
  const download=page.waitForEvent('download');await page.locator('#account-export').click();const exported=await download;assert.ok(exported.suggestedFilename().endsWith('.json'));const copy=JSON.parse(await readFile(await exported.path(),'utf8'));assert.equal(copy.tasks.filter(t=>t.title===taskTitle&&t.done).length,1);assert.ok(!copy._cloud,'sync metadata excluded from export');
  assert.deepEqual(errors,[]);assert.deepEqual([...external],[],'no optional service contacted before consent');
  console.log(JSON.stringify({name,coldMs,warmMs,signupCalls,loginCalls,resendCalls,cloudCalls,result:'signup, verification refusal, explicit resend and cooldown, sign-in, optional connections, task/reload/completion and export passed'}));
  await context.close();
 }
}finally{await browser.close();}
