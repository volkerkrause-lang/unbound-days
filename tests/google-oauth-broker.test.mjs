import test from 'node:test';
import assert from 'node:assert/strict';
import {createGoogleOAuthBroker} from '../functions/api/google-oauth/[[action]].js';
const origin='https://unbound-development.pages.dev';
const env={RINGBOUND_GOOGLE_BROKER_ENABLED:'true',RINGBOUND_GOOGLE_BROKER_ORIGIN:origin,RINGBOUND_GOOGLE_CLIENT_ID:'mock-client',RINGBOUND_GOOGLE_CLIENT_SECRET:'mock-secret',RINGBOUND_GOOGLE_COOKIE_KEY:Buffer.alloc(32,7).toString('base64url')};
const scopes='openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly https://www.googleapis.com/auth/tasks';
function setup(){
 let ms=1700000000000,sub='111',invalid=false,backendFail=false,rotated=false,scopeOverride,tokenError,omitRefresh=false;
 const calls=[];
 const broker=createGoogleOAuthBroker({now:()=>ms,fetcher:async (url,opt)=>{
  calls.push({url,opt});
  if(url.endsWith('/token')){
   if(tokenError)return Response.json({error:tokenError,error_description:'PRIVATE_DIAGNOSTIC_DO_NOT_EXPOSE'},{status:401});
   if(backendFail)return Response.json({error:'unavailable'},{status:503});
   if(invalid)return Response.json({error:'invalid_grant'},{status:400});
   return Response.json({access_token:'access-xyz',expires_in:3599,scope:scopeOverride??scopes,...(opt.body.get('grant_type')==='authorization_code'&&!omitRefresh?{refresh_token:'SECRET_REFRESH'}:rotated?{refresh_token:'ROTATED_REFRESH'}:{})});
  }
  return Response.json({sub});
 }});
 const post=(path,data={},cookie='',changes={})=>broker(new Request(origin+'/api/google-oauth/'+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie,...changes.headers},body:JSON.stringify(data),...Object.fromEntries(Object.entries(changes).filter(([k])=>k!=='headers'))}),env);
 const getCookie=(r,name)=>r.headers.getSetCookie().find(s=>s.startsWith(name+'='))?.split(';')[0]||'';
 async function authorize(expectedSub='111'){
  const start=await post('start',{expectedSub});
  assert.equal(start.status,200);
  const stateCookie=getCookie(start,'__Host-ringbound-google-state');
  assert.match(start.headers.get('Set-Cookie'),/HttpOnly; SameSite=Lax/);
  const auth=new URL((await start.json()).url);
  assert.equal(auth.origin,'https://accounts.google.com');
  assert.equal(auth.searchParams.get('code_challenge_method'),'S256');
  assert.equal(auth.searchParams.get('access_type'),'offline');
  assert.equal(auth.searchParams.get('redirect_uri'),origin+'/api/google-oauth/callback');
  return {start,auth,stateCookie,callback:(state=auth.searchParams.get('state'),cookie=stateCookie)=>broker(new Request(origin+'/api/google-oauth/callback?'+new URLSearchParams({code:'one-time-code',state}),{headers:{Cookie:cookie}}),env)};
 }
 return {broker,post,getCookie,authorize,calls,setSub:v=>sub=v,advance:v=>ms+=v,invalid:()=>invalid=true,backendFail:()=>backendFail=true,rotate:()=>rotated=true,overrideScope:v=>scopeOverride=v,error:v=>tokenError=v,omitRefresh:()=>omitRefresh=true};
}
test('disabled or wrong origin/config never invokes Google',async()=>{
 const x=setup();
 const req=new Request(origin+'/api/google-oauth/start',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:'{}'});
 assert.equal((await x.broker(req,{})).status,503);
 assert.equal((await x.broker(req,{...env,RINGBOUND_GOOGLE_BROKER_ORIGIN:'https://other.example'})).status,503);
 assert.equal((await x.broker(req,{...env,RINGBOUND_GOOGLE_COOKIE_KEY:'bad'})).status,503);
 assert.equal(x.calls.length,0);
});
test('cross-origin, GET refresh and invalid requests fail closed',async()=>{
 const x=setup();
 assert.equal((await x.post('start',{},'',{headers:{Origin:'https://evil.example'}})).status,403);
 assert.equal((await x.post('disconnect',{},'',{headers:{'Sec-Fetch-Site':'cross-site'}})).status,403);
 assert.equal((await x.post('refresh',{expectedSub:'invalid subject'})).status,400);
 assert.equal((await x.broker(new Request(origin+'/api/google-oauth/refresh'),env)).status,405);
 assert.equal((await x.post('start',{raw:'x'.repeat(3000)})).status,400);
 assert.equal(x.calls.length,0);
});
test('state, expiry, PKCE verifier and exact account protect authorization',async()=>{
 const x=setup(),a=await x.authorize();
 assert.match((await a.callback('wrong')).headers.get('Location'),/state-expired$/);
 assert.match((await a.callback(undefined,a.stateCookie.slice(0,-3)+'ZZZ')).headers.get('Location'),/state-expired$/);
 assert.equal(x.calls.length,0);
 x.setSub('222');assert.match((await a.callback()).headers.get('Location'),/account-mismatch$/);
 assert.equal(x.calls[0].opt.body.get('grant_type'),'authorization_code');
 const verifier=x.calls[0].opt.body.get('code_verifier');
 const challenge=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))).toString('base64url');
 assert.equal(challenge,a.auth.searchParams.get('code_challenge'));
 x.advance(601000);const count=x.calls.length;
 assert.match((await a.callback()).headers.get('Location'),/state-expired$/);assert.equal(x.calls.length,count);
});
test('session is authenticated cookie, refresh credentials stay sealed and Google outage does not delete grant',async()=>{
 const x=setup(),a=await x.authorize(),cb=await a.callback();
 assert.match(cb.headers.get('Location'),/connected$/);
 assert.equal(await cb.text(),'');
 const session=x.getCookie(cb,'__Host-ringbound-google-session');
 assert.ok(session&&!session.includes('SECRET_REFRESH'));
 assert.match(cb.headers.get('Set-Cookie'),/Secure; HttpOnly; SameSite=Lax/);
 assert.match(cb.headers.get('Cache-Control'),/no-store/);
 assert.equal((await x.post('refresh',{expectedSub:'222'},session)).status,403);
 const good=await x.post('refresh',{expectedSub:'111'},session),v=await good.json();
 assert.deepEqual(v,{status:'connected',accessToken:'access-xyz',expiresIn:3599,account:'111',scopes:scopes.split(' ')});
 assert.equal(good.headers.get('Set-Cookie'),null);
 const tampered=session.slice(0,-5)+'ZZZZZ';
 assert.equal((await (await x.post('refresh',{expectedSub:'111'},tampered)).json()).status,'disconnected');
 x.rotate();const rotation=await x.post('refresh',{expectedSub:'111'},session);
 const replaced=x.getCookie(rotation,'__Host-ringbound-google-session');
 assert.ok(replaced&&!replaced.includes('ROTATED_REFRESH'));
 x.backendFail();const failed=await x.post('refresh',{expectedSub:'111'},replaced);
 assert.equal(failed.status,503);assert.equal(failed.headers.get('Set-Cookie'),null);
});
test('invalid grant prompts reconnect; disconnect clears only local broker cookie',async()=>{
 const x=setup(),a=await x.authorize(),cb=await a.callback();
 const session=x.getCookie(cb,'__Host-ringbound-google-session');
 const before=x.calls.length,disconnect=await x.post('disconnect',{},session);
 assert.match(disconnect.headers.get('Set-Cookie'),/Max-Age=0/);assert.equal(x.calls.length,before);
 x.invalid();const r=await x.post('refresh',{expectedSub:'111'},session);
 assert.equal((await r.json()).status,'reconnect');assert.match(r.headers.get('Set-Cookie'),/Max-Age=0/);
});
test('partial required scopes do not create a connected session',async()=>{
 const x=setup();x.overrideScope('openid email');
 const cb=await (await x.authorize()).callback();
 assert.match(cb.headers.get('Location'),/permissions-missing$/);assert.equal(x.getCookie(cb,'__Host-ringbound-google-session'),'');
});

test('callback reports only fixed safe reasons for credential rejection or missing renewal access',async()=>{
 const x=setup(),a=await x.authorize();
 x.error('invalid_client');
 const bad=await a.callback();
 assert.equal(bad.headers.get('Location'),origin+'/?google-broker=client-rejected');
 assert.equal(x.getCookie(bad,'__Host-ringbound-google-session'),'');
 assert.equal(await bad.text(),'');
 const y=setup();y.omitRefresh();
 const cb=await (await y.authorize()).callback();
 assert.equal(cb.headers.get('Location'),origin+'/?google-broker=renewal-not-issued');
 assert.equal(y.getCookie(cb,'__Host-ringbound-google-session'),'');
});


test('invalid input counts against start rate limit before reading further payloads, disconnect remains available',async()=>{
 const x=setup();
 for(let n=0;n<6;n++){
  const request=new Request(origin+'/api/google-oauth/start',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'synthetic-abuse'},body:'{invalid'});
  assert.equal((await x.broker(request,env)).status,400);
 }
 let pulled=false;const stream=new ReadableStream({pull(){pulled=true;}},{highWaterMark:0});
 const limited=new Request(origin+'/api/google-oauth/start',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':'synthetic-abuse'},body:stream,duplex:'half'});
 assert.equal((await x.broker(limited,env)).status,429);assert.equal(pulled,false);
 assert.equal((await x.post('start',{},'',{headers:{'CF-Connecting-IP':'other-synthetic'}})).status,200);
 assert.equal((await x.post('disconnect',{},'',{headers:{'CF-Connecting-IP':'synthetic-abuse'}})).status,200);assert.equal(x.calls.length,0);
});

test('stalled or oversized OAuth input is rejected without provider traffic or cookies',async()=>{
 let calls=0,cancelled=false;
 const broker=createGoogleOAuthBroker({bodyTimeoutMs:20,fetcher:async()=>{calls++;throw Error('unexpected fetch');}});
 const stalled=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{"expectedSub":'));},cancel(){cancelled=true;}});
 const make=body=>new Request(origin+'/api/google-oauth/refresh',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':'5'},body,duplex:'half'});
 const result=await broker(make(stalled),env);assert.equal(result.status,400);assert.equal(cancelled,true);assert.equal(result.headers.get('Set-Cookie'),null);
 const large=new ReadableStream({start(c){c.enqueue(new Uint8Array(2049));c.close();}});
 assert.equal((await broker(make(large),env)).status,400);assert.equal(calls,0);
});
