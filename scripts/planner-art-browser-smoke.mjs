import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const categories={learning:['learning-trainer'],health:['gym'],cooking:['meal-week','shopping-list'],home:['moving-planner','verdant'],money:['household-budget','savings-finder'],travel:['travel-planner','pack-go'],skills:['diy-workshop'],surveys:['survey-studio']};
try{for(const [width,height] of [[390,844],[820,1180],[1180,820],[1366,900]]){
 const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
 await page.addInitScript(()=>{
  localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{keep:'test writing'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});await page.getByRole('button',{name:'Open today',exact:true}).click();
 await page.locator('.section-tabs [data-section=goals]').click();
 await page.locator('[data-planner-choice=forms]').click();
 for(const [category,ids] of Object.entries(categories)){
  await page.locator('[data-planner-category='+category+']').click();
  const cards=page.locator('.planner-cards [data-illustrated]');
  assert.equal(await cards.count(),ids.length);
  const hints=cards.locator('.planner-card-open');assert.equal(await hints.count(),ids.length);
  for(const hint of await hints.all()){assert.ok(await hint.isVisible());assert.match(await hint.innerText(),/Open tool/);}
  assert.ok(await hints.evaluateAll(els=>els.every(el=>el.closest('button.planner-card,a.planner-card'))));
  const art=await cards.locator('.planner-tool-art-picture').evaluateAll(els=>els.map(el=>({image:getComputedStyle(el).backgroundImage,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,visible:!!el.getBoundingClientRect().width})));
  assert.deepEqual(art.map(x=>new URL(x.image.match(/url\("([^"]+)"\)/)[1]).pathname.split('/').at(-1).replace('.webp','')).sort(),ids.slice().sort());
  assert.ok(art.every(x=>x.visible&&x.w>100&&x.h>140));
  // Actually decode each artwork, not just a stylesheet reference.
  for(const a of art){assert.ok(await page.evaluate(src=>new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img.naturalWidth>=400&&img.naturalHeight>=400);img.onerror=()=>resolve(false);img.src=src;}),a.image.match(/url\("([^"]+)"\)/)[1]))}
  const fit=await cards.evaluateAll(els=>els.every(el=>el.scrollWidth<=el.clientWidth+1));assert.ok(fit);
  if(category==='cooking'||category==='travel'||category==='home')await page.screenshot({path:'/tmp/planner-art-'+category+'-'+width+'.png'});
  await page.locator('[data-planner-categories]').click();
 }
 await page.locator('[data-planner-category=home]').click();
 await page.locator('[data-planner-choice=verdant] .planner-card-open').click();
 await page.locator('.verdant').getByRole('heading',{name:'Today’s tasks',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'test writing');
 assert.deepEqual(errors,[]);console.log(width+'px 12 illustrated tools, no overflow, all images decoded');await page.close();
}}finally{await browser.close()}
