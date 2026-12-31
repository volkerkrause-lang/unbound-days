// Synthetic account only. Reproduces the phone/iPad cookbook mismatch with an
// unrelated notebook conflict, exercising actual calendar recipe controls.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const uid='00000000-0000-4000-8000-000000000042',storageKey='unbound-days-v1-account-'+uid;
const user={id:uid,email:'synthetic@example.test',app_metadata:{provider:'email',providers:['email']},user_metadata:{},aud:'authenticated',created_at:'2026-01-01T00:00:00Z'};
const session={access_token:'eyJhbGciOiJIUzI1NiJ9.'+btoa(JSON.stringify({sub:user.id})).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_')+'.synthetic',refresh_token:'synthetic-refresh',token_type:'bearer',expires_at:Math.floor(Date.now()/1000)+3600,user};
const key='meal-planner:data',recipe=(id,title)=>({id,title,yield:2,ingredients:[],instructions:[],image:'',createdAt:'2026-12-21'});
const paste=recipe('paste','Old curry paste'),paella=recipe('paella','Paella'),salmon=recipe('salmon','Salmon'),curry=recipe('curry','Red curry');
const make=recipes=>JSON.stringify({recipes,meals:[],view:'cookbook'});
const blank=()=>({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{},ink:{},trash:[],bookmarks:[],settings:{favorites:[],selectedCalendars:[],ink:'#313a41',cover:0}});
const base={...blank(),entries:{[key]:make([paste,paella]),'day:2026-12-21:notes':'Original'}};
let cloud={...structuredClone(base),entries:{...base.entries,'day:2026-12-21:notes':'Cloud writing'}},revision=2,lastRequest=null,writes=0;
async function start(width,local){
 const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await ctx.addInitScript(({session,storageKey,local})=>{localStorage.setItem('sb-msgitgnzgfrsaxgklohy-auth-token',JSON.stringify(session));if(!localStorage.getItem(storageKey))localStorage.setItem(storageKey,JSON.stringify(local));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},{session,storageKey,local});
 await page.route('**/*',async route=>{
  const u=new URL(route.request().url()),path=u.pathname,json=(value,status=200)=>route.fulfill({status,json:value});
  if(u.origin===new URL(url).origin)return route.continue();
  if(u.hostname!=='msgitgnzgfrsaxgklohy.supabase.co')return route.abort();
  if(path==='/auth/v1/user')return json(user);
  if(path==='/rest/v1/profiles')return json({role:'user'});
  if(path==='/functions/v1/google-connection')return json({message:'synthetic unavailable'},404);
  if(path==='/rest/v1/notebooks'){
    const select=u.searchParams.get('select');
    if(select==='revision')return json([{revision}]);
    if(select==='revision,last_request')return json([{revision,last_request:lastRequest}]);
    if(select==='revision,tasks:data->tasks')return json([{revision,tasks:cloud.tasks}]);
    return json([{revision,data:cloud}]);
  }
  if(path==='/rest/v1/rpc/patch_learning_records'){
    const body=route.request().postDataJSON();assert.equal(body.p_expected_revision,revision);assert.deepEqual(Object.keys(body.p_changes),[key]);
    cloud.entries[key]=body.p_changes[key];lastRequest=body.p_request_id;writes++;return json({revision:++revision});
  }
  if(path==='/rest/v1/rpc/read_learning_changes')return json({message:'synthetic full read',code:'PGRST202'},404);
  if(path.startsWith('/rest/v1/rpc/'))return json({message:'synthetic unavailable',code:'PGRST202'},404);
  return route.abort();
 });
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#account-open').waitFor();
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key))?._cloud?.partialRecipeBase?.length===3,storageKey);
 const notebook=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey);
 assert.deepEqual(JSON.parse(notebook.entries[key]).recipes.map(r=>r.id),['paella','salmon','curry']);
 assert.equal(notebook.entries['day:2026-12-21:notes'],local.entries['day:2026-12-21:notes']);
 const cover=page.locator('[data-action=open]');if(await cover.isVisible())await cover.click();
 await page.locator('.bookmark-today').click();
 await page.getByRole('button',{name:'Plan a meal',exact:true}).click();
 if(!await page.locator('[data-meal-picker-disclosure]').evaluate(el=>el.open))await page.locator('[data-meal-picker-disclosure] summary').click();
 assert.deepEqual(await page.locator('[data-meal-pick-recipe] .mp-picker-title').allTextContents(),['Red curry','Salmon','Paella']);
 if(width===1366){
  const additional=recipe('soup','Soup from another device');const next=JSON.parse(cloud.entries[key]);next.recipes.push(additional);cloud.entries[key]=JSON.stringify(next);revision++;
  await page.evaluate(()=>window.dispatchEvent(new Event('online')));
  await page.locator('[data-meal-pick-recipe=soup]').waitFor();
  assert.equal(await page.locator('#event-form [name=mealRecipeId]').inputValue(),'');
  assert.ok(await page.locator('#event-form').isVisible(),'pristine meal picker stays open');
  assert.equal((await page.evaluate(k=>JSON.parse(localStorage.getItem(k)),storageKey)).entries['day:2026-12-21:notes'],local.entries['day:2026-12-21:notes']);
 }
 assert.deepEqual(errors,[]);
 await ctx.close();
}
try{
 await start(390,{...structuredClone(base),entries:{[key]:make([paella,salmon,curry]),'day:2026-12-21:notes':'Phone writing'},_cloud:{revision:1,base}});
 assert.equal(writes,1);assert.equal(cloud.entries['day:2026-12-21:notes'],'Cloud writing');
 await start(820,{...structuredClone(base),entries:{...base.entries,'day:2026-12-21:notes':'iPad writing'},_cloud:{revision:1,base}});
 await start(1366,{...structuredClone(base),entries:{...base.entries,'day:2026-12-21:notes':'Desktop writing'},_cloud:{revision:1,base}});
 assert.equal(writes,1);console.log('Phone, iPad, desktop: same cookbook; unrelated conflicting writing preserved; one verified recipe-only write.');
}finally{await browser.close()}
