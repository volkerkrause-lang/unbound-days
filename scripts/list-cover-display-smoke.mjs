import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {accountConfig} from '../account-config.js';
const base=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const ownerFixture=(jpeg)=>`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./shared-notes.css"><main><button data-shared-open="note">Open test note</button></main><dialog id="modal"></dialog><script type="module">
import {createSharedNotes} from './shared-notes.js';const modal=document.querySelector('#modal');
const note={id:'note',title:'Fixture shopping note',owner:true,mode:'note',entries:[{id:'check',kind:'check',done:false,body:'Milk',version:1}],members:[]};
window.actions=[];
createSharedNotes({accounts:{user:{id:'fixture'},client:{async rpc(name,{a,p}){window.actions.push([name,a]);if(name==='unbound_shared_cover')return {data:{jpeg:${JSON.stringify(jpeg)}}};if(a==='read')return {data:note};if(a==='details')return {data:{mode:'note',parents:{},blocks:{}}};if(a==='list')return {data:[note]};return {data:{}};}}},modal,openModal(title,html){modal.innerHTML='<h2>'+title+'</h2>'+html;if(!modal.open)modal.showModal()}});
</script>`;
const jpegFor=async(page,w,h)=>page.evaluate(({w,h})=>{const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');ctx.fillStyle='#fff3df';ctx.fillRect(0,0,w,h);ctx.fillStyle='#163e29';ctx.font='24px sans-serif';ctx.fillText('TOP',10,30);ctx.fillText('BOTTOM',10,h-10);return c.toDataURL('image/jpeg').split(',')[1]}, {w,h});
async function ratio(img,w,h,mode){
 await img.waitFor();await img.evaluate(el=>el.decode());
 const r=await img.evaluate(el=>({w:el.clientWidth,h:el.clientHeight,nw:el.naturalWidth,nh:el.naturalHeight,fit:getComputedStyle(el).objectFit}));
 assert.deepEqual([r.nw,r.nh],[w,h]);
 assert.equal(r.fit,mode==='full'?'contain':'cover');
 if(mode==='full')assert.ok(Math.abs(r.h-r.w*h/w)<=2,JSON.stringify(r));
}
try{
 for(const [width,height] of [[390,844],[820,1180],[1180,820],[1366,900]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',err=>errors.push(err.message));
  const landscape=await jpegFor(page,480,240),portrait=await jpegFor(page,240,480);
  const tall=width===390||width===1180, shopping= tall?portrait:landscape, owner=tall?landscape:portrait, guest=tall?portrait:landscape;
  const [sw,sh]=tall?[240,480]:[480,240], [ow,oh]=tall?[480,240]:[240,480];
  // Shopping uses actual deployed entrypoint. Shared owner uses the same component and mocked RPC.
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===new URL(base).origin){
    if(u.pathname==='/cover-owner-fixture')return r.fulfill({contentType:'text/html',body:ownerFixture(owner)});
    return r.continue();
   }
   if(u.origin===new URL(accountConfig.supabaseUrl).origin&&u.pathname.includes('/rest/v1/rpc/')){
    const headers={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,apikey','access-control-allow-methods':'POST,OPTIONS'};
    if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
    const {a}=r.request().postDataJSON();
    if(u.pathname.endsWith('unbound_shared_cover'))return r.fulfill({headers,json:{jpeg:guest,revision:'cover1'}});
    if(a==='read')return r.fulfill({headers,json:{title:'Guest shopping list',subtitle:'',mode:'note',access:'edit',entries:[{id:'tick',kind:'check',body:'Milk',done:false,version:1}],parents:{}}});
   }
   return r.abort();
  });
  await page.addInitScript(jpeg=>{
   const key='unbound-days-v1';localStorage.setItem(key+'-backup-onboarding','deferred');
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[{id:'milk',title:'Milk',listId:'shop',done:false}],notes:[],habits:[],entries:{'shopping:cover-photo:v1':jpeg,keep:'Keep'},ink:{},settings:{cover:0,favorites:[],taskLists:[{id:'shop',title:'Shopping List'}]},trash:[],bookmarks:[]}));
  },shopping);
  await page.goto(new URL('?shopping=1',base).href);
  let img=page.locator('.shopping-cover-image');let picker=page.getByLabel('Cover display',{exact:true});
  await ratio(img,sw,sh,'full');
  await picker.selectOption('banner');await ratio(img,sw,sh,'banner');
  await page.goto(new URL('?shopping=1',base).href);await ratio(img,sw,sh,'banner');
  await picker.selectOption('full');await ratio(img,sw,sh,'full');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['shopping:cover-photo:v1']),shopping);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  await page.goto(new URL('/cover-owner-fixture',base).href);
  await page.getByRole('button',{name:'Open test note'}).click();
  img=page.locator('[data-owner-cover]');picker=page.getByLabel('Cover display',{exact:true});
  await ratio(img,ow,oh,'full');await picker.selectOption('banner');await ratio(img,ow,oh,'banner');
  assert.ok((await page.evaluate(()=>window.actions)).every(([name,a])=>['read','details','list','status'].includes(a)));
  await page.reload();await page.getByRole('button',{name:'Open test note'}).click();await ratio(img,ow,oh,'banner');
  await picker.selectOption('full');await ratio(img,ow,oh,'full');
  assert.equal(await img.getAttribute('src'),'data:image/jpeg;base64,'+owner);
  await page.goto(new URL('/shared-note.html#'+'a'.repeat(64),base).href);
  img=page.locator('#guest-cover');picker=page.getByLabel('Cover display',{exact:true});
  await ratio(img,sw,sh,'full');await picker.selectOption('banner');await ratio(img,sw,sh,'banner');
  await picker.selectOption('full');await ratio(img,sw,sh,'full');
  assert.equal(await img.getAttribute('src'),'data:image/jpeg;base64,'+guest);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);
  assert.deepEqual(errors,[]);
  console.log(width+'px Shopping, owner Shared Notes and guest cover full/banners, original bytes and reload passed');
  await page.close();
 }
}finally{await browser.close()}
