import test from 'node:test';
import assert from 'node:assert/strict';
import {googleLoginOptions,googleScopes,authStorage,createGoogleSession} from '../google-session.js';
import {createHandler,seal,unseal} from '../supabase/functions/google-connection/handler.js';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
test('one redirect login requests Calendar, Tasks, Drive and offline renewal',()=>{
 const r=googleLoginOptions('https://development.example/','owner@example.test');
 assert.equal(r.options.redirectTo,'https://development.example/');assert.equal(r.options.queryParams.access_type,'offline');assert.equal(r.options.queryParams.prompt,undefined);assert.equal(googleLoginOptions('https://development.example/',null,true).options.queryParams.prompt,'consent');for(const scope of googleScopes)assert.ok(r.options.scopes.includes(scope));
});
test('provider credentials are excluded from persistent auth session',()=>{
 const map=new Map(),s=authStorage({getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
 s.setItem('session',JSON.stringify({access_token:'supabase',provider_token:'google',provider_refresh_token:'secret',user:{id:'one'}}));
 assert.deepEqual(JSON.parse(s.getItem('session')),{access_token:'supabase',user:{id:'one'}});s.removeItem('session');assert.equal(s.getItem('session'),undefined);
});
test('restore uses server connection across devices and coalesces renewal',async()=>{
 let count=0,time=0;const response={data:{accessToken:'access',account:'google',expiresIn:3600,scopes:googleScopes}};
 const invoke=async()=>{count++;return response;};const first=createGoogleSession({invoke,now:()=>time});
 await Promise.all([first.restore(),first.restore()]);assert.equal(count,1);await first.restore();assert.equal(count,1);
 const otherDevice=createGoogleSession({invoke,now:()=>time});assert.equal((await otherDevice.restore()).account,'google');assert.equal(count,2);
 time=3550000;await first.restore();assert.equal(count,3);
});
test('in-flight renewal cannot reconnect after logout',async()=>{
 let resolve;const s=createGoogleSession({invoke:()=>new Promise(r=>resolve=r)});const p=s.restore();s.clear();resolve({data:{accessToken:'late',account:'a',expiresIn:3600}});assert.equal(await p,null);
});
test('renewal failure is visible and retryable',async()=>{
 let fail=true;const s=createGoogleSession({invoke:async()=>fail?{error:new Error('offline')}:{data:{status:'reconnect'}}});await assert.rejects(s.restore(),/could not be restored/);fail=false;assert.equal(await s.restore(),null);
});
const key=btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
test('refresh credentials use authenticated encryption and reject corruption',async()=>{
 const a=await seal('test-refresh',key),b=await seal('test-refresh',key);assert.notEqual(a,b);assert.equal(await unseal(a,key),'test-refresh');
 const damaged=Uint8Array.from(atob(a),c=>c.charCodeAt(0)),ciphertextByte=12+Math.floor((damaged.length-12)/2),original=damaged[ciphertextByte];damaged[ciphertextByte]^=1;assert.notEqual(damaged[ciphertextByte],original,'Test fixture must actually alter a ciphertext byte');
 const corrupted=btoa(String.fromCharCode(...damaged));assert.notEqual(corrupted,a,'Corrupted payload must differ from the valid payload');await assert.rejects(unseal(corrupted,key));
});
function fixture({sub='google-one',aud='client',scopes=googleScopes,googleError='',existing=null,authenticated=true}={}){
 const calls=[],writes=[];const env={APP_ORIGINS:'https://dev.test',GOOGLE_CLIENT_ID:'client',GOOGLE_CLIENT_SECRET:'secret',GOOGLE_TOKEN_KEY:key};
 const q={select(){return this;},eq(){return this;},maybeSingle:async()=>({data:existing}),upsert:async row=>{writes.push(row);return {};},delete(){return {eq:async()=>({})};}};
 const handler=createHandler({env,admin:{from:()=>q},authenticate:async()=>authenticated?{id:'user-one',identities:[{provider:'google',identity_data:{sub:'google-one'}}]}:null,
 fetch:async(url,options)=>{calls.push({url,options});return new Response(JSON.stringify(url.includes('tokeninfo')?{aud,sub,scope:scopes.join(' '),expires_in:3600}:googleError?{error:googleError}:{access_token:'test-access',expires_in:3600}),{status:googleError?400:200});}});
 return {calls,writes,send:(body,origin='https://dev.test')=>handler(new Request('https://function.test',{method:'POST',headers:{Origin:origin,Authorization:'Bearer signed-in','Content-Type':'application/json'},body:JSON.stringify(body)}))};
}
test('server rejects untrusted origins, unauthenticated users and mismatched Google identity/client',async()=>{
 const f=fixture();assert.equal((await f.send({action:'refresh'},'https://attacker.test')).status,403);assert.equal(f.calls.length,0);
 assert.equal((await fixture({authenticated:false}).send({action:'refresh'})).status,401);
 for(const args of [{sub:'different'},{aud:'different'}]){const f=fixture(args);assert.equal((await f.send({action:'store',accessToken:'a',refreshToken:'refresh'})).status,403);assert.equal(f.writes.length,0);}
});
test('server stores only encrypted account-bound refresh token and returns short-lived access',async()=>{
 const f=fixture();const response=await f.send({action:'store',accessToken:'a',refreshToken:'refresh',user_id:'attacker'});const body=await response.json();assert.equal(response.status,200);assert.equal(body.account,'google-one');assert.equal(body.accessToken,'test-access');assert.equal(body.refreshToken,undefined);assert.equal(response.headers.get('Cache-Control'),'no-store');
 assert.equal(f.writes[0].user_id,'user-one');assert.equal(await unseal(f.writes[0].refresh_ciphertext,key),'refresh');
 const g=fixture({existing:f.writes[0]});assert.equal((await (await g.send({action:'refresh'})).json()).status,'connected');
});
test('partial consent and revoked grants require consent without overwriting stored grant',async()=>{
 for(const args of [{scopes:googleScopes.slice(0,2)},{googleError:'invalid_grant'}]){const f=fixture(args);assert.equal((await (await f.send({action:'store',accessToken:'a',refreshToken:'r'})).json()).status,'reconnect');assert.equal(f.writes.length,0);}
});
test('Google grants are inaccessible to browser roles and cascade on account deletion',async()=>{
 const db=new PGlite();try{
 await db.exec('create role anon;create role authenticated;create role service_role bypassrls;create schema auth;create table auth.users(id uuid primary key);');
 await db.exec(await readFile(new URL('../supabase/migrations/202610160001_google_connections.sql',import.meta.url),'utf8'));
 await db.exec("insert into auth.users values('00000000-0000-4000-8000-000000000001');insert into google_connections(user_id,google_sub,refresh_ciphertext) values('00000000-0000-4000-8000-000000000001','g','encrypted');");
 for(const role of ['anon','authenticated']){await db.exec('set role '+role);await assert.rejects(db.query('select * from google_connections'),/permission denied/);await db.exec('reset role');}
 await db.exec('set role service_role');assert.equal((await db.query('select * from google_connections')).rows.length,1);await db.exec("reset role;delete from auth.users;");assert.equal((await db.query('select * from google_connections')).rows.length,0);
 }finally{await db.close();}
});

test('PKCE callback captures provider grant before persisted session loses it, then stores it once',async()=>{
 const persisted=new Map();let credentials=null,owner='',requests=[];
 const adapter=authStorage({getItem:k=>persisted.get(k),setItem:(k,v)=>persisted.set(k,v),removeItem:k=>persisted.delete(k)},(account,tokens)=>{owner=account;credentials=tokens;});
 adapter.setItem('auth',JSON.stringify({access_token:'signed-in',user:{id:'correct-user'},provider_token:'google-access',provider_refresh_token:'google-refresh'}));
 assert.equal(owner,'correct-user');
 assert.equal(JSON.parse(adapter.getItem('auth')).provider_refresh_token,undefined);
 const session=createGoogleSession({credentials:()=>credentials,invoke:async body=>{requests.push(body);credentials=null;return {data:{accessToken:'fresh-access',account:'google-user',expiresIn:3600,scopes:googleScopes}};}});
 await session.restore();await session.restore(true);
 assert.deepEqual(requests,[{action:'store',accessToken:'google-access',refreshToken:'google-refresh'},{action:'refresh'}]);
});

test('Calendar renews automatically after a rejected access token but never replays uncertain writes',async()=>{
 const Google=await import('../google.js');
 const previous=globalThis.fetch;
 let renewals=0,requests=[],failure=401,account='same-account';
 Google.configureAccountConnection({invoke:async()=>({data:{accessToken:'token-'+(++renewals),account,expiresIn:3600,scopes:googleScopes}})});
 globalThis.fetch=async(url,options)=>{
  requests.push(options);
  if(failure===0)throw Error('network interrupted');
  if(requests.length===1)return new Response('{}',{status:failure});
  return new Response('{"id":"event"}',{status:200});
 };
 try{
  const body={method:'PATCH',headers:{'If-Match':'etag'},body:'{"summary":"New time"}'};
  await Google.api('calendars/primary/events/event',body);
  assert.equal(renewals,2);
  assert.equal(requests.length,2);
  assert.deepEqual(requests.map(r=>r.headers.Authorization),['Bearer token-1','Bearer token-2']);
  assert.ok(requests.every(r=>r.headers['If-Match']==='etag'&&r.body===body.body));
  requests=[];failure=412;await assert.rejects(Google.api('calendars/primary/events/event',body),e=>e.status===412);
  assert.equal(requests.length,1);
  requests=[];failure=0;await assert.rejects(Google.api('calendars/primary/events/event',body),/network interrupted/);
  assert.equal(requests.length,1);
  requests=[];failure=401;account='different-account';
  await assert.rejects(Google.api('calendars/primary/events/event',body),e=>e.code==='GOOGLE_RECONNECT');
  assert.equal(requests.length,1,'never repeat a write into another Google identity');
 }finally{Google.disconnect();globalThis.fetch=previous;}
});

test('a rejected old token cannot cancel a renewal already in progress',async()=>{
 let calls=0,complete;
 const session=createGoogleSession({invoke:async()=>++calls===1?{data:{accessToken:'old',account:'a',expiresIn:3600}}:new Promise(resolve=>{complete=resolve;})});
 await session.restore();
 const renewal=session.restore(true);
 session.invalidate('old');
 const concurrent=session.restore(true);
 complete({data:{accessToken:'new',account:'a',expiresIn:3600}});
 assert.equal((await renewal).accessToken,'new');
 assert.equal((await concurrent).accessToken,'new');
 assert.equal(calls,2);
 session.invalidate('old');
 assert.equal((await session.restore()).accessToken,'new');
});
