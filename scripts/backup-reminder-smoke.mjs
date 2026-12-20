// Exercise the reminder on synthetic local notebooks, never a real account.
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const url=process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/';
const proxy=process.env.UNBOUND_TEST_PROXY;
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox'],...(proxy?{proxy:{server:proxy}}:{})});
try{
  for(const viewport of [{width:375,height:850},{width:1366,height:900}]){
    const context=await browser.newContext({viewport,acceptDownloads:true,serviceWorkers:'block',ignoreHTTPSErrors:!!proxy});
    await context.addInitScript(()=>{
      const scope='unbound-days-v1',history=scope+'-backup-reminder';
      if(!localStorage.getItem(scope))localStorage.setItem(scope,JSON.stringify({version:1,events:[],tasks:[],notes:[],collections:[],habits:[],entries:{'reminder-test':'Keep my writing'},ink:{},trash:[],bookmarks:[],settings:{cover:0,ink:'#313a41',favorites:[],selectedCalendars:[],backupProvider:'google'}}));
      if(!localStorage.getItem(history))localStorage.setItem(history,JSON.stringify({firstSeen:Date.now()-20*86400000,lastExport:Date.now()-15*86400000}));
      localStorage.setItem(scope+'-backup-onboarding','deferred');
    });
    const page=await context.newPage();
    await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(url).origin?route.continue():route.abort());
    await page.goto(url,{waitUntil:'domcontentloaded'});
    const coverNudge=page.locator('.cover-controls [data-backup-reminder]');
    await coverNudge.waitFor({state:'visible',timeout:120000});
    const box=await coverNudge.boundingBox();
    assert.ok(box&&box.x>=0&&box.x+box.width<=viewport.width,'reminder fits the cover viewport');
    const initial=await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1-backup-reminder')).lastExport);
    const downloadPromise=page.waitForEvent('download');
    await coverNudge.click();
    const download=await downloadPromise;
    const payload=JSON.parse(await readFile(await download.path(),'utf8'));
    assert.equal(payload.entries['reminder-test'],'Keep my writing');
    assert.match(download.suggestedFilename(),/^Unbound-Days-.*\.json$/);
    await coverNudge.waitFor({state:'hidden'});
    assert.ok(await page.evaluate(before=>JSON.parse(localStorage.getItem('unbound-days-v1-backup-reminder')).lastExport>before,initial));
    await page.getByRole('button',{name:'Settings',exact:true}).click();
    assert.equal(await page.locator('#modal [data-backup-reminder]').isVisible(),false);
    await page.getByRole('button',{name:'Close',exact:true}).click();
    await page.reload({waitUntil:'domcontentloaded'});
    await page.locator('#account-open').waitFor({timeout:120000});
    assert.equal(await coverNudge.isVisible(),false);
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('unbound-days-v1')).entries['reminder-test']),'Keep my writing');
    console.log('Backup reminder, export and reload passed at '+viewport.width+'px');
    await context.close();
  }
}finally{await browser.close();}
