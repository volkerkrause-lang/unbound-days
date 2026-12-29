import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { invitationMeta, renderCard, cleanTitle } from '../functions/lib/shared-note-card.js';
import { onRequestGet, createSharedCardHandler } from '../functions/api/shared-note-card.js';

test('the share preview carries the title but never the access fragment',()=>{
 const url=new URL('https://example.test/shared-note.html');
 const token='f'.repeat(64);
 url.hash=token;
 url.searchParams.set('title','A note & <b>more</b>');
 const html=invitationMeta(url);
 assert.match(html,/<meta property="og:title" content="A note &amp; &lt;b&gt;more&lt;\/b&gt;">/);
 assert.match(html,/og:image.*\/api\/shared-note-card\?title=/);
 assert.ok(!html.includes(token));
 assert.ok(!html.includes('<b>'));
 assert.equal(cleanTitle('  a\n b  '),'a b');
 assert.equal(Array.from(cleanTitle('x'.repeat(400))).length,120);
});
test('each title generates a small and valid landscape PNG',async()=>{
 const a=Buffer.from(await (await renderCard('Winter plans')).arrayBuffer());
 const b=Buffer.from(await (await renderCard('A packing list')).arrayBuffer());
 assert.notDeepEqual(a,b);
 assert.equal(a.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.equal(a.readUInt32BE(16),800);
 assert.equal(a.readUInt32BE(20),420);
 assert.ok(a.length<75_000);
 const compressed=a.subarray(41,41+a.readUInt32BE(33));
 assert.equal(inflateSync(compressed).length,(800*3+1)*420);
});
test('the public image route needs no session and returns no note data',async()=>{
 const response=await onRequestGet({request:new Request('https://example.test/api/shared-note-card?title=Hello')});
 assert.equal(response.headers.get('content-type'),'image/png');
 assert.match(response.headers.get('x-robots-tag'),/noindex/);
 assert.match(response.headers.get('cache-control'),/no-store/);
});

test('public card generation bounds bursts per client and globally, without echoing titles',async()=>{
 let now=0,calls=0;
 const handler=createSharedCardHandler({now:()=>now,clientLimit:2,totalLimit:3,render:async()=>{calls++;return new Uint8Array([1]);}});
 const get=ip=>handler({request:new Request('https://example.test/api/shared-note-card?title=PrivateFixture',{headers:{'CF-Connecting-IP':ip}})});
 assert.equal((await get('192.0.2.1')).status,200);
 assert.equal((await get('192.0.2.1')).status,200);
 const denied=await get('192.0.2.1');assert.equal(denied.status,429);assert.equal(denied.headers.get('Retry-After'),'60');assert.match(denied.headers.get('Cache-Control'),/no-store/);assert.doesNotMatch(await denied.text(),/PrivateFixture/);
 assert.equal((await get('192.0.2.2')).status,200);
 assert.equal((await get('192.0.2.3')).status,429);
 assert.equal(calls,3);now=60000;assert.equal((await get('192.0.2.3')).status,200);
});
test('concurrent preview rendering is bounded and a failed render releases the slot',async()=>{
 let release,renderCount=0;
 const handler=createSharedCardHandler({maxConcurrent:1,render:async()=>{renderCount++;if(renderCount===1){await new Promise(r=>release=r);throw Error('private fixture');}return new Uint8Array([1]);}});
 const ctx={request:new Request('https://example.test/api/shared-note-card?title=Fixture')};
 const first=handler(ctx);
 const denied=await handler(ctx);assert.equal(denied.status,429);assert.equal(denied.headers.get('Retry-After'),'1');assert.equal(renderCount,1);
 release();const failed=await first;assert.equal(failed.status,503);assert.doesNotMatch(await failed.text(),/private fixture/);
 assert.equal((await handler(ctx)).status,200);
 const long=await handler({request:new Request('https://example.test/api/shared-note-card?title='+ 'x'.repeat(9000))});
 assert.equal(long.status,414);assert.equal(renderCount,2);assert.match(long.headers.get('Cache-Control'),/no-store/);
});
