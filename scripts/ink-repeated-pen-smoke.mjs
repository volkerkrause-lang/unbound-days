import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['iPad portrait',834,1194],['iPad landscape',1194,834]]){
  if(process.env.INK_LAYOUT&&process.env.INK_LAYOUT!==name)continue;
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,serviceWorkers:'block'});
  const p=await ctx.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(30000);
  await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
  await p.addInitScript(()=>{Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify({version:1,notes:[{id:'fixture',title:'Pen practice',idea:true}],events:[],tasks:[],habits:[],entries:{},settings:{cover:0,favorites:[],fingerDrawing:false,noteTool:'pencil'},ink:{},trash:[],bookmarks:[]}));});
  await p.goto(origin);await p.locator('[data-action=open]').or(p.locator('[data-section=launchpad]:visible').first()).first().waitFor();if(await p.locator('[data-action=open]').isVisible())await p.locator('[data-action=open]').click();await p.locator('[data-section=launchpad]:visible').first().click();const canvas=p.locator('#ink-canvas');await canvas.waitFor();
  const cdp=await ctx.newCDPSession(p);
  const pointer=(type,x,y,extra={})=>cdp.send('Input.dispatchMouseEvent',{type,x,y,pointerType:'pen',force:.7,...extra});
  const firstRect=await canvas.boundingBox();assert.ok(firstRect.width>300);
  async function stroke(points,kind){
   const r=await canvas.boundingBox(),coords=points.map(([x,y])=>[r.x+x,r.y+y]);
   console.log(name,kind,'canvas',r,'last',coords.at(-1));
   const [x,y]=coords[0];await pointer('mousePressed',x,y,{button:'left',clickCount:1,buttons:1});
   for(const [x,y] of coords.slice(1))await pointer('mouseMoved',x,y,{button:'left',buttons:1});
   try{await p.waitForFunction(expected=>document.querySelector('#ink-canvas')?.dataset.inkSnapped===expected,kind,{timeout:8000});}catch(e){console.log('shape diagnostic',await p.evaluate(()=>({snapped:document.querySelector('#ink-canvas')?.dataset.inkSnapped,draft:JSON.parse(localStorage.getItem('unbound-days-v1-active-ink')||'null')?.paths?.at(-1)?.points?.slice(-10),count:JSON.parse(localStorage.getItem('unbound-days-v1-active-ink')||'null')?.paths?.length})));throw e}
   const [endX,endY]=coords.at(-1);await pointer('mouseReleased',endX,endY,{button:'left',buttons:0,clickCount:1});
  }
  const circle=Array.from({length:65},(_,i)=>[100+48*Math.cos(i/64*Math.PI*2),102+46*Math.sin(i/64*Math.PI*2)]);
  const square=[[190,55],[224,57],[258,55],[258,90],[256,125],[258,155],[225,155],[190,154],[190,120],[188,90],[190,56]];
  const line=[[35,210],[70,212],[110,208],[150,210],[185,211],[225,209],[250,210]];
  await stroke(circle,'ellipse');await stroke(square,'rectangle');await stroke(line,'line');await stroke(circle.map(([x,y])=>[x+165,y+200]),'ellipse');
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture?.length===4);
  let paths=await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture);
  assert.equal(paths[2].points.length,2);assert.equal(paths[2].points[0].y,paths[2].points[1].y);
  for(const path of paths.slice(0,2)){const first=path.points[0],last=path.points.at(-1);assert.ok(Math.hypot(first.x-last.x,first.y-last.y)<1e-9);}
  await p.getByRole('button',{name:'Eraser',exact:true}).click();assert.equal(await p.getByRole('button',{name:'Eraser',exact:true}).getAttribute('aria-pressed'),'true');await p.getByRole('button',{name:'Eraser',exact:true}).click();assert.equal(await p.getByRole('button',{name:'Pencil',exact:true}).getAttribute('aria-pressed'),'true');
  // A rapid free-hand stroke after the preceding complete stroke must survive
  // save/reopen without duplicate or dropped marks.
  const r=await canvas.boundingBox();await pointer('mousePressed',r.x+25,r.y+330,{button:'left',clickCount:1,buttons:1});await pointer('mouseMoved',r.x+57,r.y+350,{button:'left',buttons:1});await pointer('mouseReleased',r.x+80,r.y+360,{button:'left',buttons:0,clickCount:1});
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture?.length===5);
  await p.reload();await p.locator('[data-action=open]').or(p.locator('[data-section=launchpad]:visible').first()).first().waitFor();if(await p.locator('[data-action=open]').isVisible())await p.locator('[data-action=open]').click();await p.locator('[data-section=launchpad]:visible').first().click();
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).ink.fixture.length),5);
  assert.deepEqual(errors,[]);console.log(name+': consecutive circle, square, line, circle, Pencil toggle, fast stroke and reopen verified');await ctx.close();
 }
}finally{await browser.close();}
