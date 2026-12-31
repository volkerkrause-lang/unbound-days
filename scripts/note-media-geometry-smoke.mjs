// Full app synthetic photo resizing, native pointer events and offline persistence.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(origin.hostname,/^(localhost|127\.0\.0\.1)$/);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aXioAAAAASUVORK5CYII=';
const attachment=(name)=>JSON.stringify([{id:'same-id',name,type:'image/png',data:image,width:100,left:0}]);
const key='idea:photo-note:attachments',other='idea:other-note:attachments';
const seed={version:1,notes:[{id:'photo-note',title:'Synthetic photo note',idea:true,quickCapture:true,quickCaptureInbox:true},{id:'other-note',title:'Synthetic other note',idea:true,quickCapture:true,quickCaptureInbox:true}],events:[],tasks:[],habits:[],entries:{[key]:attachment('Photo fixture'),[other]:attachment('Other fixture')},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[],collections:[]};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [name,width,height,touch] of [['desktop',1440,900,false],['iPad',834,1194,true],['phone',390,844,true]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch,serviceWorkers:'block',reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(({seed,key})=>{
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(seed));
   window.geometryWrites=[];const set=Storage.prototype.setItem;let prev;
   Storage.prototype.setItem=function(k,v){
    const result=set.call(this,k,v);
    if(this===localStorage&&k==='unbound-days-v1'){
     try{const raw=JSON.parse(v).entries[key];if(raw!==prev){prev=raw;window.geometryWrites.push(raw)}}catch{}
    }return result;
   };
  },{seed,key});
  const state=(k=key)=>page.evaluate(k=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries[k])[0],k);
  async function openPhotoNote(){
   await page.locator('[data-action=open]').first().click();
   await page.locator('[data-section=launchpad]:visible').first().click();
   if(!await page.locator('[data-note-title=photo-note]').count()){
    await page.getByRole('button',{name:'Open Quick Notes & Collections'}).click();
    await page.locator('[data-note=photo-note]').click();
   }
   await page.locator('[data-note-title=photo-note]').waitFor();
  }
  try{
   await page.goto(origin.href);await openPhotoNote();
   const slider=page.getByRole('slider',{name:'Image width'}).first();await slider.scrollIntoViewIfNeeded();
   let box=await slider.boundingBox();assert.ok(box&&box.width>30);
   await page.evaluate(()=>{window.geometryWrites.length=0});
   const startX=box.x+box.width-10,y=box.y+box.height/2;
   const endX=box.x+box.width*.46;
   if(touch){
    const cdp=await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:startX,y}]});
    for(let i=1;i<=12;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX+(endX-startX)*i/20,y}]});
    await page.waitForTimeout(400);
    assert.equal((await state()).width,100,'held touch must not persist mid-gesture');
    for(let i=13;i<=20;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:startX+(endX-startX)*i/20,y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   }else{
    await page.mouse.move(startX,y);await page.mouse.down();await page.mouse.move(startX+(endX-startX)*.6,y,{steps:12});
    await page.waitForTimeout(400);assert.equal((await state()).width,100,'held mouse must not persist mid-gesture');
    await page.mouse.move(endX,y,{steps:8});await page.mouse.up();
   }
   await page.waitForFunction(key=>JSON.parse(JSON.parse(localStorage.getItem('unbound-days-v1')).entries[key])[0].width<100,key);
   const resized=(await state()).width;assert.ok(resized>=15&&resized<100);assert.equal((await state()).data,image);
   const changes=await page.evaluate(()=>window.geometryWrites.map(raw=>JSON.parse(raw)[0].width));
   assert.deepEqual(changes,[resized],'one stored geometry for whole drag');
   await page.getByRole('button',{name:'Undo',exact:true}).click();assert.equal((await state()).width,100);
   await page.getByRole('button',{name:'Redo',exact:true}).click();assert.equal((await state()).width,resized);
   // Native keyboard change is immediately durable and undoable.
   await slider.focus();await page.keyboard.press(resized>15?'ArrowLeft':'ArrowRight');
   const keyboardWidth=(await state()).width;assert.notEqual(keyboardWidth,resized);
   await page.getByRole('button',{name:'Undo',exact:true}).click();assert.equal((await state()).width,resized);
   // A pending synthetic input before switching pages is committed only to
   // its original note; another note may use the identical attachment ID.
   await slider.evaluate(el=>{el.value='63';el.dispatchEvent(new Event('input',{bubbles:true}))});
   await page.getByRole('button',{name:'Open Quick Notes & Collections'}).click();
   await page.locator('[data-note=other-note]').click();await page.locator('[data-note-title=other-note]').waitFor();
   assert.equal((await state()).width,63);assert.equal((await state(other)).width,100);
   if(!await page.locator('[data-note=photo-note]').isVisible())await page.getByRole('button',{name:'Open Quick Notes & Collections'}).click();
   await page.locator('[data-note=photo-note]').click();await page.locator('[data-note-title=photo-note]').waitFor();
   const currentSlider=page.getByRole('slider',{name:'Image width'}).first();
   await currentSlider.evaluate(el=>{el.value='57';el.dispatchEvent(new Event('input',{bubbles:true}));window.dispatchEvent(new Event('pagehide'))});
   assert.equal((await state()).width,57);
   await page.reload();await openPhotoNote();
   assert.equal((await state()).width,57);assert.equal((await state()).data,image);assert.equal((await state(other)).width,100);assert.deepEqual(errors,[]);
   console.log(name+': native '+(touch?'touch':'mouse')+' drag with pause, one save/Undo, keyboard, page switch and pagehide/reload preserve both photos');
  }finally{await context.close();}
 }
}finally{await browser.close();}
