import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const ctx=await browser.newContext({viewport:{width:834,height:1194},hasTouch:true,serviceWorkers:'allow'});
 const page=await ctx.newPage();page.setDefaultTimeout(60000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
 await page.addInitScript(()=>{if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Synthetic',favorites:[],selectedCalendars:[],ink:'#313a41'}}));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');});
 await page.goto(origin.href,{waitUntil:'domcontentloaded'});await page.locator('.cover-scene .cover-book').waitFor();
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:90000});
 const choose=async id=>{await page.getByRole('button',{name:'Choose desk background'}).click();await page.locator('[data-desk="'+id+'"]').click();};
 const check=async(id,orientation,suffix)=>{
  const filename=id+'-'+orientation+'-'+suffix+'.webp';
  await page.waitForFunction(({id,filename})=>document.body.dataset.deskPhoto===id&&getComputedStyle(document.body,'::before').backgroundImage.includes(filename),{id,filename});
  await page.waitForFunction(async filename=>!!(await caches.match(new URL('assets/desks/'+filename,location.href).href)),filename);
 };
 for(const [id,suffix] of [['kyoto','v2'],['traveller','v1']]){
  await page.setViewportSize({width:834,height:1194});await choose(id);await check(id,'portrait',suffix);
  await page.setViewportSize({width:1194,height:834});await check(id,'landscape',suffix);
  await ctx.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await check(id,'landscape',suffix);
  await page.setViewportSize({width:834,height:1194});await check(id,'portrait',suffix);
  assert.equal(await page.evaluate(()=>localStorage.getItem('unbound-desk-background-v1')),id);
  await ctx.setOffline(false);
  console.log(id,'both orientation photos cached and restored after offline reload');
 }
 await ctx.close();
}finally{await browser.close();}
