import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler as googleHandler} from '../supabase/functions/google-connection/handler.js';
import {createHandler as boxHandler} from '../supabase/functions/box-connection/handler.js';
const origin='https://dev.test';
const key=btoa(String.fromCharCode(...new Uint8Array(32).fill(7)));
const encoder=new TextEncoder();
for(const [name,create,limit] of [['Google',googleHandler,16384],['Box',boxHandler,12000]]){
 function fixture(){
  const calls={auth:0,db:0,fetch:0,deleted:[]};
  const make=create({
   env:{APP_ORIGINS:origin,GOOGLE_CLIENT_ID:'mock',GOOGLE_CLIENT_SECRET:'mock',GOOGLE_TOKEN_KEY:key,BOX_CLIENT_ID:'mock',BOX_CLIENT_SECRET:'mock',BOX_TOKEN_KEY:key},
   bodyTimeoutMs:20,
   authenticate:async token=>{calls.auth++;return token==='signed'?{id:'owner'}:null;},
   admin:{from:()=>{calls.db++;return {delete:()=>({eq:async(field,id)=>{calls.deleted.push([field,id]);return {};}})};}},
   fetch:async()=>{calls.fetch++;throw Error('unexpected provider request');}
  });
  const send=(body,headers={},pathOrigin=origin)=>make(new Request('https://function.test',{method:'POST',headers:{Origin:pathOrigin,Authorization:'Bearer signed','Content-Type':'application/json',...headers},body,duplex:'half'}));
  return {calls,send};
 }
 test(name+' credential endpoint rejects wrong origin and malformed authentication',async()=>{
  const f=fixture();
  assert.equal((await f.send('{}',{},'https://other.test')).status,403);
  for(const value of ['signed','Bearer signed extra','Basic signed','Bearer '+ 'x'.repeat(16385)])assert.equal((await f.send('{}',{Authorization:value})).status,401);
  assert.equal(f.calls.auth,0);assert.equal(f.calls.db,0);assert.equal(f.calls.fetch,0);
 });
 test(name+' credential endpoint rejects oversized, malformed or non-JSON request without mutation',async()=>{
  const f=fixture();
  for(const [body,headers,expected] of [
   ['{}',{'Content-Length':String(limit+1)},413],
   [JSON.stringify({action:'disconnect',data:'🐈'.repeat(limit/2)}),{},413],
   ['null',{},400],['[]',{},400],['{',{},400],
   [new Uint8Array([0xff]),{},400],
   ['{}',{'Content-Type':'text/plain'},415]
  ]){
   const r=await f.send(body,headers);
   assert.equal(r.status,expected);
   assert.equal(r.headers.get('Cache-Control'),'no-store');
  }
  assert.equal(f.calls.db,0);assert.equal(f.calls.fetch,0);
 });
 test(name+' caps streaming bytes and cancels slow input',async()=>{
  const f=fixture();let cancelled=false;
  const tooLarge=new ReadableStream({start(c){c.enqueue(encoder.encode('x'.repeat(limit)));c.enqueue(encoder.encode('x'));},cancel(){cancelled=true;}});
  assert.equal((await f.send(tooLarge)).status,413);assert.equal(cancelled,true);
  let slowCancelled=false;const slow=new ReadableStream({cancel(){slowCancelled=true;}});
  assert.equal((await f.send(slow)).status,408);assert.equal(slowCancelled,true);
  assert.equal(f.calls.db,0);assert.equal(f.calls.fetch,0);
 });
 test(name+' valid JSON disconnect still uses only verified owner, not supplied identity',async()=>{
  const f=fixture();const response=await f.send(JSON.stringify({action:'disconnect',user_id:'somebody-else'}));
  assert.equal(response.status,200);assert.deepEqual(await response.json(),{status:'disconnected'});
  assert.deepEqual(f.calls.deleted,[['user_id','owner']]);assert.equal(f.calls.fetch,0);
 });
}
test('Box valid synthetic exchange still stores encrypted refresh credential and returns no refresh token',async()=>{
 let stored;
 const handle=boxHandler({env:{APP_ORIGINS:origin,BOX_CLIENT_ID:'mock',BOX_CLIENT_SECRET:'mock',BOX_TOKEN_KEY:key},
  authenticate:async()=>({id:'owner'}),
  admin:{from:()=>({upsert:async value=>{stored=value;return {};}})},
  fetch:async(url,request)=>{assert.equal(url,'https://api.box.com/oauth2/token');assert.equal(request.body.get('grant_type'),'authorization_code');return Response.json({access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:300});}
 });
 const res=await handle(new Request('https://function.test',{method:'POST',headers:{Origin:origin,Authorization:'Bearer signed','Content-Type':'application/json'},body:JSON.stringify({action:'exchange',code:'synthetic-code',redirectUri:origin+'/box-return',user_id:'other'})}));
 assert.equal(res.status,200);
 assert.deepEqual(await res.json(),{status:'connected',accessToken:'synthetic-access',expiresIn:300});
 assert.equal(stored.user_id,'owner');assert.notEqual(stored.refresh_ciphertext,'synthetic-refresh');assert.ok(!stored.refresh_ciphertext.includes('synthetic-refresh'));
});
