const panel=document.querySelector('#survey-content');
const status=document.querySelector('#survey-status');
const heading=document.querySelector('h1');
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeId=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const notice=s=>{status.textContent=s;};
const action=(label,mode)=>`<button type="button" class="quiet" data-mode="${mode}">${label}</button>`;
const back='<a href="./" class="survey-btn quiet">Back to Unbound</a>';
const labels=q=>q.kind==='rating'?['1','2','3','4','5']:q.options;
const onlineOnly='Could not reach Unbound Surveys. Check your connection and try again.';
const {accountConfig}=await import('./account-config.js');
function failure(error){
 if(error?.code==='PGRST202'||error?.code==='42P01'||error?.code==='PGRST205')return 'Sharing is not enabled on this Unbound environment yet. You can still design and preview a survey.';
 if(error?.message==='survey_unavailable')return 'This survey is closed, full or unavailable.';
 if(error?.message==='survey_limit')return 'This account has reached the 20-survey limit.';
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
function questionnaire(data,preview){
 return `<p class="muted">${escape(data.intro)}</p><form id="questionnaire">${data.questions.map((q,i)=>`<fieldset><legend>${i+1}. ${escape(q.prompt)}</legend>${q.kind==='text'?`<label><span class="muted">Your answer</span><textarea required maxlength="500" name="q${i}"></textarea></label>`:`<div class="option-list ${q.kind==='rating'?'rating':''}">${labels(q).map((l,n)=>`<label><input required type="radio" name="q${i}" value="${q.kind==='rating'?n+1:n}">${escape(l)}</label>`).join('')}</div>${q.kind==='rating'?'<small>1 is lowest · 5 is highest</small>':''}`}</fieldset>`).join('')}<button>${preview?'Try submitting':'Send response'}</button></form>`;
}
function setScreen(title,markup){heading.textContent=title;panel.innerHTML=markup;}
const shared=new URLSearchParams(location.hash.slice(1)).get('s');
if(shared!==null){
 // The respondent never imports the account module, sends a stored login
 // session, or puts the link's identifier in the site's server access logs.
 setScreen('Opening survey…','');
 const receipt=crypto.randomUUID();
 try{
  const data=safeId.test(shared)?await call('read_shared_survey',{p_id:shared}):null;
  if(!data)setScreen('Survey unavailable','<p>This link is invalid or the survey is no longer accepting replies.</p>');
  else{
   setScreen(data.title,`<p class="eyebrow">NO ACCOUNT REQUIRED · ANSWERS GO TO THE SURVEY OWNER</p>${questionnaire(data,false)}`);
   panel.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const values=new FormData(e.currentTarget);
    const answers=data.questions.map((q,i)=>q.kind==='text'?String(values.get('q'+i)).trim():Number(values.get('q'+i)));
    if(answers.some(x=>x==='')){notice('Please answer every question.');return;}
    operation(e.submitter,async()=>{
     if(!await call('submit_survey',{p_id:shared,p_receipt:receipt,p_answers:answers}))throw Error('not confirmed');
     setScreen('Thank you!', '<article>Your response was sent to the survey owner.</article>');
    });
   };
  }
 }catch(error){setScreen('Survey unavailable','');notice(failure(error));}
}else{
 account=await import('./accounts.js');
 const draft={title:'',intro:'',questions:[{prompt:'',kind:'choice',options:'Yes\nNo'}]};
 let selected=null;
 function renderEditor(){
  notice('');
  setScreen('Design a survey',`<nav class="survey-actions">${back} ${action('My surveys','list')}</nav><form id="survey-editor"><section class="survey-panel"><label><span>Survey title</span><input maxlength="120" name="title" required value="${escape(draft.title)}"></label><label><span>Introduction (optional)</span><textarea maxlength="600" name="intro">${escape(draft.intro)}</textarea></label><p class="muted">Anyone with the published link can answer. Only your account can see results. Avoid requesting sensitive personal information.</p></section><div id="editor-questions">${draft.questions.map((q,i)=>`<fieldset data-question="${i}"><legend>Question ${i+1}</legend><label><span>Question text</span><input class="prompt" maxlength="180" required value="${escape(q.prompt)}"></label><label><span>Answer type</span><select class="kind"><option value="choice" ${q.kind==='choice'?'selected':''}>Single choice</option><option value="rating" ${q.kind==='rating'?'selected':''}>Rating from 1 to 5</option><option value="text" ${q.kind==='text'?'selected':''}>Written answer</option></select></label><label class="options-wrap" ${q.kind==='choice'?'':'hidden'}><span>Options (two to six, one per line)</span><textarea class="options" maxlength="380">${escape(q.options)}</textarea></label>${draft.questions.length>1?action('Remove question','remove'):''}</fieldset>`).join('')}</div><div class="survey-actions">${draft.questions.length<12?action('Add question','add'):''}<button type="submit">Preview survey</button></div></form>`);
  const form=panel.querySelector('form');
  form.onchange=e=>{if(e.target.className==='kind')e.target.closest('fieldset').querySelector('.options-wrap').hidden=e.target.value!=='choice';};
  form.onsubmit=e=>{
   e.preventDefault();remember();
   const data=definition();
   if(!data){notice('Enter all questions and two to six distinct, short options for each choice question.');return;}
   renderPreview(data);
  };
 }
 function remember(){
  const form=panel.querySelector('#survey-editor');
  if(!form)return;
  draft.title=form.elements.title.value;draft.intro=form.elements.intro.value;
  draft.questions=[...form.querySelectorAll('fieldset')].map(f=>({prompt:f.querySelector('.prompt').value,kind:f.querySelector('.kind').value,options:f.querySelector('.options').value}));
 }
 function definition(){
  const questions=draft.questions.map(q=>({prompt:q.prompt.trim(),kind:q.kind,...(q.kind==='choice'?{options:q.options.split('\n').map(x=>x.trim()).filter(Boolean)}:{})}));
  if(!draft.title.trim()||questions.some(q=>!q.prompt||q.options&&(q.options.length<2||q.options.length>6||q.options.some(x=>x.length>60)||new Set(q.options.map(x=>x.toLowerCase())).size!==q.options.length)))return null;
  return {title:draft.title.trim(),intro:draft.intro.trim(),questions};
 }
 function renderPreview(data){
  notice('');
  setScreen(data.title,`<nav class="survey-actions">${action('Back to design','edit')}<button type="button" data-mode="publish">Publish survey</button></nav><p class="eyebrow">RESPONDENT PREVIEW · TEST ANSWERS ARE NOT SAVED</p>${questionnaire(data,true)}`);
  panel.querySelector('form').onsubmit=e=>{e.preventDefault();notice('Preview only. Nothing was sent.');};
 }
 async function list(){
  notice('');
  setScreen('Surveys',`<nav class="survey-actions">${back}<button type="button" data-mode="edit">Design a survey</button></nav><p class="muted">Collect feedback by link and see answers as charts.</p><div id="survey-list"></div>`);
  if(!account.user){notice('Open Unbound and sign in to publish surveys and see responses. You can design and preview without signing in.');return;}
  const box=panel.querySelector('#survey-list');
  try{
   const rows=await account.result(account.client.from('surveys').select('id,title,intro,questions,open,responses,created_at').order('created_at',{ascending:false}));
   if(!box.isConnected)return;
   box.innerHTML=rows.length?rows.map(s=>`<article><h2>${escape(s.title)}</h2><p>${s.responses} ${s.responses===1?'response':'responses'} · ${s.open&&s.responses<250?'Accepting responses':s.open?'Response limit reached':'Closed'}</p><button type="button" class="quiet" data-mode="results" data-id="${escape(s.id)}">Share and see results</button></article>`).join(''):'<article>No published surveys yet.</article>';
  }catch(error){if(box.isConnected)notice(failure(error));}
 }
 async function show(id){
  const survey=await account.result(account.client.from('surveys').select('id,title,intro,questions,open,responses').eq('id',id).single());
  const rows=await account.result(account.client.from('survey_answers').select('answers').eq('survey_id',id).limit(250));
  selected=survey;
  const shareUrl=new URL('./surveys.html',location.href);shareUrl.hash='s='+id;
  const link=shareUrl.href;
  setScreen(survey.title,`<nav class="survey-actions">${action('Back to my surveys','list')}</nav>${survey.open&&survey.responses<250?`<section class="survey-panel"><h2>Share your survey</h2><p class="muted">Anyone with this link can answer without signing in. Results stay private to your account.</p><label><span>Survey link</span><input id="survey-link" readonly value="${escape(link)}"></label><div class="survey-actions">${action('Copy link','copy')}<a class="survey-btn quiet" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(survey.title+' '+link)}">WhatsApp</a><a class="survey-btn quiet" href="mailto:?subject=${encodeURIComponent(survey.title)}&amp;body=${encodeURIComponent(link)}">Email</a>${action('Close responses','close')}</div></section>`:'<p>This survey is no longer accepting responses.</p>'}<p class="eyebrow">PRIVATE RESULTS</p><p>${rows.length} ${rows.length===1?'response':'responses'}</p><div class="survey-actions">${action('Refresh results','refresh')}</div>${survey.questions.map((q,i)=>chart(q,i,rows)).join('')}`);
 }
 function chart(q,i,rows){
  if(!rows.length)return '';
  const values=rows.map(row=>row.answers[i]);
  if(q.kind==='text')return `<article><h2>${escape(q.prompt)}</h2><ul class="comments">${values.map(x=>`<li>${escape(x)}</li>`).join('')}</ul></article>`;
  return `<article><h2>${escape(q.prompt)}</h2>${q.kind==='rating'?`<p class="muted">Average: ${(values.reduce((a,b)=>a+b,0)/values.length).toFixed(1)} / 5</p>`:''}<ul class="bars">${labels(q).map((l,n)=>{const count=values.filter(x=>x===(q.kind==='rating'?n+1:n)).length;return `<li><div><span>${escape(l)}</span><span>${count} (${Math.round(count/values.length*100)}%)</span></div><meter aria-hidden="true" value="${count}" min="0" max="${values.length}"></meter></li>`;}).join('')}</ul></article>`;
 }
 panel.onclick=e=>{
  const button=e.target.closest('button[data-mode]');if(!button)return;
  const {mode}=button.dataset;
  if(mode==='edit'){renderEditor();return;}
  if(mode==='list'){remember();list();return;}
  if(mode==='add'||mode==='remove'){
   remember();
   if(mode==='add')draft.questions.push({prompt:'',kind:'rating',options:''});
   else draft.questions.splice(Number(button.closest('fieldset').dataset.question),1);
   renderEditor();
   panel.querySelectorAll('.prompt')[mode==='add'?draft.questions.length-1:0]?.focus();return;
  }
  if(mode==='copy'){
   const link=panel.querySelector('#survey-link');navigator.clipboard?.writeText(link.value).then(()=>notice('Link copied.'),()=>{link.select();notice('Select and copy the link above.');});if(!navigator.clipboard){link.select();notice('Select and copy the link above.');}return;
  }
  operation(button,async()=>{
   if(mode==='publish'){
    if(!account.user){notice('Sign in to Unbound before publishing. Your preview is not a shared survey.');return;}
    const data=definition();
    if(!confirm('Publish this survey? Anyone with its link can read the questions and respond. Your notebook and survey results will stay private. The published questions cannot be changed.'))return;
    const id=await account.result(account.client.rpc('create_survey',{p_title:data.title,p_intro:data.intro,p_questions:data.questions}));
    await show(id);
   }else if(mode==='results')await show(button.dataset.id);
   else if(mode==='refresh')await show(selected.id);
   else if(mode==='close'&&confirm('Close this survey to new responses? Existing responses will remain available.')){
    if(!await account.result(account.client.rpc('close_survey',{p_id:selected.id})))throw Error('not confirmed');
    await show(selected.id);
   }
  });
 };
 await list();
}
