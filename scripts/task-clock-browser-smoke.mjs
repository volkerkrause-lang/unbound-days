// Isolated real browser test with synthetic draft; no account or live network.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const js='data:text/javascript;base64,'+Buffer.from(read('task-clock.js')).toString('base64');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
for(const [width,height,mobile] of [[320,568,true],[390,844,true],[844,390,true],[834,1194,true],[1440,900,false]]) {
  const page=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,locale:'en-GB'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.abort());
  await page.setContent('<meta name="viewport" content="width=device-width, initial-scale=1"><dialog id="host"><button id="opener">Time</button><input value="Synthetic unsaved task"></dialog>');
  for(const css of ['styles.css','task-clock.css']) await page.addStyleTag({content:read(css)});
  await page.evaluate(async js=>{
    window.pick=(await import(js)).pickTaskTime;
    document.querySelector('#host').showModal();
    document.querySelector('#opener').focus();
    window.timeResult=window.pick({value:'14:37'});
  },js);
  const dialog=page.locator('dialog.rb-task-clock'),dial=dialog.locator('.rb-clock-dial');
  const minute=dialog.locator('[data-clock-phase=minute]'),hour=dialog.locator('[data-clock-phase=hour]');
  await dialog.waitFor();
  const g=await dialog.evaluate(el=>{
    const r=el.getBoundingClientRect(),d=el.querySelector('.rb-clock-dial').getBoundingClientRect();
    return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,w:innerWidth,h:innerHeight,dw:d.width,dh:d.height};
  });
  assert.ok(g.x>=0&&g.y>=0&&g.right<=width&&g.bottom<=height&&Math.abs(g.dw/g.dh-.7)<.02,JSON.stringify(g));
  assert.equal(await minute.textContent(),'37');
  await dialog.locator('.rb-clock-set').click();
  assert.equal(await page.evaluate(()=>window.timeResult),'14:37');
  assert.equal(await page.locator('#opener').evaluate(e=>e===document.activeElement),true);
  await page.evaluate(()=>{window.timeResult=window.pick({value:'14:37'});});
  const tap=async b=>mobile?b.tap():b.click();
  assert.equal(await dialog.locator('.rb-clock-minutes').isVisible(),false);
  await tap(dialog.locator('[data-ring=hour][data-position="5"]'));
  assert.equal(await dialog.locator('.rb-clock-hours').isVisible(),false);
  assert.equal(await minute.textContent(),'00');
  assert.equal(await dial.getAttribute('data-phase'),'minute'); assert.equal(await hour.textContent(),'17');
  await tap(dialog.locator('[data-ring=minute][data-position="9"]'));
  assert.equal(await minute.textContent(),'45');
  const box=await dial.boundingBox();
  const point=n=>({x:box.x+box.width*(242-165*Math.sin(n/59*Math.PI))/280,y:box.y+box.height*(200-165*Math.cos(n/59*Math.PI))/400});
  const cdp=mobile?await page.context().newCDPSession(page):null;
  const start=async p=>{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...p,id:1}]});
    else{await page.mouse.move(p.x,p.y);await page.mouse.down();}
  };
  const move=async p=>{
    if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...p,id:1}]});
    else await page.mouse.move(p.x,p.y);
  };
  const end=async ()=>cdp?cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]}):page.mouse.up();
  const p=point(15); await start(p); await move({x:p.x+1,y:p.y+1}); await end();
  assert.equal(await minute.textContent(),'15','jitter remains a tap');
  // Sliding around the arc adjusts individual minutes immediately, including its end.
  await start(point(15));
  for(const n of [17,23,37,59,0,1]){
    await move(point(n));
    await page.waitForFunction(n=>document.querySelector('.rb-task-clock [data-clock-phase=minute]').textContent===String(n).padStart(2,'0'),n,{timeout:1000});
  }
  await end();assert.equal(await minute.textContent(),'01');
  assert.equal(await dialog.locator('.rb-clock-fine').isVisible(),false);
  const base=point(25);await start(base);
  await page.waitForFunction(()=>!document.querySelector('.rb-clock-fine').hidden);
  for(const n of [26,29,24,21,25,27]){
    await move({x:base.x,y:base.y+(25-n)*5});
    await page.waitForFunction(n=>document.querySelector('.rb-task-clock [data-clock-phase=minute]').textContent===String(n).padStart(2,'0'),n,{timeout:1000});
    assert.equal(await minute.textContent(),String(n).padStart(2,'0'),'fine adjustment '+n);
  }
  await end(); assert.equal(await minute.textContent(),'27');
  assert.equal(await dialog.locator('.rb-clock-fine').isVisible(),false);
  assert.equal(await dial.getAttribute('data-minute-precision'),'true');
  await minute.click(); await page.keyboard.press('Shift+ArrowRight');
  assert.equal(await minute.textContent(),'28');
  await page.keyboard.press('Shift+ArrowLeft'); assert.equal(await minute.textContent(),'27');
  await tap(dialog.locator('[data-ring=minute][data-position="4"]'));
  assert.equal(await minute.textContent(),'20');
  await dialog.locator('.rb-clock-set').click();
  assert.equal(await page.evaluate(()=>window.timeResult),'17:20');
  if(cdp)await cdp.detach();
  await page.evaluate(()=>{window.timeResult=window.pick({value:'00:07',locale:'en-US'});});
  assert.equal(await dialog.locator('.rb-clock-meridiem').textContent(),'AM');
  await dialog.locator('[data-clock-period="1"]').click();
  await dialog.locator('.rb-clock-mode').click();
  await dialog.locator('[name=clock-hour]').fill('9');
  await dialog.locator('[name=clock-minute]').fill('8');
  await dialog.locator('.rb-clock-set').click();
  assert.equal(await page.evaluate(()=>window.timeResult),'21:08');
  await page.evaluate(()=>{window.timeResult=window.pick({value:'11:30'});});
  await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>window.timeResult),null);
  assert.equal(await page.locator('#host').evaluate(e=>e.open),true);
  assert.equal(await page.locator('#host input').inputValue(),'Synthetic unsaved task');
  assert.deepEqual(errors,[]);
  console.log('Clock passed',width,height,mobile?'touch':'mouse',g.dw);
  await page.close();
}
}finally{await browser.close()}
