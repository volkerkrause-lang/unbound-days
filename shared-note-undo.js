export function historyRecord(action,replay=''){
 return action?{action,direction:replay==='undo'?'redo':'undo',expires:action[0]==='restore_entry'?Date.now()+285000:Infinity}:null;
}

export const historyButtons=(actionAttr)=>`<div class="shared-history" role="group" aria-label="Edit history">${['undo','redo'].map(direction=>`<button type="button" class="shared-quiet shared-history-arrow" ${actionAttr}="${direction}" data-history-direction="${direction}" aria-label="${direction==='undo'?'Undo':'Redo'}" title="${direction==='undo'?'Undo last change':'Redo last change'}" disabled></button>`).join('')}</div>`;

export function paintHistory(container,record,busy=false){
 for(const button of container?.querySelectorAll('[data-history-direction]')||[]){
  button.disabled=busy||record?.direction!==button.dataset.historyDirection||record.expires<=Date.now();
 }
}

export function reverseSharedChange(action,p,before,result){
 if(action==='delete_entry'&&result?.receipt)return ['restore_entry',{receipt:result.receipt,entry:p.entry,version:p.version,parent:p.parent,withChildren:p.withChildren}];
 if(action==='restore_entry'&&p.entry&&!p.withChildren)return ['delete_entry',{entry:p.entry,version:p.version+1,parent:p.parent,onlyItem:true}];
 if(['add','attach','heading','add_child'].includes(action)&&result?.entry)
  return ['delete_entry',{entry:result.entry,version:1,parent:p.parent,onlyItem:true}];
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

export function checklistBatchMessage(result,replay){
 if(result.failed)return result.restore.length?'Some items couldn’t be updated. Check the list and try again.':'The list couldn’t be updated. Check the list and try again.';
 return replay==='undo'?'Tick marks restored.':'Tick marks cleared. The items are still on your list.';
}
