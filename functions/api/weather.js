// MET Norway Locationforecast. The upstream request has no user credentials,
// cookies, account identifiers or forwarded browser headers.
const UPSTREAM='https://api.met.no/weatherapi/locationforecast/2.0/compact';
const AGENT='Ringbound/1.0 ringbound.uk support@ringbound.uk';
const MIN_REFRESH=3*60*60*1000, CACHE_LIFETIME=48*60*60*1000;
export function preciseWeatherCoordinate(raw,limit){
 if(typeof raw!=='string'||!/^[-+]?\d+(?:\.\d{1,8})?$/.test(raw))return null;
 const n=Number(raw);if(!Number.isFinite(n)||Math.abs(n)>limit)return null;
 // City/neighbourhood-level forecast; never forward exact GPS coordinates.
 return (Math.round(n*100)/100).toFixed(2);
}
const fail=(code,message,retry=0)=>new Response(JSON.stringify({message}),{status:code,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(retry?{'Retry-After':String(retry)}:{})}});
function refreshAt(headers,now){
 const expires=Date.parse(headers.get('Expires')||'');
 return Math.max(now+MIN_REFRESH,Number.isFinite(expires)?expires:0);
}
function publicCopy(response,now,stale=false){
 const headers=new Headers(response.headers);
 const next=Number(headers.get('X-Ringbound-Refresh-After'));
 headers.set('Cache-Control','private, max-age='+Math.max(0,Math.min(10800,Math.floor((next-now)/1000))));
 headers.set('X-Ringbound-Stale',stale||headers.get('X-Ringbound-Stale')==='1'?'1':'0');
 return new Response(response.body,{status:200,headers});
}
export function createWeatherHandler({fetcher=fetch,cacheProvider=()=>globalThis.caches?.default,clock=()=>Date.now(),pace=1000}={}){
 // State belongs to one Worker isolate; the edge cache is per location/colo.
 // For a public-scale launch enforce the provider's app-wide <20r/s limit
 // centrally, or agree capacity with MET Norway. Keep the beta small.
 let lastUpstream=0,pauseUntil=0;const requests=new Map();
 return async request=>{
  if(request.method!=='GET')return fail(405,'GET required');
  const url=new URL(request.url);
  const origin=request.headers.get('Origin');
  if(origin&&origin!==url.origin)return fail(403,'Origin denied');
  const fetchSite=request.headers.get('Sec-Fetch-Site');if(fetchSite&&fetchSite!=='same-origin'&&fetchSite!=='none')return fail(403,'Cross-site requests denied');
  const lat=preciseWeatherCoordinate(url.searchParams.get('lat'),90),lon=preciseWeatherCoordinate(url.searchParams.get('lon'),180);
  if(lat===null||lon===null||url.searchParams.size!==2)return fail(400,'Choose a valid approximate location');
  const keyUrl=new URL('/api/weather-cache-v1',url.origin);keyUrl.searchParams.set('lat',lat);keyUrl.searchParams.set('lon',lon);
  const cacheKey=new Request(keyUrl),cache=cacheProvider();
  let saved=null;try{saved=await cache?.match(cacheKey)||null;}catch{}
  const now=clock(),validUntil=Number(saved?.headers.get('X-Ringbound-Refresh-After'));
  if(saved&&validUntil>now)return publicCopy(saved,now);
  const key=lat+','+lon;
  if(requests.has(key))return (await requests.get(key)).clone();
  if(now<pauseUntil||(lastUpstream&&now-lastUpstream<pace))return saved?publicCopy(saved,now,true):fail(503,'Forecast temporarily unavailable',Math.max(1,Math.ceil((pauseUntil-now)/1000)));
  lastUpstream=now;
  const job=(async()=>{
   const endpoint=new URL(UPSTREAM);endpoint.searchParams.set('lat',lat);endpoint.searchParams.set('lon',lon);
   const headers=new Headers({'User-Agent':AGENT,'Accept':'application/json'});
   const modified=saved?.headers.get('Last-Modified');if(modified)headers.set('If-Modified-Since',modified);
   try{
    const r=await fetcher(endpoint,{headers,signal:AbortSignal.timeout(12000)});
    if(r.status===429||r.status===403){const retry=Number(r.headers.get('Retry-After'));pauseUntil=now+Math.max(MIN_REFRESH,Number.isFinite(retry)?retry*1000:0);throw Error('Upstream throttled');}
    let body;
    if(r.status===304&&saved)body=await saved.clone().text();
    else if(r.ok){const data=await r.json();if(!Array.isArray(data?.properties?.timeseries)||!data.properties.timeseries.length)throw Error('Invalid forecast');body=JSON.stringify({properties:{meta:data.properties.meta,timeseries:data.properties.timeseries}});}
    else throw Error('Forecast unavailable');
    const next=refreshAt(r.headers,now),h=new Headers({'Content-Type':'application/json','Cache-Control':'public, max-age='+Math.floor(CACHE_LIFETIME/1000),'X-Ringbound-Refresh-After':String(next),'X-Ringbound-Fetched-At':String(now)});
    const lm=r.headers.get('Last-Modified')||modified;if(lm)h.set('Last-Modified',lm);
    if(r.status===203)h.set('X-Ringbound-Weather-Notice','Provider version deprecated');
    const result=new Response(body,{headers:h});
    try{await cache?.put(cacheKey,result.clone());}catch{}
    return publicCopy(result,now);
   }catch{
    pauseUntil=Math.max(pauseUntil,now+MIN_REFRESH);
    if(saved){try{const h=new Headers(saved.headers);h.set('X-Ringbound-Refresh-After',String(Math.max(now+MIN_REFRESH,pauseUntil)));h.set('Cache-Control','public, max-age='+Math.floor(CACHE_LIFETIME/1000));h.set('X-Ringbound-Stale','1');const stale=new Response(await saved.text(),{headers:h});await cache?.put(cacheKey,stale.clone());return publicCopy(stale,now,true);}catch{}}
    return fail(503,'Forecast temporarily unavailable',Math.ceil(MIN_REFRESH/1000));
   }
  })();
  requests.set(key,job);try{return (await job).clone();}finally{requests.delete(key);}
 };
}
const handler=createWeatherHandler();
export const onRequest=context=>handler(context.request);
