import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {coverInscription} from '../cover-library.js';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('Ringbound brand retains the installed app identities and shared storage',()=>{
  const app=JSON.parse(read('manifest.webmanifest')),quick=JSON.parse(read('quick-capture.webmanifest'));
  assert.equal(app.name,'Ringbound');
  assert.equal(app.short_name,'Ringbound');
  assert.equal(app.start_url,'./');
  assert.equal(app.scope,'./');
  assert.equal(quick.id,'./?quickCaptureApp=1');
  assert.equal(quick.start_url,'./?quickCapture=1');
  assert.equal(app.share_target.action,'./share-intake');
  assert.equal(app.share_target.method,'POST');
  assert.match(read('storage.js'),/unbound-days-v1/);
  assert.match(read('index.html'),/Ringbound · A place for everything\./);
  assert.match(read('index.html'),/class="brand-name">Ringbound</);
  assert.match(read('assets/icon.svg'),/<title>Ringbound<\/title>/);
});
test('cover maker mark rebrands without altering personal inscriptions',()=>{
  const html=coverInscription({id:0,year:2026,owner:'Example Person',title:'My notes',escape:String});
  assert.match(html,/aria-label="Ringbound"/);
  assert.match(html,/Example Person/);
  assert.match(html,/My notes/);
  assert.match(html,/2026/);
});

test('old and new personal AI prompts are not mistaken for flashcards',async()=>{
  const {parseLearningClipboard}=await import('../learning-import.js');
  for(const brand of ['Unbound','Ringbound']){
    const flash=parseLearningClipboard('Create flashcards for '+brand+' about the topic below.\nFront\tBack');
    assert.match(flash.errors[0],/AI instructions/);
    const image=parseLearningClipboard('Help me create an image for '+brand+'. Ask me what I want.');
    assert.match(image.errors[0],/image prompt, not flashcards/);
  }
});

test('Leather Edition is the browser and installed icon, with original app identities',()=>{
 const app=JSON.parse(read('manifest.webmanifest')),quick=JSON.parse(read('quick-capture.webmanifest'));
 for(const manifest of [app,quick]){
  for(const size of [192,512]){
   const file='assets/icon-leather-'+size+'.png';
   assert.ok(manifest.icons.some(icon=>icon.src===file&&icon.sizes===size+'x'+size));
   const png=readFileSync(new URL('../'+file,import.meta.url));
   assert.equal(png.subarray(1,4).toString(),'PNG');
   assert.equal(png.readUInt32BE(16),size);
   assert.equal(png.readUInt32BE(20),size);
  }
 }
 assert.match(read('assets/icon-leather.svg'),/<title>Ringbound<\/title>/);
 assert.match(read('assets/icon-leather.svg'),/url\(#leather\)/);
 for(const file of ['index.html','quick-capture.html','surveys.html','shared-note.html','shared-photo-picker.html'])
  assert.match(read(file),/assets\/icon-leather\.svg/);
 assert.match(read('index.html'),/rel="apple-touch-icon" href="assets\/icon-leather-192\.png"/);
 assert.equal(app.shortcuts[0].icons[0].src,'assets/icon-leather-192.png');
 assert.equal(app.start_url,'./');
 assert.equal(quick.id,'./?quickCaptureApp=1');
});
