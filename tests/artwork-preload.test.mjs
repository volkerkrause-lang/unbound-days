import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../artwork-preload.js',import.meta.url),'utf8');
function requests(values,landscape=false){
 const links=[];
 vm.runInNewContext(source,{
  document:{createElement:()=>({}),head:{append:link=>links.push(link)}},
  localStorage:{getItem:key=>values[key]??null},
  matchMedia:()=>({matches:landscape})
 });
 assert.ok(links.every(link=>link.rel==='preload'&&link.as==='image'&&link.fetchPriority==='high'));
 return links.map(link=>link.href);
}
test('load only last public cover and selected tabletop on portrait startup',()=>{
 assert.deepEqual(requests({'unbound-active-cover-art-v1':'assets/collection/cover-45.webp?v=4','unbound-desk-background-v1':'kyoto'}),['assets/collection/cover-45.webp?v=4','assets/desks/kyoto-table.webp','assets/desks/kyoto-portrait-v2.webp']);
});
test('landscape preloads just the selected desk counterpart',()=>{
 assert.deepEqual(requests({'unbound-active-cover-art-v1':'assets/cover-01-premium-v3.webp','unbound-desk-background-v1':'walnut'},true),['assets/cover-01-premium-v3.webp','assets/desks/walnut-table.webp','assets/desks/walnut-photo.webp']);
});
test('custom artwork and malicious hints never preload unrelated or external images',()=>{
 assert.deepEqual(requests({'unbound-active-cover-art-v1':'https://example.test/photo.webp','unbound-desk-background-v1':'custom'}),[]);
 assert.deepEqual(requests({'unbound-active-cover-art-v1':'data:image/webp;base64,AAA','unbound-desk-background-v1':'none'},true),[]);
 assert.deepEqual(requests({'unbound-desk-background-v1':'wood','unbound-desk-customisations-v1':'{"wood":{"hidden":true}}'}),[]);
});

test('dedicated desk starts with the correct portrait or landscape photograph',()=>{
 assert.deepEqual(requests({'unbound-desk-background-v1':'traveller'},true),['assets/desks/walnut-table.webp','assets/desks/traveller-landscape-v1.webp']);
 assert.deepEqual(requests({'unbound-desk-background-v1':'traveller'}),['assets/desks/walnut-table.webp','assets/desks/traveller-portrait-v1.webp']);
 assert.deepEqual(requests({'unbound-desk-background-v1':'kyoto'},true),['assets/desks/kyoto-table.webp','assets/desks/kyoto-landscape-v2.webp']);
});
