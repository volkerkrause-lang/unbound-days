import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[1366,1024]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(15000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[],travel:{trips:[{id:'rome',name:'Rome',sections:{}},{id:'paris',name:'Paris',sections:{}}],bookings:[{id:'rome-flight',title:'Rome flight',tripId:'rome',type:'Flight'}]}}));
  });
  const travel=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await planning.click();
   await page.locator('[data-planner-choice="forms"]').first().click();
   await page.locator('[data-planner-category="travel"]').first().click();
   await page.locator('[data-planner-choice="travel"]').click();
   await page.locator('#travel-my-trips').waitFor();
  };
  await page.goto(url);
  await travel();
  await page.getByRole('button',{name:'Back to Holiday and Travel'}).click();
  const tool=page.locator('[data-planner-choice="travel"]');
  await tool.waitFor();
  assert.equal(await page.getByText('Holiday and Travel',{exact:true}).filter({visible:true}).count()>0,true);
  await tool.click();
  await page.getByRole('button',{name:/My Trips/}).click();
  const bin=page.getByRole('button',{name:'Delete trip: Rome'});
  page.once('dialog',async d=>{assert.match(d.message(),/Delete “Rome” from My Trips/);await d.dismiss();});
  await bin.click();await bin.waitFor();
  page.once('dialog',async d=>{await d.accept();});
  await bin.click();await bin.waitFor({state:'detached'});
  await page.getByRole('button',{name:'Delete trip: Paris'}).waitFor();
  await page.reload();await travel();
  assert.equal(await bin.count(),0);
  await page.getByText('Deleted trips (1)',{exact:true}).click();
  await page.getByRole('button',{name:'Restore trip: Rome'}).click();await bin.waitFor();
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(state.travel.bookings[0].tripId,'rome');
  console.log(`Travel Planner delete, restore and category navigation verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}
