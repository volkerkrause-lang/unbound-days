// Local, synthetic guest startup measurement. Timing is descriptive only;
// CI machines vary. Guard the generated payload size and actual readiness.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';
import {chromium} from 'playwright';
import {sourceRelease} from './release-assets.mjs';
const origin=new URL(process.env.UNBOUND_TEST_URL||'http://127.0.0.1:4173/');
assert.match(origin.hostname,/^(localhost|127\.0\.0\.1)$/);
const {version}=JSON.parse(await readFile('package.json','utf8'));
const graph=await sourceRelease('.',version);
let source=0,output=0,sourceGzip=0,outputGzip=0;
for(const [file,content] of graph.files){
 if(!/\.(js|css)$/.test(file))continue;
 const packaged=await readFile('_site/'+file);
 source+=Buffer.byteLength(content);output+=packaged.byteLength;
 sourceGzip+=gzipSync(content).byteLength;outputGzip+=gzipSync(packaged).byteLength;
}
assert.ok(output<=source*.96,'Generated code and styles retain a material size reduction');
assert.ok(outputGzip<=sourceGzip*.96,'Compression savings survive gzip');
console.log(JSON.stringify({source,output,sourceGzip,outputGzip}));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce',serviceWorkers:'block'});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin.origin?r.continue():r.abort());
 await page.addInitScript(()=>localStorage.setItem('unbound-days-v1-backup-onboarding','deferred'));
 const cdp=await page.context().newCDPSession(page);
 await cdp.send('Network.enable');
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:625000,uploadThroughput:250000});
 await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
 await page.goto(origin.href,{waitUntil:'domcontentloaded',timeout:120000});
 await page.locator('.app-bar:not([inert])').waitFor({timeout:120000});
 const stats=await page.evaluate(()=>{const t=performance.getEntriesByName('unbound:startup-to-visible').at(-1)?.duration;const resources=performance.getEntriesByType('resource').filter(x=>x.responseEnd<=t);return {readyMs:Math.round(t),resources:resources.length,transferBytes:resources.reduce((n,x)=>n+x.transferSize,0)}});
 assert.ok(stats.readyMs>0&&stats.resources>0);
 await page.locator('[data-action=open]').click();await page.locator('.book-head h1').waitFor();assert.deepEqual(errors,[]);
 console.log('Cold slow phone simulation: '+JSON.stringify(stats));
 await page.close();
}finally{await browser.close()}
