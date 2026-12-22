import test from 'node:test';
import assert from 'node:assert/strict';
import {coverLetteringPalette,coverInscription,coverSurface} from '../cover-library.js';

test('gold on the pale fern herbarium has a darker visible face than gold on dark leather',()=>{
 const fern=coverLetteringPalette(119,'#e4c18c'),leather=coverLetteringPalette(40,'#e4c18c');
 assert.equal(fern.pale,true);
 assert.equal(fern.face,'#a87325');
 assert.equal(leather.face,'#d9ae54');
 assert.notEqual(fern.face,fern.highlight);
 assert.equal(coverSurface(119),'parchment');
});
test('black and white preferences remain neutral, stable and distinct from antique gold',()=>{
 for(const id of [40,43,56,80,88,119]){
  assert.equal(coverLetteringPalette(id,'#273238').face,'#273238');
  assert.equal(coverLetteringPalette(id,'#fff9ec').face,'#fff9ec');
 }
});
test('lettering keeps original accessible text on the base and only an aria-hidden decorative face',()=>{
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
 const html=coverInscription({id:119,year:2026,owner:'Example "<&',title:'Journal',ink:'#e4c18c',escape:esc});
 assert.match(html,/<span class="cover-letter-base">2026<\/span>/);
 assert.match(html,/aria-hidden="true" data-relief="Example &quot;&lt;&amp;"/);
 assert.match(html,/--letter-face:#a87325/);
 assert.match(html,/data-surface="parchment"/);
 assert.equal((html.match(/cover-letter-base/g)||[]).length,3);
});

test('brushed metal gold has restrained satin highlights and warm neutral depth',()=>{
 const metal=coverLetteringPalette(48,'#e4c18c');
 assert.equal(coverSurface(48),'metal');
 assert.equal(metal.face,'#a78b52');
 assert.notEqual(metal.face,metal.satin);
 assert.notEqual(metal.face,metal.softshade);
 assert.notEqual(metal.face,coverLetteringPalette(119,'#e4c18c').face);
});
