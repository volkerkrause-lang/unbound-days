import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../_site/',import.meta.url)),origin='https://unbound-development.pages.dev';
const uid='00000000-0000-4000-8000-000000000042',key='unbound-days-v1-account-'+uid,sessionKey='sb-msgitgnzgfrsaxgklohy-auth-token';
const user={id:uid,email:'example@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf','.webmanifest':'application/manifest+json'};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,owner] of [['small-phone',320,720,true],['phone',390,844,true],['phone-landscape',844,390,true],['iPad',834,1194,true],['iPad-landscape',1194,834,true],['desktop',1440,900,true],['non-owner',390,844,false]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,timezoneId:'Europe/London',reducedMotion:'reduce',serviceWorkers:'block'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  await page.addInitScript(({key,sessionKey,user})=>{
   localStorage.setItem(sessionKey,JSON.stringify({access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user}));
   localStorage.setItem(key,JSON.stringify({version:1,events:[],tasks:[],notes:[],habits:[],entries:{'synthetic-note':'Do not lose this notebook'},ink:{},trash:[],bookmarks:[],googleCacheAccount:'google-one',settings:{favorites:[],selectedCalendars:['primary'],defaultCalendar:'primary',backupProvider:'dropbox'}}));
   localStorage.setItem(key+'-backup-onboarding','deferred');
  },{key,sessionKey,user});
  let requests=0,firstStatus='pending',ledgerStatus='pending';
  await page.route('**/*',async r=>{
   const u=new URL(r.request().url());
   if(u.origin===origin){
    if(u.pathname.startsWith('/api/google-oauth/'))return r.fulfill({status:503,json:{status:'unavailable'}});
    if(u.pathname==='/api/owner-progress'){requests++;assert.equal(r.request().method(),'POST');assert.equal(r.request().headers().authorization,'Bearer synthetic-google-direct');return owner?r.fulfill({headers:{'Cache-Control':'private, no-store'},json:{available:true,schema:1,version:'0.4.465',tests:864,updatedAt:ledgerStatus==='passed'?'2026-12-29T13:46:00Z':'2026-12-29T13:45:00Z',verifiedAdminAt:new Date().toISOString(),admin:{schema:1,updatedAt:firstStatus==='passed'?'2026-12-29T13:46:00Z':'2026-12-29T13:45:00Z',users:{active:null,registered:null,sessions:null,heartbeatAt:null},services:{r2:{status:'healthy',asOf:new Date().toISOString(),metrics:{storage:firstStatus==='passed'?'0.2 GB':'0.1 GB',storageAllowance:'10 GB-month'}},d1:{status:'watch',asOf:new Date().toISOString(),metrics:{database:'69.6 KB',databaseLimit:'Unavailable',overage:'Unavailable'}},supabase:{status:'action-needed',asOf:new Date().toISOString(),metrics:{restriction:'Quota reached'}},github:{status:'watch',asOf:new Date().toISOString(),metrics:{repository:'Public repository',cache:'9 GB'}}},costs:{estimated:'Total unavailable · R2 estimated £0 for observed usage',charged:null,overage:null,reset:null},messages:firstStatus==='passed'?[]:[{id:'synthetic-quota',title:'Synthetic private attention',service:'supabase',time:'2026-12-29T13:45:00Z',severity:'warning',explanation:'Example issue only.',action:'Review later.'}]},items:[{id:'a',category:'Security',title:'Synthetic private check',status:ledgerStatus,detail:'Evidence is private'},{id:'b',category:'Devices',title:'Browser test',status:'passed'},{id:'c',category:'Devices',title:'Physical test',status:'blocked'}]}}):r.fulfill({status:404,json:{}});}
    const file=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!file.startsWith(root))return r.abort();
    try{return await r.fulfill({status:200,contentType:mime[path.extname(file)]||'application/octet-stream',body:await readFile(file)})}catch{return r.fulfill({status:404,body:'Not found'});}
   }
   if(u.hostname==='msgitgnzgfrsaxgklohy.supabase.co')return r.fulfill({status:402,json:{message:'Egress Exceeded'}});
   if(u.hostname==='accounts.google.com'&&u.pathname==='/gsi/client')return r.fulfill({contentType:'application/javascript',body:"window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>true,initTokenClient:o=>({requestAccessToken:()=>queueMicrotask(()=>o.callback({access_token:'synthetic-google-direct',expires_in:3600}))})}}};"});
   if(u.hostname==='www.googleapis.com'){
    if(u.pathname==='/oauth2/v3/userinfo')return r.fulfill({json:{sub:'google-one'}});
    if(u.pathname.endsWith('/users/me/calendarList'))return r.fulfill({json:{items:[{id:'primary',summary:'Synthetic Calendar',primary:true,accessRole:'owner'}]}});
    if(u.pathname.endsWith('/events'))return r.fulfill({json:{items:[],nextSyncToken:'sync-token'}});
    if(u.pathname.startsWith('/tasks/v1/'))return r.fulfill({json:{items:[]}});
   }
   return r.abort();
  });
  await page.goto(origin);await page.locator('header.app-bar:not([inert])').waitFor();
  const icon=page.getByRole('button',{name:'Ringbound Admin',exact:true});
  assert.equal(await icon.isVisible(),false);
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByText('Google without notebook cloud',{exact:true}).click();
  await page.getByRole('button',{name:'Connect directly to Google',exact:true}).click();
  await page.getByText('Connected directly for this session',{exact:false}).waitFor();
  await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
  await page.waitForFunction(()=>Boolean(document.querySelector('[data-owner-progress-open]'))); // cover still intact
  if(owner){
   await icon.waitFor({state:'visible'});
   await icon.click();await page.getByText('Infrastructure',{exact:true}).waitFor();
   assert.equal(await page.getByText('The road to launch',{exact:true}).count(),1);
   const launch=page.locator('[data-admin-section="launch"]'),meter=launch.locator('progress');
   assert.equal(await meter.getAttribute('value'),'1');
   assert.equal(await meter.getAttribute('max'),'3');
   assert.equal(await meter.isVisible(),true);
   assert.equal(await launch.evaluate(el=>el.open),false);
   await launch.locator('summary').click();
   await page.getByText('Synthetic private check',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Blocked 1',exact:true}).click();
   assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
   await page.getByRole('button',{name:'All 3',exact:true}).click();
   await page.getByText('Synthetic private check',{exact:true}).waitFor();
   await launch.locator('summary').click();
   assert.equal(await meter.isVisible(),true);
   const costCard=page.locator('[data-admin-section="costs"]');
   const costSummary=costCard.locator(':scope > summary');
   const longCost=page.getByText('Total unavailable · R2 estimated £0 for observed usage',{exact:true});
   assert.equal(await costSummary.innerText(),'Costs','cost detail belongs inside the section');
   assert.equal(await longCost.count(),1);
   assert.equal(await longCost.isVisible(),false);
   const headerFit=await page.locator('.admin-section-heading').evaluateAll(headers=>headers.map(h=>{
    const title=h.querySelector('.admin-section-title strong'),preview=h.querySelector('.admin-section-preview'),arrow=h.querySelector('.admin-chevron');
    const bounds=e=>e?.getBoundingClientRect();
    const textBounds=e=>{if(!e)return [];const r=document.createRange();r.selectNodeContents(e);return [...r.getClientRects()].filter(x=>x.width&&x.height);};
    const overlap=(a,b)=>a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1;
    const outer=bounds(h),labels=[...textBounds(title),...textBounds(preview)];
    return {title:title.textContent,ok:labels.every(r=>r.left>=outer.left-1&&r.right<=outer.right+1&&!overlap(r,bounds(arrow)))&&!textBounds(title).some(a=>textBounds(preview).some(b=>overlap(a,b)))};
   }));
   assert.ok(headerFit.every(x=>x.ok),name+' headings must not overlap: '+JSON.stringify(headerFit));
   await costSummary.click();assert.equal(await longCost.isVisible(),true);
   await costSummary.click();assert.equal(await longCost.isVisible(),false);
   for(const section of ['users','infrastructure','costs']){
    const card=page.locator('[data-admin-section="'+section+'"]'),initial=section==='infrastructure';assert.equal(await card.evaluate(el=>el.open),initial);
    await card.locator(':scope > summary').click();assert.equal(await card.evaluate(el=>el.open),!initial);
    await card.locator(':scope > summary').click();assert.equal(await card.evaluate(el=>el.open),initial);
    if(section==='users')await card.locator(':scope > summary').click();
   }

   assert.equal(await page.getByText('1 verified admin · total unavailable',{exact:true}).count(),1);
   assert.equal(await page.getByText('Synthetic private attention',{exact:true}).isVisible(),false);
   const messages=page.locator('.admin-message-toggle');const before=Number(await messages.locator('strong').textContent());assert.ok(before>=1);await messages.click();
   await page.getByText('Synthetic private attention',{exact:true}).waitFor();
   await page.locator('.admin-message').filter({hasText:'Synthetic private attention'}).getByRole('button',{name:'Mark as read',exact:true}).click();
   assert.equal(Number(await messages.locator('strong').textContent()),before-1);
   assert.equal(await page.getByText('Synthetic private attention',{exact:true}).count(),0);
   await page.locator('.admin-service-heading').first().click();
   assert.equal(await page.getByText('10 GB-month',{exact:true}).isVisible(),true);
   for(const [service,part] of [['d1','storage usage is measured'],['github','build artifacts and cache']]){
    const header=page.locator('[data-admin-focus="service-'+service+'"]'),card=header.locator('..'),reason=card.locator('.admin-service-reason');
    assert.equal(await reason.isVisible(),false);await header.click();
    assert.match(await reason.textContent(),new RegExp(part));assert.equal(await reason.isVisible(),true);
    await header.click();assert.equal(await reason.isVisible(),false);
   }
   const fit=await page.locator('#modal').evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth,viewport:innerWidth}));assert.ok(fit.scroll<=fit.width+2&&fit.width<=fit.viewport,name+' no horizontal overflow '+JSON.stringify(fit));
   await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
   await page.waitForFunction(()=>!document.querySelector('[data-owner-progress-content]')?.textContent);
   firstStatus='passed';ledgerStatus='passed';await icon.click();await page.getByText('Infrastructure',{exact:true}).waitFor();assert.equal(await page.getByText('Synthetic private attention',{exact:true}).count(),0);
   assert.equal(await meter.getAttribute('value'),'2');
   await page.getByText('0.2 GB',{exact:true}).first().waitFor();
   if(name==='phone'){
    ledgerStatus='pending'; // checklist-only refresh with unchanged admin timestamp
    await meter.waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('.owner-progress-meter')?.value===1,{},{timeout:75000});
    assert.equal(await page.getByText('0.2 GB',{exact:true}).first().isVisible(),true);
   }
   await page.locator('#modal').getByRole('button',{name:'Close',exact:true}).first().click();
   await page.locator('.cover-tab[data-section="calendar"]').click();
   assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
  }else{
   await page.waitForTimeout(16500);assert.ok(requests>0);assert.equal(await icon.isVisible(),false);assert.equal(await page.getByText('Synthetic private check',{exact:true}).count(),0);
  }
  assert.ok(!(await page.evaluate(()=>Object.values(localStorage).join(' '))).includes('Synthetic private attention'));
  assert.deepEqual(errors,[]);console.log(name+' passed: owner authorization, responsive display, collapsible launch progress and metrics, updated checklist, no local data');await page.close();
 }
}finally{await browser.close();}
