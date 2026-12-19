import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const site=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[375,820],[820,1180],[1366,920]]){
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
  await p.addInitScript(()=>{
   const k='unbound-days-v1';localStorage.setItem(k+'-backup-onboarding','deferred');
   if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{keep:'unrelated writing'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const enter=async()=>{
   await p.locator('[data-action=open]').click();
   await p.locator('.section-tabs [data-section=goals]').click();
   await p.locator('[data-planner-choice=forms]').click();
   await p.locator('.planner-category-card[data-planner-category=money]').click();
   await p.locator('.planner-card[data-planner-choice=savings]').click();
  };
  await p.goto(site,{waitUntil:'domcontentloaded'});await enter();
  const finder=p.locator('.savings-finder');
  await finder.getByRole('heading',{name:'Savings Finder',exact:true}).waitFor();
  assert.equal(await finder.locator('.sf-category-tile').count(),6);
  const cards=finder.getByRole('button',{name:'Discounts & Memberships',exact:true});
  await cards.click();const asda=finder.locator('[data-savings-card=asda-blue]');
  await asda.getByText(/current 10% discount was not verified/).waitFor();
  assert.equal(await asda.getByRole('link').getAttribute('href'),'https://www.bluelightcard.co.uk/en/asda-discount');
  await finder.getByRole('button',{name:'Show matches for me',exact:true}).click();
  await finder.getByLabel('I work for the NHS',{exact:true}).check();
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['savings:profile:nhs']==='yes');
  await finder.getByRole('button',{name:'Show matches for me',exact:true}).click();
  assert.equal(await asda.count(),0,'NHS employment alone is not Blue Light membership');
  await finder.getByLabel('I have a Blue Light Card',{exact:true}).check();
  await asda.waitFor();
  await asda.getByRole('button',{name:/Save to shortlist/}).click();
  await asda.getByRole('button',{name:/Remove from shortlist/}).waitFor();
  await finder.getByRole('button',{name:'Saved · 1',exact:true}).click();
  assert.equal(await finder.locator('.sf-card').count(),1);
  await p.reload({waitUntil:'domcontentloaded'});await enter();
  await finder.getByRole('button',{name:'Saved · 1',exact:true}).click();
  await asda.waitFor();
  await finder.getByRole('button',{name:'Earn Extra Money',exact:true}).click();
  await finder.getByRole('searchbox',{name:'Search savings ideas'}).fill('user interviews');
  assert.equal(await finder.locator('.sf-card').count(),1);
  await finder.getByRole('heading',{name:'User Interviews',exact:true}).waitFor();
  await finder.getByRole('searchbox').fill('');
  await finder.getByRole('button',{name:'Benefits & Entitlements',exact:true}).click();
  assert.ok(await finder.locator('[data-savings-card=oyster60]').isVisible());
  assert.ok(await finder.locator('[data-savings-card=freedom-pass]').isVisible());
  assert.ok(await finder.evaluate(el=>el.scrollWidth<=el.clientWidth+1),'tool has no horizontal overflow');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries.keep),'unrelated writing');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(width+': directory, eligibility, search, official links and persistent shortlist passed.');
 }
}finally{await browser.close();}
