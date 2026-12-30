import {build,transform} from 'esbuild';
import {mkdir,copyFile,rm,readFile,writeFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {sourceRelease,verifyPackagedGraph,renderServiceWorker} from './release-assets.mjs';
import {verifyPrivacyRelease} from './privacy-release-check.mjs';
import {assembleStreamingSpeech} from './assemble-streaming-speech.mjs';
import {assemblePrivateSpeechModel} from './assemble-private-speech-model.mjs';
import {externalizeApprovedAudio} from './externalize-approved-audio.mjs';
import {writeThirdPartyNotices,firstPartyNoticeFiles} from './third-party-notices.mjs';
import {releaseInputGuard} from './release-inputs.mjs';
// Preflight all first-party public inputs before replacing the output tree.
const guard=releaseInputGuard('.');
const firstPartyCopies=new Map([
 ['docs/THIRD_PARTY_SURVEY_QR.md','THIRD_PARTY_SURVEY_QR.md'],
 ['speech-capture-worklet.js','speech/capture-worklet.js'],
 ['docs/VOSK_APACHE_2_LICENSE.txt','speech/vosk/LICENSE.txt'],
 ['docs/THIRD_PARTY_PRIVATE_SPEECH.md','speech/THIRD_PARTY_PRIVATE_SPEECH.md'],
 ['docs/THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md','THIRD_PARTY_TRAVEL_DOCUMENT_EXTRACTION.md'],
 ['manifest.webmanifest','manifest.webmanifest'],['quick-capture.webmanifest','quick-capture.webmanifest'],['_headers','_headers'],
 ['a_clean_warmly_lit_top_down_angled_overhead_stil.webp','a_clean_warmly_lit_top_down_angled_overhead_stil.webp'],
]);
for(const file of ['package.json',...firstPartyCopies.keys(),...firstPartyNoticeFiles])guard.requireTracked(file);
verifyPrivacyRelease();
const {version}=JSON.parse(await readFile('package.json','utf8'));
const graph=await sourceRelease('.',version,{requireSource:guard.requireTracked});
const bundleMetafiles=[],bundleOutputs=[];
async function bundle(options){
 let result;
 try{result=await build({...options,metafile:true,write:false,logLevel:'silent',plugins:[guard.bundlePlugin()]});}
 catch(error){
  if(error.errors?.some(item=>item.text?.includes('Release input blocked:')))
   throw Error('Release input blocked: a bundled input violated the Git index or dependency boundary. Review locally; no private file details are printed.');
  throw error;
 }
 for(const file of Object.keys(result.metafile.inputs))guard.requireBundleInput(file);
 bundleMetafiles.push(result.metafile);bundleOutputs.push(...result.outputFiles);
}
await bundle({entryPoints:['sdk.js'],outfile:'_site/supabase-client.js',bundle:true,format:'esm',platform:'browser',minify:true});
await bundle({entryPoints:['travel-document-extractor.js'],outfile:'_site/travel-extractor.js',bundle:true,format:'esm',platform:'browser',minify:true});
await bundle({entryPoints:['survey-qr.js'],outfile:'_site/survey-qr.js',bundle:true,format:'esm',platform:'browser',minify:true,banner:{js:'/*! QR Code Generator: copyright 2009 Kazuhiko Arase, MIT. See THIRD_PARTY_SURVEY_QR.md. */'}});
await bundle({entryPoints:['writing-proofreader-worker.js'],outfile:'_site/writing-proofreader-runtime.js',bundle:true,format:'esm',platform:'browser',minify:true,loader:{'.aff':'text','.dic':'text'},banner:{js:'/*! British English spelling: SCOWL copyright 2000-2018 Kevin Atkinson; UKACD copyright (c) J Ross Beresford 1993-1999. Complete licences and attribution: third-party-notices.txt. */'}});
await bundle({entryPoints:['local-speech-worker.mjs'],outfile:'_site/speech/runtime-worker.mjs',bundle:true,format:'esm',platform:'browser',minify:true});
// Only the generated output directory is removed, never source or notebook storage.
await rm('_site',{recursive:true,force:true});
await mkdir('_site',{recursive:true});
for(const file of bundleOutputs){await mkdir(path.dirname(file.path),{recursive:true});await writeFile(file.path,file.contents);}
for(const [file,target] of firstPartyCopies){
 guard.requireTracked(file);
 const destination=path.join('_site',target);
 await mkdir(path.dirname(destination),{recursive:true});
 await copyFile(file,destination);
}
async function copyTrackedTree(directory){
 for(const file of guard.filesUnder(directory)){
  guard.requireTracked(file);
  const target=path.join('_site',file);
  await mkdir(path.dirname(target),{recursive:true});
  await copyFile(file,target);
 }
}
// Private speech is optional and intentionally excluded from install-time
// service-worker precaching. The public model weights are separate, compressed assets.
await mkdir('_site/speech',{recursive:true});
await assembleStreamingSpeech('_site/speech/vosk');
await assemblePrivateSpeechModel('speech-model','_site/speech/models/Xenova/whisper-tiny.en');
for(const entry of ['ort-wasm-simd-threaded.wasm','ort-wasm-simd-threaded.mjs']){
 const source='node_modules/onnxruntime-web/dist/'+entry;
 if((await stat(source)).size>25*1024*1024)throw Error('Speech CPU runtime exceeds Pages asset size limit');
 await copyFile(source,'_site/speech/'+entry);
}
await copyFile('node_modules/@huggingface/transformers/LICENSE','_site/speech/TRANSFORMERS-LICENSE');
await copyFile('node_modules/@huggingface/tokenizers/LICENSE','_site/speech/TOKENIZERS-LICENSE');
await copyFile('node_modules/@huggingface/jinja/LICENSE','_site/speech/JINJA-LICENSE');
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
 copyFile('node_modules/pdfjs-dist/LICENSE','_site/PDFJS-LICENSE')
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
await copyTrackedTree('assets');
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
// Short Day-page guidance remains same-origin, on-demand and separate from the large R2 catalogue.
await readFile('_site/assets/day-page-guidance/countdowns.mp3');
await readFile('_site/assets/day-page-guidance/plant-care.mp3');
await readFile('_site/assets/day-page-guidance/things-to-do.mp3');
await readFile('_site/assets/day-page-guidance/reminders.mp3');
await readFile('_site/assets/day-page-guidance/on-the-agenda.mp3');
await copyTrackedTree('data');
// All offline URLs must be real output files. The generated bundles are
// leaves; their internal source imports were inlined by esbuild.
await externalizeApprovedAudio('_site',process.env);
const packaged=await verifyPackagedGraph('_site',version,graph);
await writeFile('_site/sw.js',renderServiceWorker(graph.worker,packaged.urls,version));
if(graph.changes.size)console.log('Build generated canonical versions for '+graph.changes.size+' files. Run npm run bump -- '+version+' to sync the source copies.');
console.log('Offline package verified: '+packaged.urls.length+' URLs.');
