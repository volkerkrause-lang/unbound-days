import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,hasTouch,kind] of [
  ['phone portrait',390,844,true,'touch'],['phone landscape',844,390,true,'touch'],
  ['iPad portrait',834,1194,true,'pen'],['iPad landscape',1194,834,true,'pen'],
  ['desktop',1440,900,false,'mouse']
 ]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch,serviceWorkers:'block'});
  const p=await ctx.newPage();p.setDefaultTimeout(25000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await p.addInitScript(()=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,notes:[{id:'fixture',title:'Lasso practice',idea:true}],events:[],tasks:[],habits:[],entries:{},settings:{cover:0,favorites:[],fingerDrawing:false,noteTool:'pen'},ink:{fixture:[
    {tool:'pen',color:'#123456',size:4,opacity:1,points:[{x:.10,y:.35,p:.6},{x:.16,y:.39,p:.8},{x:.20,y:.35,p:.7}]},
    {tool:'highlighter',color:'#f4d36c',size:12,opacity:.3,points:[{x:.12,y:.42,p:.5},{x:.18,y:.42,p:.5}]},
    {tool:'pencil',color:'#445566',size:3,opacity:.72,points:[{x:.65,y:.35,p:.5},{x:.75,y:.40,p:.5}]}
   ]},trash:[],bookmarks:[]}));
  });
  const open=async()=>{await p.goto(origin);await p.locator('[data-action=open]').or(p.locator('[data-section=launchpad]:visible').first()).first().waitFor();if(await p.locator('[data-action=open]').isVisible())await p.locator('[data-action=open]').click();await p.locator('[data-section=launchpad]:visible').first().click();await p.locator('#ink-canvas').waitFor();};
  await open();
  await p.waitForFunction(()=>!document.querySelector('.book')?.getAnimations().some(a=>a.playState==='running'));
  const lasso=p.getByRole('button',{name:'Lasso',exact:true});
  await lasso.click();assert.equal(await lasso.getAttribute('aria-pressed'),'true');
  const canvas=p.locator('#ink-canvas'),status=p.locator('#idea-lasso-status');
  assert.match(await status.textContent(),/Circle handwriting/);
  const cdp=await ctx.newCDPSession(p);
  // Scroll the canvas's top into view so even landscape phones can reach the initial strokes.
  await canvas.evaluate(e=>{
   const pane=e.closest('.page-content'),r=e.getBoundingClientRect();
   if(pane&&pane.scrollHeight>pane.clientHeight+2){
    const top=pane.getBoundingClientRect().top+e.closest('.note-editor').querySelector('.idea-native-toolbar').offsetHeight+8;
    pane.scrollTop+=r.top-top;
   }else if(document.elementFromPoint(r.left+r.width*.06,r.top+r.height*.31)!==e)e.scrollIntoView({block:'center'});
  });
  const state=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture);
  const before=await state();
  async function gesture(fractions){
   const r=await canvas.boundingBox(),points=fractions.map(([x,y])=>({x:r.x+x*r.width,y:r.y+y*r.height}));
   if(kind==='touch'){
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[points[0]]});
    for(const pt of points.slice(1))await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[pt]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   }else{
    await cdp.send('Input.dispatchMouseEvent',{type:'mousePressed',...points[0],pointerType:kind,button:'left',buttons:1,clickCount:1,force:.7});
    for(const pt of points.slice(1))await cdp.send('Input.dispatchMouseEvent',{type:'mouseMoved',...pt,pointerType:kind,button:'left',buttons:1,force:.7});
    await cdp.send('Input.dispatchMouseEvent',{type:'mouseReleased',...points.at(-1),pointerType:kind,button:'left',buttons:0,clickCount:1});
   }
  }

  await gesture([[.06,.31],[.25,.31],[.25,.46],[.06,.46],[.06,.31]]);
  assert.match(await status.textContent(),/Selected/);
  await gesture([[.16,.38],[.21,.40],[.31,.42]]);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture[0].points[0].x>.20);
  const moved=await state();
  assert.deepEqual(moved[2],before[2]);
  for(let i=0;i<2;i++)for(let j=0;j<before[i].points.length;j++){
   assert.ok(Math.abs(moved[i].points[j].x-before[i].points[j].x-.15)<.015);
   assert.ok(Math.abs(moved[i].points[j].y-before[i].points[j].y-.04)<.015);
   assert.equal(moved[i].points[j].p,before[i].points[j].p);
  }
  await p.getByRole('button',{name:'Undo',exact:true}).click();assert.deepEqual(await state(),before);
  await p.getByRole('button',{name:'Redo',exact:true}).click();assert.deepEqual(await state(),moved);
  await open();assert.deepEqual(await state(),moved);
  await p.getByRole('button',{name:'Pen',exact:true}).click();assert.equal(await status.isVisible(),false);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);
  assert.deepEqual(errors,[]);
  console.log(name+': Lasso, ink group translation, undo/redo, reload, and return to Pen passed');
  await ctx.close();
 }
}finally{await browser.close();}
