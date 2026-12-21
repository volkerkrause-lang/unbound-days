import { extraResources } from './savings-finder-extras.js?v=0.4.333';
import { aiModes, savingsPrompt, parseSavingsAI, opportunityKey, canonicalOpportunityUrl } from './savings-ai.js?v=0.4.333';
import { getPersonalAIProvider, personalAIProviders, personalAIOptions, setPersonalAIProvider } from './personal-ai.js?v=0.4.333';
import { checkedOn, groups, profileFlags, resources } from './savings-finder-data.js?v=0.4.333';

const groupIcons={
 bills:'M4 3h16v18H4zM8 7h8M8 11h5M8 15h8', ai:'M12 2l2.3 7.7L22 12l-7.7 2.3L12 22l-2.3-7.7L2 12l7.7-2.3z',
 free:'M3 8h18v13H3zM12 8v13M3 12h18M12 8c-8 0-6-7-2-4l2 4zm0 0c8 0 6-7 2-4z',
 cards:'M3 6h18v12H3zM3 10h18M7 14h4',
 claims:'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4',
 student:'M2 9l10-5 10 5-10 5zM6 11v5a8 8 0 0 0 12 0v-5m4-2v7',
 research:'M4 5h16v12H9l-5 4zM8 9h8m-8 4h6',
 testing:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4m-9 4v10',
 star:'m12 3 2.6 5.6 6.2.8-4.5 4.4 1.1 6.2-5.4-3-5.4 3 1-6.2-4.5-4.4 6.2-.8z',
 arrow:'M13 5h6v6m0-6L9 15m7-1v5H5V8h5'
};
const icon=(id)=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${groupIcons[id]}"/></svg>`;
const profileKey=id=>'savings:profile:'+id;
const savedKey=id=>'savings:shortlist:'+id;
const tokens=text=>String(text).toLocaleLowerCase('en-GB').trim().split(/\s+/u).filter(Boolean);
export function matchesProfile(card,profile){
 const yes=flag=>profile[flag]===true||(flag==='age60'&&(profile.pension===true||Number(profile.age)>=60));
 if(card.id==='oyster60'&&profile.pension===true)return false;
 return (card.requires||[]).every(yes);
}

const dir=[...resources,...extraResources];
const groupNames={...Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v[0]])),bills:'Reduce My Bills'};
const tiles=[
 ['cards','sage','Discounts & Memberships','Make the most of cards you already hold.','cards'],
 ['free','amber','Freebies & Experiences','Find local giveaways and days out.','free'],
 ['research','blue','Earn Extra Money','Find research and paid testing.','research'],
 ['bills','plum','Reduce My Bills','Review what you pay regularly.','bills'],
 ['claims','gold','Benefits & Entitlements','Find out what you can check or claim.','claims'],
 ['ai','rose','Discover with AI','Ask your preferred AI to look further.','ai']
];
const labels={age:'Age',location:'Town or borough',postcode:'Postcode (optional)',employment:'Employment status',profession:'Profession',membership:'Other cards or memberships',interests:'Interests and hobbies',household:'Household circumstances',transport:'Transport habits',retirement:'Retirement status'};
const key=(type,id)=>'savings:'+type+':'+id;
const dateStr=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const pounds=pence=>new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP'}).format(pence/100);
const toPence=s=>/^\d{1,6}(?:\.\d{1,2})?$/u.test(String(s))?Math.round(Number(s)*100):NaN;
const validDay=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/u.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const isExpired=(card,today=dateStr())=>validDay(card.expiry)&&card.expiry<today;
const readJSON=(value,fallback)=>{try{return JSON.parse(value)??fallback;}catch{return fallback;}};
export function trackerTotals(history,today=dateStr()){
 const good=history.filter(h=>h&&Number.isSafeInteger(h.pence)&&h.pence>0&&validDay(h.date)&&h.date<=today);
 const year=good.filter(h=>h.date.slice(0,4)===today.slice(0,4));
 const savings=year.filter(h=>h.kind==='saving');
 return {
  month:savings.filter(h=>h.date.slice(0,7)===today.slice(0,7)).reduce((n,h)=>n+h.pence,0),
  year:savings.reduce((n,h)=>n+h.pence,0),
  earnings:year.filter(h=>h.kind==='income').reduce((n,h)=>n+h.pence,0),
  categories:savings.reduce((tot,h)=>({...tot,[h.group]:(tot[h.group]||0)+h.pence}),{})
 };
}

export function createSavingsFinder({entries,saveEntries,render,toast,scope,esc,canEdit,onSchedule,onDictate}){
 let account,category='home',query='',personalised=false,profileOpen=false,busy=false,edit=null,undo=null, aiMode='savings',request='',prompt='',pending=[],aiStatus='',includeProfile=false,surprise='';
 const row=(t,id)=>entries()[key(t,id)];
 const saved=id=>row('shortlist',id)==='yes';
 const flagLabels={...profileFlags,extraIncome:'I’m interested in earning extra income'};
 const allowed=['home','all','saved','nearby','new','quick','tracker','ai',...Object.keys(groupNames)];
 const fields=()=>Object.fromEntries(Object.keys(labels).map(id=>[id,String(row('detail',id)||'')]));
 const profile=()=>({...fields(),...Object.fromEntries(Object.keys(flagLabels).map(id=>[id,row('profile',id)==='yes']))});
 const allCards=()=>[...dir,...Object.entries(entries()).filter(([k])=>k.startsWith('savings:opportunity:')).flatMap(([,v])=>{
  const c=readJSON(v,null);
  return c&&typeof c.id==='string'&&/^[a-z0-9-]+$/u.test(c.id)&&c.imported&&Object.hasOwn(groupNames,c.group)&&canonicalOpportunityUrl(c.url)?[c]:[];
 })];
 const activeCards=()=>allCards().filter(c=>!['dismissed','deleted'].includes(row('status',c.id)));
 function resetScope(){
  const now=scope();if(now===account)return;
  account=now;category='home';query='';personalised=false;profileOpen=false;edit=null;undo=null;aiMode='savings';request='';prompt='';pending=[];aiStatus='';includeProfile=false;surprise='';
 }
 const hasProfile=()=>Object.values(profile()).some(Boolean);
 function nearby(c,p){
  const place=tokens(p.location).filter(s=>s.length>2);
  const hay=(c.title+' '+(c.location||'')).toLowerCase();
  return (p.greenwich&&c.requires?.includes('greenwich'))||(p.london&&/\blondon\b/u.test(hay))||place.some(s=>hay.includes(s))||!!(p.postcode&&c.location&&c.location.toLowerCase().includes(p.postcode.toLowerCase().split(' ')[0]));
 }
 function ranked(cards,p){
  const interests=tokens([p.interests,p.transport,p.profession,p.membership,p.household,p.employment,p.retirement].join(' ')).filter(s=>s.length>3);
  const score=c=>{
   const hay=[c.title,c.summary,c.terms,c.location].join(' ').toLowerCase();
   return ((c.requires||[]).length&&matchesProfile(c,p)?10:0)+(nearby(c,p)?7:0)+interests.filter(x=>hay.includes(x)).length*4+(p.extraIncome&&['research','testing'].includes(c.group)?4:0);
  };
  return [...cards].sort((a,b)=>score(b)-score(a));
 }
 function selected(){
  const p=profile(),words=tokens(query);
  const show=activeCards().filter(c=>{
   if(category==='saved'&&!saved(c.id))return false;
   if(category==='nearby'&&!nearby(c,p)&&!(!p.location&&!p.postcode&&(c.requires||[]).includes('greenwich')))return false;
   if(category==='new'&&(!c.imported||isExpired(c)))return false;
   if(category==='quick'&&(isExpired(c)||!['free','claims','bills'].includes(c.group)))return false;
   if(Object.hasOwn(groupNames,category)&&!(category==='cards'&&c.group==='student')&&!(category==='research'&&c.group==='testing')&&c.group!==category)return false;
   if(personalised&&category!=='saved'&&!matchesProfile(c,p))return false;
   return words.every(word=>[c.title,c.provider,c.badge,c.summary,c.terms,c.location,groupNames[c.group]].join(' ').toLowerCase().includes(word));
  });
  if(category==='new')return show.sort((a,b)=>String(b.addedOn||'').localeCompare(String(a.addedOn||'')));
  if(category==='home'&&!query){
   const live=show.filter(c=>!isExpired(c)&&matchesProfile(c,p));
   const best=ranked(live,p).slice(0,6);
   return best.length?best:ranked(show.filter(c=>!isExpired(c)),p).slice(0,6);
  }
  return show;
 }
 function editMarkup(c){
  if(edit?.id!==c.id)return '';
  const last=edit.kind==='opportunity'?c:edit.record||{};
  if(edit.kind==='opportunity')return `<div class="sf-edit-grid"><label>Title<input data-sf-edit-field="title" maxlength="140" value="${esc(c.title)}"></label><label>Expiry date<input type="date" data-sf-edit-field="expiry" value="${esc(c.expiry||'')}"></label><label>Estimated potential (£)<input inputmode="decimal" data-sf-edit-field="potential" value="${esc(c.potential??'')}"></label><button type="button" data-savings-commit-edit>Save changes</button><button type="button" data-savings-cancel>Cancel</button></div>`;
  return `<div class="sf-edit-grid" data-sf-record-form><label>Actual amount (£)<input data-sf-actual inputmode="decimal" value="${Number.isSafeInteger(last.pence)?last.pence/100:''}"></label><label>Date<input type="date" data-sf-actual-date value="${esc(last.date||dateStr())}"></label><label>Type<select data-sf-actual-kind><option value="saving">Saving</option><option value="income" ${(last.kind||(['research','testing'].includes(c.group)?'income':'saving'))==='income'?'selected':''}>Income</option></select></label><button type="button" data-savings-commit-actual>Record amount</button><button type="button" data-savings-cancel>Cancel</button></div>`;
 }
 function cardMarkup(c){
  const marked=saved(c.id),status=row('status',c.id),checked=row('verified',c.id),expired=isExpired(c);
  const verify=expired?'Expired':checked?'Checked by you':c.imported?'Unverified AI suggestion':'Official guide';
  const id=esc(c.id),title=esc(c.title);
  return `<article class="sf-card" data-savings-card="${id}" data-savings-group="${esc(c.group)}"><header><span class="sf-card-icon">${icon(c.group)}</span><small>${esc(c.badge||groupNames[c.group])}</small><button type="button" class="sf-save" data-savings-save="${id}" aria-label="${marked?'Remove from shortlist':'Save to shortlist'}: ${title}" aria-pressed="${marked}" ${canEdit()?'':'disabled'}>${icon('star')}</button></header><h3>${title}</h3>
  <div class="sf-status"><span class="sf-tag" data-tone="${expired?'expired':checked?'verified':c.imported?'unverified':'official'}">${verify}</span>${status==='claimed'?'<span class="sf-tag">Claimed</span>':''}${c.location?`<small>${esc(c.location)}</small>`:''}</div>
  <p>${esc(c.summary)}</p>${c.relevance?`<p class="sf-terms">${esc(c.relevance)}</p>`:''}<p class="sf-terms">${esc(c.terms)}</p>
  ${c.potential!=null?`<p class="sf-terms">Potential: ${pounds(Math.round(Number(c.potential)*100))} (estimate)</p>`:''}
  <div class="sf-actions"><a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">Visit website ${icon('arrow')}</a><details class="sf-overflow"><summary aria-label="More options for ${title}">•••</summary><p class="sf-terms">${c.provider?esc(c.provider):''}${c.expiry?' · Expires '+esc(c.expiry):''}${checked?' · Checked '+esc(checked):c.verifiedOn?' · AI reported date '+esc(c.verifiedOn):''}</p><button type="button" data-savings-schedule="${id}">Set reminder or task</button><button type="button" data-savings-claim="${id}">${status==='claimed'?'Undo claimed':'Mark as claimed'}</button><button type="button" data-savings-record="${id}">Record actual amount</button>${c.imported?`<button type="button" data-savings-check="${id}">Mark checked today</button><button type="button" data-savings-edit="${id}">Edit</button><button type="button" data-savings-delete="${id}">Delete</button>`:''}<button type="button" data-savings-dismiss="${id}">Dismiss</button></details></div>${editMarkup(c)}</article>`;
 }
 function listMarkup(){
  let cards=selected();const home=category==='home'&&!query;
  const p=profile(),eligible=ranked(activeCards().filter(c=>!isExpired(c)&&matchesProfile(c,p)),p);
  const featured=home&&(surprise?eligible.find(c=>c.id===surprise):eligible[Math.floor(Date.parse(dateStr())/86400000)%Math.max(eligible.length,1)]);
  if(featured)cards=cards.filter(c=>c.id!==featured.id);
  const title=home?'Recommended for you':{all:'Browse all',saved:'Saved opportunities',nearby:'Nearby opportunities',new:'New opportunities',quick:'Quick wins'}[category]||groupNames[category];
  return `${featured?`<div class="sf-feature"><p class="sf-kicker">${surprise?'A SURPRISE PICK':'OPPORTUNITY OF THE DAY'}</p>${cardMarkup(featured)}</div>`:''}<div class="sf-results-heading"><h3>${esc(title||'Opportunities')}</h3><p>${cards.length} ${cards.length===1?'idea':'ideas'}</p></div>${cards.length?`<div class="sf-grid">${cards.map(cardMarkup).join('')}</div>`:`<p class="sf-empty">${category==='new'?'AI discoveries will appear here after import.':category==='saved'?'Star an opportunity to save it here.':'No matches. Try a different search or change your profile.'}</p>`}`;
 }
 const history=()=>Object.entries(entries()).filter(([k])=>k.startsWith('savings:actual:')).flatMap(([k,v])=>{const h=readJSON(v,null);return h&&validDay(h.date)&&Number.isSafeInteger(h.pence)&&h.pence>0&&['saving','income'].includes(h.kind)?[{...h,key:k}]:[];}).sort((a,b)=>b.date.localeCompare(a.date));
 function tracker(){
  const log=history(),t=trackerTotals(log),target=Number(row('tracker','target')||0);
  const estimates=activeCards().filter(c=>saved(c.id)&&!isExpired(c)&&row('status',c.id)!=='claimed'&&c.potential!=null&&!['research','testing'].includes(c.group));
  const total=estimates.reduce((n,c)=>n+Math.round(Number(c.potential)*100),0);
  return `<section class="sf-tracker"><h3>Savings tracker</h3><div class="sf-metrics">${[['Saved this month',t.month],['Saved this year',t.year],['Extra income this year',t.earnings],['Saved ideas · estimated potential',total]].map(([name,v])=>`<div><small>${name}</small><strong>${pounds(v)}</strong></div>`).join('')}</div>
  <label>Annual savings target (£)<input data-sf-target inputmode="decimal" value="${target?target/100:''}"></label><button type="button" data-savings-target>Save target</button>
  ${target>0?`<p>${pounds(t.year)} of ${pounds(target)} reached</p><progress max="${target}" value="${Math.min(t.year,target)}" aria-label="Annual savings target progress"></progress>`:''}
  ${Object.keys(t.categories).length?`<h4>Saved by category this year</h4><ul>${Object.entries(t.categories).map(([k,v])=>`<li>${esc(groupNames[k]||k)} · ${pounds(v)}</li>`).join('')}</ul>`:''}
  <h4>History</h4><div class="sf-history">${log.map(h=>`<article><strong>${esc(h.title)}</strong><small>${h.date} · ${h.kind==='income'?'Income':'Saved'} · ${pounds(h.pence)}</small><button type="button" data-savings-edit-log="${esc(h.key)}">Edit</button><button type="button" data-savings-delete-log="${esc(h.key)}">Delete</button>${edit?.log===h.key?editMarkup({id:edit.id,group:h.group}):''}</article>`).join('')||'<p>No actual amounts recorded yet. Use an opportunity’s menu to record one.</p>'}</div></section>`;
 }
 function aiPanel(){
  return `<section class="sf-ai"><h3>Discover with AI</h3><p>Ask your AI to research ideas, then paste its results back to review.</p><label>What should it look for?<select data-sf-ai-mode>${Object.entries(aiModes).map(([id,label])=>`<option value="${esc(id)}" ${id===aiMode?'selected':''}>${esc(label)}</option>`).join('')}</select></label>
  <label>Your question <small>(optional)</small><textarea data-sf-question rows="2" maxlength="500" placeholder="e.g. Free theatre or music near Woolwich">${esc(request)}</textarea></label><button type="button" data-savings-dictate>Dictate question</button>
  <label><input type="checkbox" data-sf-share-profile ${includeProfile?'checked':''}> Include relevant profile details in this prompt</label>
  <button type="button" data-savings-preview>Review prompt</button>
  ${prompt?`<div class="sf-ai-preview"><label>Prompt to review and edit<textarea data-sf-prompt rows="6">${esc(prompt)}</textarea></label><label>Your AI<select data-sf-ai-provider>${personalAIOptions(getPersonalAIProvider())}</select></label><button type="button" data-savings-launch>Copy prompt &amp; open AI</button><p>Paste the prompt into your AI, then copy the JSON it gives you.</p></div>`:''}
  <div class="sf-ai-actions"><button class="primary" type="button" data-savings-paste>Paste AI Results</button><details><summary>Paste manually</summary><textarea data-sf-results-text rows="4" aria-label="AI results JSON" maxlength="65000"></textarea><button type="button" data-savings-parse>Review results</button></details></div>
  <p role="status" data-sf-ai-status>${esc(aiStatus)}</p>
  ${pending.length?`<div class="sf-ai-preview"><h4>Review ${pending.length} new results</h4><ul>${pending.map(c=>`<li><label><input type="checkbox" data-sf-import-id="${esc(c.id)}" checked> ${esc(c.title)} <small>· ${esc(c.provider||new URL(c.url).hostname)}${isExpired(c)?' · Expired':' · Unverified'}</small></label></li>`).join('')}</ul><button type="button" class="primary" data-savings-import>Import selected</button></div>`:''}</section>`;
 }
 function view(){
  resetScope();
  const p=profile(),found=activeCards(),shortlist=found.filter(c=>saved(c.id)).length;
  const tabs=[['home','Explore'],['quick','Quick wins'],['nearby','Nearby'],['new','New'],['saved','Saved'+(shortlist?' · '+shortlist:'')],['tracker','Tracker'],['all','Browse all']];
  return `<section class="savings-finder"><header class="sf-hero"><div><p class="sf-kicker">MONEY &amp; FINANCES</p><h2>Savings Finder</h2><p>Little wins for the things you already do.</p></div><span class="sf-coin" aria-hidden="true">£</span></header>
  <div class="sf-dashboard" aria-label="Explore opportunities">${tiles.map(([id,tone,name,copy,glyph])=>`<button type="button" class="sf-category-tile" aria-label="${esc(name)}" data-savings-category="${id}" data-tone="${tone}" aria-pressed="${category===id}">${icon(glyph)}<strong>${name}</strong><small>${copy}</small></button>`).join('')}</div>
  <nav class="sf-chips sf-discovery" aria-label="Savings views">${tabs.map(([id,name])=>`<button type="button" data-savings-category="${id}" aria-pressed="${category===id}">${name}</button>`).join('')} <button type="button" data-savings-surprise>Surprise me</button></nav>
  <details class="sf-profile" ${profileOpen?'open':''}><summary>My savings profile <small>Optional</small></summary><p>Only share profile details with AI when you choose to. Review the prompt before sending.</p>
  <div class="sf-profile-grid">${Object.entries(flagLabels).map(([id,label])=>`<label><input type="checkbox" data-savings-profile="${id}" ${p[id]?'checked':''} ${canEdit()?'':'disabled'}> ${esc(label)}</label>`).join('')}</div>
  <details><summary>More about me</summary><div class="sf-edit-grid">${Object.entries(labels).map(([id,label])=>`<label>${esc(label)}<input data-sf-profile-field="${id}" ${id==='age'?'type="number" min="0" max="120"':'maxlength="120"'} value="${esc(p[id])}"></label>`).join('')}<button type="button" data-savings-profile-save>Save profile</button></div></details></details>
  ${undo?`<p class="sf-undo" role="status">Change saved. <button type="button" data-savings-undo>Undo</button></p>`:''}
  ${category==='tracker'?tracker():category==='ai'?aiPanel():`<div class="sf-filter"><label><span class="sr-only">Search savings ideas</span><input type="search" data-savings-query data-no-writing-tools value="${esc(query)}" placeholder="Search Asda, Oyster, paid interviews…"></label><button type="button" data-savings-matches aria-pressed="${personalised}">${personalised?'Show all eligibility':'Show matches for me'}</button></div><div data-savings-results>${listMarkup()}</div>`}
  <footer class="sf-foot">Directory sources checked ${esc(checkedOn)}. Confirm terms, expiry and eligibility directly. AI suggestions are not independently verified. Nothing signs you up or spends money.</footer></section>`;
 }
 const root=()=>document.querySelector('.savings-finder');
 function status(message){aiStatus=message;const el=root()?.querySelector('[data-sf-ai-status]');if(el)el.textContent=message;}
 async function write(changes,{reversible=false,after}={}){
  if(!canEdit())return toast('Recover the notebook before making changes.');
  if(busy)return toast('A change is still saving. Try again in a moment.');
  const original=account,before=Object.fromEntries(Object.keys(changes).map(k=>[k,entries()[k]]));
  busy=true;
  try{
   if(!await saveEntries(changes))throw Error('Could not save that change. Try again.');
   if(original!==scope())return;
   if(reversible)undo={before,changes};after?.();if(root())render();
  }catch(e){if(original===scope())toast(e.message);}
  finally{busy=false;}
 }
 function handle(data,button){
  if(!Object.keys(data).some(k=>k.startsWith('savings')))return false;
  resetScope();const r=root();if(!r)return false;
  const has=k=>Object.hasOwn(data,'savings'+k);
  const q=s=>r.querySelector(s);
  if(has('Category')){
   if(allowed.includes(data.savingsCategory)){category=data.savingsCategory;query='';edit=null;surprise='';render();}
  }else if(has('Surprise')){
   const picks=activeCards().filter(c=>!isExpired(c)&&matchesProfile(c,profile())&&c.id!==surprise);
   surprise=picks[Math.floor(Math.random()*picks.length)]?.id||'';category='home';query='';render();
  }else if(has('Matches')){
   if(!hasProfile()&&!personalised){profileOpen=true;q('.sf-profile').open=true;q('.sf-profile summary').focus();}
   else{personalised=!personalised;render();}
  }else if(has('ProfileSave')){
   const changes={};
   r.querySelectorAll('[data-sf-profile-field]').forEach(el=>{const value=el.value.trim().slice(0,120);changes[key('detail',el.dataset.sfProfileField)]=value;});
   const age=changes[key('detail','age')];if(age&&(!/^\d{1,3}$/u.test(age)||Number(age)>120)){toast('Enter an age from 0 to 120, or leave it blank.');return true;}
   profileOpen=true;void write(changes,{after:()=>toast('Savings profile saved.')});
  }else if(has('Dictate')){onDictate?.(q('[data-sf-question]'),button);
  }else if(has('Preview')){
   aiMode=q('[data-sf-ai-mode]').value;request=q('[data-sf-question]').value;includeProfile=q('[data-sf-share-profile]').checked;
   prompt=savingsPrompt(aiMode,request,includeProfile?profile():{});render();
  }else if(has('Launch')){
   const provider=q('[data-sf-ai-provider]').value;
   if(!Object.hasOwn(personalAIProviders,provider)){status('Choose your AI first.');return true;}
   prompt=q('[data-sf-prompt]').value;
   const original=scope(),link=personalAIProviders[provider].url;
   setPersonalAIProvider(provider);
   // Keep profile context out of URLs, including on providers that support prompt prefill.
   (async()=>{try{await navigator.clipboard.writeText(prompt);if(scope()===original)status('Prompt copied. Paste it into your AI.');}
   catch{if(scope()===original){status('Clipboard unavailable. Copy the reviewed prompt manually.');q('[data-sf-prompt]')?.select();}}})();
   if(link)window.open(link,'_blank','noopener,noreferrer');
  }else if(has('Paste')||has('Parse')){
   const original=scope();(async()=>{try{
    const raw=has('Paste')?await navigator.clipboard.readText():q('[data-sf-results-text]').value;
    if(scope()!==original||!r.isConnected)return;
    aiMode=q('[data-sf-ai-mode]').value;request=q('[data-sf-question]').value;includeProfile=q('[data-sf-share-profile]').checked;
    if(q('[data-sf-prompt]'))prompt=q('[data-sf-prompt]').value;
    const known=new Set(allCards().map(opportunityKey).filter(Boolean));
    pending=parseSavingsAI(raw).filter(c=>!known.has(opportunityKey(c)));
    aiStatus=pending.length?'Review and select which results to import.':'No new opportunities in these results.';
    render();
   }catch(e){if(scope()===original&&r.isConnected){status(has('Paste')&&e instanceof DOMException?'Clipboard unavailable. Use Paste manually.':e.message);const manual=q('[data-sf-results-text]')?.closest('details');if(manual)manual.open=true;}}})();
  }else if(has('Import')){
   const ids=new Set([...r.querySelectorAll('[data-sf-import-id]:checked')].map(el=>el.dataset.sfImportId)),known=new Set(allCards().map(opportunityKey));
   const fresh=pending.filter(c=>ids.has(c.id)&&!known.has(opportunityKey(c))&&!row('opportunity',c.id));
   if(!fresh.length){status('Select at least one new result.');return true;}
   void write(Object.fromEntries(fresh.map(c=>[key('opportunity',c.id),JSON.stringify({...c,addedOn:new Date().toISOString()})])),{reversible:true,after:()=>{category='new';pending=[];toast(fresh.length+' opportunities imported.');}});
  }else if(has('Undo')){
   if(undo&&Object.entries(undo.changes).every(([k,v])=>entries()[k]===v))void write(undo.before,{after:()=>{undo=null;}});
   else{undo=null;toast('Newer changes were kept.');render();}
  }else if(has('Target')){
   const value=q('[data-sf-target]').value.trim(),pence=value?toPence(value):0;
   if(!Number.isFinite(pence)){toast('Enter a valid annual target.');return true;}
   void write({[key('tracker','target')]:String(pence)});
  }else if(has('Cancel')){edit=null;render();
  }else if(has('EditLog')||has('DeleteLog')){
   const item=history().find(h=>h.key===(data.savingsEditLog||data.savingsDeleteLog));
   if(item&&has('DeleteLog'))void write({[item.key]:undefined},{reversible:true});
   if(item&&has('EditLog')){edit={id:item.opportunityId,kind:'actual',record:item,log:item.key};render();}
  }else if(has('CommitActual')){
   if(edit?.kind!=='actual')return true;
   const el=button?.closest('[data-sf-record-form]');if(!el)return true;
   const day=el.querySelector('[data-sf-actual-date]').value,pence=toPence(el.querySelector('[data-sf-actual]').value.trim());
   if(!pence||!validDay(day)||day>dateStr()){toast('Enter a positive amount and a date up to today.');return true;}
   const c=allCards().find(c=>c.id===edit.id)||edit.record;
   const kind=el.querySelector('[data-sf-actual-kind]').value, k=edit.log||key('actual',edit.id+':'+day+':'+kind);
   const value=JSON.stringify({opportunityId:edit.id,title:c?.title||'Opportunity',group:c?.group||'cards',pence,date:day,kind});
   if(!edit.log&&entries()[k]){toast('This amount type is already recorded for that date. Edit it in Tracker.');return true;}
   void write({[k]:value},{reversible:true,after:()=>{edit=null;}});
  }else if(has('CommitEdit')){
   const c=allCards().find(c=>c.id===edit?.id&&c.imported);if(!c)return true;
   const el=button?.closest('.sf-edit-grid'),title=el.querySelector('[data-sf-edit-field=title]').value.trim(),expiry=el.querySelector('[data-sf-edit-field=expiry]').value,raw=el.querySelector('[data-sf-edit-field=potential]').value.trim();
   const potential=raw?toPence(raw)/100:null;
   if(!title||(expiry&&!validDay(expiry))||(raw&&!Number.isFinite(potential))){toast('Check the title, date and estimate.');return true;}
   void write({[key('opportunity',c.id)]:JSON.stringify({...c,title,expiry,potential})},{reversible:true,after:()=>{edit=null;}});
  }else{
   const c=allCards().find(c=>[data.savingsSave,data.savingsSchedule,data.savingsClaim,data.savingsRecord,data.savingsDismiss,data.savingsDelete,data.savingsCheck,data.savingsEdit].includes(c.id));
   if(!c)return false;
   if(has('Schedule'))onSchedule?.(c);
   else if(has('Save'))void write({[savedKey(c.id)]:saved(c.id)?'no':'yes'});
   else if(has('Record')||has('Edit')){edit={id:c.id,kind:has('Record')?'actual':'opportunity'};render();document.querySelector(`[data-savings-card="${c.id}"] .sf-edit-grid input`)?.focus();}
   else if(has('Check'))void write({[key('verified',c.id)]:dateStr()},{reversible:true});
   else if(has('Claim'))void write({[key('status',c.id)]:row('status',c.id)==='claimed'?'active':'claimed'},{reversible:true});
   else if(has('Dismiss'))void write({[key('status',c.id)]:'dismissed'},{reversible:true});
   else if(has('Delete')&&c.imported)void write({[key('status',c.id)]:'deleted',[key('opportunity',c.id)]:undefined,[savedKey(c.id)]:'no'},{reversible:true});
  }
  return true;
 }
 function input(el){
  if(!el.matches('[data-savings-query]'))return false;
  query=el.value.slice(0,140);
  const target=root()?.querySelector('[data-savings-results]');if(target)target.innerHTML=listMarkup();
  return true;
 }
 function changed(el){
  if(!el.matches('[data-savings-profile]'))return false;
  const id=el.dataset.savingsProfile,value=el.checked;
  if(!Object.hasOwn(flagLabels,id)||!canEdit())return true;
  profileOpen=true;void write({[profileKey(id)]:value?'yes':'no'},{after:()=>{}}).then(()=>{if(el.isConnected)el.checked=row('profile',id)==='yes';});
  return true;
 }
 return {render:view,handle,input,changed,rememberProfile:details=>{profileOpen=details.open;}};
}
