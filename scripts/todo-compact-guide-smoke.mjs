import {chromium} from 'playwright';import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [width,height] of [[320,680],[360,740],[390,760],[412,915],[834,1194],[1440,1000]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce',serviceWorkers:'block'});
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await page.addInitScript(()=>{localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},settings:{cover:0,favorites:[],taskLists:Array.from({length:15},(_,i)=>({id:'list-'+i,title:'Example '+i,colour:'#516d83'}))},ink:{},trash:[],bookmarks:[]}));});
  await page.goto(origin);await page.locator('[data-action=open]').click();await page.locator('.section-tabs [data-section=tasks]').click();
  assert.equal(await page.getByRole('heading',{name:'To-Do List',exact:true}).count(),1);assert.equal(await page.getByRole('heading',{name:'To do',exact:true}).count(),0);assert.equal(await page.locator('#notebook-content').count(),1);
  const row=page.locator('.task-ribbon-scroll');
  assert.equal(await row.locator('>.all-ribbon').count(),1);
  const initial=await row.locator('>.all-ribbon').boundingBox();await row.evaluate(el=>{el.scrollLeft=el.scrollWidth;el.dispatchEvent(new Event('scroll'));});
  const final=await row.locator('>.all-ribbon').boundingBox();assert.ok(final.x<initial.x-60,'All tasks scrolls with remaining list tabs');
  await row.evaluate(el=>el.scrollLeft=0);
  const info=await page.evaluate(()=>{
   const box=n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
   return {forms:[...document.querySelectorAll('.todo-view .task-entry-panel')].map(f=>({id:f.id,form:box(f),button:box(f.querySelector('.primary')),field:box(f.querySelector('input[name=title]'))})),heading:getComputedStyle(document.querySelector('.task-entry-split'),'::before').content,innerHeight,scrollWidth:document.documentElement.scrollWidth,innerWidth};
  });
  if(width<=650){assert.equal(info.heading,'none','No Quick add heading');for(const f of info.forms){assert.ok(f.button.bottom<=height-12&&f.field.bottom<=height-12,JSON.stringify(info));assert.ok(f.button.x>=0&&f.button.right<=width);}}
  assert.ok(info.scrollWidth<=width+1);
  console.log(width+'x'+height+' three add controls visible '+JSON.stringify(info.forms.map(f=>[f.id,Math.round(f.form.bottom)])));
  await page.locator('.section-tabs [data-section=calendar]').click();
  for(const mode of ['open','close']){
   await page.locator('[data-action='+mode+'-day-ritual]').click();
   const hero=page.locator('.ritual-paper-cover'),guide=page.locator('.ritual-guide-link [data-feature-help='+mode+']');
   const h=await hero.boundingBox(),g=await guide.boundingBox();assert.ok(g.y>=h.y+h.height-1,'Guide must not obscure hero artwork');
   assert.ok(g.x>=0&&g.x+g.width<=width+1);assert.ok(await guide.isVisible());
   await page.locator('#modal').evaluate(d=>d.close());
  }
  await page.locator('.section-tabs [data-section=goals]').click();
  const planning=page.locator('.planning-guide-heading'),browse=page.locator('[data-library-browse]'),search=page.locator('#planner-search');
  assert.equal(await planning.getByRole('heading',{name:'Planning Tools',exact:true}).count(),1);
  assert.equal(await page.getByText('Explore your tools',{exact:true}).count(),0);
  assert.equal(await page.locator('#notebook-content').count(),1);
  assert.ok(await planning.locator('[data-feature-help=planning-guide]').isVisible());
  assert.ok(await browse.evaluate(el=>el.open));assert.ok(await search.isVisible());
  await search.fill('watering');assert.ok(await page.locator('[data-library-open=verdant]').isVisible());
  await browse.locator('summary').click();assert.equal(await search.isVisible(),false);assert.equal(await page.locator('[data-planner-category=all]').isVisible(),false);
  assert.ok(await page.locator('[data-library-open=verdant]').isVisible());
  await browse.locator('summary').click();assert.equal(await search.inputValue(),'watering');
  await search.fill('');await page.locator('[data-planner-category=home]').click();
  const ids=await page.locator('[data-library-open]').evaluateAll(ns=>ns.map(n=>n.dataset.libraryOpen));
  await browse.locator('summary').click();assert.deepEqual(await page.locator('[data-library-open]').evaluateAll(ns=>ns.map(n=>n.dataset.libraryOpen)),ids);
  await page.locator('.section-tabs [data-section=calendar]').click();await page.locator('.section-tabs [data-section=goals]').click();
  assert.equal(await browse.evaluate(el=>el.open),false,'Folded tools controls remain folded after navigation');
  await browse.locator('summary').click();assert.ok(await search.isVisible());
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  console.log(width+'x'+height+' Planning Tools single heading, foldable search/categories, visible results, retained setting');
  await page.close();
 }
}finally{await browser.close()}
