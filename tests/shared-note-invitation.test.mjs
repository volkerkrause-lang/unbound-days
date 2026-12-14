import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { invitationMeta, renderCard, cleanTitle } from '../functions/lib/shared-note-card.js';
import { onRequestGet } from '../functions/api/shared-note-card.js';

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
