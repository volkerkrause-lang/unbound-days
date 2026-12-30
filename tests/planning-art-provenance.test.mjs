import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {availableApplications} from '../templates.js';

test('five generated Planning Tools pictures match recorded origin and exact bytes',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../docs/planning-tool-art-provenance.json',import.meta.url),'utf8'));
 assert.equal(manifest.count,5);
 assert.equal(manifest.assets.length,5);
 assert.match(manifest.sourceSheetSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(manifest.assets.map(a=>a.id).sort(),['custom','meditation','reading-room','shared-notes','survey-studio'].sort());
 assert.equal(new Set(manifest.assets.map(a=>a.sha256)).size,5);
 for(const a of manifest.assets){
  const b=readFileSync(new URL('../'+a.path,import.meta.url));
  assert.equal(b.length,a.bytes);
  assert.equal(createHash('sha256').update(b).digest('hex'),a.sha256);
  assert.equal(b.toString('ascii',8,12),'WEBP');
  assert.equal(availableApplications.find(t=>t.id===a.id).picture.split('?')[0],'./'+a.path);
 }
});
