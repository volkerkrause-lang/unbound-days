// A small durable queue of explicitly submitted Google appointment drafts.
// The app reviews an uncertain remote operation before retrying; never replay
// edits or deletes just because network access returns.
export function createGoogleEventDrafts({read,write,scope,active,now=Date.now,max=20}){
 const key=()=>scope()+'-google-event-drafts-v1';
 let tail=Promise.resolve();
 async function list(){const r=await read(key());return Array.isArray(r?.drafts)?structuredClone(r.drafts):[];}
 function mutate(fn){
  const owner=scope(),storeKey=key(),run=async()=>{
   if(!active()||scope()!==owner)throw Error('Notebook changed.');
   const prior=await read(storeKey),drafts=Array.isArray(prior?.drafts)?structuredClone(prior.drafts):[];
   const next=fn(drafts);
   if(!active()||scope()!==owner)throw Error('Notebook changed.');
   const stamp=Date.parse(prior?.savedAt)||0;
   await write({savedAt:new Date(Math.max(now(),stamp+1)).toISOString(),drafts:next},storeKey,{notNewerThan:prior?.savedAt||0});
   if(!active()||scope()!==owner)throw Error('Notebook changed.');
   return next;
  };
  const pending=tail.catch(()=>{}).then(run);tail=pending;return pending;
 }
 async function keep(draft){
  if(!draft?.id||!draft?.values||typeof draft.values!=='object')throw Error('Invalid appointment draft.');
  return mutate(drafts=>{const others=drafts.filter(d=>d.id!==draft.id);if(others.length>=max)throw Error('Too many pending appointments. Review your existing drafts first.');return [...others,structuredClone({...draft,at:now()})];});
 }
 return {list,keep,remove:id=>mutate(drafts=>drafts.filter(d=>d.id!==id))};
}
export function googleInsertId(operationId){
 const raw=String(operationId||'').replace(/-/g,'').toLowerCase();
 return /^[0-9a-f]{32}$/.test(raw)?'rb'+raw:null;
}
