import test from 'node:test';
import assert from 'node:assert/strict';
import {coverDisplayMarkup,existingCoverJpeg} from '../shared-page-photos.js';

test('A saved banner preference is ignored and the original image markup is preserved',()=>{
 const original='<img data-owner-cover src="data:image/jpeg;base64,/9j/test" alt="Existing cover">';
 const orig=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=> 'banner'}});
  assert.equal(coverDisplayMarkup(original),'<div class="list-cover-display">'+original+'</div>');
  assert.match(coverDisplayMarkup('<img hidden>'),/<img hidden>/);
 }finally{if(orig)Object.defineProperty(globalThis,'localStorage',orig);else delete globalThis.localStorage;}
});
test('a valid already-compressed cover is reused; malformed and external values are not treated as JPEG bytes',()=>{assert.equal(existingCoverJpeg('data:image/jpeg;base64,/9j/AAAAAAAABBBB'),'/9j/AAAAAAAABBBB');assert.equal(existingCoverJpeg('data:image/jpeg;base64,/9j/no'), '');assert.equal(existingCoverJpeg('https://example.test/image.jpg'),'');});
