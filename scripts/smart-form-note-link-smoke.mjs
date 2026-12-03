import {chromium} from 'playwright';
import assert from 'node:assert/strict';

const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
try{
 for(const [name,width,height] of [['desktop',1366,1024],['iPad landscape',1180,820],['iPad portrait',820,1180],['phone',390,844]]){
  const page=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',hasTouch:name!=='desktop',serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  const errors=[];page.on('pageerror',error=>{errors.push(error.message);console.error(error.stack);});page.setDefaultTimeout(25000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort());
  await page.addInitScript(()=>{
   if(sessionStorage.getItem('form-notebook-link-fixture'))return;
   sessionStorage.setItem('form-notebook-link-fixture','yes');
   const entries={};
   const form=(id,title,components)=>Object.assign(entries,{[`form:${id}:type`]:'custom',[`form:${id}:title`]:title,
    [`form:${id}:custom-definition`]:JSON.stringify({version:1,title,components})});
   form('sample','Example notebook',[
    {id:'orig',type:'note',title:'Independent form note'},
    {id:'link',type:'note-link',title:'Page shortcut'}
   ]);
   const notes=[{id:'original-note',title:'Travel notes',createdAt:'2026-11-12T14:00:00Z'},{id:'original-idea',idea:true,title:'Weekend ideas',ideaStatus:'parked',createdAt:'2026-11-12T15:00:00Z'},{id:'idea-child',idea:true,parentIdeaId:'original-idea',title:'Day two',createdAt:'2026-11-12T16:00:00Z'}];
   entries['note:original-note']='Private notes text';
   entries['note:original-idea']='Long private idea text';
   entries['note:idea-child']='Child page details';
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,tasks:[],events:[],notes,habits:[],entries,ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  });
  const library=async()=>{
   const cover=page.locator('[data-action="open"]'),planning=page.locator('.section-tabs [data-section="goals"]');
   await cover.or(planning).first().waitFor();if(await cover.isVisible())await cover.click();
   await planning.click();await page.locator('[data-planner-choice="custom"]').click();
  };
  const entries=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries);
  const open=id=>page.locator(`[data-planner-open="${id}"]`).first().click();
  await page.goto(url);await library();await open('sample');
  const canvas=page.locator('[data-custom-page]'),caption=canvas.locator('[data-form-note-caption]');
  const linkKey='form:sample:custom:link:notebook-note';
  const button=name=>page.getByRole('button',{name,exact:true});
  const choice=page.locator('#smart-note-link-form').getByRole('combobox',{name:'Notebook page'});
  const assertDoesNotCopy=async()=>{
   const saved=await entries(),copies=Object.entries(saved).filter(([k,v])=>k.startsWith('form:')&&['Long private idea text','Private notes text','Child page details'].includes(v));
   assert.deepEqual(copies,[]);
  };
  await button('Choose a notebook page').click();
  assert.ok((await choice.locator('option').allTextContents()).includes('Travel notes'));
  await choice.selectOption('original-idea');
  await page.locator('#smart-note-link-form').getByRole('button',{name:'Cancel'}).click();
  assert.equal((await entries())[linkKey],undefined);
  await button('Choose a notebook page').click();
  await choice.selectOption('original-note');await button('Save link').click();
  assert.match(await caption.textContent(),/Travel notes/);await assertDoesNotCopy();
  await button('Open original page').click();
  assert.ok(await page.locator('.launchpad-layout').isVisible());
  assert.equal(await page.locator('[data-note-title="original-note"]').inputValue(),'Travel notes');
  await page.locator('[data-note-title="original-note"]').fill('Renamed travel notes');
  await library();await open('sample');
  assert.match(await caption.textContent(),/Renamed travel notes/);
  await button('Change page').click();await choice.selectOption('idea-child');await button('Save link').click();
  assert.equal(await caption.textContent(),'Idea page · Day two');
  await button('Use').click();assert.equal(await button('Change page').count(),0);
  await page.reload();await library();await open('sample');
  assert.equal((await entries())[linkKey],'idea-child');await assertDoesNotCopy();
  await button('Open original page').click();
  assert.equal(await page.locator('.idea-page-tabs [data-note="idea-child"]').getAttribute('aria-current'),'page','link opens the exact subpage');
  await library();await open('sample');
  await button('Design').click();
  await button('Unlink page').click();
  assert.equal((await entries())[linkKey],undefined);
  assert.equal((await entries())['note:idea-child'],'Child page details');
  await button('Choose a notebook page').click();await choice.selectOption('idea-child');await button('Save link').click();
  await button('Open original page').click();
  await page.locator('.idea-page-actions [data-delete-note="idea-child"]').click();
  await page.locator('#confirm-action').click();
  await library();await open('sample');
  assert.equal(await caption.textContent(),'This notebook page is unavailable.');
  assert.equal(await button('Open original page').count(),0);
  assert.equal((await entries())['note:original-note'],'Private notes text');

  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(name+': page link, live rename, exact subpage, unlink and reload passed');
 }
}finally{await browser.close();}
