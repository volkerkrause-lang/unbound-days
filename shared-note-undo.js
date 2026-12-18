export const SHARED_UNDO_MS=10000;

export function reverseSharedChange(action,p,before,result){
 if(action==='delete_entry'&&result?.receipt)return ['restore_entry',{receipt:result.receipt}];
 if(['add','attach','heading','add_child'].includes(action)&&result?.entry)
  return ['delete_entry',{entry:result.entry,version:1,onlyItem:true}];
 if(action==='edit'&&before)return ['edit',{entry:p.entry,version:p.version+1,body:before.body}];
 if(action==='tick'&&before)return ['tick',{entry:p.entry,version:p.version+1,done:before.done}];
 return null;
}

export function checklistState(note,parent=''){
 const items=note.entries.filter(item=>item.kind==='check'&&(note.parents?.[item.id]||'')===parent);
 const checked=items.filter(item=>item.done);
 return {checked, label:items.length?`Tick list · ${checked.length} of ${items.length} ticked`:''};
}

export function checklistReset(note,parent=''){
 return checklistState(note,parent).checked.map(({id,version})=>({entry:id,version,done:false}));
}

// Use the existing per-entry version check; never overwrite a collaborator's
// newer change. Limit concurrent requests and only offer undo for saved changes.
export async function applyChecklistBatch(changes,tick,active=()=>true){
 const restore=[];
 for(let i=0;i<changes.length&&active();i+=4){
  const window=changes.slice(i,i+4);
  const settled=await Promise.allSettled(window.map(change=>tick(change)));
  settled.forEach((response,j)=>{
   if(response.status==='fulfilled'){
    const p=window[j];restore.push({...p,version:p.version+1,done:!p.done});
   }
  });
  if(settled.some(response=>response.status==='rejected'))break;
 }
 return {restore,failed:changes.length-restore.length};
}

export function checklistBatchMessage(result,undoing){
 if(result.failed)return result.restore.length?'Some items couldn’t be updated. Check the list and try again.':'The list couldn’t be updated. Check the list and try again.';
 return undoing?'Tick marks restored.':'Tick marks cleared. The items are still on your list.';
}
