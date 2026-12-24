import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuotaSafeAuthFetch,localUserAfterAuthOutage,googleScopes} from '../google-session.js';
import {createIndependentGoogle,googleCallbackMessage} from '../google-broker-client.js';
import * as Google from '../google.js';
const uid='11111111-1111-4111-8111-111111111111';
test('quota-restricted Auth becomes retryable while database status and actual invalid credentials are unchanged',async()=>{
 let n=0,t=0;
 const get=createQuotaSafeAuthFetch({url:'https://example.supabase.co',now:()=>t,fetcher:async u=>{n++;return new Response('{}',{status:String(u).includes('/user')?401:402});}});
 assert.equal((await get('https://example.supabase.co/auth/v1/token')).status,503);
 assert.equal((await get('https://example.supabase.co/auth/v1/token')).status,503);assert.equal(n,1);
 assert.equal((await get('https://example.supabase.co/rest/v1/notebooks')).status,402);assert.equal(n,2);
 t=301000;assert.equal((await get('https://example.supabase.co/auth/v1/user')).status,401);
});
test('only an unchanged persisted SDK account can select its local notebook when auth is unavailable',()=>{
 const before={access_token:'old',refresh_token:'old-refresh',user:{id:uid}};
 assert.equal(localUserAfterAuthOutage({error:{status:503},before,after:before})?.id,uid);
 for(const [error,after] of [[{status:401},before],[{status:403},before],[{status:503},null],[{status:503},{...before,refresh_token:'other'}],[{status:503},{...before,user:{id:'other'}}]])assert.equal(localUserAfterAuthOutage({error,before,after}),null);
});
test('direct grant bypasses unavailable persistent service, verifies account, never stores token, and serves Calendar/Tasks',async()=>{
 let broker=0,sub='google-one',calls=[],priorFetch=globalThis.fetch,priorWindow=globalThis.window,priorGoogle=globalThis.google;
 const oauth={hasGrantedAllScopes:()=>true,initTokenClient(opts){return {requestAccessToken(){queueMicrotask(()=>opts.callback({access_token:'direct-token',expires_in:3600}));}};}};
 globalThis.window={google:{accounts:{oauth2:oauth}}};globalThis.google=window.google;
 globalThis.fetch=async(url,opts)=>{calls.push([String(url),opts]);return Response.json(String(url).includes('userinfo')?{sub}:{items:[]});};
 Google.configureAccountConnection({invoke:async()=>{broker++;throw Error('Supabase 402');}});
 try{
  await Google.connect('public-client',false,{expectedAccount:'google-one'});
  assert.equal(Google.directConnection(),true);assert.equal(Google.calendarIdentity(),'google-one');
  assert.equal(await Google.restoreConnection(true),true);
  await Google.listCalendars();await Google.tasksApi('users/@me/lists');
  assert.equal(broker,0);
  assert.ok(calls.some(([url])=>url.includes('/calendar/v3/'))&&calls.some(([url])=>url.includes('/tasks/v1/')));
  sub='wrong';await assert.rejects(Google.connect('public-client',false,{expectedAccount:'google-one'}),/same Google account/);
  assert.equal(Google.calendarIdentity(),'google-one');assert.equal(broker,0);
  Google.stopDirectConnection();assert.equal(Google.connected(),false);
 }finally{globalThis.fetch=priorFetch;globalThis.window=priorWindow;globalThis.google=priorGoogle;}
});
test('independent browser transport uses only same-origin server, binds notebook scope and stores identity, not token',async()=>{
 const mem=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k),m};};
 const store=mem(),tab=mem(),requests=[];let scope='notebook-a',target='';
 const client=createIndependentGoogle({scope:()=>scope,active:()=>true,expected:()=>'',storage:store,tab,location:{href:'https://dev.test/',assign:u=>target=u},fetcher:async(u,opts)=>{requests.push([u,opts]);return Response.json(u.pathname.endsWith('start')?{status:'authorize',url:'https://accounts.google.com/o/oauth2/v2/auth?fake=1'}:u.pathname.endsWith('disconnect')?{status:'disconnected'}:{status:'connected',account:'google-one',accessToken:'secret',expiresIn:3600,scopes:googleScopes});}});
 assert.equal(client.enabled(),false);
 await client.start();assert.match(target,/accounts.google.com/);assert.equal(await client.finish('connected'),true);
 assert.equal(client.enabled(),true);assert.equal((await client.invoke({action:'refresh'})).data.account,'google-one');
 assert.equal([...store.m.values()].some(v=>v.includes('secret')),false);
 scope='notebook-b';assert.equal(client.enabled(),false);assert.equal((await client.invoke({})).data.status,'disconnected');
 scope='notebook-a';await client.disconnect();assert.equal(client.enabled(),false);
 assert.ok(requests.every(([u,o])=>u.origin==='https://dev.test'&&o.credentials==='same-origin'));
});
test('quota renewal failure cools down instead of repeatedly polling provider',async()=>{
 const {createGoogleSession}=await import('../google-session.js');
 let t=1000,attempts=0;
 const s=createGoogleSession({now:()=>t,retryMs:60000,invoke:async()=>{attempts++;return {error:{status:402}};}});
 await assert.rejects(s.restore(),/could not be restored/);
 for(let i=0;i<20;i++)await assert.rejects(s.restore(),/temporarily paused/);
 assert.equal(attempts,1);
 await assert.rejects(s.restore(true),/temporarily paused/);
 t+=300001;await assert.rejects(s.restore(),/could not be restored/);assert.equal(attempts,2);
});

test('independent callback messages use a fixed allowlist and never echo provider data',()=>{
 assert.match(googleCallbackMessage('client-rejected'),/security credentials/);
 assert.match(googleCallbackMessage('permissions-missing'),/Calendar and Tasks/);
 assert.match(googleCallbackMessage('state-expired'),/same browser tab/);
 assert.equal(googleCallbackMessage('private-token-value'),'Independent Google authorisation was not completed.');
 assert.equal(googleCallbackMessage('__proto__'),'Independent Google authorisation was not completed.');
});
