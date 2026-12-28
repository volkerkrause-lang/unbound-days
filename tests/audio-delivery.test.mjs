import {test} from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../functions/lib/audio-assets.json' with {type:'json'};
import {onAudioRequest,parseAudioRange} from '../functions/lib/audio-delivery.js';
const path=Object.keys(manifest)[0],entry=manifest[path],size=entry.size;
test('only approved audio can be fetched; same-origin paths and verified full content are preserved',async()=>{
 const requests=[],bucket={get:async(k,options)=>{requests.push({k,options});return {size,customMetadata:{sha256:entry.sha256},body:new Uint8Array(options?.range?.length||size)};},head:async()=>({size,customMetadata:{sha256:entry.sha256}})};
 const r=await onAudioRequest({request:new Request('https://example.test/'+path),env:{RINGBOUND_AUDIO:bucket}});
 assert.equal(r.status,200);assert.equal(Number(r.headers.get('Content-Length')),size);assert.equal((await r.arrayBuffer()).byteLength,size);
 assert.equal(requests[0].k,entry.key);
 const range=await onAudioRequest({request:new Request('https://example.test/'+path,{headers:{Range:'bytes=10-19'}}),env:{RINGBOUND_AUDIO:bucket}});
 assert.equal(range.status,206);assert.equal(range.headers.get('Content-Range'),'bytes 10-19/'+size);assert.equal((await range.arrayBuffer()).byteLength,10);
 assert.deepEqual(requests[1].options.range,{offset:10,length:10});
 const bad=await onAudioRequest({request:new Request('https://example.test/'+path,{headers:{Range:'bytes='+size+'-'}}),env:{RINGBOUND_AUDIO:bucket}});assert.equal(bad.status,416);
 const other=await onAudioRequest({request:new Request('https://example.test/assets/private/customer.mp3'),env:{RINGBOUND_AUDIO:bucket}});assert.equal(other.status,404);
 const head=await onAudioRequest({request:new Request('https://example.test/'+path,{method:'HEAD'}),env:{RINGBOUND_AUDIO:bucket}});assert.equal(head.status,200);assert.equal(head.body,null);
 assert.equal(parseAudioRange('bytes=-5',size).length,5);
});
test('no storage binding preserves development delivery; corrupt or missing objects fail closed',async()=>{
 const req=new Request('https://example.test/'+path);
 assert.equal(await (await onAudioRequest({request:req,env:{},next:()=>new Response('static')})).text(),'static');
 assert.equal((await onAudioRequest({request:req,env:{RINGBOUND_AUDIO:{get:async()=>null}}})).status,503);
 assert.equal((await onAudioRequest({request:req,env:{RINGBOUND_AUDIO:{get:async()=>({size,customMetadata:{sha256:'wrong'}})}}})).status,503);
});
