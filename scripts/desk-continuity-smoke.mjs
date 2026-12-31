import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const notebook={version:1,events:[],tasks:[{id:'keep-task',title:'Keep me'}],notes:[],habits:[],entries:{},ink:{},settings:{cover:45,owner:'Demo',favorites:[],selectedCalendars:[],ink:'#313a41'}};
try{
 for(const [width,height] of [[360,780],[390,844],[834,1194],[760,390],[844,390],[915,412],[1194,834],[1440,1024]].filter(([w])=>!process.env.DESK_VIEWPORT||w===Number(process.env.DESK_VIEWPORT))){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,serviceWorkers:'block'});
  page.setDefaultTimeout(45000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
  await page.addInitScript(notebook=>{
   if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(notebook));
   localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');
  },notebook);
  await page.goto(origin.href,{waitUntil:'domcontentloaded'});await page.locator('.cover-scene .cover-book').waitFor();
  const picker=page.getByRole('button',{name:'Choose desk background'});
  const inspect=async()=>page.evaluate(()=>{
   const scene=document.querySelector('#app > .cover-scene'),body=getComputedStyle(document.body),sceneStyle=getComputedStyle(scene),book=scene.querySelector('.cover-book').getBoundingClientRect();
   const physical=[scene.querySelector('.cover-book'),...scene.querySelectorAll('.cover-tab,.ribbon,.binding-rear,.page-block')].map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height);
   return {scale:Number(getComputedStyle(scene.querySelector('.cover-book')).scale)||1,headerBottom:document.querySelector('.app-bar').getBoundingClientRect().bottom,physical:physical.map(r=>({left:r.left,right:r.right,top:r.top,bottom:r.bottom})),body:body.backgroundImage,scene:sceneStyle.backgroundImage,sceneColour:sceneStyle.backgroundColor,scenePseudo:getComputedStyle(scene,'::before').backgroundImage,scenePseudoDisplay:getComputedStyle(scene,'::before').display,bodyPseudo:getComputedStyle(document.body,'::before').backgroundImage,book:{width:book.width,height:book.height},overflow:document.documentElement.scrollWidth>innerWidth};
  });
  const continuous=async(mode)=>{
   const state=await inspect();assert.equal(state.scene,'none',JSON.stringify(state));assert.equal(state.sceneColour,'rgba(0, 0, 0, 0)',JSON.stringify(state));
   assert.ok(state.scenePseudo==='none'||state.scenePseudoDisplay==='none');
   assert.ok(state.book.width>100&&state.book.height>100&&!state.overflow,JSON.stringify(state));
   if(height<width&&height<=520){assert.ok(Math.abs(state.book.width/state.book.height-1.28)<.025,JSON.stringify(state));assert.ok(state.book.width>state.book.height);assert.ok(state.physical.every(r=>r.left>=-2&&r.right<=width+2&&r.top>=state.headerBottom-2&&r.bottom<=height+2),JSON.stringify(state));}
   if(height<width&&mode==='custom'){assert.ok(state.physical.every(r=>r.left>=-2&&r.right<=width+2&&r.top>=state.headerBottom-2&&r.bottom<=height+2),JSON.stringify(state));console.log('custom landscape fit',width,height,state.scale);}
   if(mode==='custom'){assert.match(state.body,/blob:/);assert.ok(!state.bodyPseudo.includes('blob:'),'no second custom photo on a pseudo-element');}
   else assert.match(state.body,/top_down_angled/);
  };
  await picker.click();await page.locator('[data-desk=wood]').click();
  if(height>width||height<=520)await continuous('wood');
  // High-contrast synthetic pattern deliberately crosses the inset scene edges,
  // making the old double-painted border conspicuous without user images.
  const image=await page.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1000;c.height=1500;
   const x=c.getContext('2d');x.fillStyle='#855638';x.fillRect(0,0,1000,1500);
   const gradient=x.createLinearGradient(0,0,1000,1500);gradient.addColorStop(0,'#b87d4b');gradient.addColorStop(1,'#634126');x.fillStyle=gradient;x.fillRect(0,0,1000,1500);
   x.strokeStyle='#e6b96d';x.lineWidth=8;x.strokeRect(35,35,930,1430);
   x.lineWidth=12;x.strokeRect(67,67,866,1366);
   x.beginPath();x.arc(500,750,450,0,Math.PI*2);x.stroke();
   for(let y=100;y<1500;y+=100){x.lineWidth=3;x.beginPath();x.moveTo(0,y);x.lineTo(1000,y+90);x.stroke();}
   return c.toDataURL('image/jpeg');
  });
  await picker.click();
  await page.locator('.desk-menu input[type=file]').setInputFiles({name:'Patterned desk.jpg',mimeType:'image/jpeg',buffer:Buffer.from(image.split(',')[1],'base64')});
  await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));
  await continuous('custom');
  await page.screenshot({path:'/tmp/desk-rim-'+width+'.png'});
  {
   const ribbon=page.getByRole('button',{name:'Open today'});
   const metrics=await ribbon.evaluate(el=>{
    const r=el.getBoundingClientRect(),label=el.querySelector('span').getBoundingClientRect();
    const pseudo=getComputedStyle(el,'::before'),scale=r.width/el.offsetWidth;
    const stripLeft=r.left+parseFloat(pseudo.left)*scale,stripRight=r.right-parseFloat(pseudo.right)*scale;
    const book=el.parentElement;
    // Test in the book’s local coordinate system, including rotated covers.
    const localTop=-parseFloat(getComputedStyle(el).bottom)-el.offsetHeight;
    return {buttonWidth:el.offsetWidth,fabricWidth:(stripRight-stripLeft)/scale,labelWithin:label.left>=stripLeft-1&&label.right<=stripRight+1&&label.top>=r.top+1&&label.bottom<=r.bottom-5*scale,belowCover:localTop>=-1&&localTop<=2};
   });
   assert.ok(metrics.buttonWidth>=44&&metrics.fabricWidth>=23&&metrics.labelWithin&&metrics.belowCover,JSON.stringify(metrics));
   await ribbon.click();
   await page.locator('.book-shell').waitFor();
   await page.getByRole('button',{name:'Home — show notebook cover'}).click();
   await page.locator('.cover-scene .cover-book').waitFor();
   console.log(width,height,'Today ribbon fabric, text, below-cover position and tap passed');
  }

  if(width===390){
   await page.setViewportSize({width:844,height:390});await page.waitForFunction(()=>innerWidth===844&&document.querySelector('.cover-book').getBoundingClientRect().width/document.querySelector('.cover-book').getBoundingClientRect().height>1.25);await continuous('custom');
   await page.setViewportSize({width,height});await page.waitForFunction(()=>innerWidth===390);await continuous('custom');
   await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.body.classList.contains('desk-custom'));await continuous('custom');
  }
  await picker.click();await page.locator('[data-desk=kyoto]').click();await page.waitForFunction(()=>document.body.dataset.deskPreset==='kyoto');
  assert.equal((await inspect()).scene,'none','built-in scene remains seamless');
  const preset=await inspect();assert.ok(preset.body.includes('kyoto-table.webp')||(preset.body==='none'&&/kyoto-(?:landscape|portrait)-v2\.webp/.test(preset.bodyPseudo)));
  await picker.click();await page.locator('[data-desk=none]').click();assert.ok(!await page.locator('body').evaluate(e=>e.classList.contains('desk-enabled')));
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
  assert.ok(state.tasks.some(t=>t.id==='keep-task'));
  assert.deepEqual(errors,[]);
  console.log(width,height,'single continuous custom background, portrait original desk, built-in and notebook persistence passed');
  await page.close();
 }
}finally{await browser.close();}
