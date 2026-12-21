import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.goto(url);
 const result=await page.evaluate(async()=>{
  const {optimiseImage,imageProfiles,readImageData}=await import('./image-optimisation.js?v='+document.querySelector('script[src*="app.js"]').src.split('v=')[1]);
  const {compactSharedPhoto}=await import('./shared-page-photos.js?v='+document.querySelector('script[src*="app.js"]').src.split('v=')[1]);
  const canvas=document.createElement('canvas');canvas.width=3200;canvas.height=2400;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  let n=127;
  // Deterministic detailed synthetic photo, no personal content.
  for(let y=0;y<2400;y+=4)for(let x=0;x<3200;x+=4){n=(n*16807)%2147483647;const variation=(n&31)-16;ctx.fillStyle='rgb('+Math.round(100+80*x/3200+variation)+','+Math.round(130+80*y/2400+variation)+','+Math.round(170+35*Math.sin(x/180)+variation)+')';ctx.fillRect(x,y,4,4);}
  const source=await new Promise(ok=>canvas.toBlob(ok,'image/png'));
  const out=await optimiseImage(source,imageProfiles.illustration);
  const shared=await compactSharedPhoto(source);
  const cover=await optimiseImage(source,imageProfiles.cover);
  const ac=document.createElement('canvas');ac.width=100;ac.height=100;const c=ac.getContext('2d');c.fillStyle='#a100ff';c.fillRect(20,20,60,60);
  const alphaSource=await new Promise(ok=>ac.toBlob(ok,'image/png'));
  const alphaOut=await optimiseImage(alphaSource);
  const bmp=await createImageBitmap(alphaOut);c.clearRect(0,0,100,100);c.drawImage(bmp,0,0);bmp.close();
  const alpha=c.getImageData(0,0,1,1).data[3];
  const photo=await createImageBitmap(out);const dimensions=[photo.width,photo.height];photo.close();
  const invalid=await optimiseImage(new Blob(['invalid'],{type:'image/png'})).then(()=>false,()=>true);
  return {originalBytes:source.size,illustrationBytes:out.size,illustrationType:out.type,coverBytes:cover.size,sharedBytes:shared.length*3/4,sharedJpeg:shared.startsWith('/9j/'),dimensions,alpha,invalid};
 });
 assert.ok(result.originalBytes>result.illustrationBytes*2);
 assert.ok(result.illustrationBytes<=409600&&result.coverBytes<=307200&&result.sharedBytes<=184320);
 assert.equal(result.sharedJpeg,true);assert.equal(result.alpha,0);assert.equal(result.invalid,true);
 assert.ok(result.dimensions[0]<=1800&&result.dimensions[1]<=1800);
 console.log(JSON.stringify(result));
}finally{await browser.close();}
