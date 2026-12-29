import {test} from 'node:test';
import assert from 'node:assert/strict';
import {revokeStoredGoogleGrant} from '../supabase/functions/_shared/google-revocation.js';
const fixture=()=>{
 const user={id:'synthetic-ringbound-user',identities:[{provider:'google',identity_data:{sub:'synthetic-google-sub'}}]};
 const row={user_id:user.id,google_sub:'synthetic-google-sub',refresh_ciphertext:'synthetic-ciphertext'};
 const calls=[];
 const options={user,verifiedUserId:user.id,confirmProjectWide:true,
  readGrant:async id=>{calls.push(['read',id]);return row;},
  decrypt:async ciphertext=>{calls.push(['decrypt',ciphertext]);return 'synthetic-token&with=reserved+chars';},
  fetcher:async(url,init)=>{calls.push(['fetch',url,init]);return new Response(null,{status:200});},
  deleteExactGrant:async exact=>{calls.push(['delete',exact]);return true;}
 };
 return {options,user,row,calls};
};
test('no fresh identity means no lookup, provider call, or mutation',async()=>{
 const f=fixture();assert.deepEqual(await revokeStoredGoogleGrant({...f.options,verifiedUserId:'other-user'}),{status:'reauthentication-required'});assert.deepEqual(f.calls,[]);
});
test('matching identity still requires explicit project-wide acknowledgement',async()=>{
 const f=fixture();assert.deepEqual(await revokeStoredGoogleGrant({...f.options,confirmProjectWide:false}),{status:'project-wide-confirmation-required'});assert.deepEqual(f.calls,[['read',f.user.id]]);
});
test('a row from another owner or another Google subject can never be revoked',async()=>{
 for(const patch of [{user_id:'other-user'},{google_sub:'other-google-sub'}]){
  const f=fixture();Object.assign(f.row,patch);
  assert.deepEqual(await revokeStoredGoogleGrant(f.options),{status:'identity-mismatch'});
  assert.deepEqual(f.calls,[['read',f.user.id]]);
 }
 const f=fixture();f.user.identities=[];
 assert.deepEqual(await revokeStoredGoogleGrant(f.options),{status:'identity-mismatch'});
 assert.deepEqual(f.calls,[['read',f.user.id]]);
});
test('provider gets only a form body; exact encrypted grant is cleared after positive response',async()=>{
 const f=fixture();
 assert.deepEqual(await revokeStoredGoogleGrant(f.options),{status:'revoked-legacy-grant'});
 const [,url,request]=f.calls.find(c=>c[0]==='fetch');
 assert.equal(url,'https://oauth2.googleapis.com/revoke');
 assert.equal(request.method,'POST');assert.equal(request.redirect,'error');assert.equal(request.cache,'no-store');
 assert.equal(request.headers['Content-Type'],'application/x-www-form-urlencoded');
 assert.equal(request.body.get('token'),'synthetic-token&with=reserved+chars');
 assert.deepEqual(f.calls.at(-1),['delete',{userId:f.user.id,googleSub:f.row.google_sub,ciphertext:f.row.refresh_ciphertext}]);
});
test('provider or decryption failure retains the row and reports no confirmed revocation',async()=>{
 for(const fetcher of [async()=>new Response('synthetic error',{status:400}),async()=>new Response(null,{status:503}),async()=>{throw Error('synthetic transport failure')} ]){
  const f=fixture();assert.deepEqual(await revokeStoredGoogleGrant({...f.options,fetcher}),{status:'provider-unconfirmed'});assert.ok(!f.calls.some(c=>c[0]==='delete'));
 }
 const f=fixture();assert.deepEqual(await revokeStoredGoogleGrant({...f.options,decrypt:async()=>null}),{status:'provider-unconfirmed'});assert.ok(!f.calls.some(c=>c[0]==='delete'));
});
test('no legacy grant is distinct from global revocation; a replacement row is not erased',async()=>{
 const f=fixture();
 assert.deepEqual(await revokeStoredGoogleGrant({...f.options,readGrant:async()=>null}),{status:'no-legacy-grant'});
 assert.deepEqual(f.calls,[]);
 assert.deepEqual(await revokeStoredGoogleGrant({...f.options,deleteExactGrant:async()=>false}),{status:'grant-changed'});
});
