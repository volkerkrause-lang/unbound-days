// No developer data is stored on this device, in the service worker, or bundled.
export const ownerProgressOrigin='https://unbound-development.pages.dev';
const labels={passed:'Passed',testing:'Testing',pending:'To do',blocked:'Blocked'};
export function progressCounts(items){
 const totals={passed:0,testing:0,pending:0,blocked:0};
 for(const item of items)if(Object.hasOwn(totals,item.status))totals[item.status]++;
 const total=Object.values(totals).reduce((a,b)=>a+b,0);
 return {...totals,total,percent:total?Math.round(totals.passed/total*100):0};
}
export const ownerProgressIcon='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20h18M5 16v-5m5 5V7m5 9V4m5 12V9"/><path d="m4 5 4 2 5-4"/></svg>';
function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
export function paintProgress(root,data,filter='all'){
 root.replaceChildren();
 const counts=progressCounts(data.items);
 const hero=node('section','owner-progress-hero');
 const eyebrow=node('p','owner-progress-kicker','PRIVATE · DEVELOPMENT ONLY');
 const title=node('h3','','The road to launch');
 const big=node('div','owner-progress-score',counts.percent+'%');
 const caption=node('p','owner-progress-caption',counts.passed+' of '+counts.total+' checklist items verified');
 const meter=node('progress','owner-progress-meter');meter.max=counts.total;meter.value=counts.passed;meter.setAttribute('aria-label','Verified launch checklist progress');
 hero.append(eyebrow,title,big,meter,caption);
 const meta=node('p','owner-progress-meta','Development '+data.version+' · '+data.tests+' automated tests · Updated '+new Date(data.updatedAt).toLocaleString('en-GB',{dateStyle:'medium',timeStyle:'short'}));
 const note=node('p','owner-progress-note','This measures the current checklist, not a guarantee of launch readiness. New findings can change the total. Real-device and account tests remain separate.');
 hero.append(meta,note);root.append(hero);
 const filters=node('div','owner-progress-filters');
 for(const [key,count,label] of [['all',counts.total,'All'],['passed',counts.passed,'Passed'],['testing',counts.testing,'Testing'],['pending',counts.pending,'To do'],['blocked',counts.blocked,'Blocked']]){
  const button=node('button','owner-progress-filter',label+' '+count);button.type='button';button.dataset.filter=key;button.setAttribute('aria-pressed',String(filter===key));button.addEventListener('click',()=>{paintProgress(root,data,key);root.querySelector('[data-filter="'+key+'"]')?.focus({preventScroll:true});});filters.append(button);
 }
 root.append(filters);
 for(const category of [...new Set(data.items.map(i=>i.category))]){
  const items=data.items.filter(i=>i.category===category&&(filter==='all'||i.status===filter));if(!items.length)continue;
  const group=node('section','owner-progress-group');
  const heading=node('h4','',category);group.append(heading);
  for(const item of items){
   const row=node('div','owner-progress-row');
   const mark=node('span','owner-progress-mark '+item.status,item.status==='passed'?'✓':item.status==='testing'?'◌':item.status==='blocked'?'!':'○');
   mark.setAttribute('aria-hidden','true');
   const body=node('div','owner-progress-item');body.append(node('strong','',item.title));
   if(item.detail)body.append(node('small','',item.detail));
   const status=node('span','owner-progress-status '+item.status,labels[item.status]);row.append(mark,body,status);group.append(row);
  }
  root.append(group);
 }
}
export function createOwnerProgressView({request,active,open,isOpen,close,findButton,now=Date.now}){
 let authorised='',checked=0,pending=null,generation=0,timer=null;
 const hide=()=>{generation++;authorised='';checked=0;pending=null;clearInterval(timer);timer=null;const b=findButton();if(b)b.hidden=true;if(isOpen())close();};
 async function check({force=false,display=false}={}){
  const identity=active();
  if(!identity){hide();return;}
  if(authorised&&authorised!==identity){hide();}
  const b=findButton();
  if(b)b.hidden=authorised!==identity;
  if(!force&&authorised===identity&&now()-checked<300000)return;
  if(!force&&now()-checked<60000)return;
  if(pending){await pending; if(display&&isOpen()&&active()===identity)return check({force:true,display:true});return;}
  const g=generation;checked=now();
  pending=(async()=>{
   let data;try{data=await request();}catch{}
   if(g!==generation||active()!==identity)return;
   if(!data?.available){hide();checked=now();return;}
   authorised=identity;const current=findButton();if(current)current.hidden=false;
   if(isOpen()){
    const root=document.querySelector('[data-owner-progress-content]');
    if(root){const selection=root.querySelector('[aria-pressed=true]')?.dataset.filter||'all';if(Array.isArray(data.items)){if(root.dataset.updatedAt!==data.updatedAt||!root.querySelector('.owner-progress-meter')){const selected=root.contains(document.activeElement)?document.activeElement?.dataset.filter:'';paintProgress(root,data,selection);root.dataset.updatedAt=data.updatedAt;if(selected)root.querySelector('[data-filter="'+selected+'"]')?.focus({preventScroll:true});}}else {delete root.dataset.updatedAt;root.textContent='Your private checklist is temporarily unavailable. It will retry automatically.';}}
   }
  })();
  try{await pending;}finally{if(g===generation)pending=null;}
 }
 async function show(){
  if(!active()||active()!==authorised)return;
  open();await check({force:true,display:true});
  if(isOpen()){clearInterval(timer);timer=setInterval(()=>{if(!isOpen()){clearInterval(timer);timer=null;return;}void check({force:true,display:true});},30000);}
 }
 return {check,show,hide};
}
