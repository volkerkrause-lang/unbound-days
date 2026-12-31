// Visual motion regression, exact original art; no audio generation or external
// requests. The real Nightfall player is separately covered by browser smoke.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {nightfallMotion} from '../nightfall-motion.js';
import {nightfallSounds,nightfallStories} from '../nightfall-catalogue.js';
const url=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4411/');
assert.match(url.hostname,/^(localhost|127\.0\.0\.1)$/);
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const all=[...nightfallSounds,...nightfallStories];
try{
 for(const [layout,width,height] of [['desktop',1100,720],['phone',390,844],['ipad',834,1194],['landscape',844,390]]){
  const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference',serviceWorkers:'block'}),page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  await ctx.route('**/*',r=>{if(new URL(r.request().url()).origin===url.origin)return r.continue();external.push(r.request().url());return r.abort();});
  await ctx.route(new URL('motion-test-fixture',url).href,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/nightfall.css"><style>body{margin:0}</style></head><body><main id="root"></main></body></html>'}));
  await page.goto(new URL('motion-test-fixture',url).href);
  for(const a of all){
   if(layout!=='desktop'&&!['rain-window','hearth','moonlit-ocean','bookshop','whispering-fountains'].includes(a.id))continue;
   const html='<div class="nf-black nf-full-scene nf-animated-art nf-playing nf-scene-'+a.id+'"><div class="nf-art nf-full-cover" style="--nf-scene-image:url('+a.cover+')"><img src="'+a.cover+'" alt=""></div>'+nightfallMotion(a,{full:true})+'<button>Tap to reveal controls</button></div>';
   await page.locator('#root').evaluate((el,html)=>el.innerHTML=html,html);
   const scene=page.locator('.nf-full-scene'),moving=scene.locator('.nf-cine-moving');
   await scene.locator('img').evaluate(el=>el.decode());
   assert.ok(await moving.count()>0);
   assert.equal(await moving.first().evaluate(el=>getComputedStyle(el).animationPlayState),'running');
   const bounds=await scene.evaluate(el=>({w:el.clientWidth,h:el.clientHeight,sw:el.scrollWidth,sh:el.scrollHeight,button:el.querySelector('button').getBoundingClientRect().bottom}));
   assert.deepEqual([bounds.w,bounds.h,bounds.sw,bounds.sh],[width,height,width,height]);assert.ok(bounds.button<=height);
   // Force two deterministic animation times, compare rendered screen pixels.
   const frame=async(time)=>{await moving.evaluateAll((elements,t)=>{for(const e of elements)for(const anim of e.getAnimations()){anim.pause();anim.currentTime=t;}},time);return scene.screenshot({animations:'allow'});};
   const first=await frame(2400),second=await frame(7800);
   assert.notDeepEqual(first,second,a.id+' must change visible pixels, not just declare animation');
   if(layout==='desktop'&&['rain-window','hearth','moonlit-ocean','bookshop','whispering-fountains'].includes(a.id))await scene.screenshot({path:'/tmp/nightfall-motion-'+a.id+'.png',animations:'allow'});
   // The real player toggles this class on pause and document visibility.
   await scene.evaluate(el=>el.classList.remove('nf-playing'));
   assert.equal(await moving.first().evaluate(el=>getComputedStyle(el).animationPlayState),'paused');
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await scene.locator('.nf-motion-cinematic').evaluate(el=>getComputedStyle(el).display),'none');
   assert.ok(await scene.locator('img').isVisible(),'original art remains visible for reduced motion');
   await page.emulateMedia({reducedMotion:'no-preference'});
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();
  console.log(layout+': actual rendered motion, original artwork, paused/reduced motion and full-screen geometry passed.');
 }
}finally{await browser.close();}
