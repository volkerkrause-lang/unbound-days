import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.goto(url);
 const phase1=await page.evaluate(async()=>{
  const {createCalendarWindows}=await import('./google-calendar-cache.js?v=0.4.306');
  const cache=createCalendarWindows();
  const event={id:'synthetic',start:{date:'2026-12-21'},end:{date:'2026-12-22'},summary:'Synthetic only',attendees:[{email:'not-kept@example.test'}]};
  const result=await cache.read({scope:'synthetic-unbound',account:'synthetic-google',calendar:'primary',year:2026,api:async()=>({items:[event],nextSyncToken:'cursor1'})});
  return {count:result.length,retainedAttendees:Object.hasOwn(result[0],'attendees')};
 });
 assert.deepEqual(phase1,{count:1,retainedAttendees:false});
 await page.reload();
 const phase2=await page.evaluate(async()=>{
  const {createCalendarWindows,calendarCacheStorage,calendarWindowKey}=await import('./google-calendar-cache.js?v=0.4.306');
  const cache=createCalendarWindows(),calls=[],opts={scope:'synthetic-unbound',account:'synthetic-google',calendar:'primary',year:2026};
  const result=await cache.read({...opts,api:async path=>{calls.push(new URL('https://example.test/'+path).searchParams.get('syncToken'));return {items:[{id:'synthetic',status:'cancelled'}],nextSyncToken:'cursor2'};}});
  const key=calendarWindowKey(opts.scope,opts.account,opts.calendar,opts.year);
  const stored=await calendarCacheStorage.get(key);await cache.clear(opts.scope);
  return {calls,count:result.length,storedCursor:stored.syncToken,cleared:!await calendarCacheStorage.get(key)};
 });
 assert.deepEqual(phase2,{calls:['cursor1'],count:0,storedCursor:'cursor2',cleared:true});
 assert.deepEqual(errors,[]);console.log('Actual IndexedDB: calendar cursor persisted across page reload; deletion and disconnect purge verified.');
 await context.close();
}finally{await browser.close();}
