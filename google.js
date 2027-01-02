import {googleInsertId} from './google-event-drafts.js?v=0.4.547';
import {birthdayPersonKey,birthdayYearKey,eventBirthYear,isBirthdayEvent,birthdayYearChanges} from './calendar.js?v=0.4.547';
import {uploadPrivateMedia,downloadPrivateMedia} from './private-media.js?v=0.4.547';
import {createCalendarWindows} from './google-calendar-cache.js?v=0.4.547';
import {createGoogleSession,birthdayContactsScope} from './google-session.js?v=0.4.547';
let persistent=null,independent=null,independentSelected=()=>false,persistentEnabled=false,calendarScope=()=>'',directMode=false,connectAttempt=0,restoreGeneration=0;
const eventWindows=createCalendarWindows();
export function configureAccountConnection(options){persistentEnabled=true;calendarScope=options.cacheScope||(()=>'');persistent=createGoogleSession(options);}
export const directConnection=()=>directMode;
export const independentConnection=()=>!directMode&&!!independent&&independentSelected();
export function configureIndependentConnection(options){independentSelected=options.enabled;calendarScope=options.cacheScope||calendarScope;independent=createGoogleSession(options);}
const sessionManager=()=>independentConnection()?independent:persistent;
export function useIndependentConnection(){stopDirectConnection();connectionGeneration++;connectAttempt++;restoreGeneration++;responses.clear();flights.clear();limits.clear();persistent?.clear();independent?.clear();accessToken='';expires=0;googleAccount='';backupGranted=false;tasksGranted=false;contactsGranted=false;}

export async function restoreConnection(force=false){
 // Explicit direct mode never consults the notebook account service, even
 // after token expiry. Only the user can reconnect the short-lived grant.
 if(directMode)return connected();
 const manager=sessionManager();if(!manager)return false;
 const generation=restoreGeneration,session=await manager.restore(force);
 if(generation!==restoreGeneration||directMode||manager!==sessionManager())return connected();
 if(!session){await eventWindows.clear(calendarScope());if(generation!==restoreGeneration||directMode||manager!==sessionManager())return connected();accessToken='';expires=0;backupGranted=false;tasksGranted=false;contactsGranted=false;googleAccount='';return false;}
 if(googleAccount&&googleAccount!==session.account){connectionGeneration++;responses.clear();flights.clear();limits.clear();await eventWindows.clear(calendarScope());if(generation!==restoreGeneration||directMode||manager!==sessionManager())return connected();}
 accessToken=session.accessToken;expires=session.expiresAt;googleAccount=session.account;backupGranted=session.scopes.includes('https://www.googleapis.com/auth/drive.file');tasksGranted=session.scopes.includes('https://www.googleapis.com/auth/tasks');contactsGranted=session.scopes.includes(birthdayContactsScope);return true;
}
export async function disconnectAccount(){await disconnect();if(persistent)await persistent.disconnect();}
async function ensureConnection(){
 if(directMode){if(!connected()){const e=Error('Direct Google session expired. Reconnect Google directly; your unsaved changes are still here.');e.code='GOOGLE_RECONNECT';throw e;}return;}
 if(sessionManager()&&(!connected()||expires<Date.now()+90000)){
  // A transient broker outage must not discard a still-valid Google token.
  try{await restoreConnection(!connected());}catch(error){if(!connected())throw error;}
 }
}
let accessToken='',expires=0,client=null,backupGranted=false,tasksGranted=false,contactsGranted=false,googleAccount='',connectionGeneration=0;
export const connected=()=>!!accessToken&&Date.now()<expires;
// Send a live provider credential only to this exact first-party development
// endpoint. It is never returned to UI code or saved by the tracker.
export async function readOwnerProgress(){
 if(globalThis.location?.origin!=='https://unbound-development.pages.dev'||!connected())return null;
 const r=await fetch('/api/owner-progress',{method:'POST',headers:{Authorization:'Bearer '+accessToken},credentials:'same-origin',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(8000)});
 if(r.status===200||r.status===503)return r.json();
 return null;
}

export async function connect(clientId,withBackup=false,{expectedAccount='',active=()=>true}={}){
 const attempt=++connectAttempt,initialGeneration=connectionGeneration;
 const current=()=>attempt===connectAttempt&&initialGeneration===connectionGeneration&&active();
 if(!clientId)throw new Error('Add a Google OAuth client ID in Settings first.');
 if(!window.google?.accounts?.oauth2){await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';script.onload=resolve;script.onerror=()=>reject(new Error('Google sign-in could not load. Check your connection.'));document.head.append(script);});}
 if(!current())throw Error('Google connection cancelled.');
 return new Promise((resolve,reject)=>{
  client=google.accounts.oauth2.initTokenClient({client_id:clientId,scope:'openid email https://www.googleapis.com/auth/tasks https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly'+(withBackup?' https://www.googleapis.com/auth/drive.file':''),callback:async r=>{
   if(!current())return reject(Error('Google connection cancelled.'));
   if(r.error)return reject(Error(r.error_description||r.error));
   try{
    const oauth=google.accounts.oauth2,token=r.access_token,expiry=Date.now()+Number(r.expires_in)*1000;
    if(!token||!Number.isFinite(expiry)||expiry<=Date.now())throw Error('Invalid Google token response.');
    if(!oauth.hasGrantedAllScopes(r,'https://www.googleapis.com/auth/calendar.events','https://www.googleapis.com/auth/calendar.calendarlist.readonly'))throw Error('Allow Calendar access to connect directly.');
    const response=await fetch('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
    if(!response.ok)throw Error('Google identity could not be verified.');
    const identity=(await response.json()).sub;
    if(!current())throw Error('Google connection cancelled.');
    if(!identity)throw Error('Google identity missing.');
    if(expectedAccount&&identity!==expectedAccount)throw Error('Choose the same Google account already linked to this notebook. Nothing was changed.');
    // Commit only after scope and identity checks. A cancelled popup or a
    // different Google account leaves the prior connection/cache unchanged.
    restoreGeneration++;persistent?.clear();independent?.clear();connectionGeneration++;responses.clear();flights.clear();limits.clear();
    accessToken=token;expires=expiry;googleAccount=identity;tasksGranted=oauth.hasGrantedAllScopes(r,'https://www.googleapis.com/auth/tasks');
    backupGranted=oauth.hasGrantedAllScopes(r,'https://www.googleapis.com/auth/drive.file');contactsGranted=oauth.hasGrantedAllScopes(r,birthdayContactsScope);
    directMode=true;resolve(identity);
   }catch(error){reject(error);}
  },error_callback:e=>reject(Error(e.type==='popup_closed'?'Sign-in cancelled.':'Google sign-in was blocked. Allow pop-ups and try again.'))});
  client.requestAccessToken({prompt:'select_account'});
 });
}
export function stopDirectConnection(){if(!directMode)return;connectionGeneration++;connectAttempt++;restoreGeneration++;responses.clear();flights.clear();limits.clear();persistent?.clear();independent?.clear();accessToken='';expires=0;googleAccount='';backupGranted=false;tasksGranted=false;contactsGranted=false;directMode=false;}
export function disconnect(){connectionGeneration++;connectAttempt++;restoreGeneration++;responses.clear();flights.clear();const cleared=eventWindows.clear(calendarScope());limits.clear();persistent?.clear();independent?.clear();if(!persistentEnabled&&accessToken&&window.google)google.accounts.oauth2.revoke(accessToken,()=>{});directMode=false;accessToken='';expires=0;backupGranted=false;tasksGranted=false;contactsGranted=false;googleAccount='';return cleared;}
// One request gate per service/account. Never retry a possibly committed mutation.
const flights=new Map(),responses=new Map(),limits=new Map();let lastFailure=null;
export const syncDiagnostics=()=>lastFailure?structuredClone(lastFailure):null;
export function syncStatus(){const paused=[...limits.entries()].filter(([,v])=>v.until>Date.now());return paused.length?'Google '+paused.map(([k])=>k.split(':')[1]).join(', ')+' paused · changes kept locally':'';}
export async function googleRequest(service,url,options={},fetcher=fetch){
 const {responseMode='json',fresh=false,...requestOptions}=options;
 const scope=googleAccount+':'+service,method=options.method||'GET',key=scope+':'+url,read=method==='GET',now=Date.now(),limit=limits.get(scope);
 if(limit?.until>now){const e=Error('Google '+service+' quota pause; changes remain on this device.');e.status=429;e.retryAt=limit.until;throw e;}
 if(read&&fresh)responses.delete(key);
 if(read&&!fresh&&responseMode==='json'&&responses.get(key)?.until>now)return structuredClone(responses.get(key).value);
 if(read&&!fresh&&responseMode==='json'&&flights.has(key))return structuredClone(await flights.get(key));
 const run=async()=>{
 const r=await fetcher(url,requestOptions);
 if(!r.ok){let data={};try{data=await r.json();}catch{}
 const details=data.error,rate=r.status===429||(r.status===403&&/quota|rateLimit|userRateLimit|RESOURCE_EXHAUSTED/i.test(JSON.stringify(details)));
 const e=Error(details?.message||'Google '+service+' request failed.');e.status=r.status;e.service=service;e.endpoint=new URL(url).pathname;lastFailure={service,endpoint:e.endpoint,status:r.status,reason:details?.errors?.map(x=>x.reason).join(', ')||details?.status||details?.message||'Request failed',time:new Date().toISOString()};
 if(rate){const attempt=(limit?.attempt||0)+1,retry=r.headers.get('Retry-After'),seconds=Number(retry),specified=retry?(Number.isFinite(seconds)?seconds*1000:Date.parse(retry)-Date.now()):0;
 const until=Date.now()+Math.max(specified||0,Math.min(3600000,60000*2**Math.min(attempt-1,6))+Math.random()*1000);limits.set(scope,{attempt,until});e.retryAt=until;lastFailure.retryAt=new Date(until).toISOString();e.message='Google '+service+' quota pause · changes kept locally';}
 if(r.status===401){const sent=requestOptions.headers?.Authorization;if(!sent||sent===`Bearer ${accessToken}`){sessionManager()?.invalidate(accessToken);accessToken='';expires=0;googleAccount='';}e.code='GOOGLE_RECONNECT';e.message=directMode?'Direct Google session expired. Reconnect Google directly; your changes have not been saved.':'Google session expired. Your changes have not been saved. Reconnect and try again.';}if(r.status===412&&service==='Calendar')e.message='This event changed in Google. Refresh the calendar before editing it again.';throw e;}
 limits.delete(scope);const value=r.status===204?null:responseMode==='blob'?await r.blob():responseMode==='metadata'?{...await r.json(),etag:r.headers.get('ETag')||null}:await r.json();
 if(read&&!fresh&&responseMode==='json')responses.set(key,{value:structuredClone(value),until:Date.now()+60000});else if(!read)for(const k of responses.keys())if(k.startsWith(scope+':'))responses.delete(k);
 return value;
 };
 if(!read||fresh||responseMode!=='json')return run();const promise=run();flights.set(key,promise);try{return structuredClone(await promise);}finally{flights.delete(key);}
}
export async function api(path,options={}){
 await ensureConnection();
 const unavailable=()=>{const e=Error('Google Calendar is disconnected. Your changes have not been saved. Reconnect and try again.');e.code='GOOGLE_RECONNECT';return e;};
 if(!connected())throw unavailable();
 const generation=connectionGeneration,account=googleAccount;
 const send=(fresh=false)=>googleRequest('Calendar','https://www.googleapis.com/calendar/v3/'+path,{...options,...(fresh?{fresh:true}:{}),headers:{Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json',...options.headers}});
 try{const result=await send();if(options.method&&options.method!=='GET')eventWindows.markDirty();return result;}
 catch(error){
  // An explicit 401 means Google refused authorization, not that a write
  // might have succeeded. Only this response is safe to retry once, keeping
  // the original ETag, request body and Google identity. Never retry network,
  // quota, conflicts, or other ambiguous mutation failures.
  if(error.status!==401||!sessionManager()||directMode||generation!==connectionGeneration)throw error;
  await ensureConnection();
  if(!connected()||generation!==connectionGeneration||googleAccount!==account)throw unavailable();
  const result=await send(true);if(options.method&&options.method!=='GET')eventWindows.markDirty();return result;
 }
}
export async function listCalendars({force=false}={}){let result=[],pageToken='';do{const r=await api('users/me/calendarList?maxResults=250'+(pageToken?'&pageToken='+encodeURIComponent(pageToken):''),{fresh:force});result.push(...r.items);pageToken=r.nextPageToken;}while(pageToken);return result;}
export const calendarIdentity=()=>connected()?googleAccount:'';
export async function listEvents(calendar,year,{force=false}={}){
 await ensureConnection();
 if(!connected()||!googleAccount)throw Error('Reconnect Google Calendar in Settings.');
 const account=googleAccount,generation=connectionGeneration,scope=calendarScope();
 return eventWindows.read({scope,account,calendar,year,force,api,coalesceMs:15000,
  active:()=>generation===connectionGeneration&&account===googleAccount&&scope===calendarScope()&&connected()});
}
export function fromGoogle(e,calendar){const start=e.start.dateTime,end=e.end.dateTime;const local=s=>{const d=new Date(s);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};const time=s=>new Date(s).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',hour12:false});const endExclusive=e.end.date;let lastDate;if(endExclusive){const d=new Date(endExclusive+'T12:00:00');d.setDate(d.getDate()-1);lastDate=local(d);}else if(end){const d=new Date(end);d.setMilliseconds(d.getMilliseconds()-1);lastDate=local(d);}return {id:`google:${calendar}:${e.id}`,title:e.summary||'Untitled event',date:e.start.date||local(start),lastDate,time:start?time(start):'',endTime:end?time(end):'',endDate:end?local(end):lastDate,location:e.location||'',notes:e.description||'',category:'personal',repeat:'none',google:{id:e.id,calendar,etag:e.etag,recurring:!!e.recurringEventId,series:e.recurringEventId||null},...(e.reminders?{googleReminders:e.reminders}:{}),...(e.eventType==='birthday'?{eventType:'birthday',...(e.birthdayProperties?.type?{birthdayType:e.birthdayProperties.type}:{}),...(/^people\/c[0-9]+$/.test(e.birthdayProperties?.contact||'')?{birthdayContact:e.birthdayProperties.contact}:{})}:{}),...(e.extendedProperties?.private?.unboundBirthYear?{birthYear:e.extendedProperties.private.unboundBirthYear}:{}),...readMealLink(e.extendedProperties?.private),reminder:''};}
function readMealLink(props){
 if(!props?.unboundMealRecipeId)return {};
 return {mealPlannerRecipeId:props.unboundMealRecipeId,mealPlannerId:props.unboundMealId||'',mealPlannerSlot:['Breakfast','Lunch','Dinner','Snack','Dessert'].includes(props.unboundMealSlot)?props.unboundMealSlot:'Dinner',mealPlannerPortions:Math.min(100,Math.max(1,Number(props.unboundMealPortions)||2))};
}
// Leaving reminders out of PATCH preserves the user's existing methods, lead
// times and defaults, including combinations this editor cannot represent.
function toGoogleReminders(e){
 if(e.google&&e.reminder==='keep')return null;
 if(e.reminder==='off')return {useDefault:false,overrides:[]};
 if(e.reminder===''||e.reminder==null)return {useDefault:true,overrides:[]};
 const minutes=Number(e.reminder);
 if(!Number.isInteger(minutes)||minutes<0||minutes>10080)throw Error('Choose a valid Google Calendar reminder time.');
 const methods=e.reminderChannel==='both'?['popup','email']:[e.reminderChannel==='email'?'email':'popup'];
 return {useDefault:false,overrides:methods.map(method=>({method,minutes}))};
}
export function toGoogle(e){const zone=e.timeZone||Intl.DateTimeFormat().resolvedOptions().timeZone,body={summary:e.title,description:e.notes||'',location:e.location||'',start:e.time?{dateTime:zonedDateTime(e.date,e.time,zone),timeZone:zone}:{date:e.date},end:e.time?{dateTime:zonedDateTime(e.endDate||e.date,e.endTime||e.time,zone),timeZone:zone}:{date:(()=>{const d=new Date((e.lastDate||e.date)+'T12:00:00');d.setDate(d.getDate()+1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;})()}};const reminders=toGoogleReminders(e);if(reminders)body.reminders=reminders;if(e.mealPlannerRecipeId)body.extendedProperties={private:{unboundMealRecipeId:String(e.mealPlannerRecipeId),unboundMealId:String(e.mealPlannerId||''),unboundMealSlot:String(e.mealPlannerSlot||'Dinner'),unboundMealPortions:String(e.mealPlannerPortions||2)}};if(e.repeat&&e.repeat!=='none'){body.recurrence=[`RRULE:FREQ=${e.repeat.toUpperCase()}`];body.start.timeZone=body.end.timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;}return body;}
function zonedDateTime(date,time,zone){const target=Date.parse(`${date}T${time}${time.length===5?':00':''}Z`);if(!Number.isFinite(target))throw Error('Invalid date or time for calendar export.');let instant=target;for(let i=0;i<4;i++){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date(instant)).map(p=>[p.type,p.value]));const represented=Date.UTC(Number(parts.year),Number(parts.month)-1,Number(parts.day),Number(parts.hour),Number(parts.minute),Number(parts.second));const delta=target-represented;if(!delta)break;instant+=delta;}return new Date(instant).toISOString();}
// Google PATCH merges nested objects: omitting the old date (or dateTime)
// does not clear it. Both fields on the same boundary are invalid. Only
// remove the incompatible field on existing events; inserts remain unchanged.
export function googleEventPatch(e){
 const body=toGoogle(e);
 if(e.google){const obsolete=e.time?'date':'dateTime';body.start[obsolete]=null;body.end[obsolete]=null;}
 return body;
}
export async function saveEvent(e,calendar,{operationId,expectedAccount}={}){
 await ensureConnection();
 if(expectedAccount&&calendarIdentity()!==expectedAccount)throw Error('Connect the original Google account before saving this appointment.');
 const existing=e.google,body=googleEventPatch(e),stableId=!existing&&googleInsertId(operationId);
 if(stableId)body.id=stableId;
 try{return await api(`calendars/${encodeURIComponent(existing?.calendar||calendar)}/events${existing?'/'+encodeURIComponent(existing.id):''}`,{method:existing?'PATCH':'POST',headers:existing?.etag?{'If-Match':existing.etag}:{},body:JSON.stringify(body)});}
 catch(error){if(stableId&&error.status===409)error.message='Google already has an appointment with this save reference. Refresh Google Calendar and review it before discarding or editing this draft; no duplicate was created.';throw error;}
}
// The recurring instance and the parent series have different IDs and ETags.
export function googleDeletionTarget(e,scope='occurrence'){
 if(!e?.google?.calendar||!e.google.id)throw Error('This Google appointment has no editable reference.');
 if(scope==='series'&&e.google.recurring&&!e.google.series)throw Error('The original recurring series could not be identified. No appointment was deleted.');
 return {calendar:e.google.calendar,id:scope==='series'?(e.google.series||e.google.id):e.google.id,etag:scope==='series'&&e.google.series?null:e.google.etag};
}
export async function deleteEvent(e,scope='occurrence',expectedAccount=''){
 await ensureConnection();
 const identity=calendarIdentity();
 if(!identity||(expectedAccount&&identity!==expectedAccount))throw Error('Reconnect the original Google Calendar account before deleting.');
 const target=googleDeletionTarget(e,scope);
 const path=`calendars/${encodeURIComponent(target.calendar)}/events/${encodeURIComponent(target.id)}`;
 // Verify the master still exists, and use its own ETag rather than the
 // instance's ETag. Never retry an instance removal by deleting the parent.
 try{
  let etag=target.etag;
  if(scope==='series'&&e.google.series){const master=await api(path,{fresh:true});if(master?.id!==target.id)throw Error('The original recurring series could not be verified.');etag=master.etag;}
  if(calendarIdentity()!==identity)throw Error('The Google Calendar account changed. Nothing was deleted.');
  const result=await api(path,{method:'DELETE',headers:etag?{'If-Match':etag}:{}});
  // A whole series can span several cached years. Discard only this account's
  // derived provider cache after confirmed deletion, not notebook content.
  await eventWindows.clear(calendarScope());
  return result;
 }catch(error){
  if(e.eventType==='birthday'&&scope==='occurrence'&&e.google.recurring&&/birthday|not valid for this event type/i.test(error.message)){
   throw Error('Google does not allow deleting this individual birthday occurrence. Nothing was deleted. Choose the entire series if you want to remove every birthday occurrence from Google Calendar.');
  }
  throw error;
 }
}

export const backupConnected=()=>connected()&&backupGranted;
async function drive(path,options={}){await ensureConnection();if(!backupConnected())throw Error('Connect Google with notebook backup enabled.');return googleRequest('Drive','https://www.googleapis.com/'+path,{...options,headers:{Authorization:`Bearer ${accessToken}`,...options.headers}});}
async function backupFolder(){
  const p=new URLSearchParams({q:"trashed = false and mimeType = 'application/vnd.google-apps.folder' and name = 'Unbound'",pageSize:'10',fields:'files(id,name,createdTime)'});
  const found=await drive('drive/v3/files?'+p);
  if(found.files?.length)return found.files[0].id;
  return (await drive('drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Unbound',mimeType:'application/vnd.google-apps.folder'})})).id;
}
export async function listBackups(){
  const folder=await backupFolder();
  const p=new URLSearchParams({q:`trashed = false and '${folder}' in parents and name contains 'unbound-days-'`,pageSize:'100',orderBy:'createdTime desc',fields:'nextPageToken,files(id,name,createdTime,description)'});
  let result=[],token='';do{if(token)p.set('pageToken',token);const r=await drive('drive/v3/files?'+p);result.push(...(r.files||[]));token=r.nextPageToken||'';}while(token);return result;
}
// Immutable snapshots avoid one device silently replacing another's notebook.
export async function backupNotebook(state,device){
  const folder=await backupFolder(),boundary='unbound_'+crypto.randomUUID(),time=new Date().toISOString();
  const metadata={name:`unbound-days-${time}-${device}.json`,parents:[folder],mimeType:'application/json',description:`Unbound notebook saved ${time}`};
  const body=`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(state)}\r\n--${boundary}--`;
  const saved=await drive('upload/drive/v3/files?uploadType=multipart&fields=id,createdTime',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});
  // Legacy snapshots are preserved during migration. Only the new explicitly
  // tagged recovery namespace has a separate rolling retention policy.
  return saved;
}
export async function readBackup(id){return drive('drive/v3/files/'+encodeURIComponent(id)+'?alt=media',{fresh:true});}
// Trip files live in the user's Drive via the existing drive.file grant. Only
// attachment metadata is stored in the Unbound notebook.
export async function uploadTravelAttachment(file,tripId,bookingId){
 if(!backupConnected())throw Error('Connect Google with Drive file access in Settings before using Drive attachments.');
 const boundary='unbound_'+crypto.randomUUID(),meta={name:file.name,description:'Unbound trip '+tripId,appProperties:{unboundTripId:tripId,unboundBookingId:bookingId}},bytes=await file.arrayBuffer();
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\nContent-Type: ${file.type||'application/octet-stream'}\r\n\r\n`,bytes,`\r\n--${boundary}--`]);
 return drive('upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,webViewLink',{method:'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`},body});
}
export async function downloadTravelAttachment(fileId){const auth=await ensureConnection();if(!backupConnected())throw Error('Reconnect Google Drive to open this attachment.');const r=await fetch('https://www.googleapis.com/drive/v3/files/'+encodeURIComponent(fileId)+'?alt=media',{headers:{Authorization:`Bearer ${accessToken}`}});if(!r.ok)throw Error('Google Drive could not open this attachment.');return r.blob();}

// Capture the authenticated identity and notebook scope for the entire
// private media operation. Unlike generic backup calls, never silently switch
// credentials or notebook accounts between upload, verification and download.
async function privateDriveSession(isActive){
 await ensureConnection();
 if(!backupConnected()||!googleAccount||!isActive())throw Error('Connect Google with Drive access in Settings first.');
 const identity=googleAccount,generation=connectionGeneration,scope=calendarScope();
 const active=()=>isActive()&&backupConnected()&&identity===googleAccount&&generation===connectionGeneration&&scope===calendarScope();
 const request=(path,options={})=>{
  if(!active())throw Error('Google or notebook account changed.');
  return googleRequest('Drive','https://www.googleapis.com/'+path,{...options,headers:{Authorization:`Bearer ${accessToken}`,...options.headers}});
 };
 return {identity,active,request};
}
export const openPersonalBackupSession=privateDriveSession;
export async function uploadPrivateNoteAttachment(file,isActive,existing=[]){return uploadPrivateMedia(file,{...await privateDriveSession(isActive),existing});}
export async function downloadPrivateNoteAttachment(ref,isActive){return downloadPrivateMedia(ref,await privateDriveSession(isActive));}

export const tasksConnected=()=>connected()&&tasksGranted&&!!googleAccount;
export const taskIdentity=()=>tasksConnected()?googleAccount:'';
export async function tasksApi(path,options={}){await ensureConnection();if(!tasksConnected())throw Error('Reconnect Google and grant Tasks access.');return googleRequest('Tasks','https://www.googleapis.com/tasks/v1/'+path,{...options,headers:{Authorization:`Bearer ${accessToken}`,'Content-Type':'application/json',...options.headers}});}

export const birthdayContactsConnected=()=>connected()&&contactsGranted;
export function matchedContactBirthYear(event,person){
 const date=String(event.date||'');
 const years=new Set((person?.birthdays||[]).map(b=>b.date).filter(d=>d&&Number.isInteger(d.year)&&d.year>=1000&&d.year<=Number(date.slice(0,4))&&Number(date.slice(0,4))-d.year<=150&&d.month===Number(date.slice(5,7))&&d.day===Number(date.slice(8,10))).map(d=>d.year));
 return years.size===1?[...years][0]:null;
}
// Match a linked contact ID first; otherwise require an exact name and month/day.
export function contactBirthdayChanges(events,people,entries={}){
 const contactById=new Map(),byName=new Map();
 for(const person of people||[]){
  if(person?.resourceName)contactById.set(person.resourceName,person);
  for(const name of person?.names||[]){
   const value=String(name.displayName||'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
   if(!value)continue;
   if(!byName.has(value))byName.set(value,new Set());byName.get(value).add(person);
  }
 }
 const groups=new Map();
 for(const event of events){
  if(!isBirthdayEvent(event)||event.time||event.deleted||event.archived)continue;
  const personKey=birthdayPersonKey(event),seriesKey=birthdayYearKey(event);
  if(!personKey&&!seriesKey)continue;
  const name=personKey?JSON.parse(personKey.slice('birthday:person:'.length))[0]:'';
  const linked=contactById.get(event.birthdayContact);
  const matches=linked?[linked]:Array.from(byName.get(name)||[]);
  const candidates=new Set(matches.map(p=>matchedContactBirthYear(event,p)).filter(y=>y!==null));
  const key=personKey||seriesKey;
  if(!groups.has(key))groups.set(key,{events:[],years:new Set(),known:new Set()});
  const group=groups.get(key);group.events.push(event);for(const y of candidates)group.years.add(y);
  const known=eventBirthYear(event,entries);if(known!==null)group.known.add(known);
 }
 const changes={};let matched=0,alreadyKnown=0,unmatched=0,conflicts=0;
 for(const group of groups.values()){
  if(group.known.size>1||group.years.size>1||(group.known.size&&group.years.size&&[...group.known][0]!==[...group.years][0])){conflicts++;continue;}
  if(!group.years.size){if(group.known.size)alreadyKnown++;else unmatched++;continue;}
  const y=[...group.years][0];
  if(group.known.size)alreadyKnown++;else matched++;
  for(const event of group.events){
   for(const [k,value] of Object.entries(birthdayYearChanges(event,y))){
    if(entries[k]===undefined||entries[k]===null||entries[k]==='')changes[k]=value;
   }
  }
 }
 return {changes,matched,alreadyKnown,unmatched,conflicts};
}
export function birthdayContactError(error){
 const message=String(error?.message||'');
 if(/SERVICE_DISABLED|accessNotConfigured|has not been used|API.*disabled|enable it/i.test(message))return 'Google People API is not enabled for this app. Existing birth years are kept. Use Import birth years while access is being restored.';
 if(error?.status===429||error?.retryAt)return 'Google temporarily limited contact requests. Your saved birth years are kept. Try again later or use Import birth years.';
 if(error?.status===401||error?.status===403||error?.code==='GOOGLE_RECONNECT')return 'Google refused contact access. Reconnect and grant read-only Contacts permission, or use Import birth years. Existing birth years are kept.';
 return 'Google Contacts could not be read. Existing birth years are kept. Try again or use Import birth years.';
}
// Only invoked by explicit user consent. Read names and birth dates, not emails or phones.
export async function readBirthdayContacts(){
 await ensureConnection();
 if(!birthdayContactsConnected()){const e=Error('Google contact access needs consent.');e.status=403;throw e;}
 const account=googleAccount,generation=connectionGeneration;
 const same=()=>account===googleAccount&&generation===connectionGeneration&&birthdayContactsConnected();
 const people=[];let pageToken='';
 do{
  if(!same())throw Error('Google account changed during contact import.');
  const params=new URLSearchParams({personFields:'names,birthdays',pageSize:'1000',sources:'READ_SOURCE_TYPE_CONTACT'});
  if(pageToken)params.set('pageToken',pageToken);
  const send=()=>googleRequest('Birthday contacts','https://people.googleapis.com/v1/people/me/connections?'+params,{fresh:true,headers:{Authorization:'Bearer '+accessToken}});
  let result;
  try{result=await send();}
  catch(error){if(error.status!==401||!sessionManager()||directMode||generation!==connectionGeneration)throw error;await ensureConnection();if(!same())throw error;result=await send();}
  if(!same())throw Error('Google account changed during contact import.');
  people.push(...(result.connections||[]));pageToken=result.nextPageToken||'';
 }while(pageToken);
 return people;
}
export async function enrichContactBirthYears(events){
 if(!birthdayContactsConnected())return events;
 const ids=[...new Set(events.filter(e=>e.eventType==='birthday'&&(!e.birthdayType||e.birthdayType==='birthday')).map(e=>e.birthdayContact).filter(id=>/^people\/c[0-9]+$/.test(id||'')))];
 const people=new Map(),generation=connectionGeneration,account=googleAccount;
 for(let i=0;i<ids.length;i+=50){
  await ensureConnection();
  if(!birthdayContactsConnected()||generation!==connectionGeneration||account!==googleAccount)return events;
  const params=new URLSearchParams({personFields:'birthdays'});
  for(const id of ids.slice(i,i+50))params.append('resourceNames',id);
  const result=await googleRequest('Birthday contacts','https://people.googleapis.com/v1/people:batchGet?'+params,{headers:{Authorization:'Bearer '+accessToken}});
  for(const response of result.responses||[])if(response.person?.resourceName)people.set(response.person.resourceName,response.person);
 }
 if(generation!==connectionGeneration||account!==googleAccount)return events;
 return events.map(e=>{
  const birthYear=matchedContactBirthYear(e,people.get(e.birthdayContact));
  return birthYear===null?e:{...e,birthYear};
 });
}

const recoveryFields='id,name,createdTime,modifiedTime,version,headRevisionId,size,mimeType,appProperties,trashed';
const recoveryQuery=(key,value)=>`appProperties has { key='${key}' and value='${value}' }`;
const validRecoveryAccount=account=>{if(!/^[a-f0-9]{64}$/.test(account))throw Error('Invalid recovery account.');return account;};
async function recoveryFiles(q){
 let result=[],token='';do{
  const params=new URLSearchParams({q,pageSize:'100',fields:'nextPageToken,files('+recoveryFields+')'});
  if(token)params.set('pageToken',token);
  const data=await drive('drive/v3/files?'+params,{fresh:true});
  result.push(...(data.files||[]));token=data.nextPageToken||'';
 }while(token);
 return result;
}
async function recoveryFolder(account){
 validRecoveryAccount(account);
 const q="trashed = false and mimeType = 'application/vnd.google-apps.folder' and "+recoveryQuery('unboundRecoveryFolder','3')+' and '+recoveryQuery('account',account);
 const found=await recoveryFiles(q);
 if(found.length)return found.sort((a,b)=>String(a.createdTime).localeCompare(String(b.createdTime))||String(a.id).localeCompare(String(b.id)))[0].id;
 return (await drive('drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Unbound Recovery',mimeType:'application/vnd.google-apps.folder',appProperties:{unboundRecoveryFolder:'3',account}})})).id;
}
async function recoveryList(folder,account){
 validRecoveryAccount(account);
 // Query across all tagged folders as first creation can race across devices.
 return recoveryFiles('trashed = false and '+recoveryQuery('unboundRecovery','3')+' and '+recoveryQuery('account',account));
}
export async function readRecoveryBackup(id){
 return drive('drive/v3/files/'+encodeURIComponent(id)+'?alt=media',{responseMode:'blob',fresh:true});
}
async function recoveryMeta(id){
 return drive('drive/v3/files/'+encodeURIComponent(id)+'?fields='+encodeURIComponent(recoveryFields),{responseMode:'metadata',fresh:true});
}
async function recoveryUpload(id,folder,name,appProperties,blob,etag){
 const boundary='unbound-recovery-'+crypto.randomUUID();
 const metadata={name,mimeType:blob.type||'application/octet-stream',appProperties,...(!id?{parents:[folder]}:{})};
 const body=new Blob([`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: ${metadata.mimeType}\r\n\r\n`,blob,`\r\n--${boundary}--`]);
 return drive('upload/drive/v3/files'+(id?'/'+encodeURIComponent(id):'')+'?uploadType=multipart&fields='+encodeURIComponent(recoveryFields),{method:id?'PATCH':'POST',headers:{'Content-Type':`multipart/related; boundary=${boundary}`,...(etag?{'If-Match':etag}:{})},body});
}
async function recoveryMarkVerified(id){
 const meta=await recoveryMeta(id);
 if(meta.appProperties?.unboundRecovery!=='3'||meta.appProperties.kind!=='rolling')throw Error('Not a rolling recovery file.');
 return drive('drive/v3/files/'+encodeURIComponent(id)+'?fields=id',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({appProperties:{...meta.appProperties,verified:'yes'}})});
}
async function recoveryTrash(id,account){
 const meta=await recoveryMeta(id);
 if(meta.appProperties?.unboundRecovery!=='3'||meta.appProperties.account!==account||!['rolling','probe'].includes(meta.appProperties.kind))throw Error('Refusing to change a non-recovery file.');
 return drive('drive/v3/files/'+encodeURIComponent(id)+'?fields=id',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({trashed:true})});
}
const conditionalCapabilities=new Map();
async function recoveryConditionalProbe(folder,account){
 validRecoveryAccount(account);
 const cached=conditionalCapabilities.get(account);if(cached!==undefined)return cached;
 // Provider support is tested against only a new harmless file. An unsupported
 // precondition must never be tried on a notebook recovery copy.
 const marker={unboundRecovery:'3',account,kind:'probe'},blob=new Blob(['{}'],{type:'application/json'});
 let probe;
 try{
  probe=await recoveryUpload(null,folder,'conditional-write-test.json',marker,blob);
  const meta=await recoveryMeta(probe.id);
  if(!meta.etag)return false;
  let denied=false;
  try{await recoveryUpload(probe.id,null,'conditional-write-test.json',marker,blob,'"unbound-invalid-'+crypto.randomUUID()+'"');}
  catch(e){if(e.status===412)denied=true;else if(e.status===400||e.status===403)return false;else throw e;}
  if(!denied)return false;
  try{await recoveryUpload(probe.id,null,'conditional-write-test.json',marker,blob,meta.etag);}
  catch(e){if(e.status===412||e.status===400||e.status===403)return false;throw e;}
  return (await (await readRecoveryBackup(probe.id)).text())==='{}';
 }finally{if(probe)try{await recoveryTrash(probe.id,account);}catch{/* Never fail a notebook backup because a tiny probe could not be trashed. */}}
}
export function recoveryProvider(account){
 validRecoveryAccount(account);
 return {folder:recoveryFolder,list:recoveryList,meta:recoveryMeta,read:readRecoveryBackup,
  create:(folder,name,props,blob)=>recoveryUpload(null,folder,name,props,blob),
  update:(id,name,props,blob,etag)=>{if(!etag)throw Error('Missing Drive write precondition.');return recoveryUpload(id,null,name,props,blob,etag);},
  markVerified:recoveryMarkVerified,trash:id=>recoveryTrash(id,account),supportsConditional:async(folder,account)=>{const result=await recoveryConditionalProbe(folder,account);conditionalCapabilities.set(account,result);return result;}};
}
export async function listRecoveryBackups(account){
 return (await recoveryList(null,account)).filter(f=>['current','rolling'].includes(f.appProperties?.kind)).map(f=>({...f,createdTime:f.modifiedTime||f.createdTime,recovery:true}));
}
