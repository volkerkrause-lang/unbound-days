export function reverseSharedChange(action,p,before,result){
 if(action==='delete_entry'&&result?.receipt)return ['restore_entry',{receipt:result.receipt}];
 if(['add','attach','heading','add_child'].includes(action)&&result?.entry)
  return ['delete_entry',{entry:result.entry,version:1,onlyItem:true}];
 if(action==='edit'&&before)return ['edit',{entry:p.entry,version:p.version+1,body:before.body}];
 if(action==='tick'&&before)return ['tick',{entry:p.entry,version:p.version+1,done:before.done}];
 return null;
}
