import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/'),proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage'],...(proxy?{proxy:{server:proxy}}:{})});
const user={id:'00000000-0000-4000-8000-000000000043',email:'desk@example.test',aud:'authenticated',app_metadata:{provider:'email',providers:['email']},user_metadata:{}};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-test',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
const notebook={version:1,events:[],tasks:[],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[568,320],[820,390]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
  await page.route('**/*',r=>{
   const destination=new URL(r.request().url());
   if(destination.origin===url.origin)return r.continue();
   if(destination.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return r.abort();
   if(destination.pathname==='/auth/v1/user')return r.fulfill({json:user});
   if(destination.pathname==='/rest/v1/notebooks'&&r.request().method()==='GET')return r.fulfill({json:[{data:notebook,revision:1}]});
   return r.fulfill({status:404,json:{message:'Synthetic request not supported'}});
  });
  await page.addInitScript(({session,notebook,user})=>{
   localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));
   localStorage.setItem('unbound-days-v1-account-'+user.id,JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },{session,notebook,user});
  await page.goto(url.href);
  await page.waitForFunction(()=>!!document.querySelector('.desk-enabled #app > .cover-scene')&&!document.querySelector('.app-bar').inert);
  const header=page.locator('.app-bar');
  assert.equal(await page.locator('#account-open').textContent(),'My Account');
  assert.deepEqual(await header.evaluate(el=>{
   const css=getComputedStyle(el);
   return [css.backgroundImage,css.backgroundColor,css.backdropFilter];
  }),['none','rgba(0, 0, 0, 0)','none'],'no band or blurred photo across the top');
  assert.deepEqual(await page.locator('.cover-scene').evaluate(el=>[getComputedStyle(el).backgroundImage,getComputedStyle(document.body).backgroundImage.includes('top_down')]),['none',true],'the whole screen uses the same photograph');
  const targets=await header.evaluate(el=>[...el.querySelectorAll('.home-button,.brand,#account-open,#account-logout,[data-action=search],[data-action=settings]')].map(button=>{
   const r=button.getBoundingClientRect(),style=getComputedStyle(button);
   return [button.textContent.trim(),r.width>0&&r.left>=0&&r.right<=innerWidth&&button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)),style.color];
  }));
  assert.ok(targets.every(([,reachable,ink])=>reachable&&ink==='rgb(54, 41, 31)'),JSON.stringify(targets));
  if(width===820&&process.env.DESK_HEADER_SCREENSHOT)await page.screenshot({path:process.env.DESK_HEADER_SCREENSHOT});
  await page.getByRole('button',{name:'Settings',exact:true}).tap();
  await page.getByRole('heading',{name:'Your notebook settings'}).waitFor();
  await page.getByRole('button',{name:'Close',exact:true}).tap();
  await page.locator('.cover-scene .cover-open').tap();
  await page.locator('.book-shell').waitFor();
  assert.notEqual(await header.locator('.brand-stack').evaluate(el=>getComputedStyle(el).backgroundColor),'rgb(255, 248, 234)','the open planner does not receive the desk-only plaque');
  await page.getByRole('button',{name:'Home — show notebook cover'}).tap();
  await page.locator('.cover-scene').waitFor();
  console.log(`${width}×${height}: uninterrupted photo, signed-in controls, Settings and Home`);
  await page.close();
 }
}finally{await browser.close();}
