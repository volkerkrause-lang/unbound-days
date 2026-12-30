// Development-only, read-only owner view. No private progress or personal
// identifiers are packaged in source or static assets.
import {validateAdminSummary} from '../lib/admin-summary.js';
const origin='https://unbound-development.pages.dev';
const objectKey='owner-private/launch-progress-v1.json';
const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const reply=(status,value={})=>Response.json(value,{status,headers});
const validText=(value,max)=>typeof value==='string'&&value.length>0&&value.length<=max;
export function validateProgress(value){
 if(!value||value.schema!==1||!validText(value.updatedAt,40)||!Number.isFinite(Date.parse(value.updatedAt))||!validText(value.version,32)||!Number.isSafeInteger(value.tests)||value.tests<0||!Array.isArray(value.items)||!value.items.length||value.items.length>300)return null;
 const ids=new Set(),items=[];
 for(const item of value.items){
  if(!item||!validText(item.id,80)||ids.has(item.id)||!validText(item.category,80)||!validText(item.title,240)||!['passed','testing','pending','blocked'].includes(item.status)||!(item.detail===undefined||typeof item.detail==='string'&&item.detail.length<=600))return null;
  ids.add(item.id);items.push({id:item.id,category:item.category,title:item.title,status:item.status,detail:item.detail||''});
 }
 const admin=value.admin===undefined?undefined:validateAdminSummary(value.admin);if(admin===null)return null;
 return {schema:1,updatedAt:value.updatedAt,version:value.version,tests:value.tests,items,...(admin?{admin}:{})};
}
export function createOwnerProgress({fetcher=fetch,now=Date.now}={}){
 const limits=new Map();
 function allowed(req){
  const ip=req.headers.get('CF-Connecting-IP')||'local',time=now();
  for(const [k,v] of limits)if(v.until<=time)limits.delete(k);
  if(!limits.has(ip)&&limits.size>=2000)return false;
  const item=limits.get(ip)||{count:0,until:time+60000};item.count++;limits.set(ip,item);return item.count<=12;
 }
 return async ({request,env})=>{
  const url=new URL(request.url);
  const clientIds=String(env?.RINGBOUND_OWNER_GOOGLE_CLIENT_IDS||env?.RINGBOUND_GOOGLE_CLIENT_ID||'').split(',').map(id=>id.trim()).filter(id=>/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(id));
  if(url.origin!==origin||url.pathname!=='/api/owner-progress'||url.search||env?.RINGBOUND_OWNER_PROGRESS_ENABLED!=='true'||!validText(env.RINGBOUND_OWNER_EMAIL,254)||!env.RINGBOUND_AUDIO||!clientIds.length)return reply(404);
  if(request.method!=='POST')return reply(405);
  if(request.headers.get('Origin')!==origin||(request.headers.has('Sec-Fetch-Site')&&request.headers.get('Sec-Fetch-Site')!=='same-origin'))return reply(404);
  const token=request.headers.get('Authorization')?.match(/^Bearer ([^\s]{1,8192})$/)?.[1];
  if(!token)return reply(404);
  if(!allowed(request))return reply(429);
  try{
   // Verify against Google, rather than trusting a local profile, email header,
   // browser storage or caller-supplied account ID. Never retain or log tokens.
   const verified=await fetcher('https://www.googleapis.com/oauth2/v3/userinfo',{headers:{Authorization:'Bearer '+token},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!verified.ok)return reply(404);
   const identity=await verified.json();
   if(identity.email_verified!==true||!validText(identity.sub,128)||typeof identity.email!=='string'||identity.email.toLowerCase()!==env.RINGBOUND_OWNER_EMAIL.trim().toLowerCase()||(env.RINGBOUND_OWNER_GOOGLE_SUB&&identity.sub!==env.RINGBOUND_OWNER_GOOGLE_SUB))return reply(404);
   // An access token issued to a different OAuth application must not grant
   // access even if its userinfo identifies the owner. Google accepts a
   // form POST here; never put the access token in the URL or query logs.
   const audience=await fetcher('https://oauth2.googleapis.com/tokeninfo',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({access_token:token}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!audience.ok)return reply(404);
   const claims=await audience.json();
   if(!clientIds.includes(claims.aud)||claims.sub!==identity.sub||!Number.isFinite(Number(claims.expires_in))||Number(claims.expires_in)<1)return reply(404);
   const item=await env.RINGBOUND_AUDIO.get(objectKey);
   if(!item||item.size>196608)return reply(503,{available:true});
   const data=validateProgress(await item.json());
   return data?reply(200,{available:true,...data,verifiedAdminAt:new Date(now()).toISOString()}):reply(503,{available:true,verifiedAdminAt:new Date(now()).toISOString()});
  }catch{return reply(404);}
 };
}
export const onRequest=createOwnerProgress();
