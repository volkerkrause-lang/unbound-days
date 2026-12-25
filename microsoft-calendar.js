// A deliberately read-only Microsoft Graph adapter. No event copies are added
// to the notebook, no tokens are sent to Supabase/Drive, and Google is untouched.
// Browser tab sessions are scoped to the current Unbound notebook.
import {dateKey,addDays} from './calendar.js?v=0.4.395';

const AUTH='https://login.microsoftonline.com/common/oauth2/v2.0/';
const GRAPH='https://graph.microsoft.com/v1.0/';
export const MICROSOFT_SCOPES='offline_access Calendars.ReadBasic';
const PENDING='unbound-microsoft-calendar-pending-v1';
const SESSION='unbound-microsoft-calendar-session-v1';
const CLIENT='unbound-microsoft-calendar-client-v1';
const TTL=5*60_000;
const MAX_PAGES=80;
export const validMicrosoftClientId=v=>/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v||''));
const callbackURL=href=>new URL('microsoft-calendar-return.html',new URL('./',href)).href;
const parse=(storage,key)=>{try{return JSON.parse(storage.getItem(key)||'null')}catch{return null}};
const store=(storage,key,value)=>storage.setItem(key,JSON.stringify(value));
const pad=v=>String(v).padStart(2,'0');
const time=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const isoDay=/^\d{4}-\d{2}-\d{2}$/;
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const random=(crypto,n)=>b64url(crypto.getRandomValues(new Uint8Array(n)));
export async function createMicrosoftAuthorization({clientId,scope,href,crypto=globalThis.crypto,now=Date.now()}){
 if(!validMicrosoftClientId(clientId))throw Error('Enter the registered Microsoft application ID first.');
 if(!scope)throw Error('Open a notebook before connecting Microsoft.');
 const verifier=random(crypto,48),state=random(crypto,32),redirect=callbackURL(href);
 const challenge=b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const pending={clientId,scope,state,verifier,redirect,created:now};
 const url=new URL(AUTH+'authorize');
 url.search=new URLSearchParams({client_id:clientId,response_type:'code',redirect_uri:redirect,response_mode:'fragment',scope:MICROSOFT_SCOPES,state,code_challenge:challenge,code_challenge_method:'S256',prompt:'select_account'}).toString();
 return {url:url.href,pending};
}
function safeGraphURL(path){
 const u=new URL(path,GRAPH);
 if(u.origin!=='https://graph.microsoft.com'||!u.pathname.startsWith('/v1.0/')||u.username||u.password)throw Error('Unexpected Microsoft Calendar response.');
 return u.href;
}
export function safeOutlookURL(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&['outlook.live.com','outlook.office.com','outlook.office365.com','outlook.cloud.microsoft'].includes(u.hostname)?u.href:''}catch{return ''}
}
const tokenData=(json,old,now)=>{
 if(typeof json.access_token!=='string'||!json.access_token||!Number.isFinite(Number(json.expires_in)))throw Error('Microsoft did not return a calendar session.');
 if(!String(json.scope||'').split(/\s+/).some(s=>/^(?:https:\/\/graph\.microsoft\.com\/)?Calendars\.ReadBasic$/i.test(s)))throw Error('Microsoft Calendar access was not granted.');
 return {accessToken:json.access_token,refreshToken:typeof json.refresh_token==='string'?json.refresh_token:(old?.refreshToken||''),expiresAt:now+Math.max(0,Number(json.expires_in))*1000};
};
async function requestToken(fetcher,body){
 const r=await fetcher(AUTH+'token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(body),cache:'no-store',credentials:'omit'});
 let j={};try{j=await r.json()}catch{}
 if(!r.ok)throw Error(r.status===400?'Microsoft sign-in expired or was refused. Reconnect to continue.':'Microsoft sign-in could not complete. Try again.');
 return j;
}
export async function finishMicrosoftAuthorization({fragment,storage,href,fetcher=fetch,now=Date.now()}){
 const p=parse(storage,PENDING);storage.removeItem(PENDING);
 const q=new URLSearchParams(String(fragment||'').replace(/^#/, ''));
 if(!p||!p.state||q.get('state')!==p.state||p.redirect!==new URL(href).href.split('#')[0]||now-p.created>10*60_000||now<p.created||!validMicrosoftClientId(p.clientId)||typeof p.scope!=='string'||!p.scope||typeof p.verifier!=='string')throw Error('Microsoft connection was not started in this notebook. Return and try again.');
 if(q.get('error')||!q.get('code'))throw Error('Microsoft Calendar was not connected. Consent was cancelled or unavailable.');
 const data=await requestToken(fetcher,{client_id:p.clientId,grant_type:'authorization_code',code:q.get('code'),redirect_uri:p.redirect,code_verifier:p.verifier,scope:MICROSOFT_SCOPES});
 const token=tokenData(data,null,now);
 store(storage,SESSION,{scope:p.scope,clientId:p.clientId,token,selected:null,redirect:p.redirect});
 return true;
}
// Graph returns timestamps in UTC when requested. For all-day events we
// convert back to the original event zone to retain its calendar dates.
const WINDOWS_ZONES={'GMT Standard Time':'Europe/London','W. Europe Standard Time':'Europe/Berlin','Central Europe Standard Time':'Europe/Budapest','Central European Standard Time':'Europe/Warsaw','Romance Standard Time':'Europe/Paris','Eastern Standard Time':'America/New_York','Central Standard Time':'America/Chicago','Mountain Standard Time':'America/Denver','Pacific Standard Time':'America/Los_Angeles','Atlantic Standard Time':'America/Halifax','Tokyo Standard Time':'Asia/Tokyo','India Standard Time':'Asia/Kolkata','China Standard Time':'Asia/Shanghai','AUS Eastern Standard Time':'Australia/Sydney','New Zealand Standard Time':'Pacific/Auckland','UTC':'UTC','South Africa Standard Time':'Africa/Johannesburg'};
function graphInstant(value){
 if(!value||typeof value.dateTime!=='string')return null;
 const raw=value.dateTime,utc=/[zZ]|[+-]\d\d:\d\d$/.test(raw)?raw:raw+'Z',d=new Date(utc);
 if(!Number.isFinite(+d)||(!/[zZ]|[+-]\d\d:\d\d$/.test(raw)&&value.timeZone!=='UTC'))return null;
 return d;
}
function originalDay(d,zone){
 try{const f=new Intl.DateTimeFormat('en-CA',{timeZone:WINDOWS_ZONES[zone]||zone||'UTC',year:'numeric',month:'2-digit',day:'2-digit'});const p=Object.fromEntries(f.formatToParts(d).map(v=>[v.type,v.value]));return p.year+'-'+p.month+'-'+p.day}catch{return null}
}
export function normalizeMicrosoftEvent(raw,calendar){
 if(!raw||raw.isCancelled||raw.type==='seriesMaster'||typeof raw.id!=='string'||!raw.id||typeof calendar?.id!=='string')return null;
 const start=graphInstant(raw.start),end=graphInstant(raw.end);
 if(!start||!end||end<start)return null;
 let date,lastDate,endDate,eventTime='',endTime='';
 if(raw.isAllDay){
  date=originalDay(start,raw.originalStartTimeZone);
  const last=originalDay(end,raw.originalEndTimeZone||raw.originalStartTimeZone);
  // Unknown legacy time zones are not silently guessed.
  if(!date||!last||!isoDay.test(date)||!isoDay.test(last)||last<=date)return null;
  lastDate=addDays(last,-1);endDate=lastDate;
 }else{
  date=dateKey(start);endDate=dateKey(end);lastDate=dateKey(new Date(Math.max(+start,+end-1)));eventTime=time(start);endTime=time(end);
 }
 return {id:'microsoft:'+encodeURIComponent(calendar.id)+':'+encodeURIComponent(raw.id),source:'microsoft-calendar',title:String(raw.subject||'Untitled appointment').slice(0,500),date,lastDate,endDate,time:eventTime,endTime,allDay:!!raw.isAllDay,location:String(raw.location?.displayName||'').slice(0,500),notes:'',repeat:'none',category:'personal',reminder:'',microsoft:{calendarId:calendar.id,calendarName:String(calendar.name||'Microsoft Calendar').slice(0,150),ical:typeof raw.iCalUId==='string'?raw.iCalUId:'',url:safeOutlookURL(raw.webLink)}};
}
export function dedupeMicrosoftEvents(events){
 const seen=new Set();
 return events.filter(e=>{
  const key=e.microsoft?.ical?JSON.stringify([e.microsoft.ical,e.date,e.time,e.endDate,e.endTime]):e.id;
  if(seen.has(key))return false;seen.add(key);return true;
 });
}

export function createMicrosoftCalendar({scope,configId='',session=globalThis.sessionStorage,local=globalThis.localStorage,fetcher=fetch,href=()=>location.href,now=()=>Date.now(),navigate=url=>location.assign(url),enabled=()=>true,onChange=()=>{}}={}){
 let currentScope='',generation=0,calendars=[],cache=new Map(),visible=[],flight=null,tokenFlight=null,lastList=0,retryAt=0,problem='';
 const clientKey=()=>CLIENT+':'+scope();
 const getClient=()=>{if(validMicrosoftClientId(configId))return configId;try{const v=local.getItem(clientKey());return validMicrosoftClientId(v)?v:''}catch{return ''}};
 const record=()=>{const s=parse(session,SESSION);return enabled()&&s?.scope===scope()&&s.clientId===getClient()&&(s.selected===null||Array.isArray(s.selected))?s:null};
 function clearMemory(){generation++;cache.clear();visible=[];calendars=[];flight=null;tokenFlight=null;lastList=0;retryAt=0;problem='';}
 function guardScope(){
  const key=scope();
  if(key!==currentScope||!enabled()){clearMemory();currentScope=key;}
  return enabled()&&!!key;
 }
 const active=(g,key)=>enabled()&&generation===g&&scope()===key;
 function status(){
  guardScope();const s=record();
  return {configured:!!getClient(),connected:!!s?.token&&(s.token.expiresAt>now()||!!s.token.refreshToken),calendars:[...calendars],selected:s?.selected||[],error:problem};
 }
 function disconnect(){clearMemory();const s=parse(session,SESSION);if(s?.scope===scope())session.removeItem(SESSION);session.removeItem(PENDING);onChange();}
 function configure(id){
  if(!validMicrosoftClientId(id))throw Error('Use the Microsoft Application (client) ID, not a password or secret.');
  if(record())throw Error('Disconnect the existing Microsoft calendar before changing its app ID.');
  local.setItem(clientKey(),id.trim());clearMemory();
 }
 async function connect(){
  if(!guardScope())throw Error('Open your notebook first.');
  const existing=record();
  if(existing)disconnect();
  const {url,pending}=await createMicrosoftAuthorization({clientId:getClient(),scope:scope(),href:href(),now:now()});
  if(!enabled()||scope()!==pending.scope)throw Error('Notebook changed. Connection cancelled.');
  store(session,PENDING,pending);navigate(url);
 }
 async function token(force=false){
  const s=record();if(!s?.token)throw Error('Connect Microsoft Calendar first.');
  if(!force&&s.token.expiresAt>now()+60_000)return s.token.accessToken;
  if(!s.token.refreshToken){disconnect();throw Error('Microsoft session expired. Reconnect in Settings.');}
  if(tokenFlight)return tokenFlight;
  const key=scope(),g=generation;
  const pending=(async()=>{try{
   const data=await requestToken(fetcher,{client_id:s.clientId,grant_type:'refresh_token',refresh_token:s.token.refreshToken,scope:MICROSOFT_SCOPES,redirect_uri:s.redirect});
   const t=tokenData(data,s.token,now());if(!active(g,key))throw Error('Notebook changed.');
   const latest=record();if(!latest)throw Error('Microsoft disconnected.');
   store(session,SESSION,{...latest,token:t});return t.accessToken;
  }catch(e){if(active(g,key)&&/expired|refused|granted/.test(e.message))disconnect();throw e;}
  finally{if(tokenFlight===pending)tokenFlight=null;}})();
  tokenFlight=pending;return pending;
 }
 async function graph(path,g,key){
  const url=safeGraphURL(path);
  let t=await token();
  const send=token=>fetcher(url,{method:'GET',headers:{Authorization:'Bearer '+token,Prefer:'outlook.timezone="UTC", IdType="ImmutableId"'},cache:'no-store',credentials:'omit'});
  if(!active(g,key))throw Error('Notebook changed.');
  let r=await send(t);
  if(r.status===401){t=await token(true);if(!active(g,key))throw Error('Notebook changed.');r=await send(t);}
  if(r.status===429||r.status===503){
   const header=r.headers?.get('Retry-After'),delay=header&&/^\d+$/.test(header)?Number(header)*1000:120_000;retryAt=now()+Math.max(60_000,Math.min(3600000,delay));throw Error('Microsoft Calendar is temporarily busy. Existing appointments are kept visible.');
  }
  if(!r.ok)throw Error(r.status===403?'Microsoft has not permitted this calendar. Your organisation may require approval.':'Microsoft Calendar could not refresh. Try again later.');
  if(!active(g,key))throw Error('Notebook changed.');return r.json();
 }
 async function pages(path,g,key){
  const all=[];let next=path,count=0;
  while(next){if(++count>MAX_PAGES)throw Error('Microsoft Calendar returned too many pages. Try a smaller calendar selection.');const j=await graph(next,g,key);if(!Array.isArray(j.value))throw Error('Microsoft Calendar returned an unexpected response.');all.push(...j.value);next=j['@odata.nextLink'];}
  return all;
 }
 async function refresh(year,{force=false}={}){
  if(!guardScope()||!record())return false;
  if(!Number.isInteger(year)||year<1900||year>2200||retryAt>now())return false;
  if(flight)return flight;
  const prev=cache.get(year),s=record();
  if(!force&&prev?.at>now()-TTL&&lastList>now()-TTL)return false;
  const key=scope(),g=generation;
  const run=(async()=>{try{
    if(force||!lastList||lastList<now()-TTL){
     const raw=await pages('me/calendars?$select=id,name,isDefaultCalendar,canEdit&$top=100',g,key);
     if(!active(g,key))return false;
     calendars=raw.filter(c=>typeof c.id==='string').map(c=>({id:c.id,name:String(c.name||'Calendar').slice(0,150),isDefaultCalendar:!!c.isDefaultCalendar}));
     lastList=now();
     const defaultCalendar=calendars.find(c=>c.isDefaultCalendar)||calendars[0];
     const selected=s.selected===null?(defaultCalendar?[defaultCalendar.id]:[]):s.selected.filter(id=>calendars.some(c=>c.id===id));
     store(session,SESSION,{...record(),selected});
    }
    const selected=record()?.selected||[];
    const start=new Date(year,0,-7).toISOString(),end=new Date(year+1,0,8).toISOString();
    const out=[];let skipped=0;
    for(const calendar of calendars.filter(c=>selected.includes(c.id))){
      const qs=new URLSearchParams({startDateTime:start,endDateTime:end,'$top':'100','$select':'id,subject,start,end,isAllDay,isCancelled,type,location,webLink,iCalUId,originalStartTimeZone,originalEndTimeZone'});
      const records=await pages('me/calendars/'+encodeURIComponent(calendar.id)+'/calendarView?'+qs,g,key);
      for(const raw of records){const event=normalizeMicrosoftEvent(raw,calendar);if(event)out.push(event);else if(!raw.isCancelled&&raw.type!=='seriesMaster')skipped++;}
    }
    if(!active(g,key)||JSON.stringify(selected)!==JSON.stringify(record()?.selected))return false;
    const events=dedupeMicrosoftEvents(out),changed=JSON.stringify(prev?.events||[])!==JSON.stringify(events);
    cache.set(year,{at:now(),events});for(const k of cache.keys())if(Math.abs(k-year)>1)cache.delete(k);
    visible=dedupeMicrosoftEvents([...cache.values()].flatMap(v=>v.events));
    problem=skipped?skipped+' Microsoft appointments could not be interpreted safely. View them in Outlook.':'';
    if(changed)onChange();return changed;
  }catch(e){if(active(g,key))problem=e.message;return false;}
  finally{if(flight===run)flight=null;}})();
  flight=run;return run;
 }
 function choose(ids){
  const s=record();if(!s)return;
  const selected=[...new Set(ids)].filter(id=>calendars.some(c=>c.id===id));
  store(session,SESSION,{...s,selected});generation++;cache.clear();visible=[];flight=null;tokenFlight=null;onChange();
 }
 function events(){if(!guardScope()||!visible.length||!record())return [];return visible;}
 return {status,configure,connect,disconnect,refresh,choose,events,configuredClient:getClient,redirectURI:()=>callbackURL(href())};
}
