// Bundled from pinned npm dependencies, no external executable JS.
// Only public model weights are downloaded, and all inference stays here.
import {env,pipeline} from '@huggingface/transformers';
// Same-origin assets avoid an external model CDN dependency. Compressed
// weights fit Pages' 25 MiB per-file limit and are decompressed in RAM.
env.allowLocalModels=true;
env.allowRemoteModels=false;
env.localModelPath=new URL('./models/',self.location.href).href;
const nativeFetch=self.fetch.bind(self);
const weightSizes={'encoder_model_quantized.onnx':10124913,'decoder_model_merged_quantized.onnx':30727382};
self.fetch=async (resource,options)=>{
 const url=new URL(typeof resource==='string'?resource:resource.url||resource.href,self.location.href);
 const name=url.pathname.split('/').at(-1);
 if(url.origin===self.location.origin&&url.pathname.startsWith(new URL(env.localModelPath).pathname)&&weightSizes[name]){
  const zip=await nativeFetch(url.href+'.gz',options);
  if(!zip.ok||!zip.body)throw new Error('Speech model unavailable');
  return new Response(zip.body.pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Length':String(weightSizes[name]),'Content-Type':'application/octet-stream'}});
 }
 return nativeFetch(resource,options);
};
env.useBrowserCache=false; // the service worker caches compressed public assets only
env.backends.onnx.wasm.numThreads=1;
env.backends.onnx.wasm.proxy=false;
env.backends.onnx.wasm.wasmPaths=new URL('./',self.location.href).href;
let transcriber;
async function prepare(){
 return transcriber??=pipeline('automatic-speech-recognition','Xenova/whisper-tiny.en',{revision:'79fb389fc764e7c395bd330e9531d9d32ada7049',device:'wasm',dtype:'q8'});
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
