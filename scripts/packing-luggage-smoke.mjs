import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/',proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [width,height] of [[390,844],[820,1180],[1366,1024]]){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  page.setDefaultTimeout(12000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(localStorage.getItem('unbound-days-v1'))return;
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const catalogue=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();
   if(await cover.isVisible())await cover.click();
   await planning.click();
   await page.locator('[data-planner-choice="forms"]').first().click();
  };
  await page.goto(url);await catalogue();
  await page.locator('[data-planner-category="travel"]').click();
  await page.locator('[data-planner-template="pack-go"]').click();
  await page.locator('[data-pack-choice="transport"][data-pack-choice-value="air"]').click();
  const choice=page.locator('[data-pack-luggage="personal"]');
  assert.equal(await choice.getAttribute('aria-pressed'),'false');
  await choice.click();
  await page.locator('[data-pack-luggage="cabin"]').click();
  await page.getByRole('button',{name:'Add another person'}).click();
  assert.equal(await choice.getAttribute('aria-pressed'),'false');
  await page.locator('[data-pack-luggage="checked"]').click();
  await page.getByRole('button',{name:'Person 1',exact:true}).click();
  assert.equal(await choice.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-pack-luggage="checked"]').getAttribute('aria-pressed'),'false');
  await page.locator('[data-pack-choice="activities"][data-pack-choice-value="toiletries"]').click();
  await page.locator('.pack-design-item [data-pack-select-item="Shampoo"]').click();
  await page.locator('.pack-design-item').filter({has:page.locator('[data-pack-select-item="Shampoo"]')}).getByText(/usually up to 100 ml/).waitFor();
  await page.locator('.pack-designer-actions [data-pack-view=packing]').click();
  const row=page.locator('.pack-row').filter({has:page.getByRole('button',{name:'Complete Shampoo',exact:true})});
  await row.getByLabel('Edit Shampoo').click();
  await row.getByLabel('Container capacity (ml)').fill('150');
  await row.getByLabel('Container capacity (ml)').press('Tab');
  await row.getByText(/150 ml exceeds/).waitFor();
  await row.getByLabel('Edit Shampoo').click();
  await row.getByLabel('Packing location').selectOption('checked');
  await row.locator('[data-pack-liquid-warning]').waitFor({state:'detached'});
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const key=Object.keys(saved).find(k=>k.endsWith(':luggage-person-1')).split(':')[1];
  await page.reload();await catalogue();
  await page.locator(`[data-planner-open="${key}"]`).first().click();
  await choice.waitFor();
  assert.equal(await choice.getAttribute('aria-pressed'),'true');
  assert.equal(await page.locator('[data-pack-luggage="cabin"]').getAttribute('aria-pressed'),'true');
  console.log(`Packing luggage and liquid checks verified at ${width}×${height}`);
  await page.close();
 }
}finally{await browser.close();}
