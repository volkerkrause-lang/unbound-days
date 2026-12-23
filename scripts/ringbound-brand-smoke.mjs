import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const fixture={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[360,780],[844,390],[834,1194],[1194,834],[1440,1024]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(fixture=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(fixture));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },fixture);
  await page.goto(origin.href,{waitUntil:'domcontentloaded'});
  await page.locator('.cover-scene .cover-book').waitFor();
  assert.match(await page.title(),/Ringbound/);
  assert.equal(await page.locator('.brand-name').innerText(),'Ringbound');
  assert.equal(await page.locator('.cover-book .cover-brand').first().getAttribute('aria-label'),'Ringbound');
  assert.equal(await page.locator('.brand-symbol svg').count(),1);
  const brandFits=await page.locator('.brand-name').evaluate(el=>{const r=el.getBoundingClientRect();const a=document.querySelector('.bar-actions').getBoundingClientRect();return r.right<=a.left+1 && r.left>=0});
  assert.ok(brandFits,'brand overlaps header controls at '+width);
  await page.screenshot({path:'/tmp/ringbound-'+width+'-cover.png'});
  await page.getByRole('button',{name:'Open today'}).click();
  await page.locator('.book-shell').waitFor();
  // The day page may refresh once after opening. Test the stable visible guide.
  await page.waitForTimeout(550);
  const help=page.locator('[data-feature-help]').first();
  if(width<1200)await help.tap();else await help.click();
  if(!await page.getByText('Your Ringbound guide',{exact:true}).isVisible()){
   await page.waitForTimeout(450);
   if(width<1200)await help.tap();else await help.click();
  }
  await page.getByText('Your Ringbound guide',{exact:true}).waitFor({timeout:5000});
  await page.getByRole('button',{name:'Close explanation'}).click();
  await page.screenshot({path:'/tmp/ringbound-'+width+'-calendar.png'});
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.brand-name').waitFor();
  assert.ok(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).tasks.some(t=>t.id==='keep-task')));
  assert.deepEqual(errors,[]);
  console.log(width,height,'Ringbound cover, header, calendar help and legacy storage passed');
  await page.close();
 }
}finally{await browser.close();}
