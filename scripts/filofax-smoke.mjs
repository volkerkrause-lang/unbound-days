import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:process.env.CHROMIUM_EXECUTABLE_PATH?['--no-sandbox','--disable-dev-shm-usage','--no-zygote','--single-process','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-sandbox','--in-process-gpu']:[]});
try{
 for(const viewport of [{width:1180,height:820},{width:1024,height:768},{width:390,height:844}]){
  if(process.env.UNBOUND_DEVICE==='desktop'&&viewport.width!==1180)continue;const page=await browser.newPage({viewport,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>['localhost','127.0.0.1'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());await page.goto('http://localhost:4173/',{waitUntil:'domcontentloaded'});
  await page.locator('[data-action="open"]').click();
  await page.locator('.section-calendar.view-day').waitFor();
  assert.equal(await page.locator('.section-tabs [data-section="reflection"]').count(),0);
  assert.equal(await page.locator('.section-tabs [data-section="launchpad"]').textContent(),'Notes & Ideas');
  assert.equal(await page.locator('[data-action="highlight-toggle"]').count(),0);
  await page.locator('[data-mobile-view="week"]:visible,[data-view="week"]:visible').first().click();
  const canvas=page.locator('#calendar-highlight-canvas');await canvas.waitFor();
  const toggle=page.locator('[data-action="highlight-toggle"]');
  await toggle.click();await page.getByRole('button',{name:'Gold highlight',exact:true}).click();assert.equal(await toggle.getAttribute('aria-pressed'),'true');
  const rect=await canvas.boundingBox();assert.ok(rect?.width>100&&rect?.height>100);
  await page.mouse.move(rect.x+rect.width*.3,rect.y+rect.height*.3);
  await page.mouse.down();await page.mouse.move(rect.x+rect.width*.5,rect.y+rect.height*.4,{steps:6});await page.mouse.up();
  const saved=await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('unbound-days-v1'));return Object.entries(d.ink||{}).filter(([k])=>k.startsWith('calendar-highlight:'));});
  assert.ok(saved.length>0&&saved[0][1].length>0,'Highlight persisted');
  await toggle.click();await toggle.click();
  await page.locator('[data-action="highlight-undo"]').click();
  const erased=await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('unbound-days-v1'));return Object.entries(d.ink||{}).filter(([k])=>k.startsWith('calendar-highlight:'));});
  assert.equal(erased[0][1].length,0);
  await page.locator('[data-section="goals"]').first().click();
  assert.equal(await page.getByRole('button',{name:'Monthly Reflection',exact:true}).count(),0);
  await page.getByText('Build Your Own',{exact:true}).waitFor();

  await page.locator('#planner-catalogue').waitFor();
  await page.locator('#planner-search').waitFor();
  assert.equal(await page.locator('.writing-target').count(),0);
  assert.equal(await page.locator('.section-tabs [data-section="habits"]').count(),0,'the separate Habits tab is removed');
  for(const section of ['tasks','launchpad']){await page.locator('.section-tabs [data-section="'+section+'"]').click();assert.equal(await page.locator('.mobile-view-switch').count(),0);assert.equal(await page.locator('.writing-target').count(),0);}
  if(!await page.locator('#ink-canvas').count())await page.getByRole('button',{name:'New idea',exact:true}).click();
  const ideaCanvas=page.locator('#ink-canvas');await ideaCanvas.waitFor();
  const handwritingTools=page.getByRole('toolbar',{name:'Handwriting tools',exact:true});
  for(const tool of ['Pen','Pencil','Highlighter','Eraser','Add attachment','Undo','Redo','Voice memo'])assert.equal(await handwritingTools.getByRole('button',{name:tool,exact:true}).count(),1,`Handwriting tool ${tool} is present`);
  await page.locator('[data-action=idea-paper-library]').click();await page.locator('[data-paper-choice=grid]').click();await page.locator('.idea-page-surface.idea-paper-grid').waitFor();
  const ideaRect=await ideaCanvas.boundingBox();assert.ok(ideaRect?.width>100&&ideaRect?.height>100);
  await page.mouse.move(ideaRect.x+40,ideaRect.y+50);await page.mouse.down();await page.mouse.move(ideaRect.x+140,ideaRect.y+100,{steps:8});await page.mouse.up();
  await page.waitForFunction(()=>Object.values(JSON.parse(localStorage.getItem('unbound-days-v1')).ink||{}).some(paths=>Array.isArray(paths)&&paths.some(s=>s.tool==='pen')));
  const ideaInk=await page.evaluate(()=>{const d=JSON.parse(localStorage.getItem('unbound-days-v1'));return Object.values(d.ink||{}).filter(x=>Array.isArray(x)&&x.some(s=>s.tool==='pen'));});
  assert.ok(ideaInk.length>0,'Idea ink persisted');
  await page.locator('[data-note-mode="text"]').click();
  const convertedEditor=page.locator('.idea-converted-editor');await convertedEditor.waitFor();
  await convertedEditor.fill('Typed note alongside the saved sketch');
  assert.equal(await page.evaluate(()=>Object.values(JSON.parse(localStorage.getItem('unbound-days-v1')).ink).some(paths=>paths.some(s=>s.tool==='pen'))),true,'Switching to text mode retains original ink');
  await page.locator('[data-action="idea-restore-ink"]').click();await page.locator('#ink-canvas').waitFor();
  await page.locator('.section-tabs [data-section="tasks"]').click();
  if(await page.locator('[data-task-panel="task"][aria-expanded="false"]').isVisible())await page.locator('[data-task-panel="task"][aria-expanded="false"]').click();
  await page.locator('#task-quick input[name="title"]').focus();
  await page.getByRole('button',{name:'Pen',exact:true}).click();
  assert.equal(await page.locator('#task-quick input[name="title"]').evaluate(e=>document.activeElement===e),true);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('Desktop, tablet and mobile: highlight persistence, undo, navigation and automatic writing focus passed');
}finally{await browser.close();}
