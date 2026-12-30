import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDeleteAccountHandler} from '../supabase/functions/delete-account/handler.js';
const ORIGIN='https://development.example.invalid',URL='https://project.example.invalid/functions/v1/delete-account';
function request(value,{origin=ORIGIN,method='POST',auth='Bearer synthetic-session',type='application/json',headers={},raw=false}={}){
 return new Request(URL,{method,headers:{Origin:origin,Authorization:auth,'Content-Type':type,...headers},...(['GET','OPTIONS'].includes(method)?{}:{body:raw?value:JSON.stringify(value),...(value instanceof ReadableStream?{duplex:'half'}:{})})});
}
function setup(overrides={}){
 const calls=[];const user={id:'account-a',email:'synthetic@example.invalid'};
 const handle=createDeleteAccountHandler({env:{APP_ORIGINS:' '+ORIGIN+' '},authenticate:async token=>{calls.push(['auth',token]);return token==='synthetic-session'?user:null;},verifyPassword:async(email,password,captcha)=>{calls.push(['verify',email,password,captcha]);return password==='synthetic-password'?{id:user.id,accessToken:'synthetic-fresh-session'}:null;},revokeSessions:async token=>{calls.push(['revoke',token]);return true;},deleteUser:async id=>{calls.push(['delete',id]);return true;},...overrides});
 return {handle,calls};
}
const body={password:'synthetic-password',captchaToken:'synthetic-captcha'};
test('exact allowed origin and preflight; responses never cache account requests',async()=>{const {handle,calls}=setup();const pre=await handle(request(null,{method:'OPTIONS'}));assert.equal(pre.status,204);assert.equal(pre.headers.get('Access-Control-Allow-Origin'),ORIGIN);assert.match(pre.headers.get('Cache-Control'),/no-store/);for(const origin of ['',ORIGIN+'.other.invalid','https://other.invalid']){const r=await handle(request(body,{origin}));assert.equal(r.status,403);assert.match(r.headers.get('Cache-Control'),/no-store/);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'');}assert.deepEqual(calls,[]);});
test('wrong method and absent or malformed credentials do not reach deletion',async()=>{const {handle,calls}=setup();assert.equal((await handle(request(null,{method:'GET'}))).status,405);for(const auth of ['', 'Basic synthetic', 'Bearer two words'])assert.equal((await handle(request(body,{auth}))).status,401);assert.deepEqual(calls,[]);});
test('invalid session cannot read or delete an account',async()=>{const {handle,calls}=setup();assert.equal((await handle(request(body,{auth:'Bearer unknown'}))).status,401);assert.deepEqual(calls,[['auth','unknown']]);});
test('bad inputs and content types are rejected before fresh password verification',async()=>{const {handle,calls}=setup();for(const value of [null,[],{}, {password:''},{password:123},{password:'x'.repeat(1025)},{password:'synthetic-password',captchaToken:'x'.repeat(4097)}])assert.equal((await handle(request(value))).status,400);assert.equal((await handle(request('not-json',{raw:true}))).status,400);assert.equal((await handle(request(body,{type:'text/plain'}))).status,415);assert.ok(calls.every(c=>c[0]==='auth'));});
test('rejects oversized declared or streamed bodies without verification or delete',async()=>{const {handle,calls}=setup();assert.equal((await handle(request(body,{headers:{'Content-Length':'8193'}}))).status,413);assert.equal((await handle(request('x'.repeat(8193),{raw:true}))).status,413);assert.ok(calls.every(c=>c[0]==='auth'));});
test('a stalled streaming body times out without processing partial input',async()=>{const {handle,calls}=setup({bodyTimeoutMs:15});let cancelled=false;const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));},cancel(){cancelled=true;}});assert.equal((await handle(request(stream,{raw:true}))).status,408);assert.equal(cancelled,true);assert.ok(calls.every(c=>c[0]==='auth'));});
test('wrong password or mismatched reauthentication cannot delete an account',async()=>{const a=setup();assert.equal((await a.handle(request({password:'wrong'}))).status,403);assert.equal(a.calls.some(c=>c[0]==='delete'),false);const b=setup({verifyPassword:async()=>({id:'account-b'})});assert.equal((await b.handle(request(body))).status,403);assert.equal(b.calls.some(c=>c[0]==='delete'),false);});
test('successful deletion uses authenticated identity, not a forged body account',async()=>{const {handle,calls}=setup();const r=await handle(request({...body,user_id:'account-b',email:'other@example.invalid'}));assert.equal(r.status,200);assert.deepEqual(calls,[['auth','synthetic-session'],['verify','synthetic@example.invalid','synthetic-password','synthetic-captcha'],['revoke','synthetic-fresh-session'],['delete','account-a']]);assert.match(r.headers.get('Cache-Control'),/no-store/);});
test('provider error returns fixed response without credentials',async()=>{const {handle}=setup({deleteUser:async()=>{throw Error('sensitive upstream detail');}});const r=await handle(request(body));assert.equal(r.status,503);assert.doesNotMatch(await r.text(),/sensitive upstream detail|synthetic-password|synthetic-captcha/);});

test('missing, invalid or mismatched fresh session cannot revoke or delete',async()=>{
 for(const verified of [{id:'account-a'},{id:'account-a',accessToken:'a b'},{id:'account-a',accessToken:'x'.repeat(16385)},{id:'account-b',accessToken:'synthetic-other-session'}]){
  const f=setup({verifyPassword:async()=>verified});assert.equal((await f.handle(request(body))).status,403);assert.ok(!f.calls.some(c=>['revoke','delete'].includes(c[0])));
 }
});
test('provider rejection stops before deleting even if reauthentication succeeded',async()=>{
 const f=setup({revokeSessions:async()=>false});const res=await f.handle(request({...body,accessToken:'forged-token'}));assert.equal(res.status,503);assert.match(await res.text(),/Account not deleted/);assert.ok(!f.calls.some(c=>c[0]==='delete'));
});
test('the caller cannot replace the newly verified session with a body token',async()=>{
 const f=setup();const res=await f.handle(request({...body,accessToken:'forged-token'}));assert.equal(res.status,200);assert.deepEqual(f.calls.slice(-2),[['revoke','synthetic-fresh-session'],['delete','account-a']]);
});
test('deletion failure after global signout is explicit and does not claim success',async()=>{
 const f=setup({deleteUser:async()=>false});const res=await f.handle(request(body));assert.equal(res.status,500);const message=await res.text();assert.match(message,/after signing out sessions/);assert.doesNotMatch(message,/synthetic-fresh-session/);
});
