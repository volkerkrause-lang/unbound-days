// The notebook clock is a self-contained modal so its caller can keep an
// unsaved task/form open beneath it. It does not read or write notebook data.
const pad = n => String(n).padStart(2, '0');

export function parseClockTime(value) {
  const match = /^(\d{2}):(\d{2})$/.exec(String(value));
  if (!match || +match[1] > 23 || +match[2] > 59) return null;
  return {hour:+match[1], minute:+match[2]};
}

export function clockUsesHour12(locale, hour12) {
  if (typeof hour12 === 'boolean') return hour12;
  try {
    return new Intl.DateTimeFormat(locale, {hour:'numeric'}).resolvedOptions().hour12;
  } catch {
    return new Intl.DateTimeFormat(undefined, {hour:'numeric'}).resolvedOptions().hour12;
  }
}

// Number of five-minute/hour positions clockwise from twelve o'clock.
// The central area is deliberately ignored by the caller.
export function clockPosition(x, y) {
  return (Math.round(Math.atan2(x, -y) * 6 / Math.PI) + 12) % 12;
}

// Minute taps snap to numbered, five-minute positions. A deliberate drag
// tracks all sixty minute positions, including the few degrees either side of 00.
export function clockMinutePosition(x, y, precise=false) {
  return precise
    ? (Math.round(Math.atan2(x, -y) * 30 / Math.PI) + 60) % 60
    : clockPosition(x,y)*5;
}
export function clockHour(position, secondHalf) {
  return (position % 12) + (secondHalf ? 12 : 0);
}

export function clockTime(hour, minute) {
  return pad(hour) + ':' + pad(minute);
}

export function pickTaskTime({value='', hour12, locale, title='Set time'}={}) {
  const previous = document.activeElement;
  const now = new Date();
  const parsed = parseClockTime(value) || {hour:now.getHours(), minute:now.getMinutes()};
  let {hour, minute} = parsed;
  const use12 = clockUsesHour12(locale, hour12);
  const dialog = document.createElement('dialog');
  dialog.className = 'rb-task-clock';
  dialog.setAttribute('aria-label', title);
  dialog.innerHTML = `
    <div class="rb-clock-main">
      <div class="rb-clock-head">
        <h2></h2>
        <button type="button" class="rb-clock-mode" aria-pressed="false" aria-label="Enter time with keyboard" title="Enter time with keyboard">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10 10h.01M14 10h.01M17 10h.01M7 14h.01M17 14h.01M10 14h4"/></svg>
        </button>
      </div>
      <div class="rb-clock-display" aria-live="polite">
        <button type="button" class="rb-clock-part" data-clock-phase="hour" aria-label="Select hour"></button>
        <span aria-hidden="true">:</span>
        <button type="button" class="rb-clock-part" data-clock-phase="minute" aria-label="Select minute"></button>
        <span class="rb-clock-meridiem"></span>
      </div>
      <div class="rb-clock-period" role="group" aria-label="Time of day">
        <button type="button" data-clock-period="0">${use12?'AM':'AM · 00–11'}</button>
        <button type="button" data-clock-period="1">${use12?'PM':'PM · 12–23'}</button>
      </div>
      <div class="rb-clock-dial" aria-label="Clock face">
        <svg class="rb-clock-engraving" viewBox="0 0 280 400" aria-hidden="true">
          <defs><linearGradient id="rb-clock-gold" x1="0" y1="0" x2=".85" y2="1"><stop stop-color="#9b6823"/><stop offset=".24" stop-color="#ffe5a0"/><stop offset=".47" stop-color="#c28c36"/><stop offset=".73" stop-color="#f7d78e"/><stop offset="1" stop-color="#a36c27"/></linearGradient></defs>
          <path d="M242 35 A165 165 0 0 0 242 365" fill="none" stroke="#855c27" stroke-width="17" stroke-linecap="round"/>
          <path d="M242 35 A165 165 0 0 0 242 365" fill="none" stroke="url(#rb-clock-gold)" stroke-width="14" stroke-linecap="round"/>
          <path d="M242 35 A165 165 0 0 0 242 365" fill="none" stroke="#fff1bc" stroke-width="1.2"/>
          <g class="rb-clock-ticks"></g><circle class="rb-clock-precise-marker" r="7" fill="#254e3c" stroke="#ffdf80" stroke-width="2"/>
        </svg>
        <span class="rb-clock-instruction">Choose hour</span>
        <span class="rb-clock-fine" hidden>Fine adjustment</span>
        <div class="rb-clock-ring rb-clock-hours" role="group" aria-label="Hours"></div>
        <div class="rb-clock-ring rb-clock-minutes" role="group" aria-label="Minutes" aria-description="Tap for five-minute steps or slide along the arc for exact minutes. Hold then slide up or down for fine adjustment. Use keyboard entry or Shift and arrow keys for precise input."></div>
      </div>
      <div class="rb-clock-manual" hidden>
        <label>Hour<input type="number" name="clock-hour" inputmode="numeric" min="${use12?1:0}" max="${use12?12:23}" step="1" required data-no-writing-tools></label>
        <span aria-hidden="true">:</span>
        <label>Minute<input type="number" name="clock-minute" inputmode="numeric" min="0" max="59" step="1" required data-no-writing-tools></label>
      </div>
      <div class="rb-clock-footer">
        <button type="button" class="rb-clock-cancel">Cancel</button>
        <button type="button" class="rb-clock-set">Done</button>
      </div>
    </div>`;
  dialog.querySelector('h2').textContent = title;
  const q = selector => dialog.querySelector(selector);
  const dial = q('.rb-clock-dial');
  const displayH = q('[data-clock-phase=hour]');
  const displayM = q('[data-clock-phase=minute]');
  const period = q('.rb-clock-period');
  const manual = q('.rb-clock-manual');
  const manualHour = q('[name=clock-hour]');
  const manualMinute = q('[name=clock-minute]');
  const set = q('.rb-clock-set');
  const mode = q('.rb-clock-mode');
  let phase = 'hour', manualMode = false, activePointer = null;
  let settled = false, resume;

  const keyboardIcon = mode.innerHTML;
  const clockIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  for (const ring of ['hour','minute']) {
    const target = ring === 'hour' ? q('.rb-clock-hours') : q('.rb-clock-minutes');
    for (let n = 0; n < 12; n++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rb-clock-number';
      b.dataset.ring = ring;
      b.dataset.position = n;
      const slot=ring==='hour'?(n+11)%12:n;
      const {x,y}=arcPoint(ring==='hour'?slot/11:n*5/59);
      b.style.left = (x/280*100)+'%';
      b.style.top = (y/400*100)+'%';
      b.textContent = ring === 'hour' ? String(n || 12) : pad(n * 5);
      b.setAttribute('aria-label', ring === 'hour' ? String(n || 12) + ' hours' : (n*5) + ' minutes');
      target.append(b);
    }
  }
  function arcPoint(f,r=165){return {x:242-r*Math.sin(Math.PI*f),y:200-r*Math.cos(Math.PI*f)};}
  const ticks=q('.rb-clock-ticks');
  for(let i=0;i<=59;i++){
    const a=arcPoint(i/59,140),b=arcPoint(i/59,i%5===0?153:147);
    const line=document.createElementNS('http://www.w3.org/2000/svg','line');
    for(const [key,value] of Object.entries({x1:a.x,y1:a.y,x2:b.x,y2:b.y}))line.setAttribute(key,value);
    ticks.append(line);
  }
  function syncFields() {
    manualHour.value = use12 ? hour % 12 || 12 : hour;
    manualMinute.value = pad(minute);
  }
  function readManual() {
    if (!manualHour.value || !manualMinute.value || !manualHour.validity.valid || !manualMinute.validity.valid) return false;
    hour = use12 ? clockHour(+manualHour.value, hour >= 12) : +manualHour.value;
    minute = +manualMinute.value;
    return true;
  }
  function update({sync=true}={}) {
    if(sync)syncFields();
    displayH.textContent = use12 ? String(hour % 12 || 12) : pad(hour);
    displayM.textContent = pad(minute);
    displayH.setAttribute('aria-label', 'Select hour, currently '+displayH.textContent);
    displayM.setAttribute('aria-label', 'Select minute, currently '+displayM.textContent);
    displayH.setAttribute('aria-pressed', String(!manualMode && phase==='hour'));
    displayM.setAttribute('aria-pressed', String(!manualMode && phase==='minute'));
    q('.rb-clock-meridiem').textContent = use12 ? (hour>=12?'PM':'AM') : '';
    period.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.clockPeriod === +(hour >= 12))));
    dial.dataset.phase = phase;
    dial.dataset.minutePrecision = String(minute%5!==0);
    q('.rb-clock-hours').hidden=phase!=='hour';
    q('.rb-clock-minutes').hidden=phase!=='minute';
    q('.rb-clock-instruction').textContent=phase==='hour'?'Choose hour':'Choose minutes';
    q('.rb-clock-fine').hidden=!activePointer?.fine;
    const marker=q('.rb-clock-precise-marker'),point=arcPoint(minute/59);
    marker.setAttribute('cx',point.x);marker.setAttribute('cy',point.y);
    marker.style.display=phase==='minute'&&minute%5!==0?'':'none';
    dial.querySelectorAll('.rb-clock-number').forEach(b=>{
      const n=+b.dataset.position;
      const selected = b.dataset.ring==='hour' ? n===hour%12 : n*5===minute;
      b.setAttribute('aria-pressed',String(selected));
      // One useful tab stop per ring, including precision times not on the dial.
      b.tabIndex=(b.dataset.ring===phase && (phase==='hour'? n===hour%12 : n===Math.min(11,Math.round(minute/5)))) ? 0 : -1;
    });
    set.disabled = manualMode && (!manualHour.value || !manualMinute.value || !manualHour.validity.valid || !manualMinute.validity.valid);
  }
  function choose(ring, n, finish=false, focus=false, precise=false) {
    const count=ring==='minute'&&precise?60:12;
    n=((n%count)+count)%count;
    if(ring==='hour'){hour=clockHour(n,hour>=12);if(finish)minute=0;}
    else minute=precise?n:n*5;
    phase=finish && ring==='hour'?'minute':ring;
    update();
    if(focus){
      const next=phase==='hour'?hour%12:Math.round(minute/5)%12;
      dial.querySelector('[data-ring='+phase+'][data-position="'+next+'"]')?.focus({preventScroll:true});
    }
  }
  function toggleManual(next) {
    if(manualMode && !readManual()) {
      (manualHour.validity.valid && manualHour.value ? manualMinute : manualHour).reportValidity();
      return;
    }
    manualMode=next;
    dial.hidden=next;
    manual.hidden=!next;
    mode.innerHTML=next?clockIcon:keyboardIcon;
    mode.setAttribute('aria-label', next?'Use clock face':'Enter time with keyboard');
    mode.title=mode.getAttribute('aria-label');
    mode.setAttribute('aria-pressed',String(next));
    update();
    if(next)manualHour.focus();
  }
  function finish(result) {
    if(settled)return;
    settled=true;
    clearPointer();
    dialog.close();
    dialog.remove();
    if(previous?.isConnected && typeof previous.focus==='function')previous.focus({preventScroll:true});
    resume(result);
  }
  function arcGeometry(e) {
    const r=dial.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*280,y=(e.clientY-r.top)/r.height*400;
    const theta=Math.atan2(Math.max(0,242-x),200-y);
    return {fraction:Math.max(0,Math.min(1,theta/Math.PI)),radius:Math.hypot(242-x,200-y),x};
  }
  function arcSlot(e) {return Math.round(arcGeometry(e).fraction*11);}
  function clearPointer(){if(activePointer)clearTimeout(activePointer.timer);activePointer=null;}
  function pointerChoice(e,finish=false) {
    const pointer=activePointer;
    if(!pointer)return;
    if(pointer.ring==='hour'){
      const n=Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)<4?pointer.startPosition:(arcSlot(e)+1)%12;
      choose('hour',n,finish);
    }else if(pointer.fine){
      const next=Math.max(0,Math.min(59,pointer.baseMinute+Math.round((pointer.baseY-e.clientY)/5)));
      if(next!==minute && next%5===0)try{navigator.vibrate?.(8);}catch{}
      choose('minute',next,false,false,true);
    }else if(pointer.dragged || Math.hypot(e.clientX-pointer.startX,e.clientY-pointer.startY)>5){
      pointer.dragged=true;clearTimeout(pointer.timer);
      const next=Math.round(arcGeometry(e).fraction*59);
      if(next!==minute && next%5===0)try{navigator.vibrate?.(8);}catch{}
      choose('minute',next,false,false,true);
    }
  }
  dial.addEventListener('pointerdown',e=>{
    if(activePointer || !e.isPrimary || e.button!==0)return;
    const target=e.target.closest('[data-ring]');
    const geometry=arcGeometry(e);
    if(!target && (Math.abs(geometry.radius-165)>24 || geometry.x>253))return;
    const ring=target?.dataset.ring||phase,startPosition=target?+target.dataset.position:(phase==='hour'?(arcSlot(e)+1)%12:Math.min(11,Math.round(geometry.fraction*59/5)));
    if(ring!==phase)return;
    activePointer={id:e.pointerId,ring,startX:e.clientX,startY:e.clientY,startPosition,before:{hour,minute,phase}};
    dial.setPointerCapture(e.pointerId);
    choose(ring,startPosition);
    if(ring==='minute'){
      const pointer=activePointer;
      pointer.timer=setTimeout(()=>{
        if(activePointer!==pointer || pointer.dragged)return;
        pointer.fine=true;pointer.baseMinute=minute;pointer.baseY=pointer.startY;update();
      },350);
    }
    e.preventDefault();
  });
  dial.addEventListener('pointermove',e=>{
    if(activePointer?.id!==e.pointerId)return;
    pointerChoice(e);
  });
  dial.addEventListener('pointerup',e=>{
    if(activePointer?.id!==e.pointerId)return;
    pointerChoice(e,true);
    clearPointer();update();
  });
  const cancelPointer=e=>{
    if(activePointer?.id!==e.pointerId)return;
    ({hour,minute,phase}=activePointer.before);
    clearPointer();update();
  };
  dial.addEventListener('pointercancel',cancelPointer);
  dial.addEventListener('lostpointercapture',cancelPointer);
  dial.addEventListener('click', e=>{
    const b=e.target.closest('[data-ring]');
    // Keyboard/assistive technology and programme-generated activations.
    if(b && e.detail===0)choose(b.dataset.ring,+b.dataset.position,true,true);
  });
  dial.addEventListener('keydown', e=>{
    const b=e.target.closest('[data-ring]');
    if(!b)return;
    const direction={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(!direction)return;
    e.preventDefault();
    if(b.dataset.ring==='minute'&&e.shiftKey)choose('minute',minute+direction,false,true,true);
    else choose(b.dataset.ring,+b.dataset.position+direction,false,true);
  });
  for(const b of [displayH,displayM])b.addEventListener('click',()=>{
    if(manualMode){(b===displayH?manualHour:manualMinute).focus();return;}
    phase=b.dataset.clockPhase;update();
    dial.querySelector('[data-ring='+phase+'][tabindex="0"]')?.focus({preventScroll:true});
  });
  period.addEventListener('click',e=>{
    const b=e.target.closest('[data-clock-period]');
    if(!b)return;
    if(manualMode && !readManual())return;
    hour=clockHour(hour,+b.dataset.clockPeriod===1);
    update();
  });
  for(const field of [manualHour,manualMinute])field.addEventListener('input',()=>{
    readManual();update({sync:false});
  });
  mode.addEventListener('click',()=>toggleManual(!manualMode));
  q('.rb-clock-cancel').addEventListener('click',()=>finish(null));
  set.addEventListener('click',()=>{if(!manualMode || readManual())finish(clockTime(hour,minute));});
  dialog.addEventListener('keydown',e=>{
    if(e.key==='Enter' && manual.contains(e.target)){
      e.preventDefault(); if(readManual())finish(clockTime(hour,minute));
    }
  });
  dialog.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();finish(null);});
  dialog.addEventListener('close',()=>finish(null),{once:true});
  update();
  // Resolve even if the host cannot open a modal, without losing its draft.
  return new Promise(resolve=>{
    resume=resolve;
    document.body.append(dialog);
    try{dialog.showModal();}
    catch{dialog.remove();settled=true;resolve(null);}
    if(!settled)displayH.focus({preventScroll:true});
  });
}
