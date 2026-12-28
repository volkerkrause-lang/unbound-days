import {readFile,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import manifest from '../functions/lib/audio-assets.js';

// Source files and local/CI builds remain intact. Only the known development
// Cloudflare Pages project may omit published copies after R2 verification.
export function isDevelopmentAudioBuild(env){
 if(env.CF_PAGES!=='1'||env.CF_PAGES_BRANCH!=='development/filofax-refinement-20261017')return false;
 try{
  const u=new URL(env.CF_PAGES_URL);
  return u.protocol==='https:'&&(u.hostname==='unbound-development.pages.dev'||u.hostname.endsWith('.unbound-development.pages.dev'));
 }catch{return false;}
}
export async function externalizeApprovedAudio(output,env){
 if(!isDevelopmentAudioBuild(env))return 0;
 const entries=Object.entries(manifest);
 // Verify all copies before removing any, and never touch files outside the
 // approved audio directories or the generated output folder.
 for(const [asset,entry] of entries){
  if(!/^assets\/(?:narration|nightfall\/audio|meditation\/guided)\/[a-z0-9-]+\.mp3$/.test(asset))throw Error('Unexpected audio path');
  const bytes=await readFile(path.join(output,asset));
  if(bytes.length!==entry.size||createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('Unverified audio asset: '+asset);
 }
 for(const [asset] of entries)await rm(path.join(output,asset));
 console.log('Development R2 audio: '+entries.length+' verified static duplicates omitted.');
 return entries.length;
}
