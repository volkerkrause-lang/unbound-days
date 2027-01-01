// A standalone local-date picker. No notebook writes; the caller owns the draft.
const pad=n=>String(n).padStart(2,'0');
export function calendarDateKey(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());}
export function parseCalendarDate(value){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
 if(!m)return null;
 const d=new Date(0);d.setHours(12,0,0,0);d.setFullYear(+m[1],+m[2]-1,+m[3]);
 return calendarDateKey(d)===value?d:null;
}
export function calendarMonth(date,delta=0){
 const d=new Date(date);d.setDate(1);d.setMonth(d.getMonth()+delta);return d;
}
export function calendarMonthCells(date){
 const first=calendarMonth(date),last=calendarMonth(first,1);last.setDate(0);
 const cells=Array((first.getDay()+6)%7).fill(null);
 for(let n=1;n<=last.getDate();n++){const d=new Date(first);d.setDate(n);cells.push(calendarDateKey(d));}
 while(cells.length%7)cells.push(null);
 return cells;
}
export function pickTaskDate({value='',today=calendarDateKey(new Date())}={}){
 const previous=document.activeElement,selected=parseCalendarDate(value)?value:'';
 let month=calendarMonth(parseCalendarDate(selected)||parseCalendarDate(today)||new Date());
 const dialog=document.createElement('dialog');
 dialog.className='rb-task-calendar';dialog.setAttribute('aria-label','Choose task date');
 dialog.innerHTML='<div class="rb-calendar-head"><button type="button" data-calendar-prev aria-label="Previous month">‹</button><h2 aria-live="polite"></h2><button type="button" data-calendar-next aria-label="Next month">›</button></div><div class="rb-calendar-weekdays" aria-hidden="true">'+['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>'<span>'+d+'</span>').join('')+'</div><div class="rb-calendar-grid" role="group" aria-label="Days of the month"></div><footer><button type="button" class="secondary" data-calendar-cancel>Cancel</button><button type="button" class="quiet-button" data-calendar-today>Today</button></footer>';
 const grid=dialog.querySelector('.rb-calendar-grid'),head=dialog.querySelector('h2');
 const format=new Intl.DateTimeFormat('en-GB',{month:'long',year:'numeric'}),dayFormat=new Intl.DateTimeFormat('en-GB',{dateStyle:'full'});
 const paint=()=>{
  head.textContent=format.format(month);grid.replaceChildren();
  for(const key of calendarMonthCells(month)){
   const el=document.createElement(key?'button':'span');
   if(key){el.type='button';el.dataset.calendarDay=key;el.textContent=String(+key.slice(-2));el.setAttribute('aria-label',dayFormat.format(parseCalendarDate(key)));el.setAttribute('aria-pressed',String(key===selected));if(key===today)el.setAttribute('aria-current','date');}
   else el.setAttribute('aria-hidden','true');
   grid.append(el);
  }
 };
 const move=delta=>{month=calendarMonth(month,delta);paint();};
 let resolve,settled=false;
 const finish=result=>{if(settled)return;settled=true;if(dialog.open)dialog.close();dialog.remove();if(previous?.isConnected)previous.focus({preventScroll:true});resolve(result);};
 dialog.querySelector('[data-calendar-prev]').addEventListener('click',()=>move(-1));
 dialog.querySelector('[data-calendar-next]').addEventListener('click',()=>move(1));
 dialog.querySelector('[data-calendar-cancel]').addEventListener('click',()=>finish(null));
 dialog.querySelector('[data-calendar-today]').addEventListener('click',()=>finish(today));
 let gesture=null,suppressUntil=0;
 grid.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)gesture={id:e.pointerId,x:e.clientX,y:e.clientY};});
 grid.addEventListener('pointercancel',()=>{gesture=null;});
 grid.addEventListener('pointerup',e=>{
  if(gesture?.id!==e.pointerId)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;gesture=null;
  if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.25){suppressUntil=performance.now()+350;move(dx<0?1:-1);}
 });
 grid.addEventListener('click',e=>{const button=e.target.closest('[data-calendar-day]');if(button&&(e.detail===0||performance.now()>suppressUntil))finish(button.dataset.calendarDay);});
 grid.addEventListener('keydown',e=>{
  const button=e.target.closest('[data-calendar-day]');if(!button)return;
  const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];
  if(delta===undefined)return;e.preventDefault();
  const date=parseCalendarDate(button.dataset.calendarDay);date.setDate(date.getDate()+delta);
  if(date.getMonth()!==month.getMonth()||date.getFullYear()!==month.getFullYear()){month=calendarMonth(date);paint();}
  grid.querySelector('[data-calendar-day="'+calendarDateKey(date)+'"]')?.focus({preventScroll:true});
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();finish(null);});
 dialog.addEventListener('close',()=>finish(null),{once:true});
 paint();
 return new Promise(done=>{
  resolve=done;document.body.append(dialog);
  try{dialog.showModal();(grid.querySelector('[aria-pressed="true"]')||grid.querySelector('[aria-current="date"]')||grid.querySelector('button'))?.focus({preventScroll:true});}
  catch{finish(null);}
 });
}
