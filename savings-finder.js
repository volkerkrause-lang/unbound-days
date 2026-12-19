import { checkedOn, groups, profileFlags, resources } from './savings-finder-data.js?v=1';

const groupIcons={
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
 const yes=flag=>profile[flag]===true||(flag==='age60'&&profile.pension===true);
 if(card.id==='oyster60'&&profile.pension===true)return false;
 return card.requires.every(yes);
}

export function createSavingsFinder({entries,saveEntries,render,toast,scope,esc,canEdit}){
 let account='',category='all',query='',personalised=false,profileOpen=false,busy=false;
 const allowed=['all','saved',...Object.keys(groups)];
 const saved=id=>entries()[savedKey(id)]==='yes';
 function resetScope(){
  const current=scope();
  if(current===account)return;
  account=current;category='all';query='';personalised=false;profileOpen=false;
 }
 const profile=()=>Object.fromEntries(Object.keys(profileFlags).map(id=>[id,entries()[profileKey(id)]==='yes']));
 function selected(){
  const choices=profile(),words=tokens(query);
  return resources.filter(card=>{
   if(category==='saved'&&!saved(card.id))return false;
   if(category!=='all'&&category!=='saved'&&category!==card.group)return false;
   if(personalised&&category!=='saved'&&!matchesProfile(card,choices))return false;
   const searchable=[card.title,card.badge,card.summary,card.terms,groups[card.group][0]].join(' ').toLocaleLowerCase('en-GB');
   return words.every(word=>searchable.includes(word));
  });
 }
 function cardMarkup(card){
  const marked=saved(card.id);
  return `<article class="sf-card" data-savings-card="${card.id}" data-savings-group="${card.group}"><header><span class="sf-card-icon">${icon(card.group)}</span><small>${esc(card.badge)}</small><button type="button" class="sf-save" data-savings-save="${card.id}" aria-label="${marked?'Remove from shortlist':'Save to shortlist'}: ${esc(card.title)}" title="${marked?'Remove from shortlist':'Save to shortlist'}" aria-pressed="${marked}" ${canEdit()?'':'disabled'}>${icon('star')}</button></header><h3>${esc(card.title)}</h3><p>${esc(card.summary)}</p><p class="sf-terms">${esc(card.terms)}</p><a href="${esc(card.url)}" target="_blank" rel="noopener noreferrer">${card.group==='research'||card.group==='testing'?'Visit provider':'Check official details'} ${icon('arrow')}</a></article>`;
 }
 function listMarkup(){
  const cards=selected();
  const empty=category==='saved'?'No saved matches. Star an idea to keep it here.':'No matches. Try a different search or show all eligibility.';
  return `<div class="sf-results-heading"><p>${cards.length} ${cards.length===1?'idea':'ideas'}${personalised&&category!=='saved'?' · relevant to your selections':''}</p>${Object.hasOwn(groups,category)?`<p>${esc(groups[category][1])}</p>`:''}</div>${cards.length?`<div class="sf-grid">${cards.map(cardMarkup).join('')}</div>`:`<p class="sf-empty">${empty}</p>`}`;
 }
 function view(){
  resetScope();
  const prefs=profile(),picked=Object.values(prefs).filter(Boolean).length,shortlist=resources.filter(c=>saved(c.id)).length;
  const tabs=[['all','All ideas'],['free',groups.free[0]],['cards',groups.cards[0]],['claims',groups.claims[0]],['student',groups.student[0]],['research',groups.research[0]],['testing',groups.testing[0]],['saved','My shortlist'+(shortlist?' · '+shortlist:'')]];
  return `<section class="savings-finder"><header class="sf-hero"><div><p class="sf-kicker">MONEY &amp; FINANCES</p><h2>Savings Finder</h2><p>Find freebies, useful discounts and ways to earn a little extra.</p></div><span class="sf-coin" aria-hidden="true">£</span></header>
  <details class="sf-profile" ${profileOpen?'open':''}><summary>My eligibility <small>${picked?picked+' selected':'Optional'}</small></summary><p>Tick what applies. These choices stay in your notebook. No email, date of birth or proof is collected here.</p><div class="sf-profile-grid">${Object.entries(profileFlags).map(([id,label])=>`<label><input type="checkbox" data-savings-profile="${id}" ${prefs[id]?'checked':''} ${canEdit()?'':'disabled'}><span>${esc(label)}</span></label>`).join('')}</div><p class="sf-profile-note">Matches are a starting point, not a decision. Providers check your eligibility.</p></details>
  <div class="sf-filter"><label><span class="sr-only">Search savings ideas</span><input type="search" placeholder="Search Asda, Oyster, paid interviews…" value="${esc(query)}" data-savings-query data-no-writing-tools></label><button type="button" data-savings-matches aria-pressed="${personalised}">${personalised?'Show all eligibility':'Show matches for me'}</button></div>
  <nav class="sf-chips" aria-label="Savings categories">${tabs.map(([id,label])=>`<button type="button" data-savings-category="${id}" aria-pressed="${category===id}">${esc(label)}</button>`).join('')}</nav>
  <div class="sf-results" data-savings-results>${listMarkup()}</div>
  <footer class="sf-foot">Sources checked ${esc(checkedOn)}. Check current prices, fees and availability before joining or applying. Unbound does not sign you up, apply for studies or monitor new offers.</footer></section>`;
 }
 function handle(data){
  resetScope();
  if(Object.hasOwn(data,'savingsCategory')){
   if(!allowed.includes(data.savingsCategory))return true;
   category=data.savingsCategory;render();document.querySelector(`[data-savings-category="${category}"]`)?.focus({preventScroll:true});return true;
  }
  if(Object.hasOwn(data,'savingsMatches')){
   if(!personalised&&!Object.values(profile()).some(Boolean)){
    const details=document.querySelector('.sf-profile');if(details)details.open=true;
    profileOpen=true;details?.querySelector('summary')?.focus();toast('Choose what applies to you first.');return true;
   }
   personalised=!personalised;render();document.querySelector('[data-savings-matches]')?.focus({preventScroll:true});return true;
  }
  if(data.savingsSave){
   const choice=resources.find(card=>card.id===data.savingsSave),before=choice&&saved(choice.id);
   if(choice&&canEdit())void write(savedKey(choice.id),before?'no':'yes',()=>{render();document.querySelector(`[data-savings-save="${choice.id}"]`)?.focus({preventScroll:true});});
   return true;
  }
  return false;
 }
 async function write(key,value,after){
  if(busy){toast('Another change is still saving. Try again in a moment.');return false;}
  const original=account;busy=true;
  try{
   if(!await saveEntries({[key]:value}))throw Error('Could not save that change. Try again.');
   if(original===scope())after?.();
   return true;
  }catch(error){if(original===scope())toast(error.message);return false;}
  finally{busy=false;}
 }
 function input(input){
  if(!input.matches('[data-savings-query]'))return false;
  query=input.value.slice(0,140);
  const target=document.querySelector('[data-savings-results]');if(target)target.innerHTML=listMarkup();
  return true;
 }
 function changed(input){
  if(!input.matches('[data-savings-profile]'))return false;
  const flag=input.dataset.savingsProfile;
  if(!Object.hasOwn(profileFlags,flag)||!canEdit())return true;
  const checked=input.checked;profileOpen=true;input.disabled=true;
  void write(profileKey(flag),checked?'yes':'no',()=>{render();document.querySelector(`[data-savings-profile="${flag}"]`)?.focus({preventScroll:true});})
   .then(ok=>{if(!ok&&input.isConnected)input.checked=!checked;}).finally(()=>{if(input.isConnected)input.disabled=false;});
  return true;
 }
 function rememberProfile(details){profileOpen=details.open;}
 return {render:view,handle,input,changed,rememberProfile};
}
