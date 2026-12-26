// Explicit downloads of public, immutable Nightfall audio only. Nothing in
// this cache contains account data, recordings from a microphone or moods.
export const NIGHTFALL_MEDIA_CACHE='ringbound-nightfall-media-v1';
export const NIGHTFALL_HASH_HEADER='X-Ringbound-Nightfall-SHA256';
export const NIGHTFALL_VERSION_HEADER='X-Ringbound-Nightfall-Version';
const MAX_BYTES=25*1024*1024;
export function nightfallMediaURL(asset,base=globalThis.location?.href){
  if(!asset?.ready||typeof asset.src!=='string'||!base||
     !/^[a-f0-9]{64}$/.test(asset.sha256||'')||
     !Number.isSafeInteger(asset.bytes)||asset.bytes<=0||asset.bytes>MAX_BYTES||
     !/^[a-zA-Z0-9._-]{1,80}$/.test(String(asset.version||'')))throw Error('This recording is not ready for download.');
  const root=new URL('./',base),url=new URL(asset.src,root);
  const directory=new URL('assets/nightfall/audio/',root);
  if(url.origin!==root.origin||!url.pathname.startsWith(directory.pathname)||
     !/^[-a-z0-9]+\.mp3$/i.test(url.pathname.slice(directory.pathname.length))||url.hash||url.username||url.password)throw Error('Invalid Nightfall audio source.');
  return url.href;
}
function matches(response,asset){
  return response?.status===200&&response.headers.get(NIGHTFALL_HASH_HEADER)===asset.sha256&&
    response.headers.get(NIGHTFALL_VERSION_HEADER)===String(asset.version)&&Number(response.headers.get('Content-Length'))===asset.bytes;
}
const abortCheck=signal=>{if(signal?.aborted)throw signal.reason||new DOMException('Download cancelled.','AbortError');};
const hex=buffer=>[...new Uint8Array(buffer)].map(x=>x.toString(16).padStart(2,'0')).join('');
export function createNightfallOffline({onChange=()=>{},base=globalThis.location?.href,cacheStorage=globalThis.caches,
    fetcher=globalThis.fetch?.bind(globalThis),storage=globalThis.navigator?.storage,cryptoImpl=globalThis.crypto}={}){
  const pending=new Map();
  const notify=()=>{try{onChange();}catch{}};
  const open=()=>{if(!cacheStorage)throw Error('Offline downloads are not supported in this browser.');return cacheStorage.open(NIGHTFALL_MEDIA_CACHE);};
  const get=async(asset)=>{
    const url=nightfallMediaURL(asset,base);
    return (await open()).match(url);
  };
  const isDownloaded=async(asset)=>{try{return matches(await get(asset),asset);}catch{return false;}};
  const estimate=async()=>{try{const e=await storage?.estimate?.();return e?{usage:e.usage??null,quota:e.quota??null}:null;}catch{return null;}};
  const list=async()=>{try{const cache=await open(),requests=await cache.keys();return (await Promise.all(requests.map(async req=>{
    const response=await cache.match(req);return {url:req.url,bytes:Number(response?.headers.get('Content-Length'))||0};
  }))).filter(x=>x.bytes>0);}catch{return [];}};
  async function fetchVerified(asset,{signal,onProgress=()=>{}}={}){
    const url=nightfallMediaURL(asset,base);
    abortCheck(signal);
    const cache=await open();
    if(matches(await cache.match(url),asset)){onProgress(1);return true;}
    const space=await estimate();
    if(space?.quota!=null&&space?.usage!=null&&space.quota-space.usage<asset.bytes)throw Error('Not enough space for this recording. Remove another download or free some device storage.');
    if(!fetcher||!cryptoImpl?.subtle)throw Error('Verified downloads require a secure, supported browser.');
    const response=await fetcher(url,{cache:'no-store',credentials:'same-origin',signal,redirect:'error'});
    if(response.status!==200)throw Error('The complete recording could not be downloaded. Try again when connected.');
    const advertised=Number(response.headers.get('Content-Length'));
    if(advertised>0&&advertised!==asset.bytes)throw Error('This recording has changed. Please refresh the catalogue.');
    let received=0;const bytes=new Uint8Array(asset.bytes);
    const copy=chunk=>{abortCheck(signal);if(received+chunk.byteLength>bytes.length)throw Error('The recording is larger than expected.');bytes.set(chunk,received);received+=chunk.byteLength;onProgress(Math.min(.99,received/bytes.length));};
    if(response.body?.getReader){const reader=response.body.getReader();
      try{for(;;){const result=await reader.read();if(result.done)break;copy(result.value);}}
      catch(error){try{await reader.cancel();}catch{}throw error;}
      finally{reader.releaseLock();}
    }else copy(new Uint8Array(await response.arrayBuffer()));
    abortCheck(signal);
    if(received!==asset.bytes||hex(await cryptoImpl.subtle.digest('SHA-256',bytes))!==asset.sha256)throw Error('Download incomplete or did not pass its integrity check. Please try again.');
    abortCheck(signal);
    try{await cache.put(url,new Response(bytes,{status:200,headers:{'Content-Type':'audio/mpeg','Content-Length':String(bytes.length),'Accept-Ranges':'bytes',[NIGHTFALL_HASH_HEADER]:asset.sha256,[NIGHTFALL_VERSION_HEADER]:String(asset.version)}}));}
    catch(error){if(error?.name==='QuotaExceededError')throw Error('Device storage is full. Remove another download before trying again.');throw error;}
    onProgress(1);notify();return true;
  }
  function download(asset,options={}){
    const url=nightfallMediaURL(asset,base);
    if(!pending.has(url))pending.set(url,fetchVerified(asset,options).finally(()=>pending.delete(url)));
    return pending.get(url);
  }
  async function remove(asset){const url=nightfallMediaURL(asset,base);if(pending.has(url))throw Error('Cancel the active download first.');const removed=await (await open()).delete(url);notify();return removed;}
  async function clear(){if(pending.size)throw Error('Cancel active downloads before clearing.');const removed=await cacheStorage.delete(NIGHTFALL_MEDIA_CACHE);notify();return removed;}
  return {isDownloaded,download,remove,estimate,list,clear};
}
