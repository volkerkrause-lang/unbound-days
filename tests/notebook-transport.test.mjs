import test from 'node:test';import assert from 'node:assert/strict';import {createBoundNotebookFetch,jwtSubject} from '../notebook-transport.js';
const A='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',B='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',origin='https://synthetic.example.test';
const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const token=(sub,extra={})=>'Bearer '+enc({alg:'HS256',typ:'JWT'})+'.'+enc({sub,...extra})+'.synthetic';
const request=(path,header)=>[origin+path,{headers:header?{Authorization:header}:{},method:'POST',body:'synthetic'}];
function harness(){let calls=[];const gate=createBoundNotebookFetch({url:origin,fetcher:async(...a)=>{calls.push(a);return new Response('{}')}});return {gate,calls};}
test('same owner reaches original endpoint with identical request, including token refresh',async()=>{
 const h=harness();assert(h.gate.bind(A));for(const t of [token(A),token(A,{iat:2})]){const a=request('/rest/v1/rpc/save_notebook',t);assert.equal((await h.gate.fetch(...a)).status,200);assert.equal(h.calls.at(-1)[1],a[1]);}
});
test('notebook reads and writes reject other users, no fetch and no leaked token',async()=>{
 const h=harness();h.gate.bind(A);for(const path of ['/rest/v1/notebooks?select=data','/rest/v1/notebook_imports','/rest/v1/rpc/save_notebook','/rest/v1/rpc/patch_learning_records','/rest/v1/rpc/read_learning_changes','/rest/v1/rpc/activate_notebook_media_v2','/rest/v1/rpc/%73ave_notebook/','/rest/v1//rpc/save_notebook']){
  const r=await h.gate.fetch(...request(path,token(B)));assert.equal(r.status,401);assert.doesNotMatch(await r.text(),/synthetic|bbbbbbbb/);
 }
 assert.equal(h.calls.length,0);
});
test('opaque, malformed, missing and anonymous bearer fail closed',async()=>{const h=harness();h.gate.bind(A);for(const t of [undefined,'Bearer opaque','Bearer x.y.z',token(undefined),'Basic hello'])assert.equal((await h.gate.fetch(...request('/rest/v1/notebooks',t))).status,401);assert.equal(h.calls.length,0);});
test('guest or not-yet-selected page cannot send notebook data; unrelated requests remain unchanged',async()=>{const h=harness();assert.equal((await h.gate.fetch(...request('/rest/v1/notebooks',token(A)))).status,401);h.gate.bind(null);assert.equal((await h.gate.fetch(...request('/rest/v1/notebooks',token(A)))).status,401);assert.equal((await h.gate.fetch(...request('/auth/v1/token',token(A)))).status,200);assert.equal((await h.gate.fetch(...request('/rest/v1/shared_notes',null))).status,200);assert.equal(h.calls.length,2);});
test('different owner cannot rebind a mounted page; signout permanently blocks its notebook traffic',async()=>{const h=harness();h.gate.bind(A);assert.equal(h.gate.bind(B),false);assert.equal((await h.gate.fetch(...request('/rest/v1/notebooks',token(B)))).status,401);assert.equal((await h.gate.fetch(...request('/rest/v1/notebooks',token(A)))).status,401);const j=harness();j.gate.bind(A);j.gate.invalidate();assert.equal(j.gate.bind(A),false);assert.equal((await j.gate.fetch(...request('/rest/v1/notebooks',token(A)))).status,401);});
test('Request headers are honored, explicit init headers override original',async()=>{const h=harness();h.gate.bind(A);const req=new Request(origin+'/rest/v1/notebooks',{headers:{authorization:token(A)}});assert.equal((await h.gate.fetch(req)).status,200);assert.equal((await h.gate.fetch(req,{headers:{authorization:token(B)}})).status,401);assert.equal(h.calls.length,1);});
test('other origins are not altered; guard applies only to configured project',async()=>{const h=harness();h.gate.bind(A);assert.equal((await h.gate.fetch('https://other.example.test/rest/v1/notebooks',{headers:{Authorization:token(B)}})).status,200);assert.equal(h.calls.length,1);});
test('decode is bounded and never treated as verified authorization',()=>{assert.equal(jwtSubject(token(A.toUpperCase())),A);assert.equal(jwtSubject('Bearer '+ 'x'.repeat(40000)),null);assert.equal(jwtSubject(token('not-uuid')),null);});
