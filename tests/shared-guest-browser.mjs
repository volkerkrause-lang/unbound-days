import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {PGlite} from '@electric-sql/pglite';
import {readFileSync,readdirSync} from 'node:fs';

const db=new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
insert into auth.users values ('00000000-0000-0000-0000-000000000001');`);
for(const migration of readdirSync(new URL('../supabase/migrations/',import.meta.url)).filter(f=>f.includes('_shared_')).sort())
 await db.exec(readFileSync(new URL('../supabase/migrations/'+migration,import.meta.url),'utf8'));
const role=async id=>db.exec(`set role ${id?'authenticated':'anon'}; set request.jwt.claim.sub='${id?'00000000-0000-0000-0000-000000000001':''}';`);
const rpc=async(name,a,p)=>(await db.query('select public.unbound_shared_'+name+'($1,$2) v',[a,JSON.stringify(p)])).rows[0].v;
await role(1);
const {id}=await rpc('note','create',{title:'Weekend plans'});
await rpc('note','add',{id,body:'Bring a picnic blanket',kind:'check'});
const {token}=await rpc('guest_link','create',{id,access:'edit'});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try {
const unsigned=await browser.newContext();
const site='https://guest.local';
const modules=new Map([
 ['/shared-note.html','text/html'],['/shared-notes.css','text/css'],['/shared-note-guest.js','text/javascript'],
 ['/shared-note-gallery.js','text/javascript'],['/shared-note-undo.js','text/javascript'],['/shared-photo-picker.html','text/html'],['/shared-photo-picker.css','text/css'],['/shared-photo-picker.js','text/javascript'],
 ['/dictation.js','text/javascript'],['/personal-ai-photo-source.js','text/javascript'],['/personal-ai.css','text/css'],['/personal-ai.js','text/javascript'],['/personal-ai-image.js','text/javascript'],
 ['/shared-note-file-controls.js','text/javascript'],['/shared-page-photos.js','text/javascript'],['/image-optimisation.js','text/javascript'],['/account-config.js','text/javascript']
]);
const photoUrl='https://upload.wikimedia.org/test/photo.png';
await unsigned.route('**/*',async r=>{
 const u=new URL(r.request().url());
 if(u.origin==='https://commons.wikimedia.org')return r.fulfill({headers:{'access-control-allow-origin':'*'},json:{query:{pages:[
  {title:'File:Woodland.png',imageinfo:[{mime:'image/png',thumburl:photoUrl,descriptionurl:'https://commons.wikimedia.org/wiki/File:Woodland.png',extmetadata:{LicenseShortName:{value:'CC0'}}}]},
  {title:'File:No proven licence.png',imageinfo:[{mime:'image/png',thumburl:photoUrl,descriptionurl:'https://commons.wikimedia.org/wiki/File:Unverified.png'}]}
 ]}}});
 if(u.href===photoUrl)return r.fulfill({headers:{'access-control-allow-origin':'*'},contentType:'image/png',
  body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG9sAAAAASUVORK5CYII=','base64')});
 if(u.origin===site&&modules.has(u.pathname)){
  const body=u.pathname==='/account-config.js'?`export const accountConfig={supabaseUrl:'${site}',supabasePublishableKey:'test'};`:
    readFileSync(new URL('..'+u.pathname,import.meta.url),'utf8');
  return r.fulfill({contentType:modules.get(u.pathname),body});
 }
 if(u.origin===site&&u.pathname==='/rest/v1/rpc/unbound_shared_guest_items'){
  const {a,p}=r.request().postDataJSON();await role(0);
  const respond=(data,status=200)=>r.fulfill({json:data,status});
  try{return await respond(await rpc('guest_items',a,p));}catch(error){return respond({code:error.code,message:error.message},403);}
 }
 return r.abort();
});
const page=await unsigned.newPage();
page.setDefaultTimeout(6500);
await page.setViewportSize({width:375,height:740});
await page.goto(site+'/shared-note.html#'+token);
await page.getByRole('heading',{name:'Weekend plans'}).waitFor();
assert.match(await page.locator('#guest-access').innerText(),/Changes save to this note/);
for(const width of [375,430,820,1366]){
 await page.setViewportSize({width,height:760});
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
}
await page.getByRole('button',{name:'Tick Bring a picnic blanket'}).click();
await page.locator('button[aria-pressed="true"]').waitFor();
await page.locator('#guest-add summary').click();
await page.locator('textarea[name=body]').fill('I can bring drinks');
await page.getByRole('button',{name:'Save to note'}).click();
await page.getByText('I can bring drinks',{exact:true}).waitFor();
await page.getByText('Add photo or tick list',{exact:true}).click();
await page.getByLabel('Checklist item',{exact:true}).fill('Nested snacks');
await page.locator('details.shared-nested-tools').getByRole('button',{name:'Add item',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
await page.locator('details.shared-nested-tools select').selectOption('photo');
const photoField=page.locator('details.shared-nested-tools input[name=camera]');
assert.equal(await photoField.getAttribute('capture'),'environment');
assert.equal(await page.locator('details.shared-nested-tools input[name=gallery]').getAttribute('capture'),null);
const raw=await page.evaluate(()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=3;return canvas.toDataURL('image/png').split(',')[1];});
await page.locator('details.shared-nested-tools input[name=gallery]').setInputFiles({name:'test.png',mimeType:'image/png',buffer:Buffer.from(raw,'base64')});
await page.locator('details.shared-nested-tools input[name=title]').fill('Map photo');
await page.locator('details.shared-nested-tools').getByRole('button',{name:'Attach photo',exact:true}).click();
await page.getByText('Map photo',{exact:true}).waitFor();
await page.getByRole('button',{name:'Open photo: Map photo',exact:true}).click();
await page.locator('.shared-children img').waitFor();
await page.reload();
await page.locator('.shared-children').getByText('Nested snacks',{exact:true}).waitFor();
await page.locator('.shared-children').getByText('Map photo',{exact:true}).waitFor();
await page.getByText('Add photo or tick list',{exact:true}).click();
const nested=page.locator('details.shared-nested-tools form');
await nested.locator('select').selectOption('photo');
for(const width of [320,375,430,820,1366]){
 await page.setViewportSize({width,height:780});
 assert.equal(await nested.locator('.shared-attachment-sources').evaluate(row=>new Set([...row.children].map(b=>Math.round(b.getBoundingClientRect().top))).size),1);
}
await nested.locator('input[name=title]').fill('Woodland photo from web');
const [picker]=await Promise.all([page.waitForEvent('popup'),nested.getByRole('button',{name:'Find photo online'}).click()]);
await picker.getByRole('searchbox',{name:'Search photos'}).fill('woodland');
await picker.getByRole('button',{name:'Search',exact:true}).click();
await picker.getByRole('button',{name:'Add to note: Woodland'}).waitFor();
assert.equal(await picker.getByText('No proven licence').count(),0);
await picker.getByRole('button',{name:'Add to note: Woodland'}).click();
await page.getByText('Woodland photo from web',{exact:true}).waitFor();
await page.reload();
await page.locator('.shared-children').getByText('Woodland photo from web',{exact:true}).waitFor();

await page.getByText('Add photo or tick list',{exact:true}).click();
await nested.locator('select').selectOption('photo');
const openAi=()=>nested.getByRole('button',{name:'Create image with AI'}).click();
const handoff=page.locator('.personal-ai-dialog');
const saveImage=()=>handoff.getByLabel('Choose saved image').setInputFiles({name:'result.png',mimeType:'image/png',buffer:Buffer.from(raw,'base64')});
await openAi();
await handoff.getByRole('button',{name:'Already have an image?'}).click();
await nested.locator('select').evaluate(el=>{el.value='check';el.dispatchEvent(new Event('change'));});
await saveImage();
await handoff.getByRole('button',{name:'Close',exact:true}).click();
assert.equal(await nested.getByText('AI photo ready.',{exact:false}).count(),0);
await nested.locator('select').selectOption('photo');
await openAi();
await handoff.getByRole('button',{name:'Already have an image?'}).click();
await saveImage();
await handoff.waitFor({state:'hidden'});
await nested.getByLabel('Caption (optional)').fill('AI photo from guest');
await nested.getByRole('button',{name:'Attach photo',exact:true}).click();
await page.locator('.shared-children').getByText('AI photo from guest',{exact:true}).waitFor();
await page.reload();
await page.locator('.shared-children').getByText('AI photo from guest',{exact:true}).waitFor();
const tools=page.locator('#guest-checklist');
await tools.getByRole('button',{name:'Clear tick marks',exact:true}).click();
await page.getByRole('button',{name:'Tick Bring a picnic blanket'}).and(page.locator('[aria-pressed=false]')).waitFor();
await page.getByRole('button',{name:'Undo',exact:true}).click();
await page.getByRole('button',{name:'Tick Bring a picnic blanket'}).and(page.locator('[aria-pressed=true]')).waitFor();
const childBar=page.locator('.shared-text-card .shared-checklist-tools');
await childBar.getByRole('button',{name:'Clear list in I can bring drinks',exact:true}).waitFor();
page.once('dialog',d=>d.accept());
await childBar.getByRole('button',{name:'Clear list in I can bring drinks',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor({state:'hidden'});
assert.equal(await tools.getByRole('button',{name:'Undo',exact:true}).isDisabled(),true);
await childBar.getByRole('button',{name:'Undo in I can bring drinks',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
await childBar.getByRole('button',{name:'Redo in I can bring drinks',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor({state:'hidden'});
await childBar.getByRole('button',{name:'Undo in I can bring drinks',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
page.once('dialog',d=>d.dismiss());
await tools.getByRole('button',{name:'Clear all lists',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
page.once('dialog',d=>d.accept());
await tools.getByRole('button',{name:'Clear all lists',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor({state:'hidden'});
await page.getByText('I can bring drinks',{exact:true}).waitFor();
await page.getByText('Map photo',{exact:true}).waitFor();
await page.locator('#guest-history').getByRole('button',{name:'Undo',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
await page.locator('#guest-history').getByRole('button',{name:'Redo',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor({state:'hidden'});
await page.locator('#guest-history').getByRole('button',{name:'Undo',exact:true}).click();
await page.getByText('Nested snacks',{exact:true}).waitFor();
await role(1);
const ownerNote=await rpc('note','read',{id});
assert.equal(ownerNote.entries.length,6);assert.equal(ownerNote.entries[0].done,true);
const view=await rpc('guest_link','create',{id,access:'view'});
await page.goto(site+'/shared-note.html#'+view.token);
await page.reload();
await page.getByText('View only',{exact:true}).waitFor();
assert.equal(await page.getByRole('button',{name:'Save to note'}).count(),0);
assert.equal(await page.getByRole('button',{name:'Edit',exact:true}).count(),0);
assert.equal(await page.getByRole('button',{name:'Clear all lists',exact:true}).count(),0);
assert.equal(await page.getByRole('button',{name:'Create image with AI',exact:true}).count(),0);
await page.goto(site+'/shared-note.html#'+token);
await page.reload();
await page.getByText(/This link is no longer available/).waitFor();
console.log('Guest browser: no sign-in, tick and add, owner reads changes, reload, AI attachment, stale target, view-only, replaced link denied, no overflow at 375/430/820/1366px');
}finally{await browser.close();await db.close();}
