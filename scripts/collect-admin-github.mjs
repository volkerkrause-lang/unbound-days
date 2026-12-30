// Read-only server-machine collector. gh supplies authorised authentication;
// neither credentials, repository content, artifact names nor raw errors are emitted.
import {execFileSync} from 'node:child_process';
const repo=process.argv[2];
if(!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo||''))throw Error('Provide the authorised repository owner/name.');
function api(endpoint,jq){try{return JSON.parse(execFileSync('gh',['api',endpoint,'--jq',jq],{encoding:'utf8',timeout:15000,stdio:['ignore','pipe','ignore'],maxBuffer:1024*1024}));}catch{return null;}}
const base='repos/'+repo;
const repository=api(base,'{private,archived,disabled}');
const rate=api('rate_limit','.resources.core|{remaining,limit,reset}');
const cache=api(base+'/actions/cache/usage','{bytes:.active_caches_size_in_bytes,count:.active_caches_count}');
const cacheLimit=api(base+'/actions/cache/storage-limit','{limit:.storage_limit_in_gb}');
const retention=api(base+'/actions/permissions/artifact-and-log-retention','{days}');
let artifacts=0,artifactCount=0;
for(let page=1;page<=20;page++){
 const part=api(base+'/actions/artifacts?per_page=100&page='+page,'{count:.total_count,pageCount:(.artifacts|length),bytes:([.artifacts[]|select(.expired==false)|.size_in_bytes]|add//0),activeCount:([.artifacts[]|select(.expired==false)]|length)}');
 if(!part||!Number.isSafeInteger(part.bytes)||!Number.isSafeInteger(part.activeCount)){artifacts=null;artifactCount=null;break;}
 artifacts+=part.bytes;artifactCount+=part.activeCount;
 if(part.pageCount<100||page*100>=part.count)break;
 if(page===20){artifacts=null;artifactCount=null;}
}
const today=new Date(),owner=repo.split('/')[0],billing=api('users/'+owner+'/settings/billing/usage?year='+today.getUTCFullYear()+'&month='+(today.getUTCMonth()+1),'[.usageItems[]|select(.product=="Actions")|{sku,quantity,unitType,netAmount}]|group_by(.sku)|map({sku:.[0].sku,unit:.[0].unitType,quantity:(map(.quantity)|add),net:(map(.netAmount)|add)})');
console.log(JSON.stringify({observedAt:today.toISOString(),repository,rate,cache,cacheLimit,retention,artifacts,artifactCount,billing}));
