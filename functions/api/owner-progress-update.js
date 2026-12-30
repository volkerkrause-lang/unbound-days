// Machine-signed, dev-only update of exactly one private checklist object.
// No write capability is exposed to the browser, no secrets in this source.
import {validateProgress} from './owner-progress.js';
const origin='https://unbound-development.pages.dev',path='/api/owner-progress-update',key='owner-private/launch-progress-v1.json';
const maximum=196608,enc=new TextEncoder();
const reply=(status,value={})=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
export function signedProgressBytes(stamp,body){
 const prefix=enc.encode('ringbound-owner-progress-v1\nPUT\n'+origin+path+'\n'+stamp+'\n');
 const bytes=new Uint8Array(prefix.length+body.length);bytes.set(prefix);bytes.set(body,prefix.length);return bytes;
}
async function readBounded(req,timeoutMs){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||'')||Number(req.headers.get('Content-Length'))>maximum||!req.body)throw Error('invalid');
 const buffer=new Uint8Array(maximum),reader=req.body.getReader();let offset=0,expired=false;
 const timer=setTimeout(()=>{expired=true;void reader.cancel().catch(()=>{});},timeoutMs);
 try{while(true){const {done,value}=await reader.read();if(expired)throw Error('timeout');if(done)break;if(offset+value.byteLength>maximum){void reader.cancel().catch(()=>{});throw Error('size');}buffer.set(value,offset);offset+=value.byteLength;}}
 finally{clearTimeout(timer);reader.releaseLock();}
 return buffer.subarray(0,offset);
}
function decodeSignature(s){if(!/^[A-Za-z0-9_-]{86}$/.test(s||''))return null;try{const bytes=Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')+'=='),c=>c.charCodeAt(0));return bytes.length===64?bytes:null;}catch{return null;}}
export function createProgressUpdater({now=Date.now,timeoutMs=3500}={}){
 const limits=new Map();
 function allowed(request){const id=request.headers.get('CF-Connecting-IP')||'local',time=now();for(const [name,v] of limits)if(v.until<=time)limits.delete(name);if(!limits.has(id)&&limits.size>=2000)return false;const value=limits.get(id)||{count:0,until:time+60000};value.count++;limits.set(id,value);return value.count<=8;}
 return async ({request,env})=>{
  const url=new URL(request.url),bucket=env?.RINGBOUND_AUDIO;
  if(url.origin!==origin||url.pathname!==path||url.search||env?.RINGBOUND_OWNER_PROGRESS_ENABLED!=='true'||!bucket||!env.RINGBOUND_OWNER_PROGRESS_WRITE_JWK||request.method!=='PUT'||request.headers.has('Origin')||request.headers.has('Sec-Fetch-Site'))return reply(404);
  const sig=decodeSignature(request.headers.get('X-Ringbound-Progress-Signature')),stamp=request.headers.get('X-Ringbound-Progress-Time'),time=Date.parse(stamp||'');
  if(!sig||!stamp||!Number.isFinite(time)||new Date(time).toISOString()!==stamp||Math.abs(now()-time)>300000)return reply(404);
  if(!allowed(request))return reply(429);
  let body,next;
  try{
   const jwk=JSON.parse(env.RINGBOUND_OWNER_PROGRESS_WRITE_JWK);
   if(jwk.kty!=='EC'||jwk.crv!=='P-256'||jwk.d||typeof jwk.x!=='string'||typeof jwk.y!=='string')return reply(404);
   const publicKey=await crypto.subtle.importKey('jwk',jwk,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
   body=await readBounded(request,timeoutMs);
   if(!await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},publicKey,sig,signedProgressBytes(stamp,body)))return reply(404);
   next=validateProgress(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(body)));
   if(!next||Date.parse(next.updatedAt)>now()+300000)return reply(400);
  }catch{return reply(404);}
  try{
   // The initial object is created through the private owner console. Never
   // create arbitrary keys, restore missing data, delete, or replace corrupt
   // data silently. A conditional write prevents racing older snapshots.
   const previous=await bucket.get(key);
   if(!previous||previous.size>maximum||!previous.etag)return reply(409);
   const old=validateProgress(await previous.json());
   if(!old)return reply(409);
   // A checklist-only update from an older publisher must not erase the private admin snapshot.
   if(old.admin&&!next.admin)next.admin=old.admin;
   if(old.admin&&next.admin&&(Date.parse(next.admin.updatedAt)<Date.parse(old.admin.updatedAt)||(Date.parse(next.admin.updatedAt)===Date.parse(old.admin.updatedAt)&&JSON.stringify(next.admin)!==JSON.stringify(old.admin))))return reply(409);
   const n=Date.parse(next.updatedAt),o=Date.parse(old.updatedAt);
   if(n<o)return reply(409);
   if(n===o)return JSON.stringify(old)===JSON.stringify(next)?reply(200,{updated:false,updatedAt:old.updatedAt,passed:old.items.filter(i=>i.status==='passed').length,total:old.items.length,...(old.admin?{adminUpdatedAt:old.admin.updatedAt}:{})}):reply(409);
   const result=await bucket.put(key,JSON.stringify(next),{onlyIf:{etagMatches:previous.etag},httpMetadata:{contentType:'application/json',cacheControl:'private, no-store'}});
   if(!result)return reply(409);
   return reply(200,{updated:true,updatedAt:next.updatedAt,passed:next.items.filter(i=>i.status==='passed').length,total:next.items.length,...(next.admin?{adminUpdatedAt:next.admin.updatedAt}:{})});
  }catch{return reply(503);}
 };
}
export const onRequest=createProgressUpdater();
