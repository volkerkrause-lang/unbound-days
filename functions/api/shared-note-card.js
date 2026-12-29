import { cleanTitle, renderCard } from '../lib/shared-note-card.js';
import { createPreviewRateLimiter } from '../lib/bounded-rate-limiter.js';

const privacyHeaders={
 'Cache-Control':'private, no-store',
 'X-Content-Type-Options':'nosniff',
 'X-Robots-Tag':'noindex, noarchive',
 'Referrer-Policy':'no-referrer'
};
// This public route is deliberately usable by messaging preview crawlers.
// Limit transient image generation without persisting titles or IPs. These
// are isolated-instance protections, not a distributed commercial quota.
export function createSharedCardHandler({render=renderCard,now=Date.now,clientLimit=60,totalLimit=180,maxClients=5000,maxConcurrent=4}={}){
 const allowClient=createPreviewRateLimiter({limit:clientLimit,windowMs:60000,maxClients,now});
 const allowTotal=createPreviewRateLimiter({limit:totalLimit,windowMs:60000,maxClients:1,now});
 let inFlight=0;
 const fail=(status,message,retry=0)=>new Response(message,{status,headers:{...privacyHeaders,'Content-Type':'text/plain; charset=utf-8',...(retry?{'Retry-After':String(retry)}:{})}});
 return async ({request})=>{
  if(request.method!=='GET')return fail(405,'GET required');
  if(request.url.length>8192)return fail(414,'Invitation preview URL too long');
  // Cloudflare supplies this header; use one conservative shared bucket when
  // no edge identity is available. Never log or persist the address.
  const raw=request.headers.get('CF-Connecting-IP')||'';
  const key=/^[0-9a-fA-F:.]{1,64}$/.test(raw)?raw:'unknown-client';
  if(inFlight>=maxConcurrent)return fail(429,'Invitation preview is busy',1);
  if(!allowClient(key)||!allowTotal('all'))return fail(429,'Too many invitation previews',60);
  const title=cleanTitle(new URL(request.url).searchParams.get('title'));
  inFlight++;
  try{return new Response(await render(title),{headers:{...privacyHeaders,'Content-Type':'image/png'}});}
  catch{return fail(503,'Invitation preview unavailable',5);}
  finally{inFlight--;}
 };
}
export const onRequestGet=createSharedCardHandler();
