// Authorised private publisher. The local signing key never leaves this Mac.
// Dry run by default, and no credentials or item descriptions are logged.
import {lstat,readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {sign} from 'node:crypto';
import {validateProgress} from '../functions/api/owner-progress.js';
import {signedProgressBytes} from '../functions/api/owner-progress-update.js';
const args=process.argv.slice(2);if(args.length>1||args.some(a=>a!=='--publish'))throw Error('Usage: node scripts/publish-owner-progress.mjs [--publish]');
const base=join(homedir(),'.ringbound-private-recovery'),file=join(base,'owner-launch-progress.json'),keyfile=join(base,'owner-progress-writer-p256.pem');
async function privateFile(path,limit){const info=await lstat(path);if(!info.isFile()||info.isSymbolicLink()||(info.mode&0o077)||info.size>limit||(typeof process.getuid==='function'&&info.uid!==process.getuid()))throw Error('Private publisher file not safely permissioned');return readFile(path);}
const next=validateProgress(JSON.parse(await privateFile(file,196608)));if(!next)throw Error('Invalid private launch checklist');
const passed=next.items.filter(i=>i.status==='passed').length;
if(!args.length){console.log('Dry run only. '+passed+'/'+next.items.length+' verified; '+next.updatedAt);process.exit(0);}
const stamp=new Date().toISOString(),body=new TextEncoder().encode(JSON.stringify(next));
const sig=sign('sha256',signedProgressBytes(stamp,body),{key:await privateFile(keyfile,8192),dsaEncoding:'ieee-p1363'}).toString('base64url');
const response=await fetch('https://unbound-development.pages.dev/api/owner-progress-update',{method:'PUT',headers:{'Content-Type':'application/json','X-Ringbound-Progress-Time':stamp,'X-Ringbound-Progress-Signature':sig},body,redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
if(!response.ok)throw Error('Private checklist update not accepted; HTTP '+response.status);
const result=await response.json();if(result.updatedAt!==next.updatedAt||result.passed!==passed||result.total!==next.items.length||(next.admin&&result.adminUpdatedAt!==next.admin.updatedAt))throw Error('Private checklist response did not match local ledger');
console.log('Verified private checklist '+(result.updated?'updated':'already current')+': '+result.passed+'/'+result.total+' · '+result.updatedAt);
