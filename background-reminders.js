// Background delivery has deliberately not been provisioned. Browser support,
// permission, or a restored settings object cannot turn on an absent service.
export const BACKGROUND_REMINDER_DEFAULTS = Object.freeze({
  enabled: false,
  appointments: false,
  birthdays: false,
});

export function backgroundReminderStatus({
  secureContext = false,
  serviceWorker = false,
  pushManager = false,
  notification = false,
} = {}) {
  return {
    ...BACKGROUND_REMINDER_DEFAULTS,
    browserSupported: Boolean(secureContext && serviceWorker && pushManager && notification),
    configured: false,
    active: false,
    status: 'setup-required',
  };
}

// Keep this informational until there is a verified, authenticated delivery
// service. Do not request permission, subscribe, or store an opt-in prematurely.
export function renderBackgroundReminderSettings(_settings, escape = value => value) {
  const offToggle = label =>
    '<div class="calendar-option"><label><input type="checkbox" disabled> ' +
    escape(label) + '</label></div>';
  return '<section class="settings-section" aria-label="Background notifications">' +
    '<h3>Background notifications</h3>' +
    '<p class="scratch-note"><strong>Setup required.</strong> Notifications when Ringbound is closed are not available yet.</p>' +
    '<fieldset disabled aria-label="Background notification options">' +
    offToggle('Background notifications') +
    offToggle('Appointment reminders') +
    offToggle('Birthday reminders') +
    '</fieldset>' +
    '<p class="scratch-note">Your usual reminders still work while Ringbound is open. ' +
    'On iPhone and iPad, background notifications will require adding Ringbound to your Home Screen and granting permission.</p>' +
    '</section>';
}

// The server must explicitly report availability for this account before any
// permission prompt. Device IDs and revision fingerprints are local-only.
export function createBackgroundReminderController({scope,getToken,getRecords,storage=globalThis.localStorage,nav=globalThis.navigator,notification=globalThis.Notification,fetcher=fetch,onChange=()=>{},origin=globalThis.location?.origin,secure=globalThis.isSecureContext,pushSupported=Boolean(globalThis.PushManager)}){
 const localKey=scope+'-push-delivery-v1';
 let local={deviceId:'',enabled:false,revisions:{},prefs:null},publicKey='',devices=[],available=false,busy=false,dirty=false,timer,message='',recent=[];
 try{const parsed=JSON.parse(storage.getItem(localKey)||'null');if(parsed&&typeof parsed==='object')local={...local,...parsed}}catch{}
 const supported=()=>Boolean(secure&&nav?.serviceWorker&&pushSupported&&notification);
 const persist=()=>{storage.setItem(localKey,JSON.stringify(local))};
 const currentPrefs=()=>local.prefs||{zone:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC',quietStart:'',quietEnd:'',enabled:true,overdue:false,details:false};
 const state=()=>({available,active:available&&local.enabled,supported:supported(),permission:notification?.permission||'unavailable',prefs:currentPrefs(),devices:[...devices],deviceId:local.deviceId,busy,message,recent:[...recent]});
 const tell=m=>{message=m;onChange(state())};
 async function api(body){
  if(origin!=='https://unbound-development.pages.dev')throw Error('Development notifications are not enabled on this site.');
  const token=await getToken();if(!token)throw Error('Sign in to your Ringbound account first.');
  const r=await fetcher('/api/reminders',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),cache:'no-store',credentials:'same-origin',redirect:'error',signal:AbortSignal.timeout(10000)});
  const data=await r.json().catch(()=>null);if(!r.ok||!data?.ok)throw Error(data?.error||'Notification service unavailable.');
  return data;
 }
 async function registration(){return Promise.race([nav.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Service worker is not ready. Reload Ringbound.')),5000))])}
 async function check(){
  if(!supported()){available=false;tell('This browser cannot receive Web Push. On iPad or iPhone, add Ringbound to your Home Screen first.');return;}
  if(busy)return;busy=true;
  try{
   const c=await api({action:'config'});publicKey=c.publicKey;
   if(typeof publicKey!=='string'||!/^[A-Za-z0-9_-]{87}$/.test(publicKey))throw Error('Delivery is not configured yet.');
   const list=await api({action:'list'});devices=list.devices||[];recent=list.recentDeliveries||[];
   available=true;
   const existing=local.deviceId&&devices.find(d=>d.id===local.deviceId);
   const sub=existing?await (await registration()).pushManager.getSubscription():null;
   local.enabled=Boolean(existing?.preferences?.enabled&&sub&&notification.permission==='granted');if(existing)local.prefs=existing.preferences;
   persist();tell(local.enabled?'This device is connected.':'Ready to enable notifications on this device.');
   if(local.enabled)queue();
  }catch(e){available=false;tell(e.message)}finally{busy=false;onChange(state())}
 }
 async function enable(prefs=currentPrefs()){
  if(!available||busy||!supported())return;
  if(notification.permission==='denied'){tell('Notifications are blocked. Re-enable them in your device or browser settings.');return;}
  busy=true;
  try{
   // Called directly by a button handler: requestPermission before awaiting
   // registration or network, preserving the user gesture on iOS.
   const permission=notification.permission==='granted'?'granted':await notification.requestPermission();
   if(permission!=='granted'){tell('Notifications were not enabled. You can change this in device settings later.');return;}
   const reg=await registration(),bytes=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),ch=>ch.charCodeAt(0));
   let subscription=await reg.pushManager.getSubscription();
   if(subscription&&!local.deviceId){if(!await subscription.unsubscribe())throw Error('Disconnect the old browser subscription first.');subscription=null;}
   if(subscription?.options?.applicationServerKey&&new Uint8Array(subscription.options.applicationServerKey).some((v,i)=>v!==bytes[i])){
    if(!await subscription.unsubscribe())throw Error('Could not replace the old subscription.');subscription=null;
   }
   if(!subscription)subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
   const deviceId=local.deviceId||crypto.randomUUID();
   try{await api({action:'register',deviceId,subscription:subscription.toJSON(),preferences:{...prefs,enabled:true}})}
   catch(e){await subscription.unsubscribe().catch(()=>false);throw e;}
   local={...local,deviceId,enabled:true,prefs:{...prefs,enabled:true}};persist();
   devices=(await api({action:'list'})).devices||[];tell('This device is connected.');queue();
  }catch(e){tell(e.message)}finally{busy=false;onChange(state())}
 }
 async function remove(deviceId=local.deviceId){
  if(!deviceId)return true;
  let remote=false,unsubscribed=deviceId!==local.deviceId;
  try{await api({action:'remove-device',deviceId});remote=true}catch{}
  if(deviceId===local.deviceId){
   try{const sub=await (await registration()).pushManager.getSubscription();unsubscribed=!sub||await sub.unsubscribe()}catch{}
   local.enabled=false;try{persist()}catch{}
  }
  if(remote)devices=devices.filter(d=>d.id!==deviceId);
  if(deviceId!==local.deviceId){
   tell(remote?'Device disconnected.':'Could not remove that device from the server. Check your connection and try again.');
   return remote;
  }
  tell(remote&&unsubscribed?'Device disconnected.':unsubscribed?'Disconnected on this browser. Server cleanup is not confirmed; reconnect and remove this device when online.':remote?'Server delivery disabled. Turn off browser notifications in your device settings as well.':'Could not disconnect fully. Turn off notifications in your device settings.');
  return remote||unsubscribed;
 }
 async function updatePrefs(prefs){
  if(!available||!local.enabled)return;try{
   await api({action:'preferences',deviceId:local.deviceId,preferences:prefs});local.prefs=prefs;persist();devices=(await api({action:'list'})).devices||[];tell('Notification preferences saved.');queue();
  }catch(e){tell(e.message)}
 }
 async function test(){try{await api({action:'test',deviceId:local.deviceId});tell('Test notification queued for the scheduler. Check your notification centre.')}catch(e){tell(e.message)}}
 const fingerprint=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value))))).map(x=>x.toString(16).padStart(2,'0')).join('');
 async function sync(){
  if(!available||!local.enabled||busy||nav.onLine===false)return;
  busy=true;dirty=false;
  try{
   const items=await getRecords();if(!Array.isArray(items))return;
   const anyDetails=devices.some(d=>d.preferences?.enabled&&d.preferences?.details);
   const desired=new Set();
   for(const record of items){
    const r={...record,title:anyDetails?record.title||'':''};desired.add(r.id);
    const digest=await fingerprint(r),prev=local.revisions[r.id]||{};
    if(prev.digest===digest)continue;
    const response=await api({action:'schedule',baseRevision:prev.revision||0,reminder:r});
    local.revisions[r.id]={revision:response.revision,digest};persist();
   }
   for(const id of Object.keys(local.revisions)){
    const prev=local.revisions[id];if(desired.has(id)||prev.deleted)continue;
    const response=await api({action:'cancel',baseRevision:prev.revision||0,reminderId:id});
    local.revisions[id]={revision:response.revision,deleted:true};persist();
   }
   if(!message.startsWith('Test notification'))tell('Reminder schedules synchronised.');
  }catch(e){tell('Background schedule not confirmed. '+e.message)}finally{busy=false;onChange(state());if(dirty)queue()}
 }
 function queue(){
  if(!local.enabled||!available)return;dirty=true;clearTimeout(timer);timer=setTimeout(()=>void sync(),700);
 }
 return {state,check,enable,remove,updatePrefs,test,queue,sync,get optedIn(){return local.enabled}};
}
export function reminderProjection(events,entries,zone){
 const result=[];
 for(const e of events||[]){
  // Reading sessions explicitly request an at-start reminder by default.
  // Nonzero lead times still use the existing in-app reminder logic; don't
  // shift a monthly/yearly recurrence to a different calendar date.
  const reading=e.source==='reading-room'&&String(e.reminder)==='0';
  if(e.deleted||e.source!=='notebook-reminder'&&!reading||!e.id||!e.time)continue;
  const prefix='reminder-status:'+encodeURIComponent(e.id)+':';
  const recentDay=new Date(Date.now()-3*86400000).toISOString().slice(0,10);
  const skip=[...(e.exdates||[]),...Object.keys(entries||{}).filter(k=>k.startsWith(prefix)&&['completed','dismissed'].includes(entries[k])).map(k=>k.slice(prefix.length))].filter(d=>d>=recentDay);
  result.push({id:e.id,day:e.date,time:e.time,zone:e.reminderTimeZone||zone,repeat:e.repeat||'none',enabled:e.reminderEnabled!==false&&e.reminder!==''&&e.reminder!=='off',skip:[...new Set(skip)].sort(),until:e.until||'',title:e.title||''});
 }
 return result;
}
export function liveBackgroundReminderMarkup(s,esc){
 const prefs=s.prefs||{},d=s.devices||[];
 if(!s.available)return '<section class="settings-section" aria-label="Background notifications"><h3>Background notifications</h3><p class="scratch-note"><strong>Setup required.</strong> Notifications when Ringbound is closed are not available yet.</p><p role="status">'+esc(s.message||'Check the development delivery service before enabling notifications.')+'</p><button class="secondary" data-push-action="check">Check notification availability</button><p class="scratch-note">On iPhone and iPad, install Ringbound on your Home Screen first. In-app reminders remain available.</p></section>';
 return `<section class="settings-section" aria-label="Background notifications"><h3>Background notifications</h3><p role="status">${esc(s.message||'Ready to connect')}</p><p class="scratch-note">Your selected reminder times will be stored in a small private delivery database. Lock-screen text is hidden unless you choose to show it. Delivery can be delayed by device settings or connectivity.</p>
 <div class="hub-actions">${s.active?'<button type="button" class="secondary" data-push-action="remove">Disable this device</button><button type="button" class="secondary" data-push-action="test">Test notification</button>':'<button type="button" class="primary" data-push-action="enable" '+(s.permission==='denied'?'disabled':'')+'>Enable Ringbound reminders</button>'}<button type="button" class="secondary" data-push-action="check">Reconnect / check device</button></div>
 ${s.permission==='denied'?'<p>Notifications have been declined. Re-enable them in browser or device settings.</p>':''}
 <details><summary>Notification preferences</summary><label><input type="checkbox" data-push-details ${prefs.details?'checked':''}> Show reminder text on lock screen</label><label><input type="checkbox" data-push-overdue ${prefs.overdue?'checked':''}> Deliver overdue reminders (up to 24 hours)</label><div class="form-grid"><label>Quiet hours from<input type="time" data-push-quiet-start value="${esc(prefs.quietStart||'')}"></label><label>Until<input type="time" data-push-quiet-end value="${esc(prefs.quietEnd||'')}"></label></div>${s.active?'<button type="button" class="secondary" data-push-action="preferences">Save preferences</button>':''}</details>
 ${s.recent?.length?`<details><summary>Recent delivery status</summary><p class="scratch-note">Accepted means the push service accepted the request, not proof the phone displayed it.</p>${s.recent.slice(0,5).map(r=>`<p>${esc(r.occurrence_day)} · ${esc(r.status)}</p>`).join('')}</details>`:''}
 ${d.filter(x=>x.id!==s.deviceId).map((x,i)=>`<div class="hub-actions"><span>Other device ${i+1}</span><button type="button" class="secondary" data-push-action="remove" data-device-id="${esc(x.id)}">Remove</button></div>`).join('')}</section>`;
}
