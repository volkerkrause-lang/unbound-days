// Server-only primitive for the legacy encrypted, account-bound Google grant.
// It must never be called by ordinary sign-out/disconnect or from a browser.
// The caller provides fresh authenticated identity and an explicit confirmation
// of project-wide revocation. No credentials or provider bodies are returned.
const REVOKE_URL='https://oauth2.googleapis.com/revoke';
const result=status=>({status});
export async function revokeStoredGoogleGrant({
 user,verifiedUserId,confirmProjectWide=false,readGrant,decrypt,deleteExactGrant,fetcher=fetch
}){
 if(typeof user?.id!=='string'||!user.id||user.id!==verifiedUserId)return result('reauthentication-required');
 try{
  const grant=await readGrant(user.id);
  if(!grant)return result('no-legacy-grant');
  // A database result, not a caller-provided account or token, must match
  // both the reauthenticated Ringbound identity and its linked Google subject.
  const subjects=(user.identities||[]).filter(i=>i.provider==='google').map(i=>i.identity_data?.sub).filter(s=>typeof s==='string'&&s.length>0);
  if(grant.user_id!==user.id||typeof grant.google_sub!=='string'||!subjects.includes(grant.google_sub)||
    typeof grant.refresh_ciphertext!=='string'||!grant.refresh_ciphertext)return result('identity-mismatch');
  if(confirmProjectWide!==true)return result('project-wide-confirmation-required');
  const token=await decrypt(grant.refresh_ciphertext);
  if(typeof token!=='string'||!token||token.length>8192)return result('provider-unconfirmed');
  // Form body keeps the token out of URLs and general-purpose access logs.
  // Only Google's documented endpoint and a positive confirmation are accepted.
  const response=await fetcher(REVOKE_URL,{
   method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},
   body:new URLSearchParams({token}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(6000)
  });
  if(response.status!==200)return result('provider-unconfirmed');
  // Compare-and-delete the exact encrypted row. If a refresh/reconnection raced
  // this operation, retain the changed row and stop the deletion flow.
  const erased=await deleteExactGrant({userId:user.id,googleSub:grant.google_sub,ciphertext:grant.refresh_ciphertext});
  return result(erased===true?'revoked-legacy-grant':'grant-changed');
 }catch{return result('provider-unconfirmed');}
}
