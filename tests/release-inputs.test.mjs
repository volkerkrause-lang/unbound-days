import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp,rm,writeFile,mkdir,symlink,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {build} from 'esbuild';
import {releaseInputGuard} from '../scripts/release-inputs.mjs';
import {sourceRelease,REQUIRED_ASSETS} from '../scripts/release-assets.mjs';
const version='0.4.475';
async function fixture(t){
 const dir=await mkdtemp(path.join(tmpdir(),'ringbound-release-input-fixture-'));
 t.after(()=>rm(dir,{recursive:true,force:true}));
 const git=args=>execFileSync('git',args,{cwd:dir,stdio:'pipe'});
 const write=async(file,data='synthetic fixture only')=>{
  const target=path.join(dir,file);await mkdir(path.dirname(target),{recursive:true});await writeFile(target,data);
 };
 git(['init','-q']);
 const files={
  '.gitignore':'*.local.txt\nnode_modules/\n',
  'index.html':'<script src="app.js"></script>',
  'app.js':'export const fixture=1;',
  'sdk.js':'export const fixture=1;',
  'sw.js':"const CACHE='unbound-days-v0.4.0';\nconst ASSETS=[\n];\n",
  'speech-model/chunks/public.bin':'reviewed synthetic model part',
  'functions/api/fixture.js':'export const fixture=1;',
  'assets/public.txt':'reviewed synthetic public asset',
  'data/public.txt':'reviewed synthetic public data',
 };
 for(const file of REQUIRED_ASSETS.filter(Boolean).map(s=>s.split('?')[0]))
  if(!['pdf.worker.min.mjs','third-party-notices.txt'].includes(file))files[file]='reviewed synthetic fixture';
 for(const [file,contents] of Object.entries(files))await write(file,contents);
 git(['add','--',...Object.keys(files)]);
 return {dir,write,git};
}
test('Git-index guard admits ordinary newly staged regular assets, graph sources and entries',async t=>{
 const {dir,write,git}=await fixture(t);
 await write('assets/staged.txt');await write('other.html','<script src="ordinary.js"></script>');await write('ordinary.js','export const ordinary=2;');
 git(['add','--','assets/staged.txt','other.html','ordinary.js']);
 const guard=releaseInputGuard(dir);
 assert.ok(guard.filesUnder('assets').includes('assets/staged.txt'));
 const graph=await sourceRelease(dir,version,{requireSource:guard.requireTracked});
 assert.ok(graph.files.has('other.html')&&graph.files.has('ordinary.js'));
 guard.requireBundleInput(path.join(dir,'ordinary.js'));
});
test('innocently named untracked and ignored private extras fail without displaying their names',async t=>{
 const {dir,write,git}=await fixture(t);
 for(const file of ['assets/harmless.txt','data/harmless.local.txt','speech-model/local.txt','functions/api/local.txt','private.html']){
  await write(file);
  if(file.endsWith('.local.txt'))git(['check-ignore',file]);
  assert.throws(()=>releaseInputGuard(dir),e=>/Release input blocked/.test(e.message)&&!e.message.includes(file)&&!e.message.includes('synthetic fixture only'));
  await rm(path.join(dir,file));
 }
});
test('indexed and substituted symlinks, unsafe parent paths and untracked manual copies fail',async t=>{
 const {dir,write,git}=await fixture(t);
 await write('temporary.txt');
 await symlink('../temporary.txt',path.join(dir,'assets','pointer.txt'));git(['add','--','assets/pointer.txt']);
 assert.throws(()=>releaseInputGuard(dir),/non-regular or unresolved/);
 git(['rm','--cached','--force','--','assets/pointer.txt']);await rm(path.join(dir,'assets','pointer.txt'));
 await rm(path.join(dir,'assets','public.txt'));await symlink('../temporary.txt',path.join(dir,'assets','public.txt'));
 assert.throws(()=>releaseInputGuard(dir),/symlink/);
 await rm(path.join(dir,'assets','public.txt'));await write('assets/public.txt');
 const guard=releaseInputGuard(dir);
 assert.throws(()=>guard.requireTracked('../temporary.txt'),/unsafe relative path/);
 assert.throws(()=>guard.requireTracked('temporary.txt'),/not in the Git index/);
 await rm(path.join(dir,'data'),{recursive:true});await symlink('assets',path.join(dir,'data'));
 assert.throws(()=>releaseInputGuard(dir),/symlink/);
});
test('linked browser modules not in the index are rejected before sourceRelease reads them',async t=>{
 const {dir,write}=await fixture(t);
 await write('app.js',"import './local.js'; export const fixture=1;");
 await write('local.js','synthetic source that must not be packaged');
 const guard=releaseInputGuard(dir);
 await assert.rejects(sourceRelease(dir,version,{requireSource:guard.requireTracked}),/not in the Git index/);
});
test('esbuild file loader blocks an untracked first-party import and allows the staged source',async t=>{
 const {dir,write,git}=await fixture(t);
 await write('sdk.js',"export {local} from './local.js';");
 await write('local.js','export const local=42;');
 let guard=releaseInputGuard(dir);
 const bundle=()=>build({absWorkingDir:dir,entryPoints:['sdk.js'],bundle:true,format:'esm',write:false,logLevel:'silent',metafile:true,plugins:[guard.bundlePlugin()]});
 await assert.rejects(bundle(),/not in the Git index/);
 git(['add','--','local.js']);guard=releaseInputGuard(dir);
 const result=await bundle();
 for(const file of Object.keys(result.metafile.inputs))guard.requireBundleInput(file);
 assert.ok(result.outputFiles.length);
});

test('dependency tree may be ordinary or an external package tree, never a checkout alias or escape',async t=>{
 const {dir,write}=await fixture(t);
 const dependencies=path.join(dir,'node_modules');
 const external=await mkdtemp(path.join(tmpdir(),'ringbound-package-fixture-'));
 t.after(()=>rm(external,{recursive:true,force:true}));
 await write('untracked-local.txt','synthetic private fixture');
 await write('other/local.js','export const local=1;');
 for(const target of [dir,path.dirname(dir),path.join(dir,'other')]){
  await symlink(target,dependencies);
  assert.throws(()=>releaseInputGuard(dir),e=>/dependency directory overlaps/.test(e.message)&&!e.message.includes(dir)&&!e.message.includes('untracked-local.txt'));
  await rm(dependencies);
 }
 await write('node_modules/pkg/lib.js','export const packageValue=1;');
 let guard=releaseInputGuard(dir);
 guard.requireBundleInput(path.join(dependencies,'pkg/lib.js'));
 assert.throws(()=>guard.requireBundleInput('untracked-local.txt'),/not in the Git index/);
 await rm(dependencies,{recursive:true});
 await mkdir(path.join(external,'pkg'));await writeFile(path.join(external,'pkg','lib.js'),'synthetic package source');
 await symlink(external,dependencies);
 await symlink(path.join(dir,'untracked-local.txt'),path.join(external,'pkg','escape.js'));
 guard=releaseInputGuard(dir);
 guard.requireBundleInput(path.join(dependencies,'pkg/lib.js'));
 guard.requireBundleInput(path.join(await realpath(external),'pkg/lib.js'));
 assert.throws(()=>guard.requireBundleInput(path.join(dependencies,'pkg/escape.js')),e=>/dependency input escapes/.test(e.message)&&!e.message.includes(dir)&&!e.message.includes('untracked-local.txt')&&!e.message.includes('synthetic private fixture'));
});
