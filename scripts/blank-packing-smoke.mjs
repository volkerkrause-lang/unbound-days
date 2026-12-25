import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {initialisePacking} from '../pack-go.js';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[1366,1024]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(14000);
  const entries={'form:old-pack:type':'pack-go','form:old-pack:title':'Previous trip'};
  initialisePacking(entries,'old-pack',{legacyDefaults:true});
  entries['form:old-pack:pack:item-clothes-0:packed']='1';
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(entries=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },entries);
  const catalogue=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await planning.click();
   await page.locator('#planner-catalogue').waitFor();
  };
  await page.goto(url);
  await catalogue();
  await page.locator('[data-library-saved]>summary').click();await page.locator('[data-planner-open="old-pack"]').first().click();
  const view=page.locator('.pack-go');
  await view.first().waitFor();
  await page.locator('[data-pack-view=packing]').first().click();
  assert.equal(await page.getByRole('button',{name:'Unpack Underwear'}).count(),1);
  await catalogue();
  await page.locator('[data-planner-category="travel"]').click();
  await page.locator('[data-planner-template="pack-go"]').click();
  const choices=page.locator('[data-pack-choice="activities"]');
  await choices.first().waitFor();
  assert.equal(await choices.filter({visible:true}).count()>0,true);
  assert.equal(await page.locator('[data-pack-choice]'+ '[aria-pressed=true]').count(),0,'fresh trip starts without preselected choices');
  await page.locator('[data-pack-choice="activities"][data-pack-choice-value="clothing"]').click();
  assert.equal(await page.locator('[data-pack-select-item][aria-pressed=true]').count(),0,'suggestions remain unselected');
  await page.locator('.pack-design-item [data-pack-select-item="Underwear"]').first().click();
  await page.locator('.pack-designer-actions [data-pack-view=packing]').click();
  await page.getByRole('button',{name:'Complete Underwear',exact:true}).waitFor();
  assert.equal(await page.locator('[data-pack-check]').count(),1);
  const data=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  assert.equal(data['form:old-pack:pack:item-clothes-0:packed'],'1');
  console.log(`Packing defaults and legacy selections verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}
