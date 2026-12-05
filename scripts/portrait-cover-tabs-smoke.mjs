import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/'),proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[320,640],[390,844],[430,932]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  await page.route('**/*',r=>new URL(r.request().url()).origin===url.origin?r.continue():r.abort());
  await page.addInitScript(()=>localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}})));
  await page.goto(url.href);
  const book=page.locator('.cover-scene > .cover-book');
  await book.waitFor();
  const geometry=await book.evaluate(el=>{
   const art=el.querySelector('.cover-art'),bookOpen=el.querySelector('.cover-open');
   const edge=art.getBoundingClientRect().right;
   return [...el.querySelectorAll('.cover-tab')].map(tab=>{
    const r=tab.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(tab);
    const centerY=r.top+r.height/2,visibleCenterX=(r.right+edge)/2;
    return {section:tab.dataset.section,within:r.right<=innerWidth-1&&r.bottom<=innerHeight,
     exposure:r.right-edge,overlap:edge-r.left,labelOut:[...range.getClientRects()].every(label=>label.left>=edge-1),
     inPages:+getComputedStyle(tab).zIndex<+getComputedStyle(art).zIndex&&+getComputedStyle(tab).zIndex>+getComputedStyle(el.querySelector('.page-block')).zIndex,
     seamOpensBook:bookOpen.contains(document.elementFromPoint(edge-2,centerY)),
     tabTappable:tab.contains(document.elementFromPoint(visibleCenterX,centerY))};
   });
  });
  assert.equal(geometry.length,3);
  assert.ok(geometry.every(t=>t.within&&t.exposure>=43&&t.overlap>=3&&t.labelOut&&t.inPages&&t.seamOpensBook&&t.tabTappable),JSON.stringify({width,height,geometry}));
  if(width===390&&process.env.COVER_TABS_SCREENSHOT)await page.screenshot({path:process.env.COVER_TABS_SCREENSHOT});
  for(const section of ['calendar','goals','tasks']){
   await book.locator(`.cover-tab[data-section="${section}"]`).tap();
   await page.locator(`.book.section-${section}`).waitFor();
   await page.getByRole('button',{name:'Home — show notebook cover'}).tap();
   await book.waitFor();
  }
  console.log(`${width}×${height}: hidden tab roots, readable labels, and all three shortcuts work`);
  await page.close();
 }
}finally{await browser.close();}
