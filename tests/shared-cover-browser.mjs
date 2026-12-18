import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync,readdirSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite(), user='00000000-0000-0000-0000-000000000001';
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${user}');create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;`);
for(const f of readdirSync('supabase/migrations').filter(f=>f.includes('_shared_')).sort())await db.exec(readFileSync('supabase/migrations/'+f,'utf8'));
const rpc=async (name,a,p,isOwner=false)=>db.transaction(async tx=>{
 await tx.exec(`set local role ${isOwner?'authenticated':'anon'};set local request.jwt.claim.sub='${isOwner?user:''}';`);
 assert.match(name,/^unbound_shared_\w+$/);
 return (await tx.query('select public.'+name+'($1,$2) data',[a,p])).rows[0].data;
});
const own=(name,a,p)=>rpc('unbound_shared_'+name,a,p,true);
const assetRoot=process.env.UNBOUND_COVER_ASSETS||'.';
const {id}=await own('note','create',{title:'Shared groceries'});
await own('note','add',{id,kind:'check',body:'Pears'});
await own('note','add',{id,kind:'text',body:'Fresh produce'});
const parent=(await own('note','read',{id})).entries.find(x=>x.body==='Fresh produce');
await own('page_items','add_child',{id,parent:parent.id,kind:'check',body:'Apples'});
await own('page','attach',{id,title:'Garden',jpeg:'/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCABGAFoDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDFooorhPMCiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooA//2Q=='});
const link=(await own('guest_link','create',{id,access:'edit'})).token;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const context=await browser.newContext({viewport:{width:375,height:780},isMobile:true,hasTouch:true});
 await context.route('https://unbound.example/**',async route=>{
  const u=new URL(route.request().url()),path=u.pathname;
  if(path.includes('/rpc/')){
   const p=route.request().postDataJSON();try{return route.fulfill({json:await rpc(path.split('/').pop(),p.a,p.p,p.owner===true)});}
   catch(e){return route.fulfill({status:400,json:{code:e.code,message:e.message}});}
  }
  if(path==='/account-config.js')return route.fulfill({contentType:'text/javascript',body:"export const accountConfig={supabaseUrl:'https://unbound.example',supabasePublishableKey:'fixture'};"});
  if(path==='/')return route.fulfill({contentType:'text/html',body:`<meta name="viewport" content="width=device-width, initial-scale=1"><style>dialog{width:min(580px,90vw);box-sizing:border-box}</style><link rel="stylesheet" href="/notebook-back.css"><link rel="stylesheet" href="/shared-notes.css"><link rel="stylesheet" href="/personal-ai.css"><button data-shared-open="${id}">Open note</button><dialog id="d"></dialog><script type="module">import {createSharedNotes} from '/shared-notes.js';const d=document.querySelector('#d');createSharedNotes({modal:d,accounts:{user:{id:"${user}"},client:{async rpc(name,p){const r=await fetch('/rpc/'+name,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...p,owner:true})});const j=await r.json();return r.ok?{data:j}:{error:j}}}},openModal(title,body){d.innerHTML='<h1>'+title+'</h1>'+body;if(!d.open)d.showModal();}});</script>`});
  return route.fulfill({body:readFileSync(assetRoot+(path==='/shared-note'?path+'.html':path)),contentType:path.endsWith('.css')?'text/css':path.endsWith('.js')?'text/javascript':'text/html'});
 });
 const owner=await context.newPage();owner.setDefaultTimeout(7500);owner.on('pageerror',console.error);owner.on('console',m=>{if(m.type()==='error')console.log(m.text());});

 const jpg=Buffer.from((await own('page','photo',{id,entry:(await own('note','read',{id})).entries.find(e=>e.body==='Garden').id})).jpeg,'base64');
 await context.route('https://images.example.com/**',r=>r.fulfill({body:jpg,contentType:'image/jpeg',headers:r.request().url().endsWith('allowed.jpg')?{'Access-Control-Allow-Origin':'https://unbound.example'}:{'Access-Control-Allow-Origin':'https://other.example.com'}}));
 const fixtures={title:'File:Woodland.jpg',imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/allowed.jpg',descriptionurl:'https://commons.wikimedia.org/wiki/File:Woodland.jpg',extmetadata:{LicenseShortName:{value:'CC0'}}}]};
 await context.route('https://commons.wikimedia.org/w/api.php?*',r=>r.fulfill({json:{query:{pages:[fixtures]}},headers:{'Access-Control-Allow-Origin':'*'}}));
 await context.route('https://upload.wikimedia.org/allowed.jpg',r=>r.fulfill({body:jpg,contentType:'image/jpeg',headers:{'Access-Control-Allow-Origin':'*'}}));
 async function fromWeb(form){
  const [popup]=await Promise.all([owner.waitForEvent('popup'),form.getByRole('button',{name:'From the web'}).click()]);
  await popup.getByRole('heading',{name:'Find a cover photo'}).waitFor();
  await popup.getByLabel('Search photos').fill('Woodland');
  await popup.getByRole('button',{name:'Search',exact:true}).click();
  await popup.getByRole('button',{name:'Use as cover photo: Woodland'}).click();
 }
 async function checkLayout(scope){
  await owner.mouse.move(0,0);
  const result=await scope.evaluate(el=>[...el.querySelectorAll('.shared-photo-source')].map(b=>({y:b.getBoundingClientRect().top,w:b.offsetWidth,t:b.getBoundingClientRect().height,c:getComputedStyle(b).backgroundColor})));
  assert.equal(result.length,3);
  assert.equal(new Set(result.map(a=>a.y)).size,1);
  assert.equal(new Set(result.map(a=>a.c)).size,1);
  assert.ok(result.every(a=>a.w>48&&a.t>=44));
 }
 await owner.goto('https://unbound.example/');await owner.getByRole('button',{name:'Open note'}).tap();
 const checklist=owner.locator('[data-shared-count]');
 await checklist.filter({hasText:'Tick list · 0 of 1 ticked'}).waitFor();
 const showsIcon=async locator=>assert.match(await locator.evaluate(el=>getComputedStyle(el,'::before').maskImage),/svg/);
 await showsIcon(checklist);
 assert.ok(await owner.getByRole('button',{name:'Clear tick marks',exact:true}).isDisabled());
 assert.ok(await owner.getByRole('button',{name:'Undo',exact:true}).isDisabled());
 assert.ok(await owner.getByRole('button',{name:'Redo',exact:true}).isDisabled());
 await owner.locator('.shared-add-drawer > summary').tap();
 const tickList=owner.locator('.shared-add-tabs').getByRole('button',{name:'Tick list',exact:true});
 await showsIcon(tickList);
 await tickList.tap();
 await owner.getByLabel('Add a checklist item').waitFor();
 await owner.locator('.shared-add-drawer > summary').tap();
 await owner.getByRole('button',{name:'Add cover photo',exact:true}).tap();
 const form=owner.locator('[data-shared-form="cover:set"]');
 assert.equal(await form.getByLabel('Camera').getAttribute('capture'),'environment');
 for(const viewport of [{width:320,height:690},{width:375,height:780},{width:820,height:1180},{width:1180,height:820},{width:1366,height:900}]){
  await owner.setViewportSize(viewport);
  await checkLayout(form);
  const back=owner.getByRole('button',{name:'Back to Notes',exact:true});
  const design=await back.evaluate(b=>({height:b.offsetHeight,mask:getComputedStyle(b,'::before').maskImage,bg:getComputedStyle(b).backgroundColor}));
  assert.ok(design.height>=44&&design.mask.includes('svg'));
  assert.equal(design.bg,'rgb(237, 242, 232)');
  assert.ok(await owner.locator('.shared-workspace').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 await owner.setViewportSize({width:375,height:780});
 for(const item of await owner.locator('.shared-check-card').all()){
  const size=await item.boundingBox();assert.ok(size.height>=44&&size.height<=49,`compact row: ${size.height}`);
 }
 assert.equal(await owner.getByRole('button',{name:'Tick Pears'}).evaluate(x=>x.getBoundingClientRect().height),44);
 await owner.getByRole('button',{name:'Tick Apples'}).tap();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=true]').waitFor();
 await owner.locator('[data-checklist-parent]:not([data-checklist-parent=""]) .shared-check-progress').filter({hasText:'Tick list · 1 of 1 ticked'}).waitFor();
 await fromWeb(form);
 await owner.locator('[data-owner-cover]:visible').waitFor();
 assert.match((await own('cover','read',{id})).jpeg,/^\/9j\//);
 await owner.reload();await owner.getByRole('button',{name:'Open note'}).tap();
 await owner.locator('[data-owner-cover]:visible').waitFor();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=true]').waitFor();
 await owner.locator('[data-checklist-parent]:not([data-checklist-parent=""]) .shared-check-progress').filter({hasText:'Tick list · 1 of 1 ticked'}).waitFor();
 const guest=await context.newPage();await guest.goto('https://unbound.example/shared-note#'+link);
 await guest.locator('#guest-cover:visible').waitFor();
 await guest.locator('button[aria-label="Tick Apples"][aria-pressed=true]').waitFor();
 await guest.getByRole('button',{name:'Tick Pears'}).tap();
 await guest.locator('button[aria-label="Tick Pears"][aria-pressed=true]').waitFor();
 const guestReset=guest.getByRole('button',{name:'Clear tick marks',exact:true});
 await showsIcon(guestReset);
 await guestReset.tap();
 await guest.getByRole('button',{name:'Tick Pears'}).locator('xpath=self::*[@aria-pressed="false"]').waitFor();
 assert.ok(await guestReset.isDisabled());
 await guest.getByRole('button',{name:'Tick Apples'}).locator('xpath=self::*[@aria-pressed="true"]').waitFor();
 await guest.getByRole('button',{name:'Undo',exact:true}).click();
 await guest.locator('button[aria-label="Tick Pears"][aria-pressed=true]').waitFor();
 await guest.getByRole('button',{name:'Redo',exact:true}).click();
 await guest.locator('button[aria-label="Tick Pears"][aria-pressed=false]').waitFor();
 await guest.getByRole('button',{name:'Undo',exact:true}).click();
 await guest.locator('button[aria-label="Tick Pears"][aria-pressed=true]').waitFor();
 await owner.getByRole('button',{name:'Clear tick marks in Fresh produce'}).tap();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=false]').waitFor();
 const resetData=await own('note','read',{id});
 assert.equal(resetData.entries.find(x=>x.body==='Pears').done,true);
 assert.equal(resetData.entries.find(x=>x.body==='Apples').done,false);
 assert.ok(resetData.entries.some(x=>x.body==='Garden'));
 const ownerUndo=owner.getByRole('button',{name:'Undo',exact:true});
 await ownerUndo.click();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=true]').waitFor();
 await owner.clock.install();
 await owner.getByRole('button',{name:'Clear tick marks in Fresh produce'}).tap();
 await ownerUndo.locator('xpath=self::*[not(@disabled)]').waitFor();
 await owner.clock.fastForward(10050);
 assert.ok(await ownerUndo.isEnabled());
 assert.equal(await owner.locator('[data-undo-active]').count(),0);
 await ownerUndo.click();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=true]').waitFor();
 await owner.getByRole('button',{name:'Redo',exact:true}).click();
 await owner.locator('button[aria-label="Tick Apples"][aria-pressed=false]').waitFor();
 assert.equal((await own('note','read',{id})).entries.find(x=>x.body==='Apples').done,false);
 await owner.getByRole('button',{name:'Add item',exact:true}).click();
 const mainInput=owner.getByLabel('Add a checklist item');
 for(const title of ['Bananas','Oranges']){
  await mainInput.fill(title);
  await mainInput.press('Enter');
  await owner.getByRole('button',{name:'Tick '+title,exact:true}).waitFor();
  assert.ok(await mainInput.evaluate(e=>document.activeElement===e));
 }
 await owner.getByRole('button',{name:'Add item to Fresh produce',exact:true}).click();
 const nested=owner.locator('.shared-nested-tools[open]').getByLabel('Checklist item');
 for(const title of ['Lemons','Peaches']){
  await nested.fill(title);
  await nested.press('Enter');
  await owner.getByRole('button',{name:'Tick '+title,exact:true}).waitFor();
 }
 await guest.reload();
 await guest.getByRole('button',{name:'Add item to Fresh produce',exact:true}).click();
 const guestDrawer=guest.locator('.shared-nested-tools[open]');
 for(const title of ['Plums','Grapes']){
  await guestDrawer.getByLabel('Checklist item').fill(title);
  await guestDrawer.getByRole('button',{name:'Add item',exact:true}).click();
  await guest.getByRole('button',{name:'Tick '+title,exact:true}).waitFor();
 }
 const saved=(await own('note','read',{id})).entries;
 const parents=(await own('page_items','details',{id})).parents;
 for(const name of ['Lemons','Peaches','Plums','Grapes'])assert.equal(parents[saved.find(x=>x.body===name).id],parent.id);
 for(const name of ['Bananas','Oranges'])assert.ok(!parents[saved.find(x=>x.body===name).id]);

 const backToNotes=()=>owner.getByRole('button',{name:'Back to Notes',exact:true}).click();
 await backToNotes();
 await owner.getByRole('heading',{name:'Your shared notes'}).waitFor();
 await owner.getByRole('button',{name:'Join a note'}).click();
 await owner.getByLabel('Invite link or code').waitFor();
 await backToNotes();
 await owner.getByRole('heading',{name:'Your shared notes'}).waitFor();
 const create=owner.locator('[data-shared-form=create]');
 await create.getByLabel('Start a shared note').fill('Garden plans');
 await create.getByText('Add cover photo').click();
 await checkLayout(create);
 const importAi=async scope=>{
  await scope.getByRole('button',{name:'Create image with AI',exact:true}).click();
  const handoff=owner.locator('.personal-ai-dialog');
  await handoff.getByRole('button',{name:'Already have an image?'}).click();
  await handoff.getByLabel('Choose saved image').setInputFiles({name:'generated.jpg',mimeType:'image/jpeg',buffer:jpg});
  await handoff.waitFor({state:'hidden'});
 };
 await importAi(create);
 await create.locator('[data-cover-draft]:visible').waitFor();
 assert.equal((await own('note','list',{})).some(n=>n.title==='Garden plans'),false);
 await create.getByRole('button',{name:'Create note'}).click();
 await owner.locator('[data-owner-cover]:visible').waitFor();
 await checklist.waitFor({state:'hidden'});
 const created=(await own('note','list',{})).find(n=>n.title==='Garden plans');
 assert.match((await own('cover','read',{id:created.id})).jpeg,/^\/9j\//);
 await owner.getByRole('button',{name:'Change cover photo'}).tap();
 await importAi(owner.locator('[data-shared-form="cover:set"]'));
 await owner.getByText('Cover photo saved.',{exact:true}).waitFor();
 owner.once('dialog',d=>d.accept());
 await owner.getByRole('button',{name:'Remove cover',exact:true}).click();
 await owner.getByText('Cover photo removed.',{exact:true}).waitFor();
 assert.equal((await own('cover','read',{id:created.id})).jpeg,null);
 if(!(await owner.locator('.shared-add-drawer').evaluate(el=>el.open)))await owner.locator('.shared-add-drawer > summary').click();
 await owner.locator('.shared-add-tabs').getByRole('button',{name:'Photo',exact:true}).click();
 const attach=owner.locator('[data-shared-form=attach]');
 await importAi(attach);
 await attach.getByText('AI photo ready.',{exact:false}).waitFor();
 await attach.getByLabel('Caption (optional)').fill('Generated attachment');
 await attach.getByRole('button',{name:'Attach photo',exact:true}).click();
 await owner.getByRole('button',{name:'Open photo: Generated attachment',exact:true}).waitFor();
 await backToNotes();
 await owner.getByText('Garden plans',{exact:true}).waitFor();
 console.log('Shared Notes repeated additions to the same checklist, scoped reset and undo, back navigation, shared cover controls, web selection, reload, guest visibility, compact checklist rows, and AI create/replace cover and attach photo passed.');
}finally{await browser.close();await db.close();}
