import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const storedRecipe={id:'existing-recipe',title:'Test existing recipe',yield:2,ingredients:[{raw:'200 g rice'}],instructions:['Cook the rice.']};
try{
 for(const [width,height] of [[390,844],[820,1180],[1180,820],[1366,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(recipe=>{
   const key='unbound-days-v1';
   localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'meal-planner:data':JSON.stringify({recipes:[recipe],meals:[]}),keep:'Keep this'},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  },storedRecipe);
  const nav=page.locator('.section-tabs');
  const cover=page.locator('[data-action=open]'),planning=nav.locator('[data-section=goals]');
  const open=async()=>{await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();};
  const catalogue=async()=>{await planning.click();await page.locator('[data-planner-choice=forms]').click();};
  const root=page.locator('#planner-catalogue');
  await page.goto(url);await open();await catalogue();
  await root.locator('[data-planner-category=health]').click();
  assert.equal(await root.locator('[data-planner-template=gym]').count(),1);
  assert.equal(await root.locator('[data-planner-choice=meals]').count(),0);
  await page.getByRole('button',{name:'Back to Categories',exact:true}).click();
  await root.locator('[data-planner-category=cooking]').click();
  await root.locator('[data-planner-choice=meals]').click();
  await page.locator('.mp-card-main').filter({hasText:storedRecipe.title}).waitFor();
  await page.getByRole('button',{name:'Back to Cooking & Food',exact:true}).click();
  await root.locator('[data-planner-choice=meals]').waitFor();
  const pin=root.locator('[data-pin-tool=meals]');
  await pin.click();
  const toolTab=nav.locator('[data-nav-tab-id="tool:meals"]');
  await toolTab.waitFor();await toolTab.click();
  await page.locator('.mp-card-main').filter({hasText:storedRecipe.title}).click();
  await page.getByRole('heading',{name:storedRecipe.title,exact:true}).waitFor();
  await page.getByText('Cook the rice.',{exact:true}).waitFor();
  await page.reload();await open();await toolTab.click();
  await page.locator('.mp-card-main').filter({hasText:storedRecipe.title}).waitFor();
  const notebook=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.equal(notebook.entries.keep,'Keep this');
  assert.equal(JSON.parse(notebook.entries['meal-planner:data']).recipes[0].id,storedRecipe.id);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  assert.deepEqual(errors,[]);
  console.log(width+': Cooking & Food, Health, return navigation, pin and original recipe after reload passed');
  await page.close();
 }
} finally{await browser.close();}
