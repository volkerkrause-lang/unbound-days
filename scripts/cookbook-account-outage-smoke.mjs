// Synthetic signed-in account recovery while the notebook API returns HTTP 402.
// All non-local requests are intercepted; no real accounts, data or providers.

import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const rows=new Map();let serial=0,uploads=0,cloudCalls=0;
function request(path,options={}){
 if(path.startsWith('drive/v3/files?')&&new URLSearchParams(path.split('?')[1]).get('q')?.includes("name = 'Ringbound'"))return {files:[{id:'fixture-ringbound-folder',name:'Ringbound',mimeType:'application/vnd.google-apps.folder',ownedByMe:true,shared:false,trashed:false,capabilities:{canAddChildren:true},permissions:[{type:'user',role:'owner'}]}]};
  if(path.includes('generateIds'))return {ids:['recipefile'+(++serial)]};
 if(path.startsWith('upload/')){
  uploads++;const bytes=Buffer.from(options.body),boundary=options.headers['Content-Type'].split('boundary=')[1];
  const first=bytes.indexOf('\r\n\r\n'),metaEnd=bytes.indexOf('\r\n--'+boundary,first+4),metadata=JSON.parse(bytes.subarray(first+4,metaEnd).toString());
  assert.equal(metadata.appProperties.ringboundCookbook,'1');assert.deepEqual(metadata.parents,['fixture-ringbound-folder']);
  const mediaStart=bytes.indexOf('\r\n\r\n',metaEnd)+4,mediaEnd=bytes.lastIndexOf('\r\n--'+boundary),blob=bytes.subarray(mediaStart,mediaEnd);
  const record={...metadata,size:String(blob.length),sha256Checksum:createHash('sha256').update(blob).digest('hex')};
  rows.set(metadata.id,{record,blob});return record;
 }
 if(path.startsWith('drive/v3/files?'))return {files:[...rows.values()].map(x=>x.record)};
 if(path.includes('?alt=media')){const file=rows.get(path.split('/').at(-1).split('?')[0]);return file.record.mimeType==='application/json'?JSON.parse(file.blob.toString()):{blob:Array.from(file.blob)};}
 throw Error('Unexpected fixture endpoint '+path);
}
const uid='00000000-0000-4000-8000-000000000097';
const image='data:image/jpeg;base64,'+readFileSync(new URL('../assets/recipe-thai-red-curry-paste.jpg',import.meta.url)).toString('base64');
const recipe=(id,title,photo='')=>({id,title,ingredients:[{raw:'100 g rice'}],instructions:['Cook'],yield:2,image:photo});
const recipes=[recipe('fixture-one','Fixture alpha',image),recipe('fixture-two','Fixture beta',image)];
const item={id:'fixture-meal',recipeId:'fixture-one',date:'2026-12-30',title:'Fixture scheduled meal',servings:2};
async function device(width,height,initial,account=uid,identity='fixture-google-one'){
 const user={id:account,email:'cookbook-fixture@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{},created_at:'2026-01-01T00:00:00Z'};
 const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
 const key='unbound-days-v1-account-'+account;
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin===new URL(url).origin)return r.continue();if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co'){if(u.pathname==='/auth/v1/user')return r.fulfill({json:user});if(u.pathname==='/rest/v1/profiles')return r.fulfill({json:{role:'user'}});cloudCalls++;return r.fulfill({status:402,json:{message:'Synthetic quota exhausted'}});}return r.abort();});
 await page.exposeFunction('cookbookTestDrive',request);
 await page.addInitScript(({session,key,initial,identity,item})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[{id:'kept',title:'Keep me'}],notes:[],habits:[],entries:{'meal-planner:data':JSON.stringify({recipes:initial,meals:[item],view:'cookbook'})},ink:{},settings:{cover:0,favorites:[]},trash:[],bookmarks:[]}));
  localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));localStorage.setItem(key+'-backup-onboarding','deferred');localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  window.addEventListener('unbound:cookbook-drive-session',e=>{e.stopImmediatePropagation();const d=e.detail;d.handled=true;d.resolve({identity,active:d.active,request:async(path,opts={})=>{const body=opts.body instanceof Blob?Array.from(new Uint8Array(await opts.body.arrayBuffer())):opts.body;const r=await window.cookbookTestDrive(path,{...opts,body});return r.blob?new Blob([new Uint8Array(r.blob)]):r;}})},true);
 },{session,key,initial,identity,item});
 const open=async()=>{await page.goto(url);await page.locator('header.app-bar:not([inert])').waitFor({timeout:30000});if(await page.locator('#modal[open]').count())await page.locator('#modal').evaluate(d=>d.close());await page.locator('[data-action=open]').first().click();await page.locator('.section-tabs [data-section=goals]').click();await page.locator('[data-library-open=meal-week]').click();await page.locator('.mp-cookbook-cloud').waitFor();};
 await open();
 return {page,ctx,errors,key,open};
}
async function sync(d){
 const panel=d.page.locator('.mp-cookbook-cloud');if(!await panel.evaluate(el=>el.open))await panel.locator('summary').click();
 await panel.locator('[data-mp-cloud-sync]').click();
 await d.page.waitForFunction(()=>document.querySelector('.mp-cookbook-cloud [data-mp-cloud-status]')?.textContent==='Cookbook synced privately with Google Drive.',{},{timeout:30000});
}
const data=async d=>d.page.evaluate(key=>{const n=JSON.parse(localStorage.getItem(key));return {tasks:n.tasks,value:JSON.parse(n.entries['meal-planner:data'])};},d.key);
try{
 const phone=await device(390,844,recipes);await sync(phone);assert.equal(uploads,3,'two records, single deduplicated photo');
 const ipad=await device(834,1194,[]);await sync(ipad);assert.equal(await ipad.page.locator('.mp-recipe-card').count(),2);assert.equal(uploads,3);
 const desktop=await device(1440,1000,[]);await sync(desktop);assert.equal(await desktop.page.locator('.mp-recipe-card').count(),2);
 for(const d of [phone,ipad,desktop]){const s=await data(d);assert.equal(s.value.recipes[0].image,image);assert.deepEqual(s.tasks.map(t=>t.id),['kept']);assert.deepEqual(s.value.meals,[item]);assert.deepEqual(d.errors,[]);}
 await desktop.open();assert.equal(await desktop.page.locator('.mp-recipe-card').count(),2);
 // Other Ringbound account and other Google identity must see no recipe from this namespace.
 const wrongAccount=await device(390,844,[],'00000000-0000-4000-8000-000000000098');await sync(wrongAccount);assert.equal(await wrongAccount.page.locator('.mp-recipe-card').count(),0);
 const wrongGoogle=await device(390,844,[],uid,'fixture-google-two');await sync(wrongGoogle);assert.equal(await wrongGoogle.page.locator('.mp-recipe-card').count(),0);
 assert.equal(uploads,3);assert.ok(cloudCalls>0);console.log(JSON.stringify({result:'signed-in cookbook recovery, deduplicated photo, unrelated tasks/meals, reload, separate Ringbound and Google identities verified',cloudCalls,uploads,devices:5}));
}finally{await browser.close();}
