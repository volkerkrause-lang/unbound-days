// Release membership is defined by the Git index, not by whatever happens
// to be in a developer's checkout. Check path metadata, never local extras'
// contents or names in diagnostics. This is a tripwire, not data classification.
import {execFileSync} from 'node:child_process';
import {lstatSync,readdirSync,realpathSync,statSync} from 'node:fs';
import path from 'node:path';

const directories=['assets','data','speech-model','functions'];
const fail=message=>{throw Error('Release input blocked: '+message+' Review locally; no private file details are printed.');};
function safeRelative(file){
 if(typeof file!=='string'||!file||/[\\:\x00-\x1f\x7f]/.test(file)||
  file.split('/').some(part=>!part||part==='.'||part==='..'||part.toLowerCase()==='.git'))
  fail('unsafe relative path.');
 return file;
}
function inside(root,absolute){
 const relative=path.relative(root,absolute);
 return relative!==''&&!path.isAbsolute(relative)&&relative!=='..'&&!relative.startsWith('..'+path.sep);
}

export function releaseInputGuard(directory='.'){
 const suppliedRoot=path.resolve(directory),root=realpathSync(suppliedRoot);
 const git=args=>execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:16*1024*1024});
 if(realpathSync(git(['rev-parse','--show-toplevel']).trim())!==root)fail('a Git checkout root is required.');
 const tracked=new Set(),expectedDirs=new Set();
 const records=git(['ls-files','--stage','-z']).split('\0').filter(Boolean);
 if(!records.length)fail('a nonempty Git index is required.');
 for(const record of records){
  const match=/^(100644|100755) [0-9a-f]+ 0\t([\s\S]+)$/.exec(record);
  if(!match)fail('the Git index contains a non-regular or unresolved path.');
  const file=safeRelative(match[2]);
  if(tracked.has(file))fail('duplicate index path.');
  tracked.add(file);
  const parts=file.split('/');
  for(let i=1;i<parts.length;i++)expectedDirs.add(parts.slice(0,i).join('/'));
 }
 function requireTracked(file){
  safeRelative(file);
  if(!tracked.has(file))fail('a release file is not in the Git index.');
  const parts=file.split('/');
  let absolute=root;
  for(let i=0;i<parts.length;i++){
   absolute=path.join(absolute,parts[i]);
   const info=lstatSync(absolute,{throwIfNoEntry:false});
   if(!info||(i===parts.length-1?!info.isFile():!info.isDirectory()))
    fail('a tracked path is missing, is a symlink, or is not a regular file/directory.');
  }
  return file;
 }
 // The existing content privacy scanner also reads tracked files. Check
 // all of their ancestors and regular-file metadata before that scanner runs.
 for(const file of tracked)requireTracked(file);
 function walkReleaseDirectory(relative){
  if(!expectedDirs.has(relative))fail('a required release directory is not in the Git index.');
  const absolute=path.join(root,relative);
  if(!lstatSync(absolute,{throwIfNoEntry:false})?.isDirectory())fail('unsafe release directory.');
  for(const entry of readdirSync(absolute,{withFileTypes:true})){
   const file=safeRelative(relative+'/'+entry.name);
   if(entry.isDirectory())walkReleaseDirectory(file);
   else if(entry.isFile())requireTracked(file);
   else fail('a release directory contains a symlink or non-regular path.');
  }
 }
 for(const directory of directories)walkReleaseDirectory(directory);
 // Root HTML entries are auto-discovered, including a late new page if
 // sourceRelease discovers it. Reject local-only pages (even if ignored).
 for(const entry of readdirSync(root,{withFileTypes:true}))if(entry.name.endsWith('.html'))requireTracked(entry.name);
 function filesUnder(directory){
  safeRelative(directory);
  if(!directories.includes(directory))fail('unexpected release directory.');
  return [...tracked].filter(file=>file.startsWith(directory+'/')).sort();
 }
 // esbuild may resolve a deliberately symlinked node_modules checkout to its
 // physical package location. Allow only the designated dependency tree;
 // first-party inputs, including imports found while bundling, must be tracked.
 const dependencyPath=path.join(root,'node_modules');
 const dependencyRoot=lstatSync(dependencyPath,{throwIfNoEntry:false})?realpathSync(dependencyPath):null;
 if(dependencyRoot&&(dependencyRoot===root||inside(dependencyRoot,root)||(inside(root,dependencyRoot)&&dependencyRoot!==dependencyPath)))
  fail('the dependency directory overlaps non-package checkout paths.');
 function requireBundleInput(file){
  let absolute=path.resolve(root,file);
  // macOS may spell the authorised checkout itself via /tmp or /var.
  if(suppliedRoot!==root&&inside(suppliedRoot,absolute))absolute=path.join(root,path.relative(suppliedRoot,absolute));
  if(dependencyRoot&&(inside(dependencyPath,absolute)||inside(dependencyRoot,absolute))){
   const resolved=realpathSync(absolute);
   if(!inside(dependencyRoot,resolved)||!statSync(resolved).isFile())fail('a dependency input escapes its package tree.');
   return;
  }
  if(!inside(root,absolute))fail('a bundled input escapes the checkout.');
  requireTracked(path.relative(root,absolute).split(path.sep).join('/'));
 }
 // Reject untracked first-party sources before esbuild's default file loader
 // can read them. Check its metafile too, in case bundle discovery changes.
 function bundlePlugin(){
  return {name:'tracked-release-inputs',setup(build){
   build.onLoad({filter:/.*/,namespace:'file'},args=>{requireBundleInput(args.path);return undefined;});
  }};
 }
 return {requireTracked,filesUnder,requireBundleInput,bundlePlugin};
}
