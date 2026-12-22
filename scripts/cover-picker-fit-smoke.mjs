import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height,isMobile] of [[320,640,true],[390,844,true],[568,320,true],[640,360,true],[820,390,true],[915,420,true],[820,1180,false],[1440,900,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile,hasTouch:isMobile||width===820,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   const key='unbound-days-v1';
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'test-writing':'Keep this writing'},settings:{cover:45,owner:'Alex Taylor',coverYear:2030,favorites:[],selectedCalendars:[],ink:'#313a41'},ink:{},trash:[],bookmarks:[]}));
  });
  page.setDefaultTimeout(9000);
  await page.goto(url);
  const front=page.locator('.cover-scene > .cover-book');
  await front.waitFor();
  if(isMobile&&width>height){
   const layout=await front.evaluate(book=>{
    const header=document.querySelector('.app-bar').getBoundingClientRect();
    const parts=[book,...book.querySelectorAll('.book-binding,.page-block,.cover-tab,.ribbon,.cover-bookmarks .fabric-ribbon')];
    return parts.filter(part=>part.getClientRects().length).map(part=>{
     const r=part.getBoundingClientRect();return {className:part.className,top:r.top,bottom:r.bottom,left:r.left,right:r.right,visible:r.top>=header.bottom-1&&r.bottom<=innerHeight+1&&r.left>=0&&r.right<=innerWidth+1};
    });
   });
   assert.ok(layout.every(part=>part.visible),JSON.stringify({width,height,layout}));
   assert.equal(layout.filter(part=>part.className==='cover-tab').length,3);
   const binding=await front.evaluate(book=>{
    const spine=book.querySelector('.spine'), tabTargets=[...book.querySelectorAll('.cover-tab')].every(tab=>{
     const r=tab.getBoundingClientRect();return tab.contains(document.elementFromPoint(r.x+r.width*.62,r.y+r.height/2));
    });
    return {height:book.clientHeight,spineRatio:spine.offsetWidth/book.clientWidth,tabTargets,
     duplicateHinge:getComputedStyle(book.querySelector('.binding-round')).display!=='none'};
   });
   assert.ok(binding.height>=Math.min(346,height-134)&&binding.spineRatio<=.12&&binding.tabTargets&&!binding.duplicateHinge,JSON.stringify({width,height,binding}));
   if(width===820&&process.env.COVER_LANDSCAPE_SCREENSHOT)await page.screenshot({path:process.env.COVER_LANDSCAPE_SCREENSHOT});
  }
  const frontSize=await front.evaluate(el=>[el.offsetWidth,el.offsetHeight]);
  await page.getByRole('button',{name:'Personalise cover',exact:true}).click();
  const preview=page.locator('.library-book');
  await preview.waitFor();
  const fit=await preview.evaluate(book=>{
   const stage=book.closest('.library-stage').getBoundingClientRect(), b=book.getBoundingClientRect();
   const modal=book.closest('dialog').getBoundingClientRect(), tile=document.querySelector('.library-grid .swatch').getBoundingClientRect();
   const year=book.querySelector('.cover-year'), range=document.createRange();range.selectNodeContents(year.querySelector('.cover-letter-base'));
   const inscription=book.querySelector('.cover-inscription').getBoundingClientRect(), letter=range.getBoundingClientRect();
   const paper=book.querySelector('.page-block').getBoundingClientRect();
   const rear=book.querySelector('.binding-rear').getBoundingClientRect();
   const spine=book.querySelector('.spine');
   return {depthFits:[paper,rear].every(part=>part.right<stage.right&&part.bottom<stage.bottom),
    spineVisible:getComputedStyle(spine).display!=='none',previewWidth:b.width,withinStage:b.left>=stage.left&&b.right<=stage.right&&b.top>=stage.top&&b.bottom<=stage.bottom,
    yearFits:letter.width>0&&letter.left>=inscription.left-1&&letter.right<=inscription.right+1&&range.getClientRects().length===1,
    previewHeight:b.height,tilesVisible:tile.top<modal.bottom-35};
  });
  assert.ok(fit.withinStage&&fit.yearFits&&fit.depthFits&&!fit.spineVisible,JSON.stringify({width,height,...fit}));
  if(width<=700&&height>width)assert.ok(fit.previewWidth>=width*.405&&fit.previewHeight<=250&&fit.tilesVisible,JSON.stringify({width,height,...fit}));
  assert.equal(await page.locator('.library-preview-heading h3').textContent(),'Quilted midnight');
  await preview.locator('.cover-art').evaluate(async art=>{
   const image=new Image();image.src=getComputedStyle(art).backgroundImage.match(/url\(["']?(.*?)["']?\)/)[1];
   await image.decode();if(image.naturalWidth<900)throw Error('Full-resolution cover artwork not loaded');
  });
  if(width===390&&process.env.COVER_PREVIEW_SCREENSHOT)await page.locator('#modal').screenshot({path:process.env.COVER_PREVIEW_SCREENSHOT});
  if(width<=700)await page.getByLabel('Cover category').selectOption('metal');
  await page.getByRole('searchbox',{name:'Search covers'}).fill('Damascus');
  const option=page.locator('[data-cover-preview="52"]');
  assert.equal(await option.count(),1);
  if(isMobile)await option.tap();else await option.click();
  assert.equal(await preview.getAttribute('data-cover'),'52');
  assert.equal(await front.getAttribute('data-cover'),'52');
  assert.deepEqual(await front.evaluate(el=>[el.offsetWidth,el.offsetHeight]),frontSize);
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.reload();
  await page.locator('.cover-scene > .cover-book[data-cover="52"]').waitFor();
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['test-writing']),'Keep this writing');
  console.log(`${width}×${height}: complete preview, visible lettering, cover selection and reload`);
  await page.close();
 }
}finally{await browser.close();}
