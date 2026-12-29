import {build,transform} from 'esbuild';
import {mkdir,copyFile,cp,rm,readFile,writeFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {sourceRelease,verifyPackagedGraph,renderServiceWorker} from './release-assets.mjs';
import {verifyPrivacyRelease} from './privacy-release-check.mjs';
import {assembleStreamingSpeech} from './assemble-streaming-speech.mjs';
import {assemblePrivateSpeechModel} from './assemble-private-speech-model.mjs';
import {externalizeApprovedAudio} from './externalize-approved-audio.mjs';
import {writeThirdPartyNotices} from './third-party-notices.mjs';
const bundleMetafiles=[];
async function bundle(options){const result=await build({...options,metafile:true});bundleMetafiles.push(result.metafile);return result;}

verifyPrivacyRelease();
const {version}=JSON.parse(await readFile('package.json','utf8'));
const graph=await sourceRelease('.',version);
// Only the generated output directory is removed, never source or notebook storage.
await rm('_site',{recursive:true,force:true});
await mkdir('_site',{recursive:true});
await bundle({entryPoints:['sdk.js'],outfile:'_site/supabase-client.js',bundle:true,format:'esm',platform:'browser',minify:true});
await bundle({entryPoints:['travel-document-extractor.js'],outfile:'_site/travel-extractor.js',bundle:true,format:'esm',platform:'browser',minify:true});
await bundle({entryPoints:['survey-qr.js'],outfile:'_site/survey-qr.js',bundle:true,format:'esm',platform:'browser',minify:true,banner:{js:'/*! QR Code Generator: copyright 2009 Kazuhiko Arase, MIT. See THIRD_PARTY_SURVEY_QR.md. */'}});
await copyFile('docs/THIRD_PARTY_SURVEY_QR.md','_site/THIRD_PARTY_SURVEY_QR.md');
// Private speech is optional and intentionally excluded from install-time
// service-worker precaching. The public model weights are separate, compressed assets.
await mkdir('_site/speech',{recursive:true});
await copyFile('speech-capture-worklet.js','_site/speech/capture-worklet.js');
await assembleStreamingSpeech('_site/speech/vosk');
await copyFile('docs/VOSK_APACHE_2_LICENSE.txt','_site/speech/vosk/LICENSE.txt');
await assemblePrivateSpeechModel('speech-model','_site/speech/models/Xenova/whisper-tiny.en');
await bundle({entryPoints:['local-speech-worker.mjs'],outfile:'_site/speech/runtime-worker.mjs',bundle:true,format:'esm',platform:'browser',minify:true});
for(const entry of ['ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']){
 const source='node_modules/onnxruntime-web/dist/'+entry;
 if((await stat(source)).size>25*1024*1024)throw Error('Speech CPU runtime exceeds Pages asset size limit');
 await copyFile(source,'_site/speech/'+entry);
}
await copyFile('node_modules/@huggingface/transformers/LICENSE','_site/speech/TRANSFORMERS-LICENSE');
await copyFile('node_modules/@huggingface/tokenizers/LICENSE','_site/speech/TOKENIZERS-LICENSE');
await copyFile('node_modules/@huggingface/jinja/LICENSE','_site/speech/JINJA-LICENSE');
await copyFile('docs/THIRD_PARTY_PRIVATE_SPEECH.md','_site/speech/THIRD_PARTY_PRIVATE_SPEECH.md');
await mkdir('_site/ocr/lang',{recursive:true});
await mkdir('_site/ocr',{recursive:true});
await Promise.all([
 copyFile('node_modules/tesseract.js/dist/worker.min.js','_site/ocr/worker.min.js'),
 copyFile('node_modules/tesseract.js/dist/worker.min.js.LICENSE.txt','_site/ocr/worker.min.js.LICENSE.txt'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js','_site/ocr/tesseract-core-lstm.wasm.js'),
 copyFile('node_modules/tesseract.js-core/tesseract-core-lstm.wasm','_site/ocr/tesseract-core-lstm.wasm'),
 copyFile('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz','_site/ocr/lang/eng.traineddata.gz'),
 copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs','_site/pdf.worker.min.mjs'),
 copyFile('node_modules/tesseract.js/LICENSE.md','_site/ocr/TESSERACT-LICENSE.md'),
 copyFile('node_modules/tesseract.js-core/LICENSE','_site/ocr/TESSERACT-CORE-LICENSE'),
 copyFile('node_modules/pdfjs-dist/LICENSE','_site/PDFJS-LICENSE'),
 copyFile('docs/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md','_site/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md')
]);
await writeThirdPartyNotices(bundleMetafiles,'_site/third-party-notices.txt');
// Package exactly the discovered source graph. This automatically includes
// newly linked module/styles and all root HTML entry points.
let sourceBytes=0,packagedBytes=0;
await Promise.all([...graph.files].map(async ([file,content])=>{
 const target=path.join('_site',file);
 await mkdir(path.dirname(target),{recursive:true});
 // Keep the source, module URLs, identifiers and execution boundaries intact.
 // Only strip delivery whitespace on generated JS/CSS; no application rewrite.
 const extension=path.extname(file);
 const output=extension==='.js'||extension==='.css'
  ? (await transform(content,{loader:extension==='.css'?'css':'js',minifyWhitespace:true,legalComments:'inline',target:'esnext'})).code
  : content;
 sourceBytes+=Buffer.byteLength(content);
 packagedBytes+=Buffer.byteLength(output);
 await writeFile(target,output);
}));
console.log('Delivery source reduced by '+(sourceBytes-packagedBytes)+' bytes without changing module identities.');
await Promise.all(['manifest.webmanifest','quick-capture.webmanifest','_headers'].map(file=>copyFile(file,'_site/'+file)));
await cp('assets','_site/assets',{recursive:true});
// The long narration is an on-demand asset, never in the core precache.
await readFile('_site/assets/narration/open-the-day.mp3');
await readFile('_site/assets/narration/open-the-day-guide.mp3');
await readFile('_site/assets/narration/open-the-day-summary.mp3');
await readFile('_site/assets/narration/close-the-day.mp3');
await readFile('_site/assets/narration/close-the-day-summary.mp3');
await readFile('_site/assets/narration/plan-a-meal-summary.mp3');
await readFile('_site/assets/narration/daily-rituals-summary.mp3');
await readFile('_site/assets/narration/meal-planner-guide.mp3');
await readFile('_site/assets/narration/to-do-guide.mp3');
await readFile('_site/assets/narration/planning-tools-intro.mp3');
await readFile('_site/assets/narration/notes-ideas-intro.mp3');
await cp('data','_site/data',{recursive:true});
// The built-in wooden desk photograph is stored at repository root.
// Cloudflare serves _site, so explicitly include this binary asset.
await copyFile('a_clean_warmly_lit_top_down_angled_overhead_stil.webp','_site/a_clean_warmly_lit_top_down_angled_overhead_stil.webp');


// All offline URLs must be real output files. The generated bundles are
// leaves; their internal source imports were inlined by esbuild.
await externalizeApprovedAudio('_site',process.env);
const packaged=await verifyPackagedGraph('_site',version,graph);
await writeFile('_site/sw.js',renderServiceWorker(graph.worker,packaged.urls,version));
if(graph.changes.size)console.log('Build generated canonical versions for '+graph.changes.size+' files. Run npm run bump -- '+version+' to sync the source copies.');
console.log('Offline package verified: '+packaged.urls.length+' URLs.');
