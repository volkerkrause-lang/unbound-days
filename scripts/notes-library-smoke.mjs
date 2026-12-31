import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const origin=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4185/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const seed={version:1,notes:[{id:'saved',title:'Saved notebook page',idea:true},{id:'quick-a',title:'Quick A',idea:true,quickCapture:true,quickCaptureInbox:true},{id:'quick-b',title:'Quick B',idea:true,quickCapture:true,quickCaptureInbox:true},{id:'col',title:'Collection note',idea:true,quickCapture:true,collectionId:'collection'}],collections:[{id:'collection',name:'In collection'}],events:[{id:'repeat-local',title:'Birthday fixture',date:'2020-12-21',repeat:'yearly',category:'personal'}],tasks:[],habits:[],entries:{'note:quick-a':'Keep recoverable'},settings:{cover:0,favorites:[]},ink:{},trash:[],bookmarks:[]};
try{for(const [width,height] of [[390,844],[834,1194],[1366,900]]){
 const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'block'});
 const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000);
 await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
 await page.addInitScript(data=>{if(!localStorage.getItem('unbound-days-v1'))localStorage.setItem('unbound-days-v1',JSON.stringify(data));localStorage.setItem('unbound-days-v1-backup-onboarding','deferred');},seed);
 await page.goto(origin);await page.locator('[data-action=open]').click();await page.locator('[data-section=launchpad]:visible').first().click();
 const drawer=page.locator('.idea-collection-popover');assert.equal(await drawer.isVisible(),false);
 await page.getByRole('button',{name:'Clear idea title'}).click();await page.getByRole('button',{name:'Clear title',exact:true}).click();await page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(await page.getByRole('textbox',{name:'Idea title'}).inputValue(),'');assert.equal(await page.locator('#ink-canvas').count(),1);assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).notes.length),4);

 assert.equal(await page.getByText('Attach privately to Google Drive').count(),0);assert.equal(await page.locator('.idea-editor-head [data-action=idea-organise],.idea-editor-head [data-ignite-idea],.idea-editor-head [data-action=quick-capture]').count(),0);
 await page.getByRole('button',{name:'Paper library'}).click();await page.locator('[data-paper-choice=grid]').click();await page.locator('.idea-page-surface.idea-paper-grid').waitFor();
 await page.getByRole('button',{name:'Paper library'}).click();await page.getByRole('button',{name:'Create paper with AI'}).click();await page.locator('[data-ai-have]').click();
 const png=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=100;c.height=140;const x=c.getContext('2d');x.fillStyle='#fff8e5';x.fillRect(0,0,100,140);return c.toDataURL('image/png').split(',')[1]});
 await page.locator('.personal-ai-dialog input[type=file]').setInputFiles({name:'paper.png',mimeType:'image/png',buffer:Buffer.from(png,'base64')});
 await page.locator('.idea-page-surface.idea-paper-custom .idea-custom-paper').waitFor();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')));
 let data=await saved();const libraryId=data.entries['idea:saved:library'];assert.ok(libraryId);assert.ok(data.entries['idea:paper-library:'+libraryId+':image'].startsWith('data:image/jpeg'));
 await page.getByRole('button',{name:'Open Quick Notes & Collections'}).click();await drawer.waitFor();await drawer.locator('[data-note=quick-a]').click();await page.locator('[data-note-title=quick-a]').waitFor();
 await page.getByRole('button',{name:'Paper library'}).click();await page.locator('[data-paper-library-id]').click();await page.locator('#modal[open]').waitFor({state:'hidden'});await page.locator('.idea-page-surface.idea-paper-custom .idea-custom-paper').waitFor();
 assert.equal((await saved()).entries['idea:quick-a:library'],libraryId);
 if(!await drawer.isVisible())await page.getByRole('button',{name:'Open Quick Notes & Collections'}).click();
 await drawer.locator('[data-action=quick-notes-delete-all]').click();assert.equal(await page.locator('#modal button.secondary').evaluate(el=>document.activeElement===el),true);await page.locator('#modal .secondary').click();
 assert.equal((await saved()).notes.length,4);await drawer.locator('[data-action=quick-notes-delete-all]').click();await page.locator('#confirm-action').click();await page.locator('#modal').waitFor({state:'hidden'});
 data=await saved();assert.deepEqual(data.notes.map(n=>n.id).sort(),['col','saved']);assert.equal(data.trash.length,2);assert.equal(data.entries['note:quick-a'],'Keep recoverable');assert.ok(data.entries['idea:paper-library:'+libraryId+':image']);
 await page.locator('[data-section=tasks]:visible').first().click();
 for(const id of ['todo-task','todo-reminder','todo-ritual'])assert.equal(await page.locator('[data-feature-help='+id+']').count(),1);
 const help=page.locator('[data-feature-help=todo-task]');if(await help.isVisible()){await help.click();await page.locator('.feature-help-panel').waitFor();assert.match(await page.locator('.feature-help-panel').innerText(),/leave the date blank/);await page.getByRole('button',{name:'Close explanation'}).click();}
 await page.locator('[data-section=calendar]:visible').first().click();await page.locator('[data-action=today]:visible').first().click();
 const evt=page.locator('[data-edit-event=repeat-local]').first();
 if(await evt.isVisible()){await evt.click();await page.locator('#modal [data-delete-event=repeat-local]').click();assert.equal(await page.locator('[name=event-delete-scope]').count(),2);await page.locator('#modal .secondary').click();assert.equal((await saved()).events.length,1);await evt.click();await page.locator('#modal [data-delete-event=repeat-local]').click();await page.locator('#confirm-action').click();await page.locator('#modal').waitFor({state:'hidden'});assert.equal((await saved()).events[0].exdates.length,1);}
 await page.locator('[data-section=goals]:visible').first().click();
 const choose=page.locator('[data-planner-choice=forms]').first();if(await choose.isVisible())await choose.click();
 const learning=page.locator('[data-planner-category=learning]').first();if(await learning.isVisible()){await learning.click();await page.locator('[data-planner-choice=learning]').first().click();await page.locator('[data-feature-help=flashcards-ai]').click();await page.locator('.feature-help-panel').waitFor();assert.match(await page.locator('.feature-help-panel').innerText(),/Paste cards/);await page.getByRole('button',{name:'Close explanation'}).click();}
 await page.reload();await page.locator('[data-action=open]').or(page.locator('[data-section=launchpad]:visible').first()).first().waitFor();if(await page.locator('[data-action=open]').isVisible())await page.locator('[data-action=open]').click();await page.locator('[data-section=launchpad]:visible').first().click();assert.equal(await drawer.isVisible(),false);await page.getByRole('button',{name:'Paper library'}).click();assert.equal(await page.locator('[data-paper-library-id]').count(),1);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false);assert.deepEqual(errors,[]);
 console.log(width+' px: paper library, AI image handoff, reload, quick-note confirmation, data preservation and help checked');await ctx.close();
}}finally{await browser.close()}
