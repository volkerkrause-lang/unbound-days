import {createClient} from 'npm:@supabase/supabase-js@2.117.3';
import {createDeleteAccountHandler} from './handler.js';
// Configure exact development/release origins; never reflect arbitrary origins.
const url=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!;
const authClient=()=>createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
const adminClient=()=>createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
Deno.serve(createDeleteAccountHandler({
 env:{APP_ORIGINS:Deno.env.get('APP_ORIGINS')},
 authenticate:async (token:string)=>{
  const {data:{user},error}=await authClient().auth.getUser(token);return error?null:user;
 },
 verifyPassword:async (email:string,password:string,captchaToken?:string)=>{
  const verified=await authClient().auth.signInWithPassword({email,password,options:{captchaToken}});
  return verified.error||!verified.data.user||!verified.data.session?null:{id:verified.data.user.id,accessToken:verified.data.session.access_token};
 },
 revokeSessions:async (freshToken:string)=>{
  const revoked=await adminClient().auth.admin.signOut(freshToken,'global');return !revoked.error;
 },
 deleteUser:async (id:string)=>{
  const deleted=await adminClient().auth.admin.deleteUser(id);return !deleted.error;
 }
}));
