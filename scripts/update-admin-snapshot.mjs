// Accept a bounded, aggregate-only snapshot from an authorised server-side
// collector. Keep the launch ledger intact and use the existing signed writer.
// Dry run by default; --save updates the PRIVATE local ledger, not the cloud.
import {lstat,readFile,rename,open} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {validateAdminSummary} from '../functions/lib/admin-summary.js';
import {validateProgress} from '../functions/api/owner-progress.js';
const args=process.argv.slice(2);if(args.length>1||args.some(a=>a!=='--save'))throw Error('Usage: node scripts/update-admin-snapshot.mjs [--save] < aggregate.json');
const chunks=[];let size=0;
for await(const chunk of process.stdin){size+=chunk.length;if(size>65536)throw Error('Snapshot too large');chunks.push(chunk);}
const next=validateAdminSummary(JSON.parse(Buffer.concat(chunks).toString('utf8')));if(!next||Date.parse(next.updatedAt)>Date.now()+300000)throw Error('Invalid aggregate snapshot');
const base=join(homedir(),'.ringbound-private-recovery'),file=join(base,'owner-launch-progress.json');
const stat=await lstat(file);if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)||stat.uid!==process.getuid()||stat.size>196608)throw Error('Unsafe private ledger');
const raw=JSON.parse(await readFile(file,'utf8')),old=validateProgress(raw);if(!old)throw Error('Invalid private ledger');
if(old.admin&&Date.parse(next.updatedAt)<Date.parse(old.admin.updatedAt))throw Error('Older observations refused');
// Keep the same issue timestamp over unchanged observations so it stays read.
for(const message of next.messages){const previous=old.admin?.messages.find(m=>m.id===message.id);if(previous&&['title','service','severity','explanation','action'].every(k=>previous[k]===message[k]))message.time=previous.time;}
const merged=validateProgress({...raw,admin:next,updatedAt:new Date(Math.max(Date.now(),Date.parse(old.updatedAt)+1)).toISOString()});
if(!merged)throw Error('Invalid merged ledger');
if(args.length){const tmp=join(base,'.admin-'+randomUUID()+'.tmp');const handle=await open(tmp,'wx',0o600);try{await handle.writeFile(JSON.stringify(merged,null,2));await handle.sync();}finally{await handle.close();}const current=await lstat(file);if(current.ino!==stat.ino||current.mtimeMs!==stat.mtimeMs)throw Error('Ledger changed; retry with a fresh read');await rename(tmp,file);}
console.log((args.length?'Saved':'Validated')+' aggregate admin snapshot; '+next.messages.length+' messages; observed '+next.updatedAt);
