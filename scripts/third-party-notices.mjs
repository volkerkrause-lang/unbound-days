import {readFile,readdir,writeFile,stat} from 'node:fs/promises';
import path from 'node:path';

// Include packages that actually contribute bytes to browser bundles, not
// every optional build-time/native package installed on the developer's Mac.
export function bundledPackageRoots(metafiles){
 const roots=new Set();
 for(const meta of metafiles)for(const output of Object.values(meta.outputs||{}))for(const [file,details] of Object.entries(output.inputs||{})){
  if(!details.bytesInOutput)continue;
  const parts=path.resolve(file).split(path.sep),i=parts.lastIndexOf('node_modules');
  if(i<0||!parts[i+1])continue;
  roots.add(parts.slice(0,i+(parts[i+1].startsWith('@')?3:2)).join(path.sep));
 }
 return [...roots].sort();
}
const additional=['@huggingface/tokenizers','@huggingface/jinja','tesseract.js-core','@tesseract.js-data/eng','vosk-browser','zlibjs','dictionary-en-gb'];
const fallback={
 'onnxruntime-web':['docs/THIRD_PARTY_PRIVATE_SPEECH.md'],
 'qrcode-generator':['docs/THIRD_PARTY_SURVEY_QR.md'],
 'vosk-browser':['docs/VOSK_APACHE_2_LICENSE.txt'],
 '@tesseract.js-data/eng':['docs/third-party-licenses/tessdata-package-LICENSE.txt'],
};
const supplemental=[
 ['Tesseract prebuilt worker companion notices','node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt'],
 ['Buffer (prebuilt worker)','docs/third-party-licenses/buffer-LICENSE.txt'],
 ['ieee754 (prebuilt worker)','docs/third-party-licenses/ieee754-LICENSE.txt'],
 ['Private speech model and runtime source/licence notes','docs/THIRD_PARTY_PRIVATE_SPEECH.md'],
 ['Country dataset attribution','data/COUNTRIES_DATA_SOURCE.md'],['ODbL 1.0','data/ODbL-1.0.txt'],
 ['Weather place-name dataset','docs/THIRD_PARTY_WEATHER_PLACES.md'],['Plant reference photographs','assets/plants/README.md'],
 ['Caveat font','assets/Caveat-OFL.txt'],['Dancing Script font','assets/diary-fonts/dancingscript-OFL.txt'],['Kalam font','assets/diary-fonts/kalam-OFL.txt'],['Patrick Hand font','assets/diary-fonts/patrickhand-OFL.txt'],['Playfair Display font','docs/THIRD_PARTY_PLAYFAIR_DISPLAY_OFL.txt'],
];
export const firstPartyNoticeFiles=[...new Set([...Object.values(fallback).flat(),...supplemental.map(([,file])=>file)].filter(file=>!file.startsWith('node_modules/')))];
export async function writeThirdPartyNotices(metafiles,target){
 const roots=new Set([...bundledPackageRoots(metafiles),...additional.map(n=>path.resolve('node_modules',n))]);
 const sections=new Map();
 for(const root of roots){
  const pkg=JSON.parse(await readFile(path.join(root,'package.json'),'utf8'));
  const key=pkg.name+'@'+pkg.version;
  if(sections.has(key))continue;
  const files=[];
  for(const name of (await readdir(root)).sort())if(/^(licen[cs]e|copying|notice|copyright)([.-]|$)/i.test(name)&&(await stat(path.join(root,name))).isFile())files.push(path.join(root,name));
  if(!files.length)files.push(...(fallback[pkg.name]||[]));
  if(!files.length)throw Error('Missing licence/notice evidence for bundled package '+key);
  const evidence=[];for(const file of files)evidence.push((await readFile(file,'utf8')).trim());
  sections.set(key,`${key}\nDeclared package licence: ${typeof pkg.license==='string'?pkg.license:JSON.stringify(pkg.license||'not declared')}\n\n${evidence.join('\n\n')}`);
 }
 const divider='\n\n'+ '-'.repeat(72)+'\n\n';
 const text=['RINGBOUND — THIRD-PARTY SOFTWARE AND ASSET NOTICES','This file includes notices from the actual browser bundles and individually packaged runtime assets. The original licence texts remain applicable. Other source and content rights are recorded separately.\nThe English OCR data package declares MIT in npm; its upstream data repository uses Apache 2.0. Both provenance facts are recorded; the upstream licence is reproduced below. Prebuilt worker companion notices remain intact and are shipped beside the worker. Supplemental upstream texts are not a claim that release versions have been independently audited.','BROWSER PACKAGES\n'+[...sections.keys()].sort().join('\n'),...[...sections.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([,v])=>v)];
 for(const [label,file] of supplemental)text.push(label+'\n\n'+(await readFile(file,'utf8')).trim());
 await writeFile(target,text.join(divider)+'\n');
 return [...sections.keys()].sort();
}
