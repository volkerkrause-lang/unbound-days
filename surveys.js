import {summarizeSurvey} from './survey-summary.js?v=0.4.383';
import {surveyTemplates,templateDraft,privateTemplate,editableTemplateCopy} from './survey-templates.js?v=0.4.383';
import {surveyInvitation,surveyInvitationEmail,responseCell,surveyCsv,surveyDay,filterSurveyRows,surveyDayTotals} from './survey-distribution.js?v=0.4.383';
const panel=document.querySelector('#survey-content');
const status=document.querySelector('#survey-status');
const heading=document.querySelector('h1');
const studioNavigation=document.querySelector('#studio-navigation');
const studioIcons={
 overview:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',
 create:'<circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/>',
 templates:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
 responses:'<path d="M3 19h18M5 16V9h3v7m3 0V4h3v12m3 0v-5h3v5"/>',
 published:'<path d="M7 5H4v16h16V5h-3M8 4h8v4H8zM8 12h8M8 16h8"/>',
 active:'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.3 2.3 5-5"/>'
};
function studioIcon(key){
 return `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${studioIcons[key]}</svg>`;
}
const studioSections=[
 ['overview','overview','Overview'],['create','edit','Create survey'],['templates','templates','Templates'],['responses','response-index','Responses']
];
studioNavigation.innerHTML=studioSections.map(([key,mode,label])=>`<button type="button" data-mode="${mode}" data-studio-section="${key}">${studioIcon(key)}<span>${label}</span></button>`).join('');

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const notice=s=>{status.textContent=s;};
const action=(label,mode)=>`<button type="button" class="quiet" data-mode="${mode}">${label}</button>`;
const backControl=document.querySelector('#survey-back');
const listBack=document.querySelector('#survey-list-back');
const labels=q=>q.kind==='rating'?['1','2','3','4','5']:q.options;
const onlineOnly='Could not reach Ringbound Surveys. Check your connection and try again.';
const {accountConfig}=await import('./account-config.js?v=0.4.383');
function failure(error){
 if(error?.code==='PGRST202'||error?.code==='42P01'||error?.code==='PGRST205')return 'Sharing is not enabled on this Ringbound environment yet. You can still design and preview a survey.';
 if(error?.message==='survey_unavailable')return 'This survey is closed, full or unavailable.';
 if(error?.message==='survey_limit')return 'This account has reached the 20-survey limit.';
 if(error?.message==='draft_limit')return 'Drafts and private templates share a 20-item limit. Remove an unused draft or template first.';
 if(error?.message==='invalid_answers')return 'The answers could not be accepted. Use a shorter written answer and try again.';
 return onlineOnly;
}
class ApiError extends Error{constructor(body){super(body?.message);this.code=body?.code;}}
let account=null;
const call=async(name,args)=>{
 const res=await fetch(`${accountConfig.supabaseUrl}/rest/v1/rpc/${name}`,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json',apikey:accountConfig.supabasePublishableKey},body:JSON.stringify(args)});
 const body=await res.json();
 if(!res.ok)throw new ApiError(body);
 return body;
};
const operation=async(button,task)=>{
 if(button.disabled)return;
 button.disabled=true;notice('');
 try{await task();}catch(error){notice(failure(error));}finally{button.disabled=false;}
};
const kicker=document.querySelector('#survey-kicker');
const intro=document.querySelector('#survey-intro');
const overview='Ask what matters. Send a blank survey in moments, then see what people said in one place.';
const plural=(n,word)=>n===1?word:word+'s';
const legacyKinds=['choice','rating','text'];
const optionKinds=['choice','select','multi'];
const types={choice:'Choice',rating:'Rating',text:'Written',short:'Short answer',select:'Dropdown',multi:'Multiple selections',number:'Number',date:'Date'};
const questionTools={
 choice:{label:'Single choice',detail:'Pick one option',icon:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>'},
 rating:{label:'Rating',detail:'Choose from 1 to 5',icon:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z"/>'},
 text:{label:'Written answer',detail:'Answer in your own words',icon:'<path d="M5 6h14M5 11h14M5 16h9"/>'},
 short:{label:'Short text',detail:'A few words',icon:'<path d="M5 8h14M5 14h8"/>'},
 select:{label:'Dropdown',detail:'Choose from a list',icon:'<path d="M4 6h16v12H4zM9 11l3 3 3-3"/>'},
 multi:{label:'Checkboxes',detail:'Select all that apply',icon:'<path d="M4 5h16v14H4zM8 11l3 3 5-5"/>'},
 number:{label:'Number',detail:'Enter a quantity',icon:'<path d="M9 4 7 20M17 4l-2 16M4 9h16M4 15h16"/>'},
 date:{label:'Date',detail:'Pick a calendar day',icon:'<path d="M4 6h16v14H4zM4 10h16M8 4v4m8-4v4"/>'}
};
const questionIcon=kind=>`<span class="question-icon tone-${kind}" aria-hidden="true"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${questionTools[kind].icon}</svg></span>`;
const gripIcon='<svg aria-hidden="true" width="17" height="20" viewBox="0 0 16 20" fill="currentColor"><circle cx="5" cy="4" r="1.3"/><circle cx="11" cy="4" r="1.3"/><circle cx="5" cy="10" r="1.3"/><circle cx="11" cy="10" r="1.3"/><circle cx="5" cy="16" r="1.3"/><circle cx="11" cy="16" r="1.3"/></svg>';
const steps=step=>`<ol class="stepbar" aria-label="Survey workflow">${['Design','Add questions','Preview','Publish & share'].map((label,i)=>`<li ${i===step?'aria-current="step"':''}><b>${i+1}</b>${label}</li>`).join('')}</ol>`;
function answerControl(q,i){
 const name='q'+i, required=q.required===false?'':'required';
 if(q.kind==='text')return `<label><span class="sr-only">Your answer</span><textarea ${required} maxlength="500" name="${name}" placeholder="Write your answer here"></textarea></label>`;
 if(q.kind==='short')return `<label><span class="sr-only">Your short answer</span><input type="text" ${required} maxlength="120" name="${name}"></label>`;
 if(q.kind==='date')return `<label><span class="sr-only">Your date</span><input type="date" ${required} min="0001-01-01" max="9999-12-31" name="${name}"></label>`;
 if(q.kind==='number')return `<label><span class="sr-only">Your number</span><input type="number" ${required} min="-1000000000" max="1000000000" step="any" name="${name}"></label>`;
 if(q.kind==='select')return `<label><span class="sr-only">Your selection</span><select ${required} name="${name}"><option value="">Select an option</option>${q.options.map((v,n)=>`<option value="${n}">${escape(v)}</option>`).join('')}</select></label>`;
 return `<div class="option-list ${q.kind==='rating'?'rating':''}">${labels(q).map((l,n)=>`<label><input ${q.kind==='multi'?'type="checkbox"':required+' type="radio"'} name="${name}" value="${q.kind==='rating'?n+1:n}">${q.kind==='rating'?'<span class="rating-star" aria-hidden="true">★</span>':''}<span class="${q.kind==='rating'?'rating-value':'option-value'}">${escape(l)}</span></label>`).join('')}</div>${q.kind==='rating'?'<div class="rating-ends"><span>1 · Lowest</span><span>5 · Highest</span></div>':''}`;
}
function visibility(data,answers){
 const shown=[];
 for(let i=0;i<data.questions.length;i++){
  const rule=data.routing?.[i];
  shown.push(!rule||(shown[rule.source]===true&&answers[rule.source]===rule.option));
 }
 return shown;
}
function syncRouting(form,data,onlyQuestion=null){
 const values=formAnswers(data.questions,new FormData(form)), shown=visibility(data,values);
 const fields=[...form.querySelectorAll('.question-card')];
 fields.forEach((field,i)=>{
  field.disabled=!shown[i];
  field.hidden=field.disabled||(onlyQuestion!==null&&onlyQuestion!==i);
  if(!shown[i])for(const control of field.querySelectorAll('input,select,textarea')){
   if(['checkbox','radio'].includes(control.type))control.checked=false;
   else control.value='';
  }
 });
 const answered=values.filter((v,i)=>shown[i]&&v!==null).length;
 const progress=panel.querySelector('progress'),max=shown.filter(Boolean).length;
 progress.max=max;progress.value=answered;
 panel.querySelector('#answered-count').textContent=`${answered} / ${max}`;
 return {answers:values.map((v,i)=>shown[i]?v:null),shown};
}
function questionnaire(data,preview){
 const total=data.questions.length;
 const cards=data.questions.map((q,i)=>`<fieldset class="question-card" ${preview?'disabled':''}><legend>${String(i+1).padStart(2,'0')}. ${escape(q.prompt)}</legend><p class="eyebrow">${types[q.kind]}${q.required===false?' · OPTIONAL':''}${preview&&data.routing?.[i]?' · CONDITIONAL':''}</p>${answerControl(q,i)}</fieldset>`).join('');
 if(preview)return `<div class="answer-body preview-body"><div class="answer-stack">${cards}</div></div>`;
 return `<div class="answer-body"><div class="respondent-views" role="group" aria-label="How to read this survey"><button type="button" class="quiet" data-response-view="all" aria-pressed="true">All questions</button><button type="button" class="quiet" data-response-view="guided" aria-pressed="false">One at a time</button></div><div class="progress-card"><strong id="progress-caption">Your progress</strong><output id="answered-count">0 / ${total}</output><progress aria-labelledby="progress-caption" value="0" max="${total}"></progress></div><form id="questionnaire" class="answer-stack" novalidate>${cards}<p id="guided-status" class="guided-status" role="status" hidden></p><div class="answer-footer"><small>Your answers are visible only to the survey owner.</small><div class="guided-controls"><button type="button" class="notebook-back" data-guided-action="back" hidden>Back</button><button type="button" data-guided-action="next" hidden>Next →</button><button type="submit" data-answer-send>Send response</button></div></div></form></div>`;
}
function formAnswers(questions,values){
 return questions.map((q,i)=>{
  const name='q'+i;
  if(q.kind==='multi'){const all=values.getAll(name);return all.length?all.map(Number):null;}
  const value=String(values.get(name)??'').trim();
  if(!value)return null;
  return ['choice','select','rating','number'].includes(q.kind)?Number(value):value;
 });
}
function setScreen(title,markup,opts={}){
 heading.textContent=title;kicker.textContent=opts.kicker||'THE FEEDBACK STUDIO';intro.textContent=opts.intro||'';
 panel.innerHTML=markup;
 const studio=opts.studio||'';
 studioNavigation.hidden=!studio||document.body.classList.contains('respondent');
 document.body.dataset.studioScreen=studio;
 for(const button of studioNavigation.querySelectorAll('button')){
  if(button.dataset.studioSection===studio)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
 backControl.hidden=!!opts.backToList||document.body.classList.contains('respondent');
 listBack.hidden=!opts.backToList;
 const form=panel.querySelector('#questionnaire');
 if(form)form.oninput=()=>{
  const progress=panel.querySelector('progress');const answers=new Set([...new FormData(form)].filter(([,v])=>String(v).trim()).map(([name])=>name)).size;
  progress.value=answers;panel.querySelector('#answered-count').textContent=`${answers} / ${progress.max}`;
 };
 if(opts.focus){heading.focus({preventScroll:true});window.scrollTo(0,0);}
}
const shareParams=new URLSearchParams(location.hash.slice(1));
const shared=shareParams.get('s'),publicVersion=['2','3'].includes(shareParams.get('v'))?'_v'+shareParams.get('v'):'';
if(shared!==null){
 document.body.classList.add('respondent');document.querySelector('#survey-back').hidden=true;
 // The respondent never imports the account module, sends a stored login
 // session, or puts the link's identifier in the site's server access logs.
 setScreen('Opening survey…','');
 const receipt=crypto.randomUUID();
 try{
  const data=safeId.test(shared)?await call('read_shared_survey'+publicVersion,{p_id:shared}):null;
  if(!data)setScreen('Survey unavailable','<p>This link is invalid or the survey is no longer accepting replies.</p>');
  else{
   setScreen(data.title,questionnaire(data,false),{kicker:'SHARED SURVEY · NO SIGN-IN NEEDED',intro:data.intro});
   const form=panel.querySelector('form');
   const fields=[...form.querySelectorAll('.question-card')];
   const modeButtons=[...panel.querySelectorAll('[data-response-view]')];
   const back=form.querySelector('[data-guided-action=back]'),next=form.querySelector('[data-guided-action=next]');
   const send=form.querySelector('[data-answer-send]'),indicator=form.querySelector('#guided-status');
   let guided=false,current=0,busy=false;
   function refresh(focus=false){
    let result=syncRouting(form,data,guided?current:null);
    const indices=fields.map((_,i)=>i).filter(i=>result.shown[i]);
    if(guided&&!indices.includes(current)){
     current=indices.find(i=>i>current)??indices.at(-1)??0;
     result=syncRouting(form,data,current);
    }
    const position=indices.indexOf(current);
    back.hidden=!guided;back.disabled=busy||position<=0;
    next.hidden=!guided||position>=indices.length-1;next.disabled=busy;
    send.hidden=guided&&position<indices.length-1;send.disabled=busy;
    indicator.hidden=!guided;
    indicator.textContent=guided?`Question ${position+1} of ${indices.length}`:'';
    modeButtons.forEach(b=>{b.setAttribute('aria-pressed',String((b.dataset.responseView==='guided')===guided));b.disabled=busy;});
    if(focus&&fields[current]){
     fields[current].tabIndex=-1;
     fields[current].focus({preventScroll:true});fields[current].scrollIntoView({block:'nearest',behavior:'instant'});
    }
    return {...result,indices,position};
   }
   function invalid(i,result){
    if(result.answers[i]===null&&data.questions[i].required!==false)return true;
    return [...fields[i].querySelectorAll('input,select,textarea')].some(control=>!control.validity.valid);
   }
   function showProblem(i){
    current=i;refresh(guided);
    const target=fields[i].querySelector(':invalid')??fields[i].querySelector('input,select,textarea');
    if(target){
     target.focus({preventScroll:true});target.scrollIntoView({block:'nearest',behavior:'instant'});
     if(!target.validity.valid&&!target.validity.valueMissing){notice(target.validationMessage||'Enter a valid answer.');return;}
    }
    notice('Please answer question '+(i+1)+'.');
   }
   form.oninput=()=>{notice('');refresh();};
   back.onclick=()=>{
    if(!guided||busy)return;
    const {indices,position}=refresh();if(position<=0)return;
    current=indices[position-1];notice('');refresh(true);
   };
   next.onclick=()=>{
    if(!guided||busy)return;
    const result=refresh();
    if(invalid(current,result)){showProblem(current);return;}
    if(result.position<result.indices.length-1){current=result.indices[result.position+1];notice('');refresh(true);}
   };
   for(const button of modeButtons)button.onclick=()=>{
    if(busy)return;
    const changed=guided!==(button.dataset.responseView==='guided');if(!changed)return;
    const active=fields.indexOf(document.activeElement?.closest('.question-card'));
    if(active>=0)current=active;
    guided=!guided;notice('');refresh(guided);
   };
   refresh();
   form.onsubmit=async e=>{
    e.preventDefault();
    if(busy)return;
    const result=refresh();
    if(guided&&result.position<result.indices.length-1){next.click();return;}
    const bad=result.indices.find(i=>invalid(i,result));
    if(bad!==undefined){showProblem(bad);return;}
    busy=true;refresh();notice('');
    try{
     if(!await call('submit_survey'+publicVersion,{p_id:shared,p_receipt:receipt,p_answers:result.answers}))throw Error('not confirmed');
     setScreen('Thank you!', `<article class="success-card"><div class="success-mark" aria-hidden="true">✓</div><h2>Response received</h2><p>${escape(data.thankYou||'Your response was sent to the survey owner. You can close this page.')}</p></article>`,{focus:true});
    }catch(error){notice(failure(error));busy=false;refresh();}
   };
  }
 }catch(error){setScreen('Survey unavailable','');notice(failure(error));}
}else{
 account=await import('./accounts.js?v=0.4.383');
 let contractVersion=1,managementAvailable=false;
 if(account.user){
  await Promise.all([
   account.result(account.client.rpc('survey_definition_contract')).then(v=>{if([2,3].includes(v))contractVersion=v;}).catch(()=>{}),
   account.result(account.client.rpc('survey_management_capability')).then(v=>{managementAvailable=v===1;}).catch(()=>{})
  ]);
 }
 const advancedAvailable=contractVersion>=2,routingAvailable=contractVersion>=3;
 const contractColumn=(advancedAvailable?',contract':'')+(routingAvailable?',routing,opens_at,closes_at,thank_you':'')+(managementAvailable?',archived_at':'');
 const localDate=stamp=>{
  if(!stamp)return '';
  const time=new Date(stamp);
  return Number.isFinite(time.valueOf())?new Date(time.getTime()-time.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
 };
 const dateStamp=value=>value&&Number.isFinite(new Date(value).valueOf())?new Date(value).toISOString():'';
 const scheduled=s=>Boolean(s.opens_at&&new Date(s.opens_at)>new Date());
 const expired=s=>Boolean(s.closes_at&&new Date(s.closes_at)<=new Date());
 const canReceive=s=>!s.archived_at&&s.open&&s.responses<250&&!scheduled(s)&&!expired(s);
 const kindCanRoute=q=>q&&['choice','select'].includes(q.kind);
 const optsFor=q=>String(q.options||'').split('\n').map(x=>x.trim()).filter(Boolean);
 const allowedKinds=advancedAvailable?Object.keys(questionTools):legacyKinds;
 const fresh=()=>({title:'',intro:'',questions:[{prompt:'',kind:'choice',options:'Yes\nNo'}]});
 let draft=fresh(),selected=null,selectedResponses=[],allSelectedResponses=[],activeInvite=null,draftId=null,revision=0,draftReady=false,draftConflict=false,dirty=false,editStep=0,saveTimer,saveQueue=Promise.resolve();
 let pdfScope='',library=[],filter='all',sorting='recent',view='cards',query='',responseIndex=false;
 const getDrafts=()=>account.result(account.client.from('survey_drafts').select('id,body,revision,updated_at').order('updated_at',{ascending:false}));
 const initialDrafts=account.user?getDrafts().then(rows=>{draftReady=Array.isArray(rows);return rows;}).catch(()=>null):Promise.resolve(null);
 let firstList=true;
 const saveStatus=value=>{const el=panel.querySelector('[data-draft-status]');if(el)el.textContent=value;};
 function queueSave(){
  dirty=true;clearTimeout(saveTimer);
  saveStatus(draftReady?'Saving…':'Not saved • Cloud drafts unavailable');
  if(draftReady)saveTimer=setTimeout(()=>flushDraft(),650);
 }
 function flushDraft(){
  clearTimeout(saveTimer);
  if(!draftReady||draftConflict||!dirty)return saveQueue;
  if(!draft.title.trim()&&!draft.questions.some(q=>q.prompt.trim())&&!draftId){saveStatus('Draft not started');return saveQueue;}
  saveQueue=saveQueue.then(async()=>{
   if(!dirty||draftConflict||!draftReady)return;
   const current=draft,id=draftId ||= crypto.randomUUID(), body=structuredClone(draft);
   saveStatus('Saving…');
   try{
    const saved=await account.result(account.client.rpc('save_survey_draft',{p_id:id,p_expected:revision,p_body:body}));
    if(draft!==current)return;
    if(!Number.isInteger(saved)||saved<1)throw Error('not confirmed');
    revision=saved;
    if(JSON.stringify(body)===JSON.stringify(draft)){dirty=false;saveStatus(draft.isTemplate?'Template saved to cloud':'Draft saved to cloud');}
   }catch(error){
    if(draft!==current)return;
    draftConflict=error?.message==='draft_conflict';
    saveStatus(draftConflict?'Another device saved a newer version. Your edits are still here. Use Save as a copy.':
      error?.message==='draft_limit'?'Drafts and templates share a 20-item limit. Remove an unused one before saving.':'Not saved. Check your connection and retry.');
    if(draftConflict){const el=panel.querySelector('[data-mode="save-copy"]');if(el)el.hidden=false;}
   }
  });
  return saveQueue;
 }
 function startDraft(body=fresh(),id=null,rev=0){
  if(dirty&&!confirm('Starting another survey will replace the unsaved draft in this tab. Continue?'))return false;
  clearTimeout(saveTimer);
  draft=body;draftId=id;revision=rev;draftConflict=false;dirty=false;editStep=0;
  renderEditor(true);return true;
 }
 function routeSelect(i){
  const q=draft.questions[i],rule=q.rule;
  const options=draft.questions.slice(0,i).filter(kindCanRoute).flatMap(source=>optsFor(source).map(choice=>({
   key:JSON.stringify({source:source.key,choice}),label:`${source.prompt.trim()||'Earlier question'}: ${choice}`
  })));
  const current=rule?JSON.stringify(rule):'';
  const invalid=current&&!options.some(option=>option.key===current);
  return `<label class="route-picker"><span>Show this question</span><select class="route-select"><option value="">Always</option>${invalid?`<option value="${escape(current)}" selected>Rule needs review</option>`:''}${options.map(o=>`<option value="${escape(o.key)}" ${o.key===current?'selected':''}>After ${escape(o.label)}</option>`).join('')}</select>${invalid?'<small>Use an earlier single-choice question and a current option, or choose Always.</small>':''}</label>`;
 }
 function renderEditor(focus=false){
  if(routingAvailable)for(const q of draft.questions)q.key ||= crypto.randomUUID();
  notice('');
  setScreen(editStep===0?(draft.isTemplate?'Edit private template':'Design a survey'):'Add questions',`${steps(editStep)}<form id="survey-editor" class="studio-grid"><div class="studio-stack"><section class="survey-panel" ${editStep===0?'':'hidden'}><p class="eyebrow">THE BASICS</p><h2>What’s your survey about?</h2><label><span>Survey title</span><input maxlength="120" name="title" ${editStep===1?'readonly':''} placeholder="e.g. Help us plan our next get-together" required value="${escape(draft.title)}"></label><label><span>Introduction (optional)</span><textarea maxlength="600" name="intro" placeholder="Tell people why you’re asking.">${escape(draft.intro)}</textarea></label>${routingAvailable?`<details class="design-settings"><summary>Survey settings</summary><p class="muted">Dates use this device’s time zone. Leave them blank to publish immediately and close manually.</p><label><span>Open for responses (optional)</span><input type="datetime-local" name="opens" value="${escape(localDate(draft.opens))}"></label><label><span>Close responses (optional)</span><input type="datetime-local" name="closes" value="${escape(localDate(draft.closes))}"></label><label><span>Thank-you message (optional)</span><textarea name="thanks" maxlength="280">${escape(draft.thanks||'')}</textarea></label></details>`:''}</section><section aria-label="Survey questions" ${editStep===1?'':'hidden'}><div class="summary-actions"><h2>Questions</h2><span class="muted">${draft.questions.length} / 12</span></div>${draft.questions.length<12?`<div class="question-picker" aria-label="Add a question">${allowedKinds.map(kind=>[kind,questionTools[kind]]).map(([kind,type])=>`<button type="button" class="quiet question-option" data-mode="add" data-kind="${kind}">${questionIcon(kind)}<span><strong>${type.label}</strong><small>${type.detail}</small></span></button>`).join('')}<button type="button" class="quiet question-option" data-mode="quick-yes-no">${questionIcon('choice')}<span><strong>Yes / No</strong><small>Ready-made answer choices</small></span></button>${advancedAvailable?`<button type="button" class="quiet question-option" data-mode="quick-name">${questionIcon('short')}<span><strong>Ask for a name</strong><small>Optional, self-reported</small></span></button>`:''}</div>`:''}<p id="question-reorder-hint" class="muted reorder-hint">Drag the dotted grip, or focus it and use ↑ / ↓. Move buttons also work.</p><p class="sr-only" role="status" id="question-order-status"></p><div id="editor-questions">${draft.questions.map((q,i)=>`<fieldset data-question="${i}" data-question-key="${escape(q.key||'')}" ${editStep===1?'':'disabled'}><legend>Question ${String(i+1).padStart(2,'0')}</legend><div class="question-handle-row">${questionIcon(q.kind)}<span class="muted question-kind-label">${questionTools[q.kind].label}</span><button type="button" class="quiet question-grip" aria-describedby="question-reorder-hint" aria-label="Reorder question ${i+1}" ${draft.questions.length<2?'disabled':''}>${gripIcon}</button></div><div class="question-layout"><label><span>Question text</span><input class="prompt" maxlength="180" placeholder="Ask one thing at a time" ${editStep===1?'required':''} value="${escape(q.prompt)}"></label><label class="qtype-label"><span>Answer type</span><select class="kind">${allowedKinds.map(k=>`<option value="${k}" ${q.kind===k?'selected':''}>${questionTools[k].label}</option>`).join('')}</select></label>${advancedAvailable?`<label class="required-question"><input type="checkbox" class="required-toggle" ${q.required===false?'':'checked'}> Required question</label>`:''}<label class="options-wrap" ${optionKinds.includes(q.kind)?'':'hidden'}><span>Options (two to six, one per line)</span><textarea class="options" maxlength="380">${escape(q.options)}</textarea></label>${routingAvailable?routeSelect(i):''}</div><div class="question-tools">${i>0?action('↑ Move up','up'):''}${i<draft.questions.length-1?action('↓ Move down','down'):''}${draft.questions.length<12?action('Duplicate','duplicate'):''}${draft.questions.length>1?action('Remove question','remove'):''}</div></fieldset>`).join('')}</div></section></div><aside class="studio-rail"><section class="survey-panel rail-note"><p class="eyebrow">BEFORE YOU SHARE</p><h2>Make it yours</h2><p>Mix single-choice questions, ratings and written answers. When the questions are ready, review and publish the blank survey.</p><p><small>Anyone with a published link can answer without a login. Names are not collected automatically. Only your account can see replies. Do not collect identifiable patient information.</small></p><div class="survey-actions"><button type="submit">${editStep===0?'Next: Add questions →':'Continue to review →'}</button>${editStep===1?`<button type="button" class="notebook-back" data-mode="design-step">Back to design</button>`:''}<p data-draft-status role="status">${draftReady?(draftConflict?'Another device saved a newer version.':dirty?'Changes not yet confirmed':revision?(draft.isTemplate?'Template saved to cloud':'Draft saved to cloud'):'Draft not started'):account.user?'Cloud drafts aren’t available yet. Keep this page open.':'Sign in to save drafts.'}</p>${draftReady?action('Save draft','save-draft')+'<button class="quiet" type="button" data-mode="save-copy" '+(draftConflict?'':'hidden')+'>Save as a copy</button>':''}</div></section></aside></form>`,{studio:'create',intro:'Give your survey a title, then add the questions you want people to answer.',backToList:true,focus});
  const form=panel.querySelector('form');
  const syncOptions=()=>{if(routingAvailable)for(const [i,current] of [...form.querySelectorAll('.route-picker')].entries())current.outerHTML=routeSelect(i);};
  form.oninput=e=>{remember();queueSave();if(e.target.matches('.prompt,.options'))syncOptions();};
  form.onchange=e=>{
   if(!e.target.matches('.kind'))return;
   const card=e.target.closest('fieldset'),kind=e.target.value,opts=card.querySelector('.options');
   card.querySelector('.options-wrap').hidden=!optionKinds.includes(kind);
   if(optionKinds.includes(kind)&&!opts.value)opts.value='Yes\nNo';
   card.querySelector('.question-icon').outerHTML=questionIcon(kind);
   card.querySelector('.question-kind-label').textContent=questionTools[kind].label;
   remember();queueSave();syncOptions();
  };
  if(editStep===1)bindQuestionReorder(form.querySelector('#editor-questions'));
  form.onsubmit=e=>{
   e.preventDefault();remember();
   if(editStep===0){
    if(!draft.title.trim()){notice('Enter a survey title.');return;}
    editStep=1;renderEditor(true);return;
   }
   const data=definition();
   if(!data){if(status.textContent)return;notice('Enter all questions and two to six distinct, short options for each choice question.');return;}
   renderPreview(data);
  };
 }
 function moveQuestion(from,to,focusGrip=false){
  if(from===to||to<0||to>=draft.questions.length)return;
  remember();
  const [question]=draft.questions.splice(from,1);
  draft.questions.splice(to,0,question);
  renderEditor();queueSave();
  const grip=panel.querySelectorAll('.question-grip')[to];
  if(focusGrip)grip?.focus({preventScroll:true});
  grip?.scrollIntoView({block:'nearest',behavior:'instant'});
  panel.querySelector('#question-order-status').textContent=`Question moved to position ${to+1} of ${draft.questions.length}.`;
 }
 function bindQuestionReorder(list){
  let drag=null;
  function mark(){
   if(!drag?.moved)return;
   const {clientX:x,clientY:y}=drag, b=list.getBoundingClientRect();
   let to=drag.from;
   if(x>=b.left-24&&x<=b.right+24&&y>=b.top-24&&y<=b.bottom+24){
    // Find the nearest question, including gaps. The target's final ordinal is
    // the drop position so the same action behaves identically by key or pointer.
    to=drag.cards.reduce((best,card,i)=>{
     const box=card.getBoundingClientRect(),prev=drag.cards[best].getBoundingClientRect();
     return Math.abs(y-(box.top+box.height/2))<Math.abs(y-(prev.top+prev.height/2))?i:best;
    },drag.from);
   }
   if(to!==drag.to){
    drag.cards[drag.to]?.classList.remove('drop-before','drop-after');
    if(to!==drag.from)drag.cards[to]?.classList.add(to>drag.from?'drop-after':'drop-before');
    drag.to=to;
   }
  }
  function frame(){
   if(!drag?.moved)return;
   const y=drag.clientY;
   if(y<75)window.scrollBy(0,-Math.ceil((75-y)/4));
   else if(y>innerHeight-75)window.scrollBy(0,Math.ceil((y-innerHeight+75)/4));
   mark();
   drag.raf=requestAnimationFrame(frame);
  }
  function end(commit){
   if(!drag)return;
   const d=drag;drag=null;
   cancelAnimationFrame(d.raf);
   for(const card of d.cards)card.classList.remove('is-dragging','drop-before','drop-after');
   if(commit&&d.moved)moveQuestion(d.from,d.to,true);
  }
  list.addEventListener('pointerdown',e=>{
   const grip=e.target.closest('.question-grip');if(!grip||grip.disabled||drag||!e.isPrimary||e.button!==0)return;
   const from=Number(grip.closest('[data-question]').dataset.question);
   drag={id:e.pointerId,grip,from,to:from,start:[e.clientX,e.clientY],cards:[...list.querySelectorAll('[data-question]')]};
   grip.setPointerCapture(e.pointerId);
  });
  list.addEventListener('pointermove',e=>{
   if(drag?.id!==e.pointerId)return;
   drag.clientX=e.clientX;drag.clientY=e.clientY;
   if(!drag.moved&&Math.hypot(e.clientX-drag.start[0],e.clientY-drag.start[1])>=8){
    drag.moved=true;drag.cards[drag.from].classList.add('is-dragging');frame();
   }
   mark();
  });
  list.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)end(true);});
  list.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)end(false);});
  list.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)end(false);});
  list.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&drag){end(false);return;}
   const grip=e.target.closest('.question-grip');
   if(!grip||!['ArrowUp','ArrowDown'].includes(e.key))return;
   e.preventDefault();
   const from=Number(grip.closest('[data-question]').dataset.question);
   moveQuestion(from,from+(e.key==='ArrowUp'?-1:1),true);
  });
 }
 async function renderTemplates(){
  setScreen('Survey templates',`<section id="private-template-gallery" aria-label="My private templates"></section><div class="template-grid">${surveyTemplates.map(t=>`<article class="survey-template"><div class="template-flag">${questionIcon(t.kind)}<span>${escape(t.tag)}</span></div><h2>${escape(t.title)}</h2><p>${escape(t.intro||'Create your own questions and design from a blank page.')}</p><small>${t.questions.length?t.questions.length+' editable questions':'Empty starter'}</small><button class="quiet" type="button" data-mode="use-template" data-id="${t.id}" aria-label="Use ${escape(t.title)} template">Use template <span aria-hidden="true">→</span></button></article>`).join('')}</div>`,{studio:'templates',intro:'Pick a starting point, then change any title, question or answer choice. Nothing is shared until you publish.',backToList:true,focus:true});
  const gallery=panel.querySelector('#private-template-gallery');
  await initialDrafts;
  if(!gallery.isConnected||!draftReady)return;
  try{
   const rows=(await getDrafts()).filter(row=>row.body?.isTemplate===true);
   if(!gallery.isConnected)return;
   gallery.savedTemplates=new Map(rows.map(row=>[row.id,row]));
   gallery.innerHTML=`<div class="summary-actions"><h2>My templates</h2><small>Private · shares storage with drafts</small></div>${rows.length?`<div class="template-grid">${rows.map(row=>`<article class="survey-template"><div class="template-flag">${questionIcon('text')}<span>Private template</span></div><h2>${escape(row.body.title||'Untitled template')}</h2><p>${escape(row.body.intro||'An editable questionnaire starting point.')}</p><div class="survey-actions"><button class="quiet" type="button" data-mode="use-private-template" data-id="${escape(row.id)}">Use template</button><button class="subtle" type="button" data-mode="edit-private-template" data-id="${escape(row.id)}">Edit template</button><button class="subtle" type="button" data-mode="delete-private-template" data-id="${escape(row.id)}">Delete template</button></div></article>`).join('')}</div>`:'<p class="muted">Save a template from a draft preview or an existing survey’s Share & manage page.</p>'}`;
  }catch{if(gallery.isConnected)gallery.innerHTML='<p class="muted">Private templates could not be loaded. The starter templates are still available.</p>';}
 }
 async function storeTemplate(source){
  if(!draftReady||!account.user)return;
  const body=privateTemplate(source);
  if(!body.title.trim())return;
  const saved=await account.result(account.client.rpc('save_survey_draft',{p_id:crypto.randomUUID(),p_expected:0,p_body:body}));
  if(saved!==1)throw Error('not confirmed');
  notice('Saved as a private template. Find it under Templates → My templates.');
 }
 function remember(){
  const form=panel.querySelector('#survey-editor');
  if(!form)return;
  draft.title=form.elements.title.value;draft.intro=form.elements.intro.value;
  if(routingAvailable){draft.opens=dateStamp(form.elements.opens.value);draft.closes=dateStamp(form.elements.closes.value);draft.thanks=form.elements.thanks.value;}
  draft.questions=[...form.querySelectorAll('fieldset')].map(f=>({prompt:f.querySelector('.prompt').value,kind:f.querySelector('.kind').value,options:f.querySelector('.options').value,...(advancedAvailable?{required:f.querySelector('.required-toggle').checked}:{}),...(routingAvailable?{key:f.dataset.questionKey,rule:JSON.parse(f.querySelector('.route-select').value||'null')}:{})}));
 }
 function definition(){
  const questions=draft.questions.map(q=>({prompt:q.prompt.trim(),kind:q.kind,...(optionKinds.includes(q.kind)?{options:q.options.split('\n').map(x=>x.trim()).filter(Boolean)}:{})}));
  if(!draft.title.trim()||questions.some(q=>!q.prompt||q.options&&(q.options.length<2||q.options.length>6||q.options.some(x=>x.length>60)||new Set(q.options.map(x=>x.toLowerCase())).size!==q.options.length)))return null;
  const wantsRouting=draft.questions.some(q=>q.rule)||draft.opens||draft.closes||draft.thanks?.trim();
  const contract=wantsRouting?3:draft.questions.some(q=>!legacyKinds.includes(q.kind)||q.required===false)?2:1;
  if(contract>contractVersion)return null;
  const base={title:draft.title.trim(),intro:draft.intro.trim(),contract,questions:contract>1?questions.map((q,i)=>({...q,required:draft.questions[i].required!==false})):questions};
  if(contract!==3)return base;
  if(draft.opens&&draft.closes&&draft.opens>=draft.closes){notice('Choose a closing date after the opening date.');return null;}
  const routing=[];
  for(const [i,q] of draft.questions.entries()){
   if(!q.rule){routing.push(null);continue;}
   const source=draft.questions.findIndex(item=>item.key===q.rule.source);
   const option=source>=0&&kindCanRoute(draft.questions[source])?questions[source].options.indexOf(q.rule.choice):-1;
   if(source<0||source>=i||option<0){notice('Review the rule on question '+(i+1)+'. It must use an option on an earlier single-choice question.');return null;}
   routing.push({source,option});
  }
  return {...base,routing,opens:draft.opens||null,closes:draft.closes||null,thanks:draft.thanks?.trim()||''};
 }
 function renderPreview(data){
  notice('');
  setScreen('Review & publish',`${steps(2)}<section class="survey-panel review-panel"><p class="eyebrow">READY TO SHARE</p><h2>${escape(data.title)}</h2><p>${data.questions.length} ${plural(data.questions.length,'question')} · No answers needed from you.</p><p class="muted">Publishing creates a blank survey link. Next you can share it by WhatsApp or email. Only you can see the replies.</p><div class="survey-actions"><button type="button" data-mode="publish">Publish blank survey →</button><button type="button" class="notebook-back" data-mode="questions-step">Back to questions</button>${draftReady?action('Save as private template','save-draft-template'):''}</div></section><details class="survey-preview"><summary>Preview what recipients will see</summary><div class="preview-sizes" role="group" aria-label="Preview screen size"><button class="quiet" type="button" aria-pressed="true" data-preview-size="desktop">Desktop</button><button class="quiet" type="button" aria-pressed="false" data-preview-size="phone">Phone</button></div><p class="muted">This is a read-only preview. Recipients can answer after opening your shared link.</p>${data.intro?`<p class="preview-intro">${escape(data.intro)}</p>`:''}<div class="preview-frame">${questionnaire(data,true)}</div></details>`,{studio:'create',intro:'Check your questions and get a link to send. You don’t fill anything in.',backToList:true,focus:true});
  const frame=panel.querySelector('.preview-frame'),sizes=[...panel.querySelectorAll('[data-preview-size]')];
  for(const size of sizes)size.onclick=()=>{
   frame.classList.toggle('phone-preview',size.dataset.previewSize==='phone');
   for(const button of sizes)button.setAttribute('aria-pressed',String(button===size));
  };
 }
 function renderSample(){
  const data={title:'Saturday get-together',questions:[
   {kind:'choice',prompt:'Where would you like to meet?',options:['In the park','At a café','At someone’s home']},
   {kind:'rating',prompt:'How convenient is Saturday afternoon?'},
   {kind:'text',prompt:'What else would make the day work for you?'}
  ]};
  const rows=Array.from({length:12},(_,i)=>({answers:data.questions.map((q,index)=>q.kind==='text'?`Example written reply ${i+1} (sample only).`:q.kind==='rating'?[5,4,5,3,5,4,2,4,1,5,3,4][(i+index)%12]:i<6?0:(i+index)%q.options.length)}));
  setScreen('Sample results',`${results(data,rows)}<nav class="survey-actions">${action('Design my own survey','edit')}</nav>`,{studio:'responses',backToList:true,kicker:'EXAMPLE ONLY · NO RESPONSES COLLECTED',intro:'These example answers show how your questions will look in the results dashboard.',focus:true});
 }
 function renderLibrary(){
  const box=panel.querySelector('#survey-list');
  if(!box)return;
  const matching=library.filter(s=>(!query||s.title.toLowerCase().includes(query))&&(filter==='archived'?Boolean(s.archived_at):!s.archived_at&&(filter==='all'||filter==='active'&&canReceive(s)||filter==='closed'&&(!s.open||expired(s)||s.responses>=250)||filter==='scheduled'&&s.open&&scheduled(s))));
  matching.sort((a,b)=>sorting==='title'?a.title.localeCompare(b.title):sorting==='responses'?b.responses-a.responses:String(b.created_at||'').localeCompare(String(a.created_at||'')));
  box.classList.toggle('list-view',view==='list');
  const help=responseIndex?'Open a survey to review replies, print a summary or export a CSV.':'Create a survey to start collecting replies.';
  box.innerHTML=matching.length?matching.map(s=>`<article class="result-card"><span class="status-pill ${!s.open||expired(s)||s.responses>=250?'closed':''}">${s.archived_at?'Archived':canReceive(s)?'Open to replies':s.open&&scheduled(s)?'Scheduled':s.open&&s.responses>=250?'Response limit reached':'Closed'}</span><h3>${escape(s.title)}</h3><p>${s.responses} ${plural(s.responses,'response')}${s.created_at?' · '+escape(new Date(s.created_at).toLocaleDateString()):''}</p><div class="survey-actions"><button type="button" class="quiet" data-mode="results" data-id="${escape(s.id)}">View responses</button>${responseIndex?'':`<button type="button" class="quiet" data-mode="share-survey" data-id="${escape(s.id)}">Share &amp; manage</button><button type="button" class="subtle" data-mode="duplicate-survey" data-id="${escape(s.id)}">Duplicate</button>`}</div></article>`).join(''):`<article class="empty-card"><h3>${library.length?'No matching surveys':'No published surveys yet'}</h3><p>${library.length?'Try another search or filter.':help}</p></article>`;
 }
 const dashboardArt=`<svg class="welcome-art" viewBox="0 0 520 230" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
   <defs><linearGradient id="welcome-sky" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fcf0d2" stop-opacity=".3"/><stop offset="1" stop-color="#afc4ab"/></linearGradient><linearGradient id="welcome-hill" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#88a58c"/><stop offset="1" stop-color="#4a765c"/></linearGradient><linearGradient id="welcome-board" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#dec38c"/><stop offset="1" stop-color="#936d39"/></linearGradient></defs>
   <path fill="url(#welcome-sky)" d="M0 0h520v230H0z"/><circle cx="399" cy="54" r="37" fill="#f5dc9f"/><path d="M0 199C104 198 183 135 248 125s115-35 157-40c39-4 80 13 115 20v125H0z" fill="#c3cbb5"/><path d="M0 224c92-13 131-58 217-62 91-4 139-51 209-43 34 4 58 23 94 22v89H0z" fill="url(#welcome-hill)"/><path d="M149 230c89-14 158-21 209-39 63-22 100-16 162-28v67z" fill="#4d7764"/>
   <path d="M356 195c-33-18-56-50-65-91m41 65c-19-4-43-19-44-37 27 3 37 18 44 37zm-22-34c-9-20-4-37 14-53 8 19 3 41-14 53z" fill="#5b8061" stroke="#577456" stroke-width="2"/>
   <g transform="rotate(12 392 165)"><rect x="355" y="56" width="127" height="153" rx="14" fill="#2a523f" opacity=".35"/><rect x="350" y="50" width="127" height="153" rx="14" fill="url(#welcome-board)" stroke="#a78146" stroke-width="2"/><rect x="359" y="59" width="109" height="133" rx="9" fill="#fff7df"/><path d="M396 56v-6a12 12 0 0 1 24 0v6h10v16h-43V56z" fill="#a97838" stroke="#715129" stroke-width="1.3"/>
   <path d="M380 97h13v13h-13zM380 125h13v13h-13zM380 153h13v13h-13z" fill="#729473"/><path d="m381 103 4 4 7-8m-11 32 4 4 7-8m-11 32 4 4 7-8" stroke="#fff9e7" stroke-width="2" stroke-linecap="round"/><path d="M403 103h47m-47 28h39m-39 28h43" stroke="#b9a47c" stroke-width="3" stroke-linecap="round"/>
   <path d="m459 188 39-86" stroke="#193e3e" stroke-width="9" stroke-linecap="round"/><path d="m490 119 8-17m-42 91 6-7" stroke="#bd8f47" stroke-width="5" stroke-linecap="round"/></g>
 </svg>`;
 function welcome(){
  return `<div class="studio-welcome"><div class="welcome-card">${dashboardArt}<div><p class="eyebrow">RINGBOUND · SURVEY STUDIO</p><h2>Create a new survey</h2><p>Collect feedback, run evaluations and turn responses into action.</p><div class="survey-actions studio-entry"><button type="button" class="studio-primary" data-mode="edit">Create a survey <span aria-hidden="true">→</span></button><button type="button" class="subtle small-action" data-mode="example">View an example</button></div></div></div><section aria-label="Survey overview" id="library-overview"><p class="muted">${account.user?'Loading your survey totals…':'Sign in to see survey totals.'}</p></section></div>
  <ol class="workflow-cards" aria-label="How it works"><li><b>01</b><strong>Design</strong><span>Give your survey a purpose.</span></li><li><b>02</b><strong>Add questions</strong><span>Choose what to ask.</span></li><li><b>03</b><strong>Preview</strong><span>See what recipients will see.</span></li><li><b>04</b><strong>Publish & share</strong><span>Send a blank link and gather replies.</span></li></ol>`;
 }
 async function list(responsesOnly=false,focus=false){
  notice('');
  responseIndex=responsesOnly;
  setScreen(responsesOnly?'Responses':'Survey Studio',`${responsesOnly?'':welcome()}<section id="draft-library" aria-label="Survey drafts"></section><section aria-labelledby="my-surveys-title"><div class="summary-actions"><h2 id="my-surveys-title">${responsesOnly?'Published surveys':'My surveys'}</h2></div><div id="survey-filters" class="library-filters" hidden><label>Search surveys<input id="survey-search" type="search" placeholder="Find a survey" value="${escape(query)}"></label><label>Status<select id="survey-filter" aria-label="Status"><option value="all">${managementAvailable?'Not archived':'All statuses'}</option><option value="active">Active</option><option value="closed">Closed</option>${routingAvailable?'<option value="scheduled">Scheduled</option>':''}${managementAvailable?'<option value="archived">Archived</option>':''}</select></label><label>Sort by<select id="survey-sort"><option value="recent">Newest first</option><option value="title">Title</option><option value="responses">Most responses</option></select></label><label>View<select id="survey-view" aria-label="View"><option value="cards">Cards</option><option value="list">List</option></select></label></div><div id="survey-list" class="list-grid"></div></section>`,{studio:responsesOnly?'responses':'overview',intro:responsesOnly?'Choose a published survey to review replies or export a report.':overview,backToList:responsesOnly,focus});
  const box=panel.querySelector('#survey-list');
  const isFirst=firstList;firstList=false;
  if(dirty)box.insertAdjacentHTML('beforebegin',`<p class="local-draft">Unsaved draft still open in this tab. ${action('Resume current draft','resume-local')}</p>`);
  if(!account.user){box.innerHTML='<p>Sign in through your notebook to see surveys, drafts and results.</p>';return;}
  const filters=panel.querySelector('#survey-filters');
  for(const [id,value] of [['survey-filter',filter],['survey-sort',sorting],['survey-view',view]])filters.querySelector('#'+id).value=value;
  filters.oninput=e=>{
   switch(e.target.id){case 'survey-search':query=e.target.value.trim().toLowerCase();break;case 'survey-filter':filter=e.target.value;break;case 'survey-sort':sorting=e.target.value;break;case 'survey-view':view=e.target.value;break;}
   renderLibrary();
  };
  try{
   const rows=await account.result(account.client.from('surveys').select('id,title,intro,questions,open,responses,created_at'+contractColumn).order('created_at',{ascending:false}));
   if(!box.isConnected)return;
   library=Array.isArray(rows)?rows:[];
   const total=library.reduce((sum,s)=>sum+Number(s.responses||0),0);
   const overviewBox=panel.querySelector('#library-overview');
   if(overviewBox)overviewBox.innerHTML=`<div class="stats overview-stats">${badge(library.filter(s=>!s.archived_at).length,managementAvailable?'Current surveys':'Published surveys','published')}${badge(library.filter(canReceive).length,'Active surveys','active')}${badge(total,managementAvailable?'Replies across all surveys':'Responses','responses')}</div>`;
   filters.hidden=!library.length;renderLibrary();
  }catch(error){if(box.isConnected)notice(failure(error));}
  const draftBox=panel.querySelector('#draft-library');if(!box.isConnected||!draftBox||responsesOnly)return;
  try{
   const allDrafts=await (isFirst?initialDrafts:getDrafts());
   if(!Array.isArray(allDrafts))return;
   const drafts=allDrafts.filter(row=>row.body?.isTemplate!==true);
   draftReady=true;
   if(!draftBox.isConnected||!drafts.length)return;
   draftBox.innerHTML=`<div class="summary-actions"><h2>Drafts</h2></div><div class="list-grid">${drafts.map(row=>`<article class="result-card"><span class="status-pill draft-status">Draft · Not shared</span><h3>${escape(row.body.title||'Untitled survey')}</h3><div class="survey-actions"><button class="quiet" type="button" data-mode="open-draft" data-id="${escape(row.id)}">Edit draft</button><button class="subtle" type="button" data-mode="delete-draft" data-id="${escape(row.id)}">Delete draft</button></div></article>`).join('')}</div>`;
   draftBox.savedDrafts=new Map(drafts.map(row=>[row.id,row]));
  }catch{/* The original survey workflow is usable before the optional draft migration. */}
 }
 const badge=(n,label,key)=>`<div class="stat">${studioIcon(key)}<strong class="stat-value">${n}</strong><span class="stat-label">${label}</span></div>`;
 const getSurvey=id=>account.result(account.client.from('surveys').select('id,title,intro,questions,open,responses'+contractColumn).eq('id',id).single());
 async function show(id){
  const previous=panel.firstElementChild;
  const survey=await getSurvey(id);
  let responseQuery=account.client.from('survey_answers').select(managementAvailable?'answers,submitted_at':'answers').eq('survey_id',id).limit(250);
  if(managementAvailable)responseQuery=responseQuery.order('submitted_at',{ascending:false,nullsFirst:false});
  const rows=await account.result(responseQuery);
  if(previous&&!previous.isConnected)return;
  selected=survey;allSelectedResponses=selectedResponses=rows;
  activeInvite=null;
  setScreen(survey.title,`<div class="response-report"><div id="survey-report-counts"></div><div class="report-download no-print"><button type="button" data-mode="download-pdf">Download PDF</button><small>Includes charts and up to three written replies per question.</small></div><div id="survey-report-body"></div><div class="survey-actions results-tools no-print">${action('Refresh results','refresh')}${rows.length?action('Export CSV','export-csv'):''}${action('Print report','print')}</div>${managementAvailable?`<form id="survey-date-filter" class="survey-panel no-print"><h2>Filter by response date</h2><p class="muted">Dates are in UTC. Older replies without a date are excluded only while a date filter is applied.</p><div class="report-dates"><label><span>From date</span><input type="date" name="from"></label><label><span>To date</span><input type="date" name="to"></label></div><div class="survey-actions"><button type="submit" class="quiet">Apply dates</button><button type="reset" class="subtle">Clear dates</button></div></form>`:''}<div id="survey-individuals" class="no-print"></div></div>`,{studio:'responses',kicker:'SURVEY RESPONSES',backToList:true,focus:true});
  renderOwnerReport();
  const dates=panel.querySelector('#survey-date-filter');
  if(dates){
   dates.onsubmit=e=>{
    e.preventDefault();notice('');
    const from=dates.elements.from.value,to=dates.elements.to.value;
    if(from&&to&&from>to){notice('Choose an end date on or after the start date.');return;}
    selectedResponses=filterSurveyRows(allSelectedResponses,from,to);
    renderOwnerReport(from,to);
   };
   dates.onreset=()=>{selectedResponses=allSelectedResponses;notice('');renderOwnerReport();};
  }
 }
 async function showShare(id){
  const previous=panel.firstElementChild;
  const survey=await getSurvey(id);
  if(previous&&!previous.isConnected)return;
  selected=survey;
  const shareUrl=new URL('./surveys.html',location.href);shareUrl.hash='s='+id+(survey.contract>=2?'&v='+survey.contract:'');
  const link=shareUrl.href, invite=surveyInvitation(survey,link);
  activeInvite={link,...invite};
  const sharing=!survey.archived_at&&survey.open&&survey.responses<250&&!expired(survey)?`<section class="survey-panel sharing no-print"><p class="eyebrow">READY TO SEND</p><h2>Share your blank survey</h2>${scheduled(survey)?`<p class="muted">Opens ${escape(new Date(survey.opens_at).toLocaleString())}</p>`:''}${survey.closes_at?`<p class="muted">Closes ${escape(new Date(survey.closes_at).toLocaleString())}</p>`:''}<article class="invite-card"><img src="./assets/survey-invitation-v3.jpg" alt="" width="1200" height="630"><div><h3>${escape(survey.title)}</h3>${survey.intro?`<p>${escape(survey.intro)}</p>`:''}<p class="invite-detail">${escape(invite.detail)}</p></div></article><p class="muted share-guide">Recipients can answer without a Ringbound account. Replies stay private to you.</p><div class="survey-actions invitation-actions"><a class="survey-btn" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(invite.message)}">Share via WhatsApp</a><a class="survey-btn quiet" href="mailto:?subject=${encodeURIComponent(survey.title)}&amp;body=${encodeURIComponent(invite.message)}">Share by email</a>${action('Copy illustrated email','copy-email')}${typeof navigator.share==='function'?action('More sharing options','share-native'):''}</div><p class="muted email-copy-guide">Paste the illustrated invitation into a formatted email, or use Share by email for plain text.</p><label><span>Survey link</span><input id="survey-link" readonly value="${escape(link)}"></label><div class="survey-actions">${action('Copy link','copy')}${action('Copy invitation','copy-invite')}${action('Show QR code','show-qr')}<button type="button" data-mode="close" class="subtle">Close responses</button></div><div class="qr-preview" hidden></div></section>`:'<p class="no-print">This survey is no longer accepting responses.</p>';
  setScreen(survey.title,`<div class="share-workspace">${sharing}<div class="survey-actions">${action('View responses','view-current-responses')}${draftReady?action('Save as private template','save-published-template'):''}${managementAvailable?action(survey.archived_at?'Restore survey':'Archive survey',survey.archived_at?'restore-survey':'archive-survey'):''}</div></div>`,{studio:'share',kicker:'PUBLISH & SHARE',backToList:true,focus:true});
 }
 function timeline(rows){
  const {days,undated}=surveyDayTotals(rows);
  if(!days.length){
   return `<section class="survey-panel survey-timeline"><h2>Replies over time</h2><p class="muted">${undated?'No dates recorded for these replies.':'No dated replies in this view.'}</p></section>`;
  }
  const highest=Math.max(...days.map(([,n])=>n));
  return `<section class="survey-panel survey-timeline"><h2>Replies over time</h2><p class="muted">Submission dates in UTC.${undated?' '+undated+' '+plural(undated,'reply').replace('replys','replies')+' without a date.':''}</p><ul class="bars">${days.map(([day,n])=>`<li><div class="bar-label"><span>${day}</span><span class="bar-value">${n}</span></div><div class="bar-track" aria-hidden="true"><div class="bar-fill" style="width:${(n/highest)*100}%"></div></div></li>`).join('')}</ul></section>`;
 }
 function renderOwnerReport(from='',to=''){
  const rows=selectedResponses;
  const body=panel.querySelector('#survey-report-body'),individuals=panel.querySelector('#survey-individuals');
  const r=summarizeSurvey(selected.questions,rows);
  panel.querySelector('#survey-report-counts').innerHTML=responseCounts(r);
  body.innerHTML=(from||to?`<p class="report-filter-caption">Showing dated replies ${from?'from '+escape(from):''} ${to?'through '+escape(to):''} (UTC).</p>`:'')+results(selected,rows,Boolean(from||to),r)+(managementAvailable?timeline(rows):'');
  pdfScope=from||to?('Dated replies'+(from?' from '+from:'')+(to?' through '+to:'')+' (UTC)'):'All responses';
  const pdf=panel.querySelector('.report-download');
  pdf.hidden=!rows.length;
  const exportButton=panel.querySelector('[data-mode=export-csv]');
  if(exportButton)exportButton.disabled=!rows.length;
  individuals.innerHTML=rows.length?`<section class="survey-panel individual"><h2>Individual responses</h2><p class="muted">${managementAvailable?'Dates are shown where recorded.':'Submission dates aren’t available yet.'}</p><label for="response-number">Select response</label><select id="response-number">${rows.map((row,i)=>`<option value="${i}">Response ${i+1}${surveyDay(row.submitted_at)?' · '+surveyDay(row.submitted_at):''}</option>`).join('')}</select><div id="individual-response"></div></section>`:'';
  if(rows.length){
   const picker=panel.querySelector('#response-number');picker.onchange=()=>renderIndividual(Number(picker.value));
   renderIndividual(0);
  }
 }
 function renderIndividual(i){
  const row=selectedResponses[i];
  if(!row)return;
  const target=panel.querySelector('#individual-response');
  target.innerHTML=`<dl>${selected.questions.map((q,n)=>{
   const value=responseCell(q,row.answers?.[n]);
   return `<dt>${escape(q.prompt)}</dt><dd>${value?escape(value):'No answer'}</dd>`;
  }).join('')}</dl>`;
 }
 function downloadResponses(){
  if(!selectedResponses.length)return;
  const file=new Blob([surveyCsv(selected.questions,selectedResponses,{includeDate:managementAvailable})],{type:'text/csv;charset=utf-8'});
  const href=URL.createObjectURL(file), anchor=document.createElement('a');
  anchor.href=href;
  anchor.download=(selected.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'survey')+'-responses.csv';
  anchor.click();
  setTimeout(()=>URL.revokeObjectURL(href),1500);
 }

 function responseCounts(r){
  const stat=(n,label)=>`<div class="stat"><strong class="stat-value">${n}</strong><span class="stat-label">${label}</span></div>`;
  return `<div class="stats" aria-label="Response counts">${stat(r.responses,plural(r.responses,'Response'))}${stat(r.questions,plural(r.questions,'Question'))}${stat(r.comments,r.comments===1?'Written reply':'Written replies')}</div>`;
 }
 function results(data,rows,filtered=false,summary=null){
  const r=summary||summarizeSurvey(data.questions,rows);
  return `<section aria-label="Response summary">${summary?'':responseCounts(r)}<div class="summary-actions"><h2>Response summary</h2></div>${r.responses?`<div class="charts-grid">${r.items.map(chart).join('')}</div>`:filtered?'<article class="empty-results"><h3>No replies in this date range</h3><p>Change the dates or clear the filter to see all replies.</p></article>':'<article class="empty-results"><h3>Waiting for responses</h3><p>Share your link. As people reply, refresh to see the results here.</p></article>'}</section>`;
 }
 const chartColours=['#2e6a55','#a96d47','#ad9048','#527a87','#829a69','#6b5565'];
 function donut(q){
  if(!['choice','select'].includes(q.kind)||!q.count)return '';
  let prev=0;
  const segments=q.bins.map((bin,i)=>{
   const start=prev;prev+=bin.count;
   return chartColours[i]+' '+(start/q.count*100)+'% '+(prev/q.count*100)+'%';
  });
  return `<div class="chart-donut" aria-hidden="true" style="background:conic-gradient(${segments.join(',')})"><span>${q.count}</span></div>`;
 }
 function chart(q,i){
  const head=`<p class="eyebrow">${String(i+1).padStart(2,'0')} · ${types[q.kind]}</p><h3>${escape(q.prompt)}</h3>`;
  if(q.kind==='number')return `<article class="chart-card">${head}<p class="chart-note">${q.count?'Average: '+q.mean.toLocaleString(undefined,{maximumFractionDigits:2})+' · '+q.count+' '+plural(q.count,'answer'):'No answers yet'}</p>${q.count?`<p>Range: ${Math.min(...q.values).toLocaleString()} to ${Math.max(...q.values).toLocaleString()}</p>`:''}</article>`;
  if(['text','short','date'].includes(q.kind))return `<article class="chart-card">${head}<p class="chart-note">${q.count} ${plural(q.count,'answer')}</p>${q.count?`<ul class="comments">${q.comments.map(x=>`<li>${escape(x)}</li>`).join('')}</ul>`:''}</article>`;
  const headline=q.count?(q.kind==='rating'?`Average: ${q.mean.toFixed(1)} / 5`:`${q.top.length===1?'Most selected: ':'Joint most selected: '}${q.top.map(b=>escape(b.label)).join(', ')} (${q.top[0].percent}%)`):'No answers yet';
  return `<article class="chart-card">${head}<p class="chart-note">${headline}${q.kind==='multi'?' · % of respondents who answered':''}</p>${q.kind==='rating'&&q.count?`<span class="rating-summary-stars" aria-hidden="true" style="--rating-fill:${q.mean*20}%">★★★★★<span>★★★★★</span></span>`:''}<div ${donut(q)?'class="chart-distribution"':''}><ul class="bars">${q.bins.map(b=>`<li><div class="bar-label"><span>${escape(b.label)}</span><span class="bar-value">${b.count} (${b.percent}%)</span></div><div class="bar-track" aria-hidden="true"><div class="bar-fill ${q.top.includes(b)?'highlight':''}" style="width:${b.percent}%;${['choice','select'].includes(q.kind)?'background:'+chartColours[q.bins.indexOf(b)]:''}"></div></div></li>`).join('')}</ul>${donut(q)}</div></article>`;
 }
 listBack.onclick=async()=>{
  remember();
  await flushDraft();
  if(dirty&&!confirm('Your latest edits are not saved. Leave them in this tab and go back?'))return;
  list(document.body.dataset.studioScreen==='responses'&&!panel.querySelector('#survey-list'),true);
 };
 async function handleOwnerAction(e){
  const button=e.target.closest('button[data-mode]');if(!button)return;
  const {mode}=button.dataset;
  if(button.closest('#studio-navigation')){
   if(button.getAttribute('aria-current')==='page')return;
   remember();await flushDraft();
   if(dirty&&mode!=='edit'&&document.body.dataset.studioScreen==='create'&&!confirm('Your latest edits are not saved. Leave them in this tab and continue?'))return;
  }
  if(mode==='overview'||mode==='response-index'){await list(mode==='response-index',true);return;}
  if(mode==='edit'){await initialDrafts;startDraft();return;}
  if(mode==='resume-local'){renderEditor(true);return;}
  if(mode==='design-step'||mode==='questions-step'){remember();editStep=mode==='design-step'?0:1;renderEditor(true);return;}
  if(mode==='save-draft'){remember();dirty=true;flushDraft();return;}
  if(mode==='save-copy'){draftId=null;revision=0;draftConflict=false;button.hidden=true;queueSave();return;}
  if(mode==='open-draft'){
   const row=panel.querySelector('#draft-library')?.savedDrafts?.get(button.dataset.id);
   if(row)startDraft(structuredClone(row.body),row.id,row.revision);
   return;
  }
  if(mode==='duplicate-survey'){
   const s=library.find(x=>x.id===button.dataset.id);
   if(s){
    const qs=s.questions.map(q=>({...q,key:crypto.randomUUID(),options:q.options?.join('\n')||''}));
    if(routingAvailable)for(const [i,r] of (s.routing||[]).entries())if(r)qs[i].rule={source:qs[r.source].key,choice:s.questions[r.source].options[r.option]};
    if(startDraft({title:(s.title+' (copy)').slice(0,120),intro:s.intro,questions:qs,thanks:s.thank_you||''}))queueSave();
   }
   return;
  }
  if(mode==='list'){remember();list();return;}
  if(mode==='example'){renderSample();return;}
  if(mode==='templates'){renderTemplates();return;}
  if(mode==='use-private-template'||mode==='edit-private-template'){
   const row=panel.querySelector('#private-template-gallery')?.savedTemplates?.get(button.dataset.id);
   if(!row)return;
   if(mode==='edit-private-template')startDraft(structuredClone(row.body),row.id,row.revision);
   else if(startDraft(editableTemplateCopy(row.body)))queueSave();
   return;
  }
  if(mode==='use-template'){
   await initialDrafts;
   const preset=templateDraft(button.dataset.id);
   if(preset&&startDraft(preset)&&preset.title)queueSave();
   return;
  }
  if(mode==='quick-yes-no'||mode==='quick-name'){
   if(mode==='quick-name'&&!advancedAvailable)return;
   remember();
   const named=mode==='quick-name';
   const duplicate=named?draft.questions.findIndex(q=>q.kind==='short'&&q.prompt.trim().toLowerCase()==='your name'):-1;
   if(duplicate>=0){panel.querySelectorAll('.prompt')[duplicate]?.focus();return;}
   const starter=draft.questions.length===1&&!draft.questions[0].prompt.trim()&&!draft.questions[0].rule&&draft.questions[0].kind==='choice'&&draft.questions[0].options.trim()==='Yes\nNo';
   if(!starter&&draft.questions.length>=12)return;
   const question={kind:named?'short':'choice',prompt:named?'Your name':'',options:named?'':'Yes\nNo',required:!named,key:starter?draft.questions[0].key:crypto.randomUUID()};
   if(starter)draft.questions[0]=question;else draft.questions.push(question);
   renderEditor();queueSave();
   panel.querySelectorAll('.prompt')[draft.questions.length-1]?.focus();
   if(named)notice('Added an optional name question. Respondents can answer without signing in.');
   return;
  }
  if(['add','remove','up','down','duplicate'].includes(mode)){
   remember();const question=button.closest('[data-question]');const i=Number(question?.dataset.question);let focus=i;
   if(mode==='add'){
    const kind=button.dataset.kind;
    if(!Object.hasOwn(questionTools,kind)||draft.questions.length>=12)return;
    draft.questions.push({prompt:'',kind,options:optionKinds.includes(kind)?'Yes\nNo':''});focus=draft.questions.length-1;
   }
   else if(mode==='remove'){draft.questions.splice(i,1);focus=Math.min(i,draft.questions.length-1);}
   else if(mode==='duplicate'){draft.questions.splice(i+1,0,{...draft.questions[i],key:crypto.randomUUID()});focus=i+1;}
   else{moveQuestion(i,i+(mode==='up'?-1:1),true);return;}
   renderEditor();queueSave();panel.querySelectorAll('.prompt')[focus]?.focus();return;
  }
  if(mode==='copy-email'){
   const invite=activeInvite;if(!invite)return;
   const {html,text}=surveyInvitationEmail(selected,invite.link);
   try{
    if(!navigator.clipboard?.write||typeof ClipboardItem==='undefined')throw Error('Clipboard unavailable');
    await navigator.clipboard.write([new ClipboardItem({
     'text/html':new Blob([html],{type:'text/html'}),
     'text/plain':new Blob([text],{type:'text/plain'})
    })]);
    notice('Invitation copied. Paste it into a formatted email. Some email apps may hide the picture.');
   }catch{notice('This browser couldn’t copy a formatted email. Use Share by email or Copy invitation instead.');}
   return;
  }
  if(mode==='copy'||mode==='copy-invite'){
   const link=panel.querySelector('#survey-link');
   const value=mode==='copy'?link?.value:activeInvite?.message;
   if(!value)return;
   const fallback=()=>{
    if(mode==='copy'){link.select();notice('Select and copy the link above.');return;}
    const box=panel.querySelector('#invitation-copy')||document.createElement('textarea');
    box.id='invitation-copy';box.readOnly=true;box.setAttribute('aria-label','Invitation to copy');box.value=value;
    if(!box.isConnected)panel.querySelector('.sharing').append(box);
    box.focus();box.select();notice('Select and copy the invitation.');
   };
   if(navigator.clipboard)navigator.clipboard.writeText(value).then(()=>notice(mode==='copy'?'Link copied.':'Invitation copied.'),fallback);
   else fallback();
   return;
  }
  if(mode==='share-native'){
   const invite=activeInvite;if(!invite||typeof navigator.share!=='function')return;
   navigator.share({title:selected.title,text:invite.text,url:invite.link}).catch(err=>{if(err.name!=='AbortError')notice('Device sharing is unavailable. Use WhatsApp, email or Copy link.');});
   return;
  }
  if(mode==='show-qr'){
   const preview=panel.querySelector('.qr-preview'),invite=activeInvite;
   if(!preview||!invite)return;
   if(!preview.hidden){preview.hidden=true;button.textContent='Show QR code';return;}
   button.disabled=true;
   try{
    const {drawSurveyQr}=await import('./survey-qr.js?v=0.4.383');
    if(!preview.isConnected||activeInvite!==invite)return;
    if(!preview.firstChild){
     const canvas=document.createElement('canvas');
     canvas.setAttribute('role','img');canvas.setAttribute('aria-label','QR code for the public survey link');
     drawSurveyQr(canvas,invite.link);
     const save=document.createElement('a');
     save.className='survey-btn quiet';save.textContent='Download QR image';
     save.download='unbound-survey-qr.png';save.href=canvas.toDataURL('image/png');
     preview.append(canvas,save);
    }
    preview.hidden=false;button.textContent='Hide QR code';
   }catch{notice('Could not make the QR code. You can still copy the link.');}
   finally{button.disabled=false;}
   return;
  }
  if(mode==='download-pdf'){
   if(!selectedResponses.length)return;
   const title=selected.title,scope=pdfScope,summary=summarizeSurvey(selected.questions,selectedResponses);
   button.disabled=true;button.textContent='Preparing PDF…';
   try{
    const {surveyReportPdf}=await import('./survey-report-pdf.js?v=0.4.383');
    const file=await surveyReportPdf({title,summary,scope});
    if(!button.isConnected)return;
    const href=URL.createObjectURL(file),anchor=document.createElement('a');
    anchor.href=href;
    anchor.download=(title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'').slice(0,70)||'survey')+'-evaluation.pdf';
    document.body.append(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
   }catch{if(button.isConnected)notice('Could not download the PDF. You can still use Print report.');}
   finally{button.disabled=false;button.textContent='Download PDF';}
   return;
  }
  if(mode==='export-csv'){downloadResponses();return;}
  if(mode==='print'){window.print();return;}
  operation(button,async()=>{
   if(mode==='publish'){
    if(!account.user){notice('Sign in to Ringbound before publishing. Your preview is not a shared survey.');return;}
    const data=definition();
    if(!confirm('Publish this survey? Anyone with its link can read the questions and respond. Your notebook and survey results will stay private. The published questions cannot be changed.'))return;
    await flushDraft();
    const args={p_title:data.title,p_intro:data.intro,p_questions:data.questions};
    if(data.contract===3)Object.assign(args,{p_routing:data.routing,p_opens_at:data.opens,p_closes_at:data.closes,p_thank_you:data.thanks});
    const id=await account.result(account.client.rpc('create_survey'+(data.contract>1?'_v'+data.contract:''),args));
    dirty=false;
    try{await showShare(id);}catch{await list();notice('Survey published. Open it from My surveys to get the link.');}
   }else if(mode==='archive-survey'||mode==='restore-survey'){
    if(!managementAvailable||!selected)return;
    const archive=mode==='archive-survey',target=selected.id;
    if(!confirm(archive?'Archive this survey? The public link will close, and replies will be kept.':'Restore this survey to the list? It will stay closed to new replies.'))return;
    if(!await account.result(account.client.rpc('set_survey_archived',{p_id:target,p_archived:archive})))throw Error('not confirmed');
    await showShare(target);
    notice(archive?'Survey archived. Find it using the Archived filter.':'Survey restored. It is still closed to new replies.');
   }else if(mode==='save-draft-template'){
    if(definition())await storeTemplate(draft);
   }else if(mode==='save-published-template'){
    if(selected)await storeTemplate(selected);
   }else if(mode==='delete-private-template'){
    const row=panel.querySelector('#private-template-gallery')?.savedTemplates?.get(button.dataset.id);
    if(row&&confirm('Delete this private template? Surveys, drafts made from it, and replies will not change.')){
     if(!await account.result(account.client.rpc('delete_survey_draft',{p_id:row.id,p_expected:row.revision}))){notice('The template changed on another device. Open Templates again before deleting.');return;}
     if(draftId===row.id){draftId=null;revision=0;draft=fresh();dirty=false;draftConflict=false;}
     await renderTemplates();
    }
   }else if(mode==='delete-draft'){
    const row=panel.querySelector('#draft-library')?.savedDrafts?.get(button.dataset.id);
    if(row&&confirm('Delete this private draft? Published surveys and their replies will not change.')){
     if(!await account.result(account.client.rpc('delete_survey_draft',{p_id:row.id,p_expected:row.revision}))){notice('The draft changed on another device. Refresh before deleting.');return;}
     if(draftId===row.id){draftId=null;revision=0;draft=fresh();dirty=false;draftConflict=false;}
     await list();
    }
   }else if(mode==='results')await show(button.dataset.id);
   else if(mode==='share-survey')await showShare(button.dataset.id);
   else if(mode==='view-current-responses'||mode==='refresh')await show(selected.id);
   else if(mode==='close'&&confirm('Close this survey to new responses? Existing responses will remain available.')){
    if(!await account.result(account.client.rpc('close_survey',{p_id:selected.id})))throw Error('not confirmed');
    await showShare(selected.id);
   }
  });
 }
 panel.onclick=handleOwnerAction;studioNavigation.onclick=handleOwnerAction;
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
 await list();
}
