import test from 'node:test';
import assert from 'node:assert/strict';
import {imageDimensions,imageProfiles,optimiseImage} from '../image-optimisation.js';
test('image resize preserves aspect ratio and never upscales',()=>{
 assert.deepEqual(imageDimensions(4000,3000,1600),{width:1600,height:1200});
 assert.deepEqual(imageDimensions(3000,4000,1600),{width:1200,height:1600});
 assert.deepEqual(imageDimensions(20,10,1600),{width:20,height:10});
 assert.throws(()=>imageDimensions(20000,20000,1600),/smaller photo/);
});
test('preserves GIF animation and explicitly requested original within destination limit',async()=>{
 const gif={type:'image/gif',size:100};assert.equal(await optimiseImage(gif),gif);
 const png={type:'image/png',size:123};assert.equal(await optimiseImage(png,imageProfiles.cover,{preserveOriginal:true}),png);
 await assert.rejects(optimiseImage({...gif,size:900000}),/smaller original/);
 await assert.rejects(optimiseImage({type:'image/svg+xml',size:10}),/supported photo/);
 await assert.rejects(optimiseImage({type:'image/jpeg',size:17*1024*1024}),/under 16 MB/);
 assert.equal(imageProfiles.shared.format,'image/jpeg');
 assert.equal(imageProfiles.shared.bytes*4/3,245760);
});
