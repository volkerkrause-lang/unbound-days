import {createSharedNotes,sharedNotesLauncher,sharedNotesDay} from './shared-notes.js?v=2';
const notes=new Map(),pins=new Map();
const sample={id:'weekend',title:'A weekend together',by:'host',entries:[
 {id:'tea',body:'Bring a flask of tea',kind:'check',done:false,version:1},
 {id:'weather',body:'If it rains, swap the walk for a museum.',kind:'text',done:false,version:1}
],members:[{id:'guest',label:'Sample contributor'}]};
notes.set(sample.id,sample);
const accounts={user:{id:'host'},client:{async rpc(_,{a,p}){
 try{
 const u=accounts.user.id, mine=(n)=>n.by===u||n.members.some(m=>m.id===u);
 const key=p.id+':'+u, n=notes.get(p.id);
 const get=(x)=>({...x,owner:x.by===u,...pins.get(x.id+':'+u)});
 if(a==='list')return {data:[...notes.values()].filter(mine).map(get)};
 if(a==='create'){const id=crypto.randomUUID();notes.set(id,{id,title:p.title,by:u,entries:[],members:[]});return {data:{id}};}
 if(a==='join'){
  const target=[...notes.values()].find(x=>x.code===p.code);
  if(!target)throw Error('Invalid or expired invitation');
  if(!mine(target))target.members.push({id:u,label:p.label});
  delete target.code;return {data:{id:target.id}};
 }
 if(!n||!mine(n))throw Error('Shared note not available');
 if(a==='read')return {data:structuredClone({...get(n),members:n.by===u?n.members:[]})};
 if(a==='add')n.entries.push({id:crypto.randomUUID(),body:p.body.trim(),kind:p.kind,done:false,version:1});
 if(a==='edit'||a==='tick'){const e=n.entries.find(e=>e.id===p.entry);if(!e||e.version!==p.version)throw Error('This entry changed elsewhere. Refresh before editing again.');if(a==='edit')e.body=p.body.trim();else e.done=p.done;e.version++;}
 if(a==='pin'){if(p.mode==='none')pins.delete(key);else pins.set(key,{mode:p.mode,day:p.day});}
 if(a==='invite'){if(n.by!==u)throw Error('Only the owner can do that');n.code=crypto.randomUUID().replaceAll('-','').repeat(2);return {data:{code:n.code}};}
 if(a==='cancelInvite')delete n.code;
 if(a==='removeMember'){n.members=n.members.filter(x=>x.id!==p.member);pins.delete(n.id+':'+p.member);}
 return {data:{id:n.id}};
 }catch(e){return {error:{code:'P0001',message:e.message}};}
}}};
const $=id=>document.getElementById(id),modal=$('note-dialog');
$('demo-links').innerHTML=sharedNotesLauncher()+'<div class="demo-actions"><button type="button" data-shared-open="weekend">Open sample note</button></div>';
$('demo-calendar').innerHTML=[14,15].map(d=>'<div class="calendar-line"><strong>'+d+' December</strong>'+sharedNotesDay('2026-12-'+d)+'</div>').join('');
const shared=createSharedNotes({modal,accounts,openModal(title,body){$('dialog-heading').textContent=title.replace(/&amp;/g,'&');$('note-body').innerHTML=body;if(!modal.open)modal.showModal();}});
for(const role of ['host','guest'])$(role).onclick=()=>{
 accounts.user={id:role};$('host').setAttribute('aria-pressed',String(role==='host'));$('guest').setAttribute('aria-pressed',String(role==='guest'));
 $('demo-instructions').textContent=role==='host'?'Open the sample, add a checklist item and pin it to your calendar. Then switch roles to see the same note.':'You’re now the contributor. The sample note has the same entries, but your calendar pins are your own.';
 shared.afterRender();
};
$('close').onclick=()=>modal.close();
shared.afterRender();
