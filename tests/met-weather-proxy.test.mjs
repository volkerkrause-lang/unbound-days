import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createWeatherHandler,preciseWeatherCoordinate} from '../functions/api/weather.js';
const fixture={properties:{meta:{updated_at:'2026-12-28T00:00:00Z'},timeseries:[{time:'2026-12-28T08:00:00Z',data:{instant:{details:{air_temperature:7}}}}]}};
test('proxy validates locations, identifies app, uses coarse location and conditional shared cache',async()=>{
 let now=1_800_000_000_000,calls=0;const saved=new Map(),modified=new Date(now-1000).toUTCString();
 const cache={match:async k=>saved.get(k.url)?.clone(),put:async(k,v)=>saved.set(k.url,v.clone())};
 const handler=createWeatherHandler({clock:()=>now,cacheProvider:()=>cache,fetcher:async(url,{headers})=>{
  calls++;assert.equal(url.hostname,'api.met.no');assert.equal(url.searchParams.get('lat'),'51.50');assert.equal(url.searchParams.get('lon'),'0.08');assert.match(headers.get('User-Agent'),/support@ringbound.uk/);assert.equal(headers.get('Cookie'),null);
  if(calls===2){assert.equal(headers.get('If-Modified-Since'),modified);return new Response(null,{status:304,headers:{Expires:new Date(now+4*3600000).toUTCString()}});}
  return new Response(JSON.stringify(fixture),{headers:{'Last-Modified':modified,Expires:new Date(now+4*3600000).toUTCString()}});
 }});
 const req=()=>new Request('https://example.test/api/weather?lat=51.500123&lon=0.080123',{headers:{Cookie:'synthetic'}});
 const first=await handler(req());assert.equal(first.status,200);assert.equal(calls,1);assert.deepEqual(await first.json(),fixture);
 assert.equal((await handler(req())).status,200);assert.equal(calls,1);
 now+=3*3600000;await handler(req());assert.equal(calls,1,'honour provider expiry longer than 3h');
 now+=3600001;assert.equal((await handler(req())).status,200);assert.equal(calls,2);
 assert.equal((await handler(new Request('https://example.test/api/weather?lat=91&lon=0'))).status,400);
 assert.equal((await handler(new Request('https://example.test/api/weather?lat=51&lon=0',{headers:{Origin:'https://other.test'}}))).status,403);
 assert.equal(preciseWeatherCoordinate('51.500123',90),'51.50');
});
