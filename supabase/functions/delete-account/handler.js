// The destructive operation is dependency-injected so rejection and identity
// checks can be tested without a live account. Never log request data.
const MAX_BODY_BYTES=8192;
async function readBody(req,timeoutMs){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return {status:415};
 const declared=req.headers.get('Content-Length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>MAX_BODY_BYTES))return {status:413};
 if(!req.body)return {status:400};
 const reader=req.body.getReader(),bytes=new Uint8Array(MAX_BODY_BYTES);let count=0,expired=false;
 const timer=setTimeout(()=>{expired=true;void reader.cancel().catch(()=>{});},timeoutMs);
 try{
  while(true){const chunk=await reader.read();if(expired)return {status:408};if(chunk.done)break;
   if(count+chunk.value.byteLength>MAX_BODY_BYTES){void reader.cancel().catch(()=>{});return {status:413};}
   bytes.set(chunk.value,count);count+=chunk.value.byteLength;
  }
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,count)));
  if(!data||typeof data!=='object'||Array.isArray(data))return {status:400};
  return {data};
 }catch{return {status:expired?408:400};}
 finally{clearTimeout(timer);reader.releaseLock();}
}
export function createDeleteAccountHandler({env,authenticate,verifyPassword,revokeSessions,deleteUser,bodyTimeoutMs=3500}){
 return async req=>{
  const origin=req.headers.get('Origin')||'';
  const allowed=!!origin&&(env.APP_ORIGINS||'').split(',').map(s=>s.trim()).includes(origin);
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store, private','Pragma':'no-cache','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Access-Control-Allow-Origin':allowed?origin:'','Vary':'Origin','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS'};
  const reply=(status,message)=>new Response(JSON.stringify({message}),{status,headers});
  if(!allowed)return reply(403,'Origin denied');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(req.method!=='POST')return reply(405,'Method denied');
  const token=req.headers.get('Authorization')?.match(/^Bearer ([^\s]+)$/)?.[1];
  if(!token||token.length>16384)return reply(401,'Authentication required');
  try{
   const user=await authenticate(token);if(!user?.id||!user.email)return reply(401,'Invalid session');
   const parsed=await readBody(req,bodyTimeoutMs);
   if(parsed.status)return reply(parsed.status,parsed.status===413?'Request too large':parsed.status===408?'Request timed out':parsed.status===415?'JSON required':'Invalid request');
   const {password,captchaToken}=parsed.data;
   if(typeof password!=='string'||!password.length||password.length>1024)return reply(400,'Password required');
   if(captchaToken!==undefined&&(typeof captchaToken!=='string'||captchaToken.length>4096))return reply(400,'Invalid verification');
   // Fresh reauthentication is bound to the authenticated account, not a
   // user ID or email supplied in the body. Supabase Auth applies its limits.
   const verified=await verifyPassword(user.email,password,captchaToken);
   if(verified?.id!==user.id||typeof verified.accessToken!=='string'||!verified.accessToken||verified.accessToken.length>16384||/\s/.test(verified.accessToken))return reply(403,'Reauthentication required');
   // Use only the fresh verified session returned by Auth, never a body JWT.
   // Global sign-out revokes refresh sessions, not already-issued JWTs.
   if(!await revokeSessions(verified.accessToken))return reply(503,'Could not confirm session revocation. Account not deleted; please sign in and retry.');
   if(!await deleteUser(user.id))return reply(500,'Account deletion failed after signing out sessions. Sign in and retry.');
   return reply(200,'Account deleted');
  }catch{return reply(503,'Account deletion service unavailable. Please retry.');}
 };
}
