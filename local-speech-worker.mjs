// Bundled from pinned npm dependencies, no external executable JS.
// Only public model weights are downloaded, and all inference stays here.
import {env,AutoModelForSpeechSeq2Seq,AutoTokenizer,AutoProcessor,AutomaticSpeechRecognitionPipeline} from '@huggingface/transformers';
// Same-origin assets avoid an external model CDN dependency. Compressed
// weights fit Pages' 25 MiB per-file limit and are decompressed in RAM.
env.allowLocalModels=true;
env.allowRemoteModels=false;
env.localModelPath=new URL('./models/',self.location.href).pathname;
const nativeFetch=self.fetch.bind(self);
const weightSizes={'encoder_model_quantized.onnx':10124913,'decoder_model_merged_quantized.onnx':30727382};
env.fetch=async (resource,options)=>{
 const url=new URL(typeof resource==='string'?resource:resource.url||resource.href,self.location.href);
 if(url.origin!==self.location.origin)throw Error('Remote speech assets are disabled');
 const name=url.pathname.split('/').at(-1);
 if(url.origin===self.location.origin&&url.pathname.startsWith(new URL(env.localModelPath,self.location.href).pathname)&&weightSizes[name]){
  const zip=await nativeFetch(url.href+'.gz',options);
  if(!zip.ok||!zip.body)throw new Error('Speech model unavailable');
  return new Response(zip.body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Length':String(weightSizes[name]),'Content-Type':'application/octet-stream'}});
 }
 return nativeFetch(resource,options);
};
env.useWasmCache=false;
env.useBrowserCache=false; // the service worker caches compressed public assets only
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.wasmPaths={mjs:new URL('./ort-wasm-simd-threaded.mjs',self.location.href).href,wasm:new URL('./ort-wasm-simd-threaded.wasm',self.location.href).href};
let transcriber;
async function prepare(){
 return transcriber??=(async()=>{
  const id='Xenova/whisper-tiny.en',opts={revision:'79fb389fc764e7c395bd330e9531d9d32ada7049',device:'wasm',dtype:'q8',local_files_only:true};
  // The v4 registry needs a same-origin relative path for component discovery.
  const [model,tokenizer,processor]=await Promise.all([
   AutoModelForSpeechSeq2Seq.from_pretrained(id,opts),AutoTokenizer.from_pretrained(id,opts),AutoProcessor.from_pretrained(id,opts)
  ]);
  return new AutomaticSpeechRecognitionPipeline({task:'automatic-speech-recognition',model,tokenizer,processor,env});
 })();
}
self.onmessage=async e=>{
 const {id,type,pcm}=e.data;
 try{
  const run=await prepare();
  if(type==='prepare')self.postMessage({id});
  else if(type==='transcribe'){
   const result=await run(pcm,{chunk_length_s:30,stride_length_s:4,return_timestamps:false});
   self.postMessage({id,text:result.text});
  }
 }catch{transcriber=null;self.postMessage({id,error:'On-device speech model unavailable'});}
};
