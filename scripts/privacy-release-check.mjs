import {execFileSync} from 'node:child_process';
import {readFileSync,statSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// This is a fail-closed release tripwire, not a substitute for review or RLS.
const root=process.env.RINGBOUND_PRIVACY_ROOT?path.resolve(process.env.RINGBOUND_PRIVACY_ROOT):fileURLToPath(new URL('../',import.meta.url));
const forbiddenNames=/(?:^|\/)(?:\.env(?:\.[^/]+)?|(?:private[-_])?(?:credentials|secrets|account[-_]export|notebook[-_]backup|personal[-_]backup)\.(?:json|csv|txt)|[^/]+\.(?:pem|p12|pfx|sqlite3?|db|xlsx|key))$/i;
const credentialPatterns=[
 ['private key',/-----BEGIN (?:RSA |EC |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
 ['GitHub access token',/\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
 ['Google API key',/\bAIza[0-9A-Za-z_-]{35}\b/],
 ['Google OAuth client secret',/\bGOCSPX-[A-Za-z0-9_-]{20,}/],
 ['Google OAuth refresh token',/\b1\/\/[A-Za-z0-9_-]{25,}/],
 ['Google OAuth access token',/\bya29\.[A-Za-z0-9_-]{25,}/],
 ['Stripe secret',/\b(?:sk|rk)_(?:live|test)_[0-9A-Za-z]{20,}\b/],
 ['Stripe webhook signing secret',/\bwhsec_[A-Za-z0-9]{20,}/],
 ['Supabase secret key',/\bsb_secret_[A-Za-z0-9_-]{20,}\b/],
 ['AWS access key ID',/\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
];
const allowedText=/\.(?:[cm]?js|[cm]?ts|json|html?|css|sql|ya?ml|xml|svg|md|txt|toml|webmanifest)$/i;
export function inspectContent(file,source){
 const hits=[];
 for(const [label,rx] of credentialPatterns)if(rx.test(source))hits.push(label);
 for(const match of source.matchAll(/\beyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+\b/g)){
  try{if(JSON.parse(Buffer.from(match[1],'base64url')).role==='service_role')hits.push('Supabase service-role JWT');}catch{}
 }
 // A new-account budget may only use the reviewed generic, zero-valued starter.
 if(file==='budget-planner.js'){
  const actual=source.match(/function starterMonth\(month\)\{([\s\S]*?)\n\}\nfunction blankMonth\(/)?.[1];
  const expected=`return {name:monthName(month)+' budget',currency:'GBP',openingBalance:null,confirmed:true,mode:'simple',categories:[
  category('Income','income',[item('Income',0)]),
  category('Home','expense',[item('Housing',0,{fixed:true})]),
  category('Household bills','expense',[item('Household bill',0,{fixed:true})]),
  category('Everyday spending','expense',[item('Groceries',0)]),
  category('Transport','expense',[item('Travel',0)]),
  category('Savings','expense',[item('Savings',0,{flow:'savings'})]),
  category('Other','expense',[item('Other expense',0)])
 ],sourceFigures:null};`;
  if(!actual||actual.replace(/\s+/g,'')!==expected.replace(/\s+/g,''))hits.push('unreviewed budget starter data');
 }
 return [...new Set(hits)];
}
export function verifyPrivacyRelease({staged=false,tree=null,requireBudget=true}={}){
 if(tree&&!/^[a-f0-9]{40}$/.test(tree))throw Error('Expected a full commit hash.');
 const args=tree?['ls-tree','-r','--name-only','-z',tree]:['ls-files','-z'];
 const files=execFileSync('git',args,{cwd:root,encoding:'utf8'}).split('\0').filter(Boolean);
 if(!files.length||(requireBudget&&!files.includes('budget-planner.js')))throw Error('Privacy release check requires a Git checkout and budget module.');
 const issues=[];
 for(const file of files){
  if(forbiddenNames.test(file)){issues.push([file,'private export or credential filename']);continue;}
  if(!allowedText.test(file)||file==='scripts/privacy-release-check.mjs')continue;
  const absolute=path.join(root,file);
  // Files in the published graph and tracked tests/docs are checked; large binary
  // media is not parsed. Never print matched content or credential values.
  const ref=tree?tree+':'+file:staged?':'+file:null;
  // Read the exact object being committed or pushed, not a newer working file.
  const size=ref?Number(execFileSync('git',['cat-file','-s',ref],{cwd:root,encoding:'utf8'})):statSync(absolute).size;
  if(size>12*1024*1024)continue;
  const source=ref?execFileSync('git',['show',ref],{cwd:root,encoding:'utf8',maxBuffer:13*1024*1024}):readFileSync(absolute,'utf8');
  for(const label of inspectContent(file,source))issues.push([file,label]);
 }
 if(issues.length){for(const [file,rule] of issues)console.error('Privacy check:',file,'—',rule);throw Error('Privacy release blocked; review flagged files privately.');}
 console.log('Privacy release checks passed for '+files.length+' tracked files.');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const treeAt=process.argv.indexOf('--tree');
 verifyPrivacyRelease({staged:process.argv.includes('--staged'),tree:treeAt<0?null:process.argv[treeAt+1],requireBudget:!process.argv.includes('--allow-no-budget')});
}
