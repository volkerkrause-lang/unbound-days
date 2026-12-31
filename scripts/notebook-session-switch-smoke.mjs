import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const a='00000000-0000-4000-8000-000000000042',b='00000000-0000-4000-8000-000000000043';
const key='unbound-days-v1-account-'+a,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
const user=id=>({id,email:'synthetic@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'});
const session=id=>({access_token:encode({alg:'HS256',typ:'JWT'})+'.'+encode({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated',aud:'authenticated'})+'.synthetic',refresh_token:'synthetic-refresh-'+id,token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:user(id)});
const prior={version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-note':'Only first owner may receive this writing'},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41'}};
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({serviceWorkers:'block'});
 const page=await context.newPage();let switched=false,wrongWrites=0,totalWrites=0,readCount=0;
 await page.addInitScript(({sessionKey,session,key,prior})=>{localStorage.setItem(sessionKey,JSON.stringify(session));localStorage.setItem(key,JSON.stringify(prior));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred')},{sessionKey,session:session(a),key,prior});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url());
  if(u.origin===new URL(origin).origin)return route.continue();
  if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  const json=(data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)});
  if(u.pathname==='/auth/v1/user')return json(user(a));
  if(u.pathname==='/rest/v1/profiles')return json({role:'user'});
  if(u.pathname==='/rest/v1/notebooks'){
   readCount++;
   if(!switched){
    switched=true;
    // Model the instant a newly persisted session is visible to the SDK,
    // before the old page receives its auth-state change notification.
    await page.evaluate(({sessionKey,next})=>localStorage.setItem(sessionKey,JSON.stringify(next)),{sessionKey,next:session(b)});
   }
   return json([]);
  }
  if(u.pathname==='/rest/v1/rpc/save_notebook'){
   totalWrites++;
   if(route.request().headers().authorization==='Bearer '+session(b).access_token)wrongWrites++;
   else {const auth=route.request().headers().authorization||'';try{if(JSON.parse(Buffer.from(auth.split('.')[1],'base64url')).sub===b)wrongWrites++;}catch{}}
   return json({message:'synthetic write stopped'},409);
  }
  return json({message:'synthetic unavailable'},404);
 });
 await page.goto(origin,{waitUntil:'commit'});await page.locator('#account-open').waitFor();
 for(let i=0;i<100&&(!switched||!totalWrites);i++)await new Promise(r=>setTimeout(r,50));
 assert.ok(readCount>=1&&switched,'Must simulate an actual SDK notebook read and session replacement');
 assert.equal(wrongWrites,0,'A previously opened notebook must never be uploaded with the replacement account’s bearer');
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).entries['synthetic-note'],key),prior.entries['synthetic-note']);
 console.log('Synthetic SDK session switch: no wrong-owner notebook writes');
}finally{await browser.close()}
