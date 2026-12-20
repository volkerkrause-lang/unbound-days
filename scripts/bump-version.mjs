/** npm run bump -- 0.4.286; npm run check verifies all release references. */
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {assertVersion, sourceRelease} from './release-assets.mjs';

const directory=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [arg,...rest]=process.argv.slice(2);
async function main(){
  if(!arg||rest.length)throw new Error('Usage: npm run bump -- MAJOR.MINOR.PATCH (or --check).');
  const pkg=JSON.parse(await readFile(path.join(directory,'package.json'),'utf8'));
  const lock=JSON.parse(await readFile(path.join(directory,'package-lock.json'),'utf8'));
  if(!lock.packages?.[''])throw new Error('Missing root lockfile package.');
  const version=arg==='--check'?pkg.version:arg;
  assertVersion(version);
  const graph=await sourceRelease(directory,version);
  const drift=[...graph.changes.keys()];
  if(lock.version!==version||lock.packages[''].version!==version)drift.push('package-lock.json');
  if(arg==='--check'){
    if(drift.length)throw new Error('Release '+version+' drift: '+drift.join(', ')+'. Run npm run bump -- '+version+'.');
    console.log('Release '+version+': '+graph.urls.length+' offline URLs, one version per browser module/style.');
    return;
  }
  pkg.version=lock.version=lock.packages[''].version=version;
  // Validate the complete graph first, before touching any source.
  for(const [file,content] of graph.changes)await writeFile(path.join(directory,file),content);
  await writeFile(path.join(directory,'package.json'),JSON.stringify(pkg,null,2)+'\n');
  await writeFile(path.join(directory,'package-lock.json'),JSON.stringify(lock,null,2)+'\n');
  console.log('Release '+version+': updated '+graph.changes.size+' browser files; eliminated '+graph.duplicateAliases+' duplicate module/style URLs.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
