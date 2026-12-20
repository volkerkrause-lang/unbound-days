import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile,mkdir,readFile} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {canonicalSpecifier,collectReleaseGraph,sourceRelease,verifyPackagedGraph,renderServiceWorker,REQUIRED_ASSETS,assertVersion} from '../scripts/release-assets.mjs';

const version='0.4.285';
const initialWorker="const CACHE='unbound-days-v0.4.0';\nconst ASSETS=[\n  './obsolete.js?v=0.4.0'\n];\nconst COVER_ASSETS=[/* COVER_ASSET_LIST_BEGIN */'./assets/cover.webp?v=4'/* COVER_ASSET_LIST_END */];\n";
async function fixture(t) {
 const dir=await mkdtemp(path.join(tmpdir(),'unbound-release-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const files={
  'index.html':'<script type="module" src="app.js?v=0.3.2"></script><link rel="modulepreload" href="app.js"><link rel="stylesheet" href="styles.css?v=1"><script src="https://example.test/external.js"></script><img src="assets/cover.webp?v=4">',
  'shared.html':'<script src="./shared.js"></script>',
  'app.js':"import {date} from './calendar.js?v=0.3.2';\nimport './shared.js?v=7';\nconst data = new URL('./data/weather-cities.json?v=1', import.meta.url);",
  'shared.js':"export {date} from './calendar.js';\nconst sdk = await import('./supabase-client.js');",
  'calendar.js':"export const date = new Date();",
  'styles.css':'@import "./extra.css?v=1";\n.book {background:url("assets/cover.webp?v=4")}',
  'extra.css':'.field {color:#fff}',
  'sw.js':initialWorker,
 };
 for(const [file,content] of Object.entries(files))await writeFile(path.join(dir,file),content);
 return dir;
}

test('release graph unifies static, dynamic, re-export and HTML/CSS URLs',async t=>{
 const dir=await fixture(t);
 const graph=await collectReleaseGraph(dir,version);
 assert.equal(graph.duplicateAliases,3);
 for(const file of ['app.js','shared.js','calendar.js','styles.css','extra.css','supabase-client.js']) {
   assert.ok(graph.urls.includes('./'+file+'?v='+version),file);
   assert.equal(graph.urls.filter(url=>url.split('?')[0]==='./'+file).length,1,file);
 }
 assert.ok(graph.files.get('index.html').includes('https://example.test/external.js'));
 assert.ok(graph.files.get('index.html').includes('assets/cover.webp?v=4'));
 assert.ok(graph.files.get('styles.css').includes('assets/cover.webp?v=4'));
 assert.ok(graph.files.get('app.js').includes('./data/weather-cities.json?v=1'));
 assert.ok(!graph.files.has('sdk.js')); // generated bundle is a terminal browser resource
});

test('release graph generation retains artwork markers and detects source drift',async t=>{
 const dir=await fixture(t);
 const preview=await sourceRelease(dir,version);
 assert.ok(preview.changes.has('sw.js'));
 assert.ok(preview.changes.has('index.html'));
 assert.ok(preview.worker.includes("unbound-days-v"+version));
 assert.ok(preview.worker.includes("/* COVER_ASSET_LIST_BEGIN */'./assets/cover.webp?v=4'/* COVER_ASSET_LIST_END */"));
 assert.ok(!preview.worker.includes('obsolete.js'));
 await sourceRelease(dir,version,{write:true});
 const current=await sourceRelease(dir,version);
 assert.equal(current.changes.size,0);
 assert.equal(current.duplicateAliases,0);
 assert.equal(await readFile(path.join(dir,'sw.js'),'utf8'),current.worker);
});

test('build validation rejects a missing bundled or shell asset and verifies exact URLs',async t=>{
 const dir=await fixture(t);
 const source=await sourceRelease(dir,version,{write:true});
 await writeFile(path.join(dir,'supabase-client.js'),'export const sdk = {};');
 for(const asset of REQUIRED_ASSETS.filter(Boolean)) {
   const file=path.join(dir,asset.split('?')[0]);
   await mkdir(path.dirname(file),{recursive:true});
   await writeFile(file,'fixture');
 }
 const graph=await verifyPackagedGraph(dir,version,source);
 assert.deepEqual(graph.urls,source.urls);
 await rm(path.join(dir,'supabase-client.js'));
 await assert.rejects(verifyPackagedGraph(dir,version,source),/Missing packaged offline asset.*supabase-client/);
});

test('canonicalisation preserves external, non-version queries, data and worker paths',()=>{
 for(const specifier of ['https://example.test/module.js','/worker.js','./module.js?raw','./icon.svg?v=4','./data.json?v=1','./pdf.worker.min.mjs','data:text/javascript,hi','#hash']) {
   assert.equal(canonicalSpecifier(specifier,version),specifier);
 }
 assert.equal(canonicalSpecifier('./calendar.js?v=0.4.18.1',version),'./calendar.js?v='+version);
 assert.throws(()=>assertVersion('0.4'),/MAJOR.MINOR.PATCH/);
 assert.throws(()=>assertVersion('01.2.3'),/MAJOR.MINOR.PATCH/);
 assert.throws(()=>renderServiceWorker('/* missing */',[],version),/Missing generated core/);
});
