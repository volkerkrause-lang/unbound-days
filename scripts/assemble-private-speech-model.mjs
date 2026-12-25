// Small checkout chunks preserve exact public model bytes. The browser sees
// seven normal static assets, not scores of requests. Validate every source
// part and assembled file before anything enters the deploy directory.
import {mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const expected=new Map([
 ['config.json','37a1073be00d19118c06557896c7c148598f4d8277edc0f5bc07c9f5554839f1'],
 ['generation_config.json','132c95ba9db45f4498f2eab3fea7c1d6a174005010f8f6b7d20cfd5e9795996b'],
 ['preprocessor_config.json','a6a76d28c93edb273669eb9e0b0636a2bddbb1272c3261e47b7ca6dfdbac1b8d'],
 ['tokenizer.json','c6ee8f089220a5b1188f6426456772572671c6141ae007eecb83c6a8349f5deb'],
 ['tokenizer_config.json','e082c1ad251541bf277967a703252cddd4bb37a71a43737e03d050c22ec08238'],
 ['onnx/decoder_model_merged_quantized.onnx.gz','381641ee91a94048aa8eee703fdc1dfdd552c606098d8e57f1fe6201297a637e'],
 ['onnx/encoder_model_quantized.onnx.gz','55aef0c6dd0caaac7a51a4cd5fad611ef32c16a8c3ab28494b8275376598fd1a'],
]);
export async function assemblePrivateSpeechModel(source,target){
 const manifest=JSON.parse(await readFile(path.join(source,'manifest.json'),'utf8'));
 if(manifest.version!=='79fb389fc764e7c395bd330e9531d9d32ada7049'||manifest.files.length!==expected.size)throw Error('Unexpected private speech model manifest');
 const seen=new Set(),partsSeen=new Set();
 for(const [index,file] of manifest.files.entries()){
  if(seen.has(file.path)||expected.get(file.path)!==file.sha256||!file.chunks.length)throw Error('Unexpected speech model file '+file.path);
  seen.add(file.path);
  const parts=[];
  for(const [partIndex,part] of file.chunks.entries()){
   const name='chunks/'+String(index).padStart(2,'0')+'-'+String(partIndex).padStart(3,'0')+'.bin';
   if(part.path!==name||partsSeen.has(name)||part.size<=0||part.size>384*1024)throw Error('Invalid speech model chunk '+name);
   const bytes=await readFile(path.join(source,name));
   if(bytes.length!==part.size||sha(bytes)!==part.sha256)throw Error('Speech model chunk checksum mismatch '+name);
   parts.push(bytes);partsSeen.add(name);
  }
  const bytes=Buffer.concat(parts);
  if(bytes.length!==file.size||sha(bytes)!==file.sha256||bytes.length>25*1024*1024)throw Error('Invalid assembled speech model asset '+file.path);
  const destination=path.join(target,file.path);
  await mkdir(path.dirname(destination),{recursive:true});
  await writeFile(destination,bytes);
 }
 const actual=await readdir(path.join(source,'chunks'));
 if(actual.length!==partsSeen.size||actual.some(name=>!partsSeen.has('chunks/'+name)))throw Error('Unexpected speech model chunk file');
}
