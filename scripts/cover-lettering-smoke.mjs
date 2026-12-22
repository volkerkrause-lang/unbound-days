// Synthetic notebook only; test the real cover gallery and the selected cover.
import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://localhost:4173/';
const engine=process.env.COVER_WEBKIT?'webkit':'chromium';
const browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const [width,height] of [[390,844],[834,1194],[1194,834],[1440,1024]].filter(([w])=>!process.env.COVER_VIEWPORT||w===Number(process.env.COVER_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(()=>{const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'test-writing':'Keep this writing'},settings:{cover:40,owner:'Alex Taylor',title:'A beautiful year',coverYear:2027,favorites:[],selectedCalendars:[],coverInk:''},ink:{},trash:[],bookmarks:[]}));});
  await page.goto(origin);await page.locator('#app .cover-book').waitFor();
  await page.getByRole('button',{name:'Personalise cover',exact:true}).click();
  const preview=page.locator('.library-book');
  const main=page.locator('#app .cover-book');
  const face=book=>book.locator('.cover-year').evaluate(e=>({bg:getComputedStyle(e.querySelector('.cover-letter-finish'),'::before').backgroundImage,shadow:getComputedStyle(e.querySelector('.cover-letter-base')).textShadow,solid:getComputedStyle(e.querySelector('.cover-letter-base')).webkitTextFillColor,style:getComputedStyle(e).getPropertyValue('--letter-face').trim()}));
  for(const [id,surface] of [[40,'leather'],[43,'leather'],[48,'metal'],[56,'glass'],[64,'gem'],[72,'wood'],[80,'fabric'],[88,'stone'],[118,'fabric'],[119,'parchment']]){
   await page.locator(`[data-cover-preview="${id}"]`).click();
   assert.equal(await preview.locator('.cover-inscription').getAttribute('data-surface'),surface);
   assert.equal(await main.getAttribute('data-cover'),String(id));
   const p=await face(preview),m=await face(main);
   assert.match(p.bg,surface==='fabric'?/repeating-linear-gradient/:/linear-gradient/);
   assert.notEqual(p.shadow,'none');assert.notEqual(p.solid,'rgba(0, 0, 0, 0)');
   assert.equal(p.style,m.style,'gallery and chosen cover use the same face colour');
   for(const book of [preview,main])for(const cls of ['cover-year','cover-owner','cover-title']){
    const el=book.locator('.'+cls);assert.equal(await el.count(),1);
    assert.ok(await el.evaluate(e=>getComputedStyle(e.querySelector('.cover-letter-finish'),'::before').backgroundImage.includes('gradient')));
    assert.ok(await el.evaluate(e=>e.scrollWidth<=e.clientWidth+2));
   }
   if((width===1440||engine==='webkit')&&[40,43,48,56,80,88,119].includes(id)){
    await preview.locator('.cover-art').evaluate(async e=>{const url=getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];const image=new Image();image.src=url;await image.decode()});
    await preview.screenshot({path:'/tmp/relief-'+engine+'-'+width+'-'+id+'.png'});
   }
  }
  if(await page.locator('.library-options').getAttribute('open')===null)await page.locator('.library-options summary').click();
  const brand=async()=>preview.locator('.cover-brand').evaluate(e=>getComputedStyle(e).color);
  const beforeBrand=await brand();
  const before=await face(preview);
  await page.locator('[data-cover-text=coverInk]').selectOption('#e4c18c');
  const gold=await face(preview);assert.equal(gold.style,'#a87325','gold on the light fern cover must have a dark antique face');
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await main.locator('.cover-art').evaluate(async e=>{const img=new Image();img.src=getComputedStyle(e).backgroundImage.match(/url\(["']?(.*?)["']?\)/)?.[1];await img.decode()});
  await main.screenshot({path:'/tmp/relief-'+engine+'-'+width+'-119-gold.png'});
  await page.getByRole('button',{name:'Personalise cover',exact:true}).click();
  if(await page.locator('.library-options').getAttribute('open')===null)await page.locator('.library-options summary').click();
  await page.locator('[data-cover-text=coverInk]').selectOption('#fff9ec');const white=await face(preview);assert.equal(white.style,'#fff9ec');
  await page.locator('[data-cover-text=coverInk]').selectOption('#273238');const custom=await face(preview);assert.equal(custom.style,'#273238');
  assert.notEqual(before.bg,custom.bg);assert.deepEqual(await brand(),beforeBrand);
  await page.getByRole('button',{name:'Close',exact:true}).click();await page.reload();await main.waitFor();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(saved.settings.cover,119);assert.equal(saved.settings.coverInk,'#273238');assert.equal(saved.settings.owner,'Alex Taylor');assert.equal(saved.settings.title,'A beautiful year');assert.equal(saved.settings.coverYear,2027);assert.equal(saved.entries['test-writing'],'Keep this writing');
  assert.deepEqual(errors,[]);console.log(engine+' '+width+'px: all material faces, custom colour, brand, preview and persistence passed');
  await page.close();
 }
}finally{await browser.close()}
