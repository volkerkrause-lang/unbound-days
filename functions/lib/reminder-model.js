// Shared private delivery projection. Notebook events remain the source of truth.
import {reminderInstant,reminderLocalParts,addDays,eventOnDate} from '../../calendar.js';
export const reminderIdOk=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
export const dayOk=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
export const timeOk=v=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export const zoneOk=z=>{try{return typeof z==='string'&&z.length<=100&&Boolean(new Intl.DateTimeFormat('en',{timeZone:z}).resolvedOptions().timeZone)}catch{return false}};
const repeats=['none','daily','weekly','monthly','yearly'];
const keyOk=(s,n)=>typeof s==='string'&&new RegExp('^[A-Za-z0-9_-]{'+n+'}$').test(s);
export function validateSubscription(raw){
 if(!raw||typeof raw.endpoint!=='string'||raw.endpoint.length>2600||!keyOk(raw.keys?.p256dh,87)||!keyOk(raw.keys?.auth,22))throw Error('Invalid subscription');
 const u=new URL(raw.endpoint);
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)throw Error('Invalid subscription endpoint');
 const h=u.hostname;
 const supported=(h==='fcm.googleapis.com'&&u.pathname.startsWith('/fcm/send/'))||
 (h==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/'))||
 (h==='web.push.apple.com'&&u.pathname.length>2)||
 (/^[a-z0-9-]+\.notify\.windows\.com$/.test(h)&&u.pathname.length>2);
 if(!supported)throw Error('Unsupported push service');
 return {endpoint:u.href,expirationTime:null,keys:{p256dh:raw.keys.p256dh,auth:raw.keys.auth}};
}
export function validatePreferences(p){
 if(!p||!zoneOk(p.zone)||typeof p.enabled!=='boolean'||typeof p.details!=='boolean'||typeof p.overdue!=='boolean')throw Error('Invalid device preferences');
 if((p.quietStart||p.quietEnd)&&(!timeOk(p.quietStart)||!timeOk(p.quietEnd)||p.quietStart===p.quietEnd))throw Error('Invalid quiet hours');
 return {zone:p.zone,enabled:p.enabled,details:p.details,overdue:p.overdue,quietStart:p.quietStart||'',quietEnd:p.quietEnd||''};
}
export function validateSchedule(r){
 if(!r||!reminderIdOk(r.id)||!dayOk(r.day)||!timeOk(r.time)||!zoneOk(r.zone)||!repeats.includes(r.repeat)||typeof r.enabled!=='boolean')throw Error('Invalid schedule');
 if(!Array.isArray(r.skip)||r.skip.length>600||!r.skip.every(dayOk))throw Error('Invalid occurrence exceptions');
 if(r.until&&!dayOk(r.until))throw Error('Invalid repeat end');
 if(r.title!=null&&(typeof r.title!=='string'||r.title.trim().length>200))throw Error('Invalid notification text');
 const schedule={id:r.id,day:r.day,time:r.time,zone:r.zone,repeat:r.repeat,enabled:r.enabled,skip:[...new Set(r.skip)].sort(),until:r.until||''};
 if(!reminderInstant(schedule.day,schedule.time,schedule.zone))throw Error('Choose a valid date and time');
 return {schedule,title:r.title?.trim()||''};
}
// Earliest valid wall-clock occurrence strictly after the supplied timestamp.
export function nextOccurrence(r,after){
 if(!r.enabled||!Number.isFinite(after))return null;
 const local=reminderLocalParts(after,r.zone).date;
 let day=r.day>local?r.day:local;
 const skip=new Set(r.skip||[]),record={date:r.day,lastDate:r.day,repeat:r.repeat,until:r.until};
 if(r.repeat==='none'&&day!==r.day)return null;
 for(let i=0;i<1500;i++,day=addDays(day,1)){
  if(r.until&&day>r.until)return null;
  if(r.repeat==='none'&&day!==r.day)return null;
  if(skip.has(day)||!eventOnDate(record,day))continue;
  const instant=reminderInstant(day,r.time,r.zone);
  if(Number.isFinite(instant)&&instant>after)return {day,due:instant};
 }
 return null;
}
export function quietDelivery(due,now,p){
 if(!p.enabled||now-due>86400000||(!p.overdue&&now-due>=120000))return null;
 const local=reminderLocalParts(now,p.zone),start=p.quietStart,end=p.quietEnd;
 if(!start||!end)return now;
 const wraps=start>end,inside=wraps?(local.time>=start||local.time<end):(local.time>=start&&local.time<end);
 if(!inside)return now;
 if(!p.overdue)return null;
 let day=wraps&&local.time>=start?addDays(local.date,1):local.date;
 let time=end;
 // When quiet hours end in a DST gap, move to the first real minute.
 for(let i=0;i<180;i++){
  const t=reminderInstant(day,time,p.zone);
  if(Number.isFinite(t)&&t>now)return t-due<=86400000?t:null;
  const next=new Date(Date.parse(day+'T'+time+':00Z')+60000).toISOString();
  day=next.slice(0,10);time=next.slice(11,16);
 }
 return null;
}
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const enc=new TextEncoder(),dec=new TextDecoder();
async function key(raw){if(!keyOk(raw,43)||bytes(raw).length!==32)throw Error('Missing encryption key');return crypto.subtle.importKey('raw',bytes(raw),'AES-GCM',false,['encrypt','decrypt'])}
export async function seal(value,secret,context){const iv=crypto.getRandomValues(new Uint8Array(12)),k=await key(secret),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(context)},k,enc.encode(JSON.stringify(value)));return b64(iv)+'.'+b64(new Uint8Array(cipher))}
export async function unseal(value,secret,context){const parts=value.split('.');if(parts.length!==2)throw Error('Invalid encrypted record');const k=await key(secret),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(parts[0]),additionalData:enc.encode(context)},k,bytes(parts[1]));return JSON.parse(dec.decode(plain))}
export async function hash(value){return b64(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value))))}
