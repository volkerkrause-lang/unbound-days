export function historyRecord(action,replay='',listScope=null){
 return action?{action,listScope,direction:replay==='undo'?'redo':'undo',expires:(action[0]==='restore_entry'||action[0]==='remove_check_batch'&&action[1].changes.some(item=>item[0]==='restore_entry'))?Date.now()+285000:Infinity}:null;
}

export const historyButtons=(actionAttr,label='')=>`<div class="shared-history" role="group" aria-label="Edit history">${['undo','redo'].map(direction=>`<button type="button" class="shared-quiet shared-history-arrow" ${actionAttr}="${direction}" data-history-direction="${direction}" aria-label="${direction==='undo'?'Undo':'Redo'}${label?' in '+label:''}" title="${direction==='undo'?'Undo last change':'Redo last change'}" disabled></button>`).join('')}</div>`;

export const historyScope=button=>button.closest('[data-checklist-parent]')?.dataset.checklistParent??null;
export const liveHistory=record=>!!record&&record.expires>Date.now();
export function checklistHistoryScope(note,action,params,before){
 if(action==='tick_batch'||action==='remove_check_batch')return params.parent??null;
 if(before?.kind==='check'||['add','add_child'].includes(action)&&params.kind==='check')
  return params.parent||note?.parents?.[params.entry]||'';
 return null;
}
export function paintHistory(container,record,busy=false){
 const active=liveHistory(record);
 for(const tools of container?.querySelectorAll('[data-checklist-parent]')||[])
  tools.toggleAttribute('data-list-replay',active&&record.listScope===tools.dataset.checklistParent);
 for(const button of container?.querySelectorAll('[data-history-direction]')||[]){
  button.disabled=busy||!active||record.listScope!==historyScope(button)||record.direction!==button.dataset.historyDirection;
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

// Only checklist rows are selected. Notes, headings, photos and newer
// collaborator changes remain subject to the existing server checks.
export function checklistItems(note,parent=null){
 return (note.entries||[]).filter(item=>item.kind==='check'&&!note.blocks?.[item.id]&&(parent===null||(note.parents?.[item.id]||'')===parent));
}
export function checklistRemoval(note,parent=null){
 return checklistItems(note,parent).map(item=>['delete_entry',{entry:item.id,version:item.version,parent:note.parents?.[item.id]||'',onlyItem:true}]);
}
export async function applyChecklistRemovalBatch(changes,act,active=()=>true){
 const inverse=[];
 let saved=0;
 for(const [action,params] of changes){
  if(!active())break;
  try{
   const response=await act(action,params);
   saved++;
   const reverse=reverseSharedChange(action,params,undefined,response);
   if(reverse)inverse.push(reverse);
  }catch{break;}
 }
 // Existing server retains eight deletion receipts per note for five minutes.
 const restore=inverse[0]?.[0]==='restore_entry'?inverse.slice(-8):inverse;
 return {restore,failed:changes.length-saved,limited:saved-restore.length};
}
export function checklistRemovalMessage(result,replay){
 if(result.failed)return result.restore.length?'Some items changed elsewhere or could not be updated. Review the list and try again.':'No items were updated. Refresh and try again.';
 if(result.limited)return 'Lists cleared. Undo can restore the last 8 items removed.';
 return replay==='undo'?'Checklist items restored.':'Checklist items cleared. Notes and photos are unchanged.';
}
