// Run on the authorised machine with one aggregate Cloudflare JSON observation
// on stdin. Never fetch notebook data or retrieve/persist credentials.
import {lstat,readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {validateAdminSummary} from '../functions/lib/admin-summary.js';
import {buildAdminMetrics} from './admin-metrics.mjs';
const repo=process.argv[2];if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo||''))throw Error('Provide the authorised repository owner/name.');
const chunks=[];let size=0;for await(const chunk of process.stdin){size+=chunk.length;if(size>16384)throw Error('Aggregate input too large');chunks.push(chunk);}
const cloudflare=JSON.parse(Buffer.concat(chunks).toString('utf8'));
const file=join(homedir(),'.ringbound-private-recovery','owner-launch-progress.json'),stat=await lstat(file);
if(!stat.isFile()||stat.isSymbolicLink()||(stat.mode&0o077)||stat.uid!==process.getuid()||stat.size>196608)throw Error('Unsafe private ledger');
const previous=validateAdminSummary(JSON.parse(await readFile(file,'utf8')).admin);if(!previous)throw Error('Initial admin snapshot required');
let github=null;
try{github=JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL('./collect-admin-github.mjs',import.meta.url)),repo],{encoding:'utf8',timeout:170000,maxBuffer:65536,stdio:['ignore','pipe','ignore']}));}catch{}
const next=validateAdminSummary(buildAdminMetrics({previous,cloudflare,github}));if(!next)throw Error('Invalid collected snapshot');
// stdout is consumed by the private snapshot tool via a pipe, never by CI.
process.stdout.write(JSON.stringify(next));
