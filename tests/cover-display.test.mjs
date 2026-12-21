import test from 'node:test';
import assert from 'node:assert/strict';
import {coverDisplayMarkup,coverDisplayPreference,normaliseCoverDisplay} from '../shared-page-photos.js';

test('Cover defaults to entire image; old images and hidden state pass through unchanged',()=>{
 const original='<img data-owner-cover src="data:image/jpeg;base64,/9j/test" alt="Existing cover">';
 assert.equal(normaliseCoverDisplay(null),'full');
 assert.equal(normaliseCoverDisplay('cropped'),'full');
 assert.equal(normaliseCoverDisplay('banner'),'banner');
 const html=coverDisplayMarkup(original,'shared');
 assert.ok(html.includes(original));
 assert.match(html,/data-cover-display-mode="full"/);
 assert.match(html,/value="full" selected/);
 assert.match(html,/Cropped banner/);
 assert.ok(coverDisplayMarkup('<img hidden>','shopping').includes('<img hidden>'));
});
test('Presentation preference is local and scoped, gracefully falls back if storage is denied',()=>{
 const orig=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>key.endsWith(':shopping')?'banner':'invalid'}});
  assert.equal(coverDisplayPreference('shopping'),'banner');
  assert.equal(coverDisplayPreference('shared'),'full');
  assert.match(coverDisplayMarkup('<img>','shopping'),/value="banner" selected/);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('denied');}});
  assert.equal(coverDisplayPreference('shopping'),'full');
 }finally{if(orig)Object.defineProperty(globalThis,'localStorage',orig);else delete globalThis.localStorage;}
});
