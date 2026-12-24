import test from 'node:test';
import assert from 'node:assert/strict';
import {createConnection,configured,RETURN,SCOPE} from '../onedrive.js';
import {createOneDriveBackupAdapter} from '../onedrive-backup.js';
import {createPersonalBackupWriter} from '../personal-backup.js';
const sample=()=>({version:1,events:[],tasks:[],notes:[],entries:{title:'test fixture'},ink:{},settings:{cover:3}});
const rootId='root-fixture',driveId='drive-fixture',parentReference=id=>({id,driveId});
function fixture({lost=false,corrupt=false,wrongParent=false,forbidden=false,update=false,full=false}={}){
 const map=new Map(),requests=[],folders=new Map(),files=new Map();let time=1000,auth='',serial=0,uploads=0,downloads=0;
 const storage={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k),removeItem:k=>map.delete(k)};
 const json=(body,status=200)=>new Response(JSON.stringify(body),{status});
 const missing=()=>json({error:{code:'itemNotFound'}},404);
 const connection=createConnection({clientId:'test',storage:()=>storage,now:()=>time,redirect:()=> 'https://example.test/onedrive-return.html',navigate:url=>auth=url,request:async(url,opts)=>{
  requests.push({url,opts});const u=new URL(url);
  if(u.hostname==='login.microsoftonline.com')return json({access_token:'test-token',expires_in:100});
  if(u.hostname==='sample.files.1drv.com'){
   downloads++;assert.equal(opts.headers,undefined);assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
   const row=[...files.values()].find(f=>f.meta.id===u.pathname.slice(1));if(!row)return new Response(null,{status:404});
   return new Response(corrupt?new Blob([new Uint8Array(row.blob.size)]):row.blob);
  }
  assert.equal(u.hostname,'graph.microsoft.com');assert.equal(opts.headers.Authorization,'Bearer test-token');
  const path=decodeURIComponent(u.pathname.replace('/v1.0',''));
  if(path==='/me/drive/special/approot')return json({id:rootId,folder:{},parentReference:parentReference('apps')});
  if(path===`/me/drive/items/${rootId}/children`&&opts.method==='POST'){
   const body=JSON.parse(opts.body);assert.equal(body['@microsoft.graph.conflictBehavior'],'fail');
   const meta={id:'folder-'+ ++serial,name:body.name,folder:{},parentReference:parentReference(rootId)};folders.set(meta.name,meta);return json(meta,201);
  }
  if(path.startsWith(`/me/drive/items/${rootId}:/`)){
   if(forbidden)return json({error:{code:'accessDenied'}},403);
   const name=path.split(':/')[1],meta=folders.get(name);return meta?json(meta):missing();
  }
  const match=/^\/me\/drive\/items\/([^:]+?)(?:\/children|:\/([^/]+)(:\/content)?)$/.exec(path);
  if(!match)throw Error('Unexpected Graph route '+path);
  const [,parent,name,content]=match;
  if(!name)return json({value:[...files.values()].filter(f=>f.meta.parentReference.id===parent).map(f=>f.meta)});
  const key=parent+'/'+name;
  if(content&&opts.method==='PUT'){
   uploads++;
   assert.equal(u.searchParams.get('@microsoft.graph.conflictBehavior'),'fail');assert.equal(opts.headers['If-None-Match'],'*');
   if(full)return json({error:{code:'quotaLimitReached'}},507);
   assert.equal(files.has(key),false);
   const meta={id:'file-'+ ++serial,name,file:{},size:opts.body.size,createdDateTime:'2026-12-24T00:00:00Z',parentReference:parentReference(wrongParent?'unrelated-folder':parent)};
   files.set(key,{meta,blob:opts.body});
   if(lost)throw Error('lost response');return json(meta,update?200:201);
  }
  const row=files.get(key);return row?json({...row.meta,'@microsoft.graph.downloadUrl':'https://sample.files.1drv.com/'+row.meta.id}):missing();
 }});
 const complete=async(owner='account-a',other=owner)=>{await connection.connect(owner);const q=new URL(auth).searchParams;storage.setItem(RETURN,new URLSearchParams({state:q.get('state'),code:'test-code'}).toString());return connection.finishAuth(other);};
 return {connection,map,storage,requests,complete,auth:()=>auth,advance:ms=>time+=ms,files,folders,counts:()=>({uploads,downloads})};
}
async function provider(f,scope='account-a',opts={}){
 await f.complete(scope);const session=await f.connection.openPersonalBackupSession(scope);
 return {session,writer:createPersonalBackupWriter({provider:createOneDriveBackupAdapter(session),scope,...opts})};
}
test('OneDrive unconfigured by default; authorisation restricted to personal app-folder + PKCE',async()=>{
 assert.equal(configured(),false);const f=fixture();await f.connection.connect('a');const q=new URL(f.auth()).searchParams;
 assert.match(new URL(f.auth()).pathname,/\/consumers\//);assert.equal(q.get('scope'),SCOPE);assert.equal(q.get('code_challenge_method'),'S256');assert.match(q.get('state'),/^unbound-onedrive\./);assert.match(q.get('redirect_uri'),/onedrive-return\.html$/);assert.equal(f.requests.length,0);
});
test('OneDrive callback matches starting notebook, memory-only token and verified app-folder identity',async()=>{
 const f=fixture();await assert.rejects(()=>f.complete('a','b'),/did not match/);assert.equal(f.requests.length,0);assert.equal(f.map.size,0);
 const {session}=await provider(f);assert.equal(f.map.size,0);assert.equal(session.identity,JSON.stringify([driveId,rootId]));assert.equal(session.accessToken,undefined);
 await assert.rejects(f.connection.openPersonalBackupSession('other'),/Connect your OneDrive/);
 await assert.rejects(session.graph('https://other.example/v1.0/test'),/Invalid OneDrive request/);
 await assert.rejects(session.download('https://example.com/file',4),/Unsupported OneDrive download/);
 f.advance(100001);assert.equal(session.active(),false);await assert.rejects(session.graph('/me/drive'),/account changed/);f.connection.disconnect();
});
test('Private OneDrive backups use own namespaced folder, verified readback, immutable unique nonce and hash dedup',async()=>{
 const f=fixture(),{writer}=await provider(f),s=sample(),original=structuredClone(s);
 const a=await writer.save(s);assert.equal(a.status,'saved');assert.equal(f.counts().downloads,1);assert.equal(f.folders.size,1);assert.match(a.file.name,/^ringbound-private-[a-f0-9]{64}-[a-f0-9]{32}\.json(\.gz)?$/);
 assert.deepEqual((await writer.read(a.file)).data.entries,s.entries);assert.equal((await writer.save(s)).status,'unchanged');assert.equal(f.counts().uploads,1);
 assert.deepEqual(s,original);assert.equal(await writer.quota(),null);
 const other=createPersonalBackupWriter({provider:createOneDriveBackupAdapter(await f.connection.openPersonalBackupSession('account-a')),scope:'other-notebook'});
 assert.deepEqual(await other.list(),[]);await assert.rejects(other.read(a.file),/folder is missing/);
});
test('OneDrive lost response resolved only by lookup of that exact new file; no upload replay',async()=>{
 const f=fixture({lost:true}),{writer}=await provider(f);assert.equal((await writer.save(sample())).status,'saved');assert.equal(f.counts().uploads,1);assert.equal(f.counts().downloads,1);
});
test('OneDrive quota, unexpected update, wrong parent and corrupt bytes never reported as saved',async()=>{
 for(const flags of [{update:true},{wrongParent:true},{corrupt:true},{full:true}]){
  const f=fixture(flags),{writer}=await provider(f);await assert.rejects(writer.save(sample()));assert.equal(f.counts().uploads,1);
 }
 const denied=fixture({forbidden:true}),{writer}=await provider(denied);await assert.rejects(writer.save(sample()));assert.equal(denied.folders.size,0);assert.equal(denied.counts().uploads,0);
});
test('OneDrive cap preserves existing immutable file, and account change cancels backup',async()=>{
 const f=fixture(),{writer,session}=await provider(f,'account-a',{maxCopies:1}),s=sample();await writer.save(s);s.entries.title='changed';
 await assert.rejects(writer.save(s),/limit reached/);assert.equal(f.files.size,1);f.connection.disconnect();assert.equal(session.active(),false);await assert.rejects(writer.list(),/account changed/);
});
