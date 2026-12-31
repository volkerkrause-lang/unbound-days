// Browser smoke for real note attachment DOM and account-bound undo; all
// data and identities are synthetic, no app or provider account is used.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const modules=new Set(['note-media.js','private-media.js','image-optimisation.js','voice-recorder.js']);
const html=`<!doctype html><meta charset="utf-8"><button id="undo">Undo</button><button id="redo">Redo</button><button id="switch">Switch account</button><button id="restore">Replace remote entries</button><main id="attachment"></main>
<script type="module">
import {createNoteMedia} from '/note-media.js';
let owner='test-A',note='same-note',saves=0;const key='idea:'+note+':attachments';
const make=(label,w=100)=>({id:'same-id',name:'Synthetic '+label,type:'image/jpeg',data:'data:image/jpeg;base64,'+(label==='A'?'QQ==':'Qg=='),width:w,left:0});
const records={'test-A':{[key]:JSON.stringify([make('A')])},'test-B':{[key]:JSON.stringify([make('B')])}};
const root=document.getElementById('attachment'),render=()=>root.innerHTML=media.html(note);
const media=createNoteMedia({notebookId:()=>owner,entries:()=>records[owner],current:()=>note,save(){saves++},render,esc:String,toast(){},blocked:()=>false});
root.addEventListener('input',e=>media.input(e.target));
root.addEventListener('change',e=>media.geometryChange(e.target));
document.getElementById('undo').onclick=()=>media.undo();
document.getElementById('redo').onclick=()=>media.redo();
document.getElementById('switch').onclick=()=>{media.cancel();owner=owner==='test-A'?'test-B':'test-A';render()};
document.getElementById('restore').onclick=()=>{records[owner]={[key]:JSON.stringify([make(owner==='test-A'?'A':'B',52)])};render()};
window.testState=()=>({owner,saves,attachment:JSON.parse(records[owner][key])[0]});
render();
</script>`;
const server=createServer(async(req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1);
 try{if(!name){res.setHeader('Content-Type','text/html');return res.end(html);}
 if(!modules.has(name)){res.statusCode=404;return res.end();}
 res.setHeader('Content-Type','text/javascript');res.end(await readFile(new URL('../'+name,import.meta.url)));}
 catch{res.statusCode=500;res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [name,width,height] of [['desktop',1440,900],['tablet',834,1194],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000});
  try{
   const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:'+server.address().port);
   const slider=page.getByRole('slider',{name:'Image width'}),state=()=>page.evaluate(()=>window.testState());await slider.waitFor();
   await slider.fill('70');assert.equal((await state()).attachment.width,70);
   await page.locator('#undo').click();assert.equal((await state()).attachment.width,100);
   await page.locator('#redo').click();assert.equal((await state()).attachment.width,70);
   await page.locator('#switch').click();assert.equal((await state()).attachment.name,'Synthetic B');
   const before=(await state()).saves;await page.locator('#undo').click();await page.locator('#redo').click();assert.equal((await state()).saves,before);assert.equal((await state()).attachment.data,'data:image/jpeg;base64,Qg==');
   await slider.fill('65');await page.locator('#undo').click();assert.equal((await state()).attachment.width,100);
   await slider.fill('45');await page.locator('#restore').click();await page.locator('#undo').click();assert.equal((await state()).attachment.width,52);
   await page.locator('#switch').click();await page.locator('#undo').click();assert.equal((await state()).attachment.width,70);assert.equal((await state()).attachment.name,'Synthetic A');
   assert.deepEqual(errors,[]);
   console.log(name+': actual attachment controls, undo/redo, two-account switch and replacement isolation passed');
  }finally{await context.close();}
 }
}finally{await browser?.close();server.close();}
