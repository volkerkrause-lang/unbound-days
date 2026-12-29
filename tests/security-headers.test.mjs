import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
test('static release headers retain explicit browser security boundaries',async()=>{
 const text=await readFile(new URL('../_headers',import.meta.url),'utf8');
 const headers=Object.fromEntries(text.split('\n').filter(line=>/^  [A-Za-z-]+:/.test(line)).map(line=>{const [name,...value]=line.trim().split(':');return [name.toLowerCase(),value.join(':').trim()]}));
 const csp=Object.fromEntries(headers['content-security-policy'].split(';').map(x=>x.trim().split(/\s+/)).filter(x=>x[0]).map(([key,...values])=>[key,values]));
 assert.deepEqual(csp['default-src'],["'self'"]);assert.deepEqual(csp['object-src'],["'none'"]);assert.deepEqual(csp['frame-ancestors'],["'none'"]);
 assert(!csp['script-src'].includes("'unsafe-inline'"));assert(!csp['script-src'].includes("'unsafe-eval'"));assert(!csp['script-src'].includes('*'));
 assert.equal(headers['x-frame-options'],'DENY');assert.equal(headers['x-content-type-options'],'nosniff');
 assert.equal(headers['strict-transport-security'],'max-age=86400');assert.equal(headers['referrer-policy'],'strict-origin-when-cross-origin');
 assert.equal(headers['permissions-policy'],'camera=(self), geolocation=(self), microphone=(self)');
});
