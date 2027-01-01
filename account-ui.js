import {settingsHeading} from './feature-help.js?v=0.4.532';
import * as Accounts from './accounts.js?v=0.4.532';
import {markDeviceAccountDeleted,eraseAccountDeviceData} from './account-device-cleanup.js?v=0.4.532';
import {accountConfig} from './account-config.js?v=0.4.532';
import {scopeKey,cloudContent,fingerprint,createSync,validationNotebook,storedContent,notebookConflictSummary,notebookEntryFormatSummary} from './account-sync.js?v=0.4.532';
import {backupData,readBackupValue,RECOVERY_FORMAT} from './backup-recovery.js?v=0.4.532';
import {resolveConflict} from './sync.js?v=0.4.532';
// Development transparency notice. This is not the final commercial privacy notice.
export const accountPrivacySummary=()=>`<details class="hub-details account-privacy-summary"><summary>Your privacy &amp; data</summary><div class="hub-hint">
 <p>Your notebook is personal. Ringbound saves your writing on this device and, when signed in, synchronises supported notebook data to your account.</p>
 <ul><li>Connect calendar, task and personal cloud services only if you choose. Manage or disconnect them in My Account.</li>
 <li>For weather, Ringbound uses a chosen city or an approximate device location with its forecast provider.</li>
 <li>Back up and export your notebook. A browser's local storage can be cleared, and not every personal cloud file is included in an export.</li>
 <li>Shared notes are accessible to the people you invite or give a sharing link to. Keep sensitive information in private notes.</li>
 <li>You can request account deletion from My Account. This also clears known private copies on this browser and keeps a minimal local deletion receipt to prevent stale sign-ins. Copies on other devices, exports and personal cloud backups may need separate removal.</li></ul>
 <p>Questions about your data or need help? Email <a href="mailto:support@ringbound.uk">support@ringbound.uk</a>. Please do not send passwords or sensitive notebook contents by email.</p>
 <p>Ringbound is currently a development preview. The full commercial privacy notice and terms will be provided before launch.</p>
 </div></details>`;
export function mountAccounts({getState,empty,apply,persist,checkLocal,setCloud,receiveTasks,receiveRecipes,canReceiveRecipes=()=>false,render,openModal,closeModal,toast,exportNotebook,snapshot,validateBackup,lock,finishLocal, captureImportReview, importReviewCurrent, commitReviewedCloud, beforeLogout=async()=>true,onStatus=()=>{},blocked=()=>false,editing=()=>false}){
 let stopped=false,conflicts=null,cloudText=Accounts.user?'checking':'local',cloudError=false,lastConfirmed=null,timer;
 const confirmationAttempts=new Map();
 const bootId=Accounts.user?.id||null;
 const pauseKey=scopeKey(bootId)+'-pause-notebook-sync';let paused=false;
 try{paused=!!bootId&&localStorage.getItem(pauseKey)==='true';}catch{}
 const PAUSED='Saved locally · notebook sync paused';if(paused)cloudText=PAUSED;
 const active=()=>!stopped&&!!bootId&&!blocked();
 // Blurring a field during a tap can run before the target receives click.
 // Avoid repaint until the pressed control has had time to handle the action.
 const presses=new Set();
 const sync=Accounts.client&&bootId?createSync({client:Accounts.client,cacheIdentity:bootId,retryStorage:localStorage,getState,empty,apply,persist,checkLocal,setCloud,receiveTasks,receiveRecipes,canReceiveRecipes:()=>presses.size===0&&canReceiveRecipes(),active:()=>!stopped&&!!bootId&&!paused&&!Accounts.localOnlyAuth,blocked,editing:()=>presses.size>0||editing(),render:()=>{if(!blocked())render();},validate:content=>{const copy=validationNotebook(content,empty());try{validateBackup(copy);}catch(error){if(error.message==='Invalid writing.'){const summary=notebookEntryFormatSummary(copy.entries);throw Error(summary?'Invalid writing format: '+summary:'Invalid writing.');}throw error;}},conflict:r=>{conflicts=r;},status:text=>{cloudText=paused?PAUSED:text;cloudError=text==='Saved locally · cloud retry needed';if(text==='Saved to cloud'){lastConfirmed=new Date();conflicts=null;}const el=document.querySelector('#account-sync-state');if(el)renderSyncState(el);onStatus();}}):null;
 const buttons=document.createElement('span');buttons.className='account-buttons';document.querySelector('.bar-actions').prepend(buttons);
 buttons.innerHTML=`<button class="text-action" id="account-open">${bootId?'My Account':'Log In'}</button>${bootId?'<button class="text-action" id="account-logout">Log Out</button>':''}`;
 buttons.querySelector('#account-open').onclick=()=>show().catch(e=>toast(e.message));buttons.querySelector('#account-logout')?.addEventListener('click',logout);
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const message=(text)=>{const el=document.querySelector('#account-message');if(el)el.textContent=text;else toast(text);};
 async function run(action){const submit=document.querySelector('#account-form button[type=submit]');if(submit)submit.disabled=true;try{await action();}catch(e){message(e.message);}finally{if(submit?.isConnected)submit.disabled=false;}}
 async function logout(){
  if(!confirm('Log out? Unsynced writing remains in this account’s local recovery copy. Export first on a shared device.'))return;
  if(!await beforeLogout()){toast('Turn off Ringbound notifications in device settings before signing out.');return;}
  stopped=true;sync?.stop();lock();
  try{await Accounts.result(Accounts.client.auth.signOut({scope:'local'}));location.reload();}catch(e){toast('Logout failed. Reload to continue: '+e.message);}
 }
 async function show(mode='login'){
  if(!Accounts.configured||!Accounts.client){openModal('Account setup required','<p>Accounts are not configured for this development copy. Set the isolated Supabase project URL and public key in account-config.js after applying the database migration.</p>');return;}
  if(!bootId){
   const signup=mode==='signup',reset=mode==='reset';
   openModal(signup?'Create account':reset?'Reset password':'Log in',`<form id="account-form"><label>Email<input name="email" type="email" required autocomplete="email"></label>${reset?'':`<label>Password<input name="password" type="password" minlength="12" required autocomplete="${signup?'new-password':'current-password'}"></label>`}<div id="account-captcha"></div><p id="account-message" role="status"></p><button class="primary" type="submit">${signup?'Create account':reset?'Send reset email':'Log in'}</button>${reset?'':'<button type="button" class="text-action" id="account-resend-confirmation" hidden>Resend confirmation email</button>'}</form>${reset?'':'<button class="secondary" id="account-google">Continue with Google</button><p class="hub-hint">After signing in, you can connect Google Calendar, Tasks and your own cloud storage.</p>'}<div><button class="text-action" id="account-signup">${signup?'Log in':'Create account'}</button><button class="text-action" id="account-reset">Forgot password?</button></div>${accountPrivacySummary()}`);
   let captchaToken='';
   if(accountConfig.captchaSiteKey){await loadCaptcha();window.turnstile.render('#account-captcha',{sitekey:accountConfig.captchaSiteKey,callback:token=>captchaToken=token,'expired-callback':()=>captchaToken=''});}
   const authForm=document.querySelector('#account-form'),resend=authForm.querySelector('#account-resend-confirmation');
   const showResend=()=>{if(resend?.isConnected)resend.hidden=false;};
   const normalEmail=email=>String(email||'').trim().toLowerCase();
   let sending=false;
   const lockAuth=busy=>{sending=busy;if(resend?.isConnected)resend.disabled=busy;};
   const statusFor=txt=>{if(authForm.isConnected)message(txt);};
   const guardEmail=()=>{const field=authForm.elements.email;return field.reportValidity()?field.value.trim():'';};
   if(resend)resend.onclick=async()=>{
    const email=guardEmail();if(!email||sending)return;
    const recent=confirmationAttempts.get(normalEmail(email));
    if(recent!==undefined&&Date.now()-recent<60000){statusFor('Please wait a minute before requesting another email. Check your inbox and spam folder.');return;}
    if(accountConfig.captchaSiteKey&&!captchaToken){statusFor('Complete the security check before requesting another email.');return;}
    const submit=authForm.querySelector('[type=submit]');if(submit.disabled)return;
    lockAuth(true);submit.disabled=true;
    // Record the explicit request even if the network reply is lost. Never
    // automatically resend or reveal whether an arbitrary address exists.
    confirmationAttempts.set(normalEmail(email),Date.now());
    try{
     await Accounts.result(Accounts.client.auth.resend({type:'signup',email,options:{emailRedirectTo:Accounts.redirectURL(),captchaToken:captchaToken||undefined}}));
     statusFor('If confirmation is needed, an email has been requested. Check your inbox and spam folder.');
    }catch(e){statusFor(e.status===429?'Too many email requests. Please wait before trying again.':'Could not request the email. Please try again later or contact support@ringbound.uk.');}
    finally{if(submit.isConnected)submit.disabled=false;lockAuth(false);if(accountConfig.captchaSiteKey){captchaToken='';if(authForm.isConnected)try{window.turnstile.reset();}catch{}}}
   };
   authForm.onsubmit=e=>{e.preventDefault();if(sending)return;const f=new FormData(e.target);run(async()=>{
    lockAuth(true);const email=f.get('email'),password=f.get('password'),captcha=captchaToken||undefined;
    try{
     if(signup){const data=await Accounts.result(Accounts.client.auth.signUp({email,password,options:{emailRedirectTo:Accounts.redirectURL(),captchaToken:captcha}}));confirmationAttempts.set(normalEmail(email),Date.now());statusFor('Check your email to verify your account.');showResend();if(data.session)location.reload();}
     else if(reset){await Accounts.result(Accounts.client.auth.resetPasswordForEmail(email,{redirectTo:Accounts.redirectURL(),captchaToken:captcha}));statusFor('If the account exists, a password reset email has been sent.');}
     else{await Accounts.result(Accounts.client.auth.signInWithPassword({email,password,options:{captchaToken:captcha}}));location.reload();}
    }catch(e){if(!signup&&!reset&&(e.code==='email_not_confirmed'||/^email not confirmed\.?$/i.test(e.message||''))){showResend();statusFor('Email not confirmed. Check your inbox or request another confirmation email.');}else throw e;}
    finally{lockAuth(false);if(accountConfig.captchaSiteKey){captchaToken='';if(authForm.isConnected)try{window.turnstile.reset();}catch{}}}
   });};
   document.querySelector('#account-signup').onclick=()=>show(signup?'login':'signup').catch(e=>toast(e.message));document.querySelector('#account-reset').onclick=()=>show('reset').catch(e=>toast(e.message));
   document.querySelector('#account-google')?.addEventListener('click',()=>run(()=>signup?Accounts.signInGoogleIdentity():Accounts.signInGoogle()));return;
  }
  openModal('My Account',`<div class="settings-hub account-sections">
   <section class="hub-card hub-blue hub-wide"><h3>Connected services &amp; your storage</h3><p class="hub-hint">Connect Google independently and use your own cloud storage.</p><button class="primary" data-action="connections-setup">Manage connections</button></section>
   <section class="hub-card hub-blue hub-wide account-section">${settingsHeading('account-sync','Sync & Backup','sync')}
    <div id="account-sync-state" class="hub-sync-state" role="status"></div>
    <div class="hub-actions"><button type="button" class="secondary" data-action="calendar-task-sync-check">Sync check</button><button type="button" class="secondary" id="account-pause-sync">${paused?'Resume notebook sync':'Pause notebook sync'}</button></div><p class="hub-hint">Pause only this device’s notebook cloud sync. Keep writing locally; Google and personal backups can still work. Other devices will not receive notebook changes until you resume.</p>
    <details id="account-sync-usage" class="hub-details"><summary>Sync usage on this device</summary><p class="scratch-note" id="account-sync-usage-text"></p></details>
   </section>
   <section class="hub-card hub-green account-section">${settingsHeading('account-backup','Notebook copies','backup')}
    <div class="account-controls hub-actions"><button class="secondary" id="account-export">Export my notebook</button><button class="secondary" id="account-import">Import legacy notebook</button></div>
    <p class="hub-hint">Export before restoring or deleting.</p>
   </section>
   <section class="hub-card hub-violet account-section">${settingsHeading('account-profile','Personal details','profile')}
    <p class="hub-hint hub-email">${esc(Accounts.user.email||'')}</p>
    <details class="hub-details"><summary>Edit email or password</summary><form id="account-form"><label>Email<input name="email" type="email" autocomplete="email" value="${esc(Accounts.user.email||'')}" required></label><label>New password (optional)<input name="password" type="password" autocomplete="new-password" minlength="12"></label><label>Current password (for password change)<input name="current_password" type="password" autocomplete="current-password"></label><button class="primary" type="submit">Save account settings</button></form></details>
   </section>
   <section class="hub-card hub-rose hub-wide account-section">${settingsHeading('account-security','Security','security')}
    ${accountPrivacySummary()}
    <details class="hub-details"><summary>Account deletion</summary><p class="hub-hint">Export your notebook first. Existing Google backups require separate removal.</p><button type="button" class="secondary hub-danger" id="account-delete">Delete account</button></details>
   </section></div><p id="account-message" role="status"></p><p id="account-role" class="account-role"></p>`);

  const statusEl=document.querySelector('#account-sync-state');if(statusEl)renderSyncState(statusEl);
  document.querySelector('#account-pause-sync')?.addEventListener('click',()=>{
   const next=!paused;try{localStorage.setItem(pauseKey,String(next));}catch{message('Could not save the device preference.');return;}
   paused=next;cloudText=paused?PAUSED:'Checking cloud…';
   const b=document.querySelector('#account-pause-sync');if(b)b.textContent=paused?'Resume notebook sync':'Pause notebook sync';
   if(statusEl)renderSyncState(statusEl);onStatus();if(!paused)void sync?.sync({force:true,manual:true});
  });
  const usageDetails=document.querySelector('#account-sync-usage');
  usageDetails?.addEventListener('toggle',()=>{if(usageDetails.open)renderUsage();});
  Accounts.role().then(r=>{const el=document.querySelector('#account-role');if(el)el.textContent=r==='admin'?'Access: Administrator':'';}).catch(()=>{});
  document.querySelector('#account-export').onclick=exportNotebook;
  document.querySelector('#account-import').onclick=()=>run(importLegacy);
  document.querySelector('#account-form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);run(async()=>{const updates={};if(f.get('email')!==Accounts.user.email)updates.email=f.get('email');if(f.get('password')){if(!f.get('current_password'))throw Error('Enter your current password. Use the reset email if you do not have one.');updates.password=f.get('password');updates.current_password=f.get('current_password');}if(!Object.keys(updates).length)return;await Accounts.result(Accounts.client.auth.updateUser(updates,{emailRedirectTo:Accounts.redirectURL()}));message(updates.email?'Confirm the email change using the verification emails.':'Password updated.');e.target.reset();});};
  document.querySelector('#account-delete').onclick=()=>deleteForm().catch(e=>toast(e.message));
 }
 function renderUsage(){
  const target=document.querySelector('#account-sync-usage-text'),usage=sync?.usage;if(!target||!usage)return;
  const format=n=>n<1000?n+' B':n<1000000?(n/1000).toFixed(1)+' KB':(n/1000000).toFixed(2)+' MB';
  const warning=usage.downloadBytes+usage.uploadBytes>=50e6?' · High transfer estimate for this session; investigate large changes or repeated downloads.':'';
  target.textContent='This session: '+usage.metadataReads+' revision checks, '+usage.notebookReads+' notebook downloads, '+usage.writes+' saves, '+usage.receiptConfirmed+'/'+usage.receiptChecks+' verified by small receipts; '+usage.learningReads+' incremental read attempts and '+usage.learningWrites+' incremental write attempts, '+usage.reopenReuse+' reopened from a verified cloud copy. Estimated JSON: '+format(usage.downloadBytes)+' received, '+format(usage.uploadBytes)+' sent. '+usage.failedAttempts+' failed sync attempts; '+usage.pausedChecks+' automatic/manual checks skipped during a pause.'+warning+' Not a billing meter; excludes compression, other services and requests outside notebook sync.';
 }
 function retryNote(){
  const pause=sync?.retry;if(!pause)return '';
  const kind=pause.kind==='quota'?'The notebook cloud service reported a usage or rate limit.':pause.kind==='access'?'The notebook cloud service rejected access.':'The notebook cloud service did not respond successfully.';
  const until=new Date(pause.until).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
  return kind+' Automatic checks are paused until '+until+'; your notebook remains on this device.';
 }
 async function retryNow(){
  if(!sync)throw Error('Cloud sync is unavailable.');
  const result=await sync.sync({manual:true});
  if(result?.paused)message('Cloud checks are still paused. Automatic sync will retry later.');
  if(result?.error)throw result.error;
 }
 function renderSyncState(el){
  if(document.querySelector('#account-sync-usage')?.open)renderUsage();
  const state=typeof cloudText==='string'?cloudText:'';
  el.dataset.tone=conflicts||state==='Cloud conflict · review in My Account'||state==='Saving failed – retry required'||state==='Saved locally · cloud retry needed'?'attention':state==='Saved to cloud'?'good':'neutral';
  if(state==='Reload needed · newer saved notebook'){el.dataset.tone='attention';el.innerHTML='<strong>Reload to recover newer writing</strong><p>A newer notebook copy was saved on this device. Cloud sync is paused to protect it. Reload Ringbound before continuing.</p>';return;}
  if(paused){el.innerHTML='<strong>Notebook sync paused on this device</strong><p>Your changes stay local until you resume. Google and private backups can work independently.</p>';return;}
  if(conflicts||state==='Cloud conflict · review in My Account'){
   el.innerHTML='<strong>Some changes need attention</strong><p>Changes on this device and in the cloud differ. Choose which version to keep for each item.</p>';
   if(sync?.usage.retryActive){const note=document.createElement('p');note.className='scratch-note';note.textContent=retryNote();el.append(note);}
   if(conflicts){el.insertAdjacentHTML('beforeend','<div class="account-controls"><button class="secondary" id="account-conflict-summary">Sync Summary</button><button class="secondary" id="account-conflicts">Review Changes</button></div>');el.querySelector('#account-conflict-summary').onclick=conflictSummary;el.querySelector('#account-conflicts').onclick=review;}
   return;
  }
  if(state==='Saving failed – retry required'||state==='Saved locally · cloud retry needed'){
   el.innerHTML='<strong>Some changes need attention</strong><p>Your changes remain on this device, but could not be confirmed in the cloud.</p><p class="scratch-note" id="account-retry-note"></p><button class="secondary" id="account-sync-retry">Try Again</button>';
   el.querySelector('#account-retry-note').textContent=state==='Saved locally · cloud retry needed'?retryNote():'';
   el.querySelector('#account-sync-retry').onclick=()=>run(retryNow);return;
  }
  if(Accounts.localOnlyAuth){el.innerHTML='<strong>Notebook saved on this device</strong><p>The account service is temporarily unavailable. Cloud sync will resume when authentication is restored.</p>';return;}
  if(state==='local'){el.innerHTML='<strong>Notebook is saved on this device</strong><p class="scratch-note">Sign in to sync changes across devices.</p>';return;}
  if(state==='New account · import or start writing'){el.innerHTML='<strong>Cloud notebook not created yet</strong><p class="scratch-note">Start writing or import a notebook to create it.</p>';return;}
  if(state==='Changes waiting for editor'){
   el.innerHTML='<strong>Changes waiting to sync</strong><p>Your saved changes remain on this device. Ringbound will merge cloud changes when you finish editing.</p>';return;
  }
  if(state==='Offline – changes pending'){
   el.innerHTML='<strong>Offline · saved on this device</strong><p>Cloud synchronisation will resume when you reconnect.</p>';return;
  }
  if(state==='Saved to cloud'){
   const when=lastConfirmed?`<p class="scratch-note">Last confirmed cloud save: ${esc(lastConfirmed.toLocaleString())}</p>`:'';
   el.innerHTML=`<strong>Everything is up to date</strong>${when}`;return;
  }
  const labels={'checking':'Checking cloud…','Checking cloud…':'Checking cloud…','Saved locally · cloud pending':'Changes waiting to sync','Cloud save pending':'Changes waiting to sync','Saving…':'Changes waiting to sync','Another device changed this notebook · retrying':'Retrying sync…','Cloud busy · retry shortly':'Waiting to retry sync…'};
  el.innerHTML=`<strong>${esc(labels[state]||'Cloud sync not confirmed')}</strong>`;
 }
 async function deleteForm(){
  openModal('Delete account',`<p>Export your notebook first. This permanently deletes your live cloud account and clears its private copies on this device. Other devices may still hold offline copies. Files and backups in your own cloud, exported files, and legacy guest notebooks are retained.</p><button class="secondary" id="delete-export">Export notebook</button><form id="account-form"><label>Type DELETE<input name="confirmation" required pattern="DELETE" autocomplete="off"></label><label>Password<input name="password" type="password" required autocomplete="current-password"></label><p>Google-only account? Use a password reset email first to set a password.</p><div id="account-captcha"></div><p id="account-message" role="status"></p><button class="primary" type="submit">Delete account permanently</button></form>`);
  document.querySelector('#delete-export').onclick=exportNotebook;
  let captchaToken='';if(accountConfig.captchaSiteKey){await loadCaptcha();window.turnstile.render('#account-captcha',{sitekey:accountConfig.captchaSiteKey,callback:token=>captchaToken=token});}
  document.querySelector('#account-form').onsubmit=e=>{e.preventDefault();run(async()=>{
   const f=new FormData(e.target);if(f.get('confirmation')!=='DELETE')return;
   // Do not freeze editing until credentials have been checked by the backend.
   const {error}=await Accounts.client.functions.invoke('delete-account',{body:{password:f.get('password'),captchaToken}});
   if(error)throw Error('Account was not deleted. '+error.message);
   stopped=true;sync.stop();
   let cleanupWarning=false;try{markDeviceAccountDeleted(bootId);}catch{cleanupWarning=true;}
   try{const stopping=lock({deleting:true});const settled=await Promise.allSettled([finishLocal(),stopping]);cleanupWarning||=settled.some(r=>r.status==='rejected');}catch{cleanupWarning=true;}
   try{
    const outcome=await eraseAccountDeviceData(bootId);cleanupWarning||=!outcome.complete;
   }catch{cleanupWarning=true;}
   if(cleanupWarning)alert('Your cloud account was deleted, but some copies on this device could not be cleared. Close other Ringbound tabs and remove this site’s data if needed. Clearing site data also removes other local notebooks on this browser, so export those first.');
   await Accounts.client.auth.signOut({scope:'local'});location.reload();
  });};
 }
 let importing=false;
 async function importLegacy(){
  const review=captureImportReview();
  const raw=localStorage.getItem(scopeKey(null));if(!raw)throw Error('No legacy notebook on this origin. Export from the old site, then use the file import option below.');
  await importData(JSON.parse(raw),review);
 }
 async function importData(data,review=captureImportReview()){
  if(importing)throw Error('An import is already in progress.');
  importing=true;
  const current=()=>active()&&Accounts.user?.id===bootId&&importReviewCurrent(review);
  const requireCurrent=()=>{if(!current())throw Error('Notebook changed. Reload and review before importing.');};
  try{
   requireCurrent();validateBackup(data);
   if(!confirm('This replaces any unsynced writing in this account. Import into this account? Download and keep the recovery export first. Import is allowed only before this account has a cloud notebook.'))return;
   requireCurrent();
   // Download the notebook being replaced, never a second copy of the import.
   const {_cloud,...previous}=structuredClone(getState());
   downloadJSON(previous,'unbound-before-account-import.json');
   const recovered=structuredClone(data);validateBackup(recovered);
   const hash=await fingerprint(data);if(hash!==await fingerprint(recovered))throw Error('Recovery export roundtrip failed.');
   requireCurrent();
   if(!await snapshot())throw Error('Could not confirm the local recovery copy. No import attempted.');
   requireCurrent();
   const {session}=await Accounts.result(Accounts.client.auth.getSession());
   requireCurrent();
   if(session?.user?.id!==bootId||!session.access_token)throw Error('Notebook account changed. No import attempted.');
   const bearer=session.access_token;
   const verified=await Accounts.result(Accounts.client.auth.getUser(bearer));
   requireCurrent();
   if(verified?.user?.id!==bootId)throw Error('Notebook account changed. No import attempted.');
   const content=cloudContent(recovered),requestId=crypto.randomUUID();
   // Bind the request and its readback to the server-verified original token.
   // A mutable SDK session may refresh or change owners between asynchronous steps.
   const api=new URL('/rest/v1/',accountConfig.supabaseUrl);
   const headers={apikey:accountConfig.supabasePublishableKey,Authorization:'Bearer '+bearer,'Content-Type':'application/json'};
   async function request(path,options={}){
    const controller=new AbortController(),deadline=setTimeout(()=>controller.abort(),20000);
    try{
     const response=await fetch(new URL(path,api),{...options,headers,cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
     if(!response.ok)throw Error('Cloud import was not confirmed');
     return await response.json();
    }catch{throw Error('Cloud import was not confirmed. Your previous local recovery copy was retained. Check cloud sync before retrying.');}
    finally{clearTimeout(deadline);}
   }
   const saved=await request('rpc/save_notebook',{method:'POST',body:JSON.stringify({p_data:storedContent(content),p_expected_revision:0,p_request_id:requestId,p_import_hash:hash})});
   if(Number(saved?.revision)!==1)throw Error('Cloud import was not confirmed. Previous local writing was retained.');
   if(!current())throw Error('Cloud import may have completed, but local writing changed. Reload before reviewing cloud sync.');
   const receipt=await request('notebooks?select=revision,last_request&user_id=eq.'+encodeURIComponent(bootId)+'&limit=1');
   if(!Array.isArray(receipt)||receipt.length!==1||Number(receipt[0].revision)!==1||receipt[0].last_request!==requestId)throw Error('Cloud import receipt did not match. Previous local writing was retained.');
   requireCurrent();
   await commitReviewedCloud(storedContent(content),{revision:1,base:content},review);
   if(active()&&Accounts.user?.id===bootId)message('Imported. Original legacy notebook retained.');
  }finally{importing=false;}
 }
 function conflictSummary(){
  const pending=conflicts;if(!pending)return;
  const count=value=>Number.isSafeInteger(value)&&value>=0?value:'unavailable';
  const build=new URL(document.querySelector('script[src*="app.js"]')?.src||location.href).searchParams.get('v')||'unknown';
  const groups=notebookConflictSummary(pending.conflicts);
  const info=['Ringbound notebook sync summary',`App: ${build}`,`Device revision: ${count(getState()._cloud?.revision)}`,`Cloud revision: ${count(pending.revision)}`,`Conflicting fields: ${pending.conflicts.length}`,...groups.map(([label,total])=>label+': '+total)].join('\n');
  openModal('Notebook sync summary','<p>This check does not change your notebook. The report only includes counts and revision numbers. It omits titles, writing, budget amounts and account details.</p><label>Report<textarea id="account-share-summary" rows="9" readonly data-no-writing-tools></textarea></label><p id="account-summary-copy-status" role="status"></p><div class="account-controls"><button type="button" class="secondary" id="account-summary-back">Back to My Account</button><button type="button" class="primary" id="account-copy-summary">Copy summary</button></div>');
  const report=document.querySelector('#account-share-summary');report.value=info;
  document.querySelector('#account-summary-back').onclick=()=>show().catch(e=>toast(e.message));
  document.querySelector('#account-copy-summary').onclick=async()=>{
   const note=document.querySelector('#account-summary-copy-status');
   try{await navigator.clipboard.writeText(report.value);if(note)note.textContent='Summary copied.';}
   catch{report.focus();report.select();if(note)note.textContent='Copy the selected summary.';}
  };
 }
 function review(){
  const pending=conflicts;if(!pending||!active())return;const atReview=captureImportReview();
  openModal('Review cloud conflict',`<p>Export first if you need a separate recovery copy. Choose each field explicitly.</p><form id="account-review">${pending.conflicts.map((c,i)=>`<fieldset><legend>${esc(c.path.join(' / '))}</legend><label><input type="radio" name="c${i}" value="local" required> This device <pre>${esc(JSON.stringify(c.local??'(deleted)'))}</pre></label><label><input type="radio" name="c${i}" value="remote"> Cloud <pre>${esc(JSON.stringify(c.remote??'(deleted)'))}</pre></label></fieldset>`).join('')}<p id="account-review-status" role="status"></p><button class="primary" type="submit">Apply choices</button></form>`);
  const form=document.querySelector('#account-review'),submit=form.querySelector('button[type=submit]'),status=form.querySelector('#account-review-status');
  let applying=false;
  const acceptable=()=>active()&&Accounts.user?.id===bootId&&conflicts===pending&&form.isConnected&&document.querySelector('#modal')?.open;
  form.onsubmit=async e=>{
   e.preventDefault();if(applying)return;
   if(!acceptable()||!importReviewCurrent(atReview)){status.textContent='Writing or cloud review changed. Reload before reviewing again.';submit.disabled=true;return;}
   const values=new FormData(form),data=structuredClone(pending.data);
   for(let i=0;i<pending.conflicts.length;i++){
    const choice=values.get('c'+i);if(!['local','remote'].includes(choice))return;
    resolveConflict(data,pending.conflicts[i],choice);
   }
   applying=true;submit.disabled=true;
   try{
    await commitReviewedCloud(storedContent(data),{revision:pending.revision,base:pending.base},atReview,acceptable);
    if(active()&&Accounts.user?.id===bootId){conflicts=null;closeModal();render();void sync.sync();}
   }catch(error){
    if(form.isConnected)status.textContent='Your reviewed choice was not applied. '+error.message;
    // A stale copy must be re-opened rather than submitted again.
    if(form.isConnected&&acceptable()&&importReviewCurrent(atReview))submit.disabled=false;
   }finally{applying=false;}
  };
 }
 window.addEventListener('ringbound-auth-scope-invalidated',()=>{stopped=true;sync?.stop();lock();});
 if(Accounts.client){Accounts.client.auth.onAuthStateChange((event,session)=>{
  if(event==='INITIAL_SESSION')return;
  if((session?.user?.id||null)!==bootId){stopped=true;sync?.stop();lock();setTimeout(()=>location.reload(),0);return;}
  if(event==='TOKEN_REFRESHED'&&bootId&&!paused&&!Accounts.localOnlyAuth)setTimeout(()=>void sync?.sync(),0);
  if(event==='PASSWORD_RECOVERY'){setTimeout(recoveryForm,0);}
 });}
 function recoveryForm(){
  openModal('Choose a new password','<form id="account-form"><label>New password<input name="password" type="password" minlength="12" autocomplete="new-password" required></label><p id="account-message" role="status"></p><button class="primary" type="submit">Save password</button></form>');
  document.querySelector('#account-form').onsubmit=e=>{e.preventDefault();run(async()=>{await Accounts.result(Accounts.client.auth.updateUser({password:new FormData(e.target).get('password')}));closeModal();toast('Password updated.');});};
 }
 // Empty accounts are not uploaded automatically before the owner has a chance
 // to import their legacy data. Explicit Sync Now can create an empty notebook.
 const ready=sync&&!paused?sync.sync():Promise.resolve();
 if(sync){const check=()=>paused?Promise.resolve():sync.sync();
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check();});
  window.addEventListener('online',check);
  window.addEventListener('pageshow',event=>{if(event.persisted)check();});
  window.addEventListener('focus',check);
  let editorTimer;
  const afterEditor=()=>{
   clearTimeout(editorTimer);
   editorTimer=setTimeout(()=>{
    if(presses.size||editing())return;
    sync.flushRender();
    if(cloudText==='Changes waiting for editor'||sync.stage==='incoming tasks waiting for editor'||sync.stage==='cookbook waiting for editor')check();
   },0);
  };
  document.addEventListener('pointerdown',event=>presses.add(event.pointerId),true);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,event=>{presses.delete(event.pointerId);afterEditor();},true);
  window.addEventListener('blur',()=>presses.clear());
  document.addEventListener('focusout',afterEditor);
  document.querySelector('#modal').addEventListener('close',afterEditor);
  timer=setInterval(()=>{if(document.visibilityState==='visible')check();},20000);}
 window.addEventListener('storage',e=>{if(e.key===pauseKey){paused=e.newValue==='true';cloudText=paused?PAUSED:'Checking cloud…';onStatus();if(!paused&&!stopped)void sync?.sync();}});
 if(Accounts.recovery)setTimeout(recoveryForm,0);
 const file=document.createElement('input');file.type='file';file.accept='.json,.json.gz,.gz,application/json,application/gzip';file.hidden=true;document.body.append(file);
 file.onchange=()=>run(async()=>{const f=file.files[0];if(!f)return;const review=captureImportReview();try{const record=await readBackupValue(f);const data=backupData(record);await importData(record?.format===RECOVERY_FORMAT?validationNotebook(data,empty()):data,review);}finally{file.value='';}});
 // Attach file-import button whenever the account panel is opened.
 const observer=new MutationObserver(()=>{const button=document.querySelector('#account-import');if(button&&!document.querySelector('#account-import-file')){const extra=document.createElement('button');extra.id='account-import-file';extra.className='secondary';extra.textContent='Import legacy export file';extra.onclick=()=>file.click();button.after(extra);}});observer.observe(document.querySelector('#modal-content'),{childList:true,subtree:true});
 return {ready,show,check:()=>paused?Promise.resolve():sync?.sync(),refresh:()=>paused?Promise.resolve():sync?.sync({force:true,manual:true}),cloudChecked:()=>!!sync?.checked,queue:()=>{if(!stopped&&bootId&&!paused)sync?.queue();},active,cloudStatus:()=>cloudText,lastConfirmedSync:()=>active()&&lastConfirmed?lastConfirmed.toISOString():null,syncStage:()=>sync?.stage};
}
function downloadJSON(data,name){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function loadCaptcha(){if(window.turnstile)return;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';s.onload=resolve;s.onerror=()=>reject(Error('Could not load sign-in verification.'));document.head.append(s);});}
