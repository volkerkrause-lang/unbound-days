import {build} from 'esbuild';
import {mkdir,copyFile,cp,rm,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {sourceRelease,verifyPackagedGraph,renderServiceWorker} from './release-assets.mjs';

const {version}=JSON.parse(await readFile('package.json','utf8'));
const graph=await sourceRelease('.',version);
// Only the generated output directory is removed, never source or notebook storage.
await rm('_site',{recursive:true,force:true});
await mkdir('_site',{recursive:true});
await build({entryPoints:['sdk.js'],outfile:'_site/supabase-client.js',bundle:true,format:'esm',platform:'browser',minify:true});
await build({entryPoints:['travel-document-extractor.js'],outfile:'_site/travel-extractor.js',bundle:true,format:'esm',platform:'browser',minify:true});
await build({entryPoints:['survey-qr.js'],outfile:'_site/survey-qr.js',bundle:true,format:'esm',platform:'browser',minify:true,banner:{js:'/*! QR Code Generator: copyright 2009 Kazuhiko Arase, MIT. See THIRD_PARTY_SURVEY_QR.md. */'}});
await copyFile('docs/THIRD_PARTY_SURVEY_QR.md','_site/THIRD_PARTY_SURVEY_QR.md');
await mkdir('_site/ocr/lang',{recursive:true});
await mkdir('_site/ocr',{recursive:true});
await Promise.all([
 copyFile('node_modules/tesseract.js/dist/worker.min.js','_site/ocr/worker.min.js'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js','_site/ocr/tesseract-core-lstm.wasm.js'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm','_site/ocr/tesseract-core-lstm.wasm'),
 copyFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','_site/ocr/lang/eng.traineddata.gz'),
 copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','_site/pdf.worker.min.mjs'),
 copyFile('node_modules/tesseract.js/LICENSE.md','_site/ocr/TESSERACT-LICENSE.md'),
 copyFile('node_modules/tesseract.js-core/LICENSE','_site/ocr/TESSERACT-CORE-LICENSE'),
 copyFile('node_modules/pdfjs-dist/LICENSE','_site/PDFJS-LICENSE'),
 copyFile('docs/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md','_site/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md')
]);
// Package exactly the discovered source graph. This automatically includes
// newly linked module/styles and all root HTML entry points.
await Promise.all([...graph.files].map(async ([file,content])=>{
 const target=path.join('_site',file);
 await mkdir(path.dirname(target),{recursive:true});
 await writeFile(target,content);
}));
await Promise.all(['manifest.webmanifest','quick-capture.webmanifest','_headers'].map(file=>copyFile(file,'_site/'+file)));
await cp('assets','_site/assets',{recursive:true});
await cp('data','_site/data',{recursive:true});
// The built-in wooden desk photograph is stored at repository root.
// Cloudflare serves _site, so explicitly include this binary asset.
await copyFile('a_clean_warmly_lit_top_down_angled_overhead_stil.webp','_site/a_clean_warmly_lit_top_down_angled_overhead_stil.webp');


// All offline URLs must be real output files. The generated bundles are
// leaves; their internal source imports were inlined by esbuild.
const packaged=await verifyPackagedGraph('_site',version,graph);
await writeFile('_site/sw.js',renderServiceWorker(graph.worker,packaged.urls,version));
if(graph.changes.size)console.log('Build generated canonical versions for '+graph.changes.size+' files. Run npm run bump -- '+version+' to sync the source copies.');
console.log('Offline package verified: '+packaged.urls.length+' URLs.');
