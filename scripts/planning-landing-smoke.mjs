import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const fixture={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[360,780],[390,844],[844,390],[834,1194],[1194,834],[1440,1024]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(fixture=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(fixture));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },fixture);
  await page.goto(origin.href,{waitUntil:'domcontentloaded'});
  await page.locator('.cover-scene .cover-book').waitFor();
  await page.locator('.cover-tab').filter({hasText:'Planning Tools'}).click();
  const home=page.locator('.planner-landing');await home.waitFor();
  assert.equal(await home.locator('.planner-landing-art svg').count(),3);
  const buttons=home.locator('button');assert.equal(await buttons.count(),3);
  for(const card of await buttons.all()){
   const fit=await card.evaluate(el=>{const r=el.getBoundingClientRect(),c=el.querySelector('.planner-landing-copy').getBoundingClientRect(),a=el.querySelector('.planner-landing-art').getBoundingClientRect();return {w:r.width,h:r.height,fit:r.left>=-1&&r.right<=innerWidth+1&&c.right<=a.left+1&&a.right<=r.right+1,scroll:el.scrollWidth<=el.clientWidth+1}});
   assert.ok(fit.fit&&fit.scroll&&fit.h>=44,JSON.stringify({width,height,fit}));
  }
  await page.screenshot({path:'/tmp/planning-landing-'+width+'.png'});
  await home.getByRole('button',{name:/Choose Your Planning Tool/}).click();
  await page.locator('.planner-explore').waitFor();
  await page.getByRole('button',{name:'Back to Planning Tools',exact:true}).click();
  await home.waitFor();
  await home.getByRole('button',{name:/Build Your Own/}).click();
  await page.locator('.custom-library').waitFor();
  await page.getByRole('button',{name:'Back to Planning Tools',exact:true}).click();
  await home.waitFor();
  await home.getByRole('button',{name:/Shared Notes/}).click();
  await page.getByRole('heading',{name:'Shared Notes',exact:true}).waitFor();
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.brand-name').waitFor();
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.some(t=>t.id==='keep-task')));
  assert.deepEqual(errors,[]);
  console.log(width,height,'illustrations, fit, routes and legacy storage passed');
  await page.close();
 }
}finally{await browser.close();}
