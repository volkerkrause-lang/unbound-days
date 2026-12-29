// Optional first-run setup. This device-only marker contains no credentials
// and never changes notebook data, provider choices or existing permissions.
export const connectionSetupKey=scope=>scope+'-connections-intro-v1';
export function shouldOfferConnections({user,scope,storage,now=Date.now(),blocked=false}){
 if(blocked||!user?.id||!scope||typeof user.created_at!=='string')return false;
 const age=now-Date.parse(user.created_at);
 if(!Number.isFinite(age)||age< -60000||age>48*60*60000)return false;
 try{return storage.getItem(connectionSetupKey(scope))!=='shown';}catch{return false;}
}
export function rememberConnections(scope,storage){
 try{storage.setItem(connectionSetupKey(scope),'shown');return true;}catch{return false;}
}
export function connectionSetupMarkup({calendar=false,tasks=false,drive=false,independent=false,dropbox=false,oneDrive=false,oneDriveAvailable=false,backupProvider='google',message='',escape:s=(value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])))}={}){
 const status=(ready,label)=>'<span class="connection-setup-status'+(ready?' is-ready':'')+'">'+(ready?'✓ ':'○ ')+label+'</span>';
 const googleReady=calendar&&tasks&&independent;
 return `<div class="connection-setup settings-hub">
 <p class="connection-setup-intro">Connect the services you already use. Your notebook works without them, and you can change your choices later.</p>
 <section class="hub-card hub-blue hub-wide">
 <h3>Google Calendar, Tasks &amp; Drive</h3>
 <div class="connection-setup-states">${status(calendar,'Calendar')}${status(tasks,'Tasks')}${status(drive,'Drive')}</div>
 <p class="hub-hint">${googleReady?'Google is connected independently of notebook cloud. Ringbound renews access while your Google permission and this browser’s secure session remain valid.':'Set up Google access directly so appointments and tasks do not depend on Ringbound’s notebook cloud.'}</p>
 ${googleReady&&drive?'':`<div class="hub-actions"><button type="button" class="primary" data-action="connections-google-drive">${googleReady?'Add Google Drive':'Connect Calendar, Tasks &amp; Drive'}</button>${googleReady?'':'<button type="button" class="secondary" data-action="connections-google-only">Calendar &amp; Tasks only</button>'}</div>`}
 <p class="hub-hint">Drive access is limited to files used by Ringbound. It supports private attachments, desk photos and notebook copies. ${backupProvider==='dropbox'?'Your existing Dropbox backup choice will not change.':'Drive copies use your existing notebook backup settings.'}</p>
 <p class="hub-hint">You will approve the connection with Google. Use the same account on each device; a new device may need its own approval.</p>
 <p data-connection-setup-status role="status" class="hub-hint">${s(message)}</p>
 </section>
 <section class="hub-card hub-green hub-wide"><h3>Your own storage</h3>
 <p class="hub-hint">Your working notebook saves on this device. Keep private photos and files in your own cloud wherever supported. Local-only files need an off-device copy to be available elsewhere.</p>
 <div class="hub-actions"><button type="button" class="secondary" data-action="protect-storage">Protect device storage</button><button type="button" class="secondary" data-action="private-save-google" ${drive?'':'disabled'}>Save private copy to Drive</button><button type="button" class="secondary" data-action="private-connect-dropbox">${dropbox?'Dropbox connected · manage':'Connect Dropbox'}</button><button type="button" class="secondary" data-action="private-connect-onedrive" ${oneDriveAvailable?'':'disabled'}>${oneDrive?'OneDrive connected · manage':'Connect OneDrive'}</button></div>
 <p class="hub-hint">For desk photographs, enable “Sync my desk photographs” in Choose Desktop on each device. Drive, Dropbox and OneDrive support separate private notebook copies when connected. ${oneDriveAvailable?'':'OneDrive registration is still required. '}Box is not available for notebook backup yet.</p>
 <details class="hub-details"><summary>What stays in Ringbound cloud?</summary><p class="hub-hint">Account access, notebook synchronisation and shared lists still use Ringbound’s current cloud service. Private storage is not yet a replacement for all live notebook sync. Existing photos and files are never moved automatically. Email sharing can use your normal email app; Ringbound does not need access to your inbox for that.</p></details>
 </section>
 <section class="hub-card hub-slate hub-wide"><h3>Device notifications</h3><p class="hub-hint">Choose whether to receive Ringbound reminders when the notebook is closed. On iPhone and iPad, add Ringbound to the Home Screen first.</p><button type="button" class="secondary" data-action="notification-setup">Set up notifications</button></section>
 <div class="modal-footer"><button type="button" class="secondary" data-action="settings">All settings</button><button type="button" class="primary" data-action="close-modal">Done / set up later</button></div></div>`;
}
