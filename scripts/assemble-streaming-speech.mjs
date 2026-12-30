// Build-time only. Pinned public model and pinned npm worker; no third-party
// executable code is loaded at runtime. No microphone data is involved.
import {readFile,writeFile,mkdir,mkdtemp,rm,stat,rename} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const source='https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip';
// The upstream 41 MB archive can exceed two minutes on hosted builders.
// Keep bounded retries and the same pinned checksum; do not skip validation.
export const voskDownloadArgs=destination=>['--fail','--location','--silent','--show-error','--connect-timeout','20','--retry','2','--retry-max-time','660','--max-time','300',source,'-o',destination];
const modelSha='30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498';
const workerSha='7ba6b482f49ff3d49290b85f4ca13d5c6a5787b237cac1c6d15129668d36f529';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function extractVoskWorker(bundle){
 const match=bundle.match(/var WorkerFactory = createBase64WorkerFactory\('([^']+)'(?:,.*?)?\);/);
 if(!match)throw Error('Pinned Vosk worker was not found');
 const bytes=Buffer.from(match[1],'base64');if(sha(bytes)!==workerSha)throw Error('Vosk worker checksum mismatch');
 let code=bytes.toString('utf8');
 // Emscripten's older embind glue builds three tiny wrapper functions
 // with Function(). Replace these with equivalent ordinary closures so the
 // app can keep its strict CSP (no unsafe-eval in any document or worker).
 function replaceBinding(start,end,replacement){
  const a=code.indexOf(start),b=code.indexOf(end,a+1);
  if(a<0||b<0)throw Error('Unexpected Vosk binding implementation');
  code=code.slice(0,a)+replacement+code.slice(b);
 }
 replaceBinding('function createNamedFunction(', 'var emval_free_list=', `function createNamedFunction(name,body){const fn=function(){return body.apply(this,arguments);};Object.defineProperty(fn,"name",{value:makeLegalFunctionName(name)});return fn;}`);
 replaceBinding('function craftInvokerFunction(', 'function heap32VectorToArray(', `function craftInvokerFunction(humanName,argTypes,classType,cppInvokerFunc,cppTargetFunc){
 const count=argTypes.length;if(count<2)throwBindingError("argTypes array size mismatch");
 const method=argTypes[1]!==null&&classType!==null;
 const needsStack=argTypes.slice(1).some(t=>t!==null&&t.destructorFunction===undefined);
 const fn=function(...args){
  if(args.length!==count-2)throwBindingError("function "+humanName+" called with "+args.length+" arguments, expected "+(count-2)+" args!");
  const dtors=needsStack?[]:null,wired=[];
  if(method)wired.push(argTypes[1].toWireType(dtors,this));
  for(let i=0;i<args.length;i++)wired.push(argTypes[i+2].toWireType(dtors,args[i]));
  const rv=cppInvokerFunc(cppTargetFunc,...wired);
  if(needsStack)runDestructors(dtors);else for(let i=method?1:2,j=0;i<count;i++,j++){if(argTypes[i].destructorFunction!==null)argTypes[i].destructorFunction(wired[j]);}
  if(argTypes[0].name!=="void")return argTypes[0].fromWireType(rv);
 };
 Object.defineProperty(fn,"name",{value:makeLegalFunctionName(humanName)});Object.defineProperty(fn,"length",{value:count-2});return fn;
}`);
 replaceBinding('function __emval_get_method_caller(', 'function __emval_incref(', `function __emval_get_method_caller(argCount,argTypes){
 const types=__emval_lookupTypes(argCount,argTypes),ret=types[0];
 const fn=function(handle,name,destructors,args){let offset=0;const values=[];for(let i=1;i<argCount;i++){values.push(types[i].readValueFromPointer(args+offset));offset+=types[i].argPackAdvance;}const rv=handle[name](...values);for(let i=1;i<argCount;i++)if(types[i].deleteObject)types[i].deleteObject(values[i-1]);if(!ret.isVoid)return ret.toWireType(destructors,rv);};
 return __emval_addMethodCaller(fn);
}`);
 if(code.includes('new_(Function')||code.includes('new Function('))throw Error('Vosk CSP patch incomplete');
 // Distinguish explicit finalisation from an ordinary speech endpoint.
 const marker='this.recognizers.delete(recognizerId);';
 if(code.split(marker).length!==2)throw Error('Unexpected Vosk removal implementation');
 code=code.replace(/(this\.recognizers\.delete\(recognizerId\);\s*return \{\s*event: "result",)/,'$1\n                    terminal: true,');
 // Public model caching is optional. A restrictive device storage quota
 // should not stop recognition after a successfully loaded model.
 code=code.replace('return this.Vosk.syncFilesystem(false);','return this.Vosk.syncFilesystem(false).catch(()=>{});');
 return code;
}
export async function assembleStreamingSpeech(output,{bundle='node_modules/vosk-browser/dist/vosk.js',cache=join(tmpdir(),'ringbound-vosk-small-en-us-0.15.zip')}={}){
 const stage=await mkdtemp(join(tmpdir(),'ringbound-vosk-build-'));
 try{
  let archive=await readFile(cache).catch(()=>null);
  if(!archive||sha(archive)!==modelSha){
   const temp=join(stage,'download.zip');
   execFileSync('curl',voskDownloadArgs(temp),{stdio:'inherit'});
   archive=await readFile(temp);if(sha(archive)!==modelSha)throw Error('Vosk model checksum mismatch');
   await writeFile(cache,archive);
  }
  const zip=join(stage,'model.zip');await writeFile(zip,archive);
  // Archive is checksum-pinned; still verify paths before extracting.
  const members=execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n');
  if(members.some(p=>!p.startsWith('vosk-model-small-en-us-0.15/')||p.split('/').includes('..')))throw Error('Unexpected model archive paths');
  execFileSync('unzip',['-q',zip,'-d',stage]);
  const tar=join(stage,'model.tar.gz');execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','-czf',tar,'-C',stage,'vosk-model-small-en-us-0.15']);
  const model=await readFile(tar),parts=[];await mkdir(output,{recursive:true});
  for(let offset=0;offset<model.length;offset+=16*1024*1024){
   const name='model-part-'+parts.length+'.bin';parts.push(name);
   await writeFile(join(output,name),model.subarray(offset,offset+16*1024*1024));
  }
  const loader=`/* Ringbound: stream the checksum-verified public model from same-origin parts. */
const rbFetch=self.fetch.bind(self),rbParts=${JSON.stringify(parts)},rbBytes=${model.length};
self.fetch=async(resource,options)=>{
 const url=new URL(typeof resource==='string'?resource:resource.url||resource.href,self.location.href);
 if(url.href!==new URL('./model.tar.gz',self.location.href).href)return rbFetch(resource,options);
 let next=0,reader;
 const stream=new ReadableStream({async pull(controller){
  try{while(true){if(!reader){if(next>=rbParts.length){controller.close();return;}const response=await rbFetch(new URL(rbParts[next++],self.location.href));if(!response.ok||!response.body)throw Error('Speech model part unavailable');reader=response.body.getReader();}
   const chunk=await reader.read();if(chunk.done){reader=null;continue;}controller.enqueue(chunk.value);return;
  }}catch(e){controller.error(e);}
 },async cancel(){await reader?.cancel();}});
 return new Response(stream,{headers:{'Content-Length':String(rbBytes),'Content-Type':'application/gzip'}});
};
`;
  await writeFile(join(output,'worker.js'),loader+extractVoskWorker(await readFile(bundle,'utf8')));
  await writeFile(join(output,'manifest.json'),JSON.stringify({model:'vosk-model-small-en-us-0.15',source,sha256:modelSha,parts,bytes:model.length}));
 }finally{await rm(stage,{recursive:true,force:true});}
}
