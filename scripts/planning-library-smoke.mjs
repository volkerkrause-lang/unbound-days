import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {availableApplications,plannerCategories} from '../templates.js';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const fixture={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{'form:old:type':'holiday','form:old:title':'Saved holiday','form:old:flow-context':'Original writing'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]};
try{
 for(const [width,height] of [[320,720],[390,844],[844,390],[834,1194],[1194,834],[1440,1000]]){
  if(process.env.LIBRARY_TEST_WIDTHS&&!process.env.LIBRARY_TEST_WIDTHS.split(',').map(Number).includes(width))continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});page.setDefaultTimeout(30000);
  const errors=[],failed=[],artRequests=[];page.on('request',r=>{if(r.url().includes('/assets/planner-art/'))artRequests.push(r.url())});page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(url))failed.push(r.url()+' '+r.status())});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(f=>{if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(f));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},fixture);
  let firstOpen=true;
  const open=async()=>{await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('[data-action=open]').first().waitFor();if(firstOpen){assert.equal(artRequests.length,0,'fresh closed cover does not request library artwork');firstOpen=false;}await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('.planner-library').waitFor();};
  await open();
  const root=page.locator('#planner-catalogue'),cards=root.locator('[data-library-open]');
  assert.equal(await cards.count(),18);assert.equal(await root.locator('.library-filter').count(),8);
  assert.equal(await root.locator('.library-tool-picture').count(),18);
  for(const id of ['custom','meditation','reading-room','shared-notes','survey-studio']){const image=root.locator('[data-library-open="'+id+'"] img');assert.match(await image.getAttribute('src'),/\?art=20261230$/);await image.scrollIntoViewIfNeeded();await image.evaluate(el=>el.decode());assert.deepEqual(await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[480,480]);}
  const browse=root.locator('[data-library-browse]'),heading=page.locator('.planning-guide-heading');
  assert.equal(await heading.getByRole('heading',{name:'Planning Tools',exact:true}).count(),1);
  assert.equal(await page.getByText('Explore your tools',{exact:true}).count(),0);
  assert.equal(await page.locator('#notebook-content').count(),1);
  assert.ok(await browse.evaluate(el=>el.open));
  await browse.locator('summary').click();
  assert.equal(await page.locator('#planner-search').isVisible(),false);
  assert.equal(await root.locator('[data-planner-category=all]').isVisible(),false);
  assert.equal(await cards.first().isVisible(),true);
  await browse.locator('summary').click();
  assert.equal(await page.locator('#planner-search').isVisible(),true);
  assert.equal(await root.locator('.library-shortcuts').count(),0);
  assert.equal(await page.locator('[data-library-saved]').getAttribute('open'),null);
  for(const tool of availableApplications.filter(t=>t.picture)){
    const img=root.locator('[data-library-open="'+tool.id+'"] img');
    assert.match(await img.getAttribute('src'),/assets\/planner-art\//);
    await img.scrollIntoViewIfNeeded();
    // Lazy images may not yet have currentSrc immediately after scrolling.
    // Wait for the actual decoded asset, not a fixed delay or a forced load.
    await page.waitForFunction(id=>{const el=document.querySelector('[data-library-open="'+id+'"] img');return el?.complete&&el.naturalWidth>0;},tool.id,{timeout:10000});
    try{await img.evaluate(el=>el.decode());}catch(error){throw Error(tool.id+": "+(await img.getAttribute("src"))+" failed to decode. "+failed.join(", "),{cause:error});}
    assert.ok(await img.evaluate(el=>el.naturalWidth>=400&&el.naturalHeight>=400&&getComputedStyle(el).objectFit==='contain'),tool.id);
  }
  await page.locator('.planner-library').scrollIntoViewIfNeeded();
  const fit=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,cols:getComputedStyle(document.querySelector('.library-grid')).gridTemplateColumns,libraryWidth:document.querySelector('.planner-library').getBoundingClientRect().width,fit:[...document.querySelectorAll('.library-tile')].every(e=>e.scrollWidth<=e.clientWidth+2)}));
  assert.ok(!fit.overflow&&fit.fit,JSON.stringify(fit));console.log(width,height,fit);
  await page.screenshot({path:'/tmp/ringbound-library-'+width+'x'+height+'.png',fullPage:true});
  for(const category of plannerCategories){
    await root.locator('[data-planner-category="'+category.id+'"]').click();
    const ids=await cards.evaluateAll(els=>els.map(el=>el.dataset.libraryOpen));
    assert.deepEqual(ids.sort(),category.templates.slice().sort());
  }
  for(const [q,id] of [['watering','verdant'],['dinner','meal-week'],['saving money','savings-finder'],['memorising','learning-trainer']]){
    await page.locator('#planner-search').fill(q);assert.ok(await root.locator('[data-library-open="'+id+'"]').isVisible(),q);
    assert.equal(await root.locator('[data-planner-category=all]').getAttribute('aria-pressed'),'true');
  }
  await page.locator('#planner-search').fill('');
  await root.locator('[data-library-favourite=verdant]').click();assert.equal(await root.locator('[data-library-favourite=verdant]').getAttribute('aria-pressed'),'true');
  assert.ok(await root.getByRole('region',{name:'My Favourites'}).count());
  // Opening via a favourite should use the same app route, not create a duplicate app.
  await root.locator('[data-library-shortcut=verdant]').click();await page.locator('.verdant').waitFor();
  await page.getByRole('button',{name:'Back to Planning Tools',exact:true}).click();
  await page.locator('.library-shortcuts[aria-label="Recently Used"]').waitFor();
  await browse.locator('summary').click();assert.equal(await root.locator('.library-shortcuts[aria-label="Recently Used"]').isVisible(),false);
  await browse.locator('summary').click();assert.equal(await root.locator('.library-shortcuts[aria-label="Recently Used"]').isVisible(),true);
  await root.locator('[data-library-sort]').selectOption('recent');assert.equal(await cards.first().getAttribute('data-library-open'),'verdant');
  await page.locator('[data-library-saved]>summary').click();await page.locator('[data-planner-open=old]').click();await page.locator('.planner-table').waitFor();
  assert.ok(await page.locator('textarea').evaluateAll(els=>els.some(e=>e.value==='Original writing')));
  await page.getByRole('button',{name:'Back to Planning Tools',exact:true}).click();
  await open();
  assert.equal(await root.locator('[data-library-favourite=verdant]').getAttribute('aria-pressed'),'true');
  assert.equal(await root.locator('[data-library-sort]').inputValue(),'recent');
  assert.equal(await cards.first().getAttribute('data-library-open'),'verdant');
  assert.ok(await page.locator('[data-library-saved]').evaluate(e=>e.open));
  await root.locator('[data-library-favourite=verdant]').click();assert.equal(await root.locator('[data-library-favourite=verdant]').getAttribute('aria-pressed'),'false');
  // Verify all other entry points in one full desktop run. The fixture deliberately
  // uses a fresh guest notebook; real account credentials are never read.
  if(width===1440){
   const checks={'reading-room':'.reading-room .rr-banner',meditation:'.meditation[data-meditation] .md-hero',nightfall:'.nightfall[data-nightfall] .nf-welcome',diary:'.rb-personal-diary .rb-book-cover',gym:'.gym-planner','pack-go':'.pack-go','moving-planner':'.moving-planner,.move-v2,.move-planner','household-budget':'.budget-planner','meal-week':'.meal-planner','shopping-list':'.shopping-sheet','savings-finder':'.savings-finder','learning-trainer':'[data-learning-sheet]','diy-workshop':'.diy-workshop','travel-planner':'.travel-planner',custom:'.custom-library'};
   for(const tool of availableApplications.filter(t=>!['verdant','survey-studio','shared-notes'].includes(t.id))){
      await page.locator('.section-tabs [data-section=goals]').click();
      await root.locator('[data-library-open="'+tool.id+'"]').click();
      // Dedicated tools set their title and render a non-library view; the
      // existing module-specific smoke suites validate their internal features.
      await page.waitForFunction(()=>!document.querySelector('.planner-library'));
      const body=await page.locator('.book-head h1').innerText();
      assert.ok(body.length>0,tool.id);
      assert.ok(checks[tool.id],'Missing entry-point selector for '+tool.id);
      await page.locator(checks[tool.id]).first().waitFor();console.log('Opened',tool.id);
   }
   await page.locator('.section-tabs [data-section=goals]').click();
   await root.locator('[data-library-open=shared-notes]').click();
   await page.getByRole('heading',{name:'Shared Notes',exact:true}).waitFor();
   await page.getByRole('button',{name:'Close',exact:true}).click();
   await root.locator('[data-library-open=survey-studio]').click();
   // Cloudflare Pages redirects HTML paths to their extensionless canonical URLs.
   await page.waitForURL(u=>['/surveys','/surveys.html'].includes(u.pathname));
   await page.locator('#survey-back').click();await page.locator('.planner-library').waitFor();
  }
  const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(data.entries['form:old:flow-context'],'Original writing');assert.ok(data.tasks.some(t=>t.id==='keep-task'));
  assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);await page.close();
 }
}finally{await browser.close();}

await import("./meditation-browser-smoke.mjs");
