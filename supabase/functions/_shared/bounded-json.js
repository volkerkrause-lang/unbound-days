// Bounded request input for credential endpoints. No raw bodies or diagnostics are logged.
export async function readBoundedJSON(req,maxBytes,timeoutMs){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''))return {status:415};
 const declared=req.headers.get('Content-Length');
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes))return {status:413};
 if(!req.body)return {status:400};
 const reader=req.body.getReader(),bytes=new Uint8Array(maxBytes);let count=0,expired=false;
 const timer=setTimeout(()=>{expired=true;void reader.cancel().catch(()=>{});},timeoutMs);
 try{
  while(true){const chunk=await reader.read();if(expired)return {status:408};if(chunk.done)break;
   if(count+chunk.value.byteLength>maxBytes){void reader.cancel().catch(()=>{});return {status:413};}
   bytes.set(chunk.value,count);count+=chunk.value.byteLength;
  }
  const data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,count)));
  if(!data||typeof data!=='object'||Array.isArray(data))return {status:400};
  return {data};
 }catch{return {status:expired?408:400};}
 finally{clearTimeout(timer);reader.releaseLock();}
}

export const requestBodyMessage=status=>status===413?'Request too large':status===408?'Request timed out':status===415?'JSON required':'Invalid request';
