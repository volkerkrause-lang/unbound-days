import test from 'node:test';
import assert from 'node:assert/strict';
import { googleLoginOptions, googleIdentityLoginOptions } from '../google-session.js';
import * as Google from '../google.js';
import { createGoogleOAuthBroker } from '../functions/api/google-oauth/[[action]].js';

// This list is deliberately independent of implementation constants.
// Newly requested permissions must be reviewed, not silently added to this test.
const googleApi='https://www.googleapis.com/auth/';
const identity=['openid','email'];
const calendarTasks=['calendar.events','calendar.calendarlist.readonly','tasks'].map(s=>googleApi+s);
const drive=googleApi+'drive.file';
const contacts=googleApi+'contacts.readonly';
const exact=(value,expected)=>assert.deepEqual(String(value).trim().split(/\s+/).sort(),[...expected].sort());
const origin='https://unbound-development.pages.dev';

test('Google account creation is identity-only, unlike explicit legacy integration',()=>{
 const signup=googleIdentityLoginOptions(origin);
 assert.equal(signup.provider,'google');
 exact(signup.options.scopes,[...identity,'profile']);
 exact(googleLoginOptions(origin,'',false,false).options.scopes,[...calendarTasks,drive]);
 exact(googleLoginOptions(origin,'',true,true).options.scopes,[...calendarTasks,drive,contacts]);
});

test('direct Google popup asks only for calendar/tasks, with per-file Drive opt-in',async()=>{
 const previousWindow=globalThis.window,previousGoogle=globalThis.google;
 let scope;
 const synthetic={accounts:{oauth2:{initTokenClient:options=>{
  scope=options.scope;
  return {requestAccessToken:()=>options.callback({error:'synthetic stop'})};
 }}}};
 globalThis.window={google:synthetic};globalThis.google=synthetic;
 try{
  for(const withBackup of [false,true]){
   await assert.rejects(Google.connect('mock-client',withBackup),/synthetic stop/);
   exact(scope,[...identity,...calendarTasks,...(withBackup?[drive]:[])]);
  }
 }finally{
  if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;
  if(previousGoogle===undefined)delete globalThis.google;else globalThis.google=previousGoogle;
 }
});

test('independent OAuth broker requests only explicit options, never client-supplied scopes',async()=>{
 const env={RINGBOUND_GOOGLE_BROKER_ENABLED:'true',RINGBOUND_GOOGLE_BROKER_ORIGIN:origin,RINGBOUND_GOOGLE_CLIENT_ID:'mock-client',RINGBOUND_GOOGLE_CLIENT_SECRET:'mock-secret',RINGBOUND_GOOGLE_COOKIE_KEY:Buffer.alloc(32,7).toString('base64url')};
 const broker=createGoogleOAuthBroker({fetcher:async()=>assert.fail('No provider request should be made')});
 for(const [body,extra] of [
  [{},[]],[{drive:true},[drive]],[{contacts:true},[contacts]],
  [{drive:true,contacts:true},[drive,contacts]],
  [{drive:'true',contacts:'true',scope:googleApi+'drive',scopes:[googleApi+'drive.readonly']},[]]
 ]){
  const response=await broker(new Request(origin+'/api/google-oauth/start',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
  assert.equal(response.status,200);
  const url=new URL((await response.json()).url);
  assert.equal(url.origin,'https://accounts.google.com');
  exact(url.searchParams.get('scope'),[...identity,...calendarTasks,...extra]);
 }
});
