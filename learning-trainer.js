import {openPersonalAIImage} from './personal-ai-image.js?v=3';
import {compactSharedPhoto} from './shared-page-photos.js?v=2';
import {learningRatings,learningSchedulerVersion,scheduleLearningReview,learningIntervalLabel} from './learning-scheduler.js?v=1';
import {parseLearningImport,exportLearningTSV,decodeLearningImport,parseLearningClipboard} from './learning-import.js?v=7';
import {learningAIProviders,learningAIPrompt,learningAILaunch,getLearningAIProvider,setLearningAIProvider,setLearningAIPending,hasLearningAIPending,personalAIAsksEveryTime} from './learning-ai.js?v=4';
import {LEARNING_MEDIA_ZIP_LIMIT,readLearningMediaZip} from './learning-media-zip.js?v=1';

const prefix='learning:';
const attachmentBudget=1_900_000;
const SAMPLE=[
 {id:'sample-1',sides:['What is active recall?','Trying to remember an answer before looking at it.'],hint:'Think of a blank sheet of paper.'},
 {id:'sample-2',sides:['Why do difficult cards return sooner?','A shorter gap gives you another chance to retrieve an answer that’s still hard to remember.']},
 {id:'sample-3',sides:['Does one right answer mean you know it for good?','No. Recall across increasing gaps is a better sign that learning is sticking.']}
];
const typeLabels={basic:'Question & answer',vocabulary:'Vocabulary',typed:'Typed answer',image:'Image identification'};
const paths={
 cards:'M5 3h14v16H5zM8 7h8m-8 4h6m-6 4h4M3 6v16h13',
 play:'M8 5l12 7-12 7z',plus:'M12 5v14M5 12h14',import:'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5',
 picture:'M4 4h16v16H4zM4 16l4.5-4.5 4 4 2-2L20 19M9 9h.01',
 audio:'M4 12v3m4-6v9m4-14v19m4-14v9m4-6v3',
 mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
 remove:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7',
 pictureSpark:'M14 5H4v14h16V9M4 16l4.5-4.5 4 4 2-2L20 18M9 9h.01M19 2v6m-3-3h6',
 spark:'M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9zM19 3v4m-2-2h4m-2 11v4m-2-2h4',
 chart:'M4 20h16M7 16v-4m5 4V8m5 8V4',help:'M12 17h.01M9 8a3 3 0 1 1 4.3 2.7c-1 .5-1.3 1.1-1.3 2.3M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0'
};
const svg=id=>`<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
const cap=(s,n)=>String(s??'').trim().slice(0,n);
const key=(kind,id)=>prefix+kind+':'+id;
const sorted=list=>[...list].sort((a,b)=>(a.created||0)-(b.created||0)||a.id.localeCompare(b.id));
const truth=v=>v===true||v==='on';
const previewKey=card=>{
 const first=String(card?.sides?.[0]||'').normalize('NFKC').trim().toLowerCase();
 return first||'@media:'+JSON.stringify(card?.mediaRefs?.filter(r=>r.side===1).map(r=>[r.kind,r.ref]).sort()||[]);
};
const sideLabel=(i,type)=>i===0?(type==='vocabulary'?'Word or phrase':'Question'):i===1?(type==='vocabulary'?'Translation':'Answer'):'Side '+(i+1);
const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,100}$/.test(s);
const readSet=(entries,kind)=>Object.entries(entries).flatMap(([k,v])=>k===key(kind,v?.id)&&validId(v?.id)&&!v.deleted?[v]:[]);
const tags=v=>[...new Set((Array.isArray(v)?v:String(v??'').split(',')).map(x=>cap(x,48)).filter(Boolean))].slice(0,16);
const safeLink=v=>{try{const u=new URL(v);return u.protocol==='https:'||u.protocol==='http:'?u.href:'';}catch{return '';}};
const validMedia=value=>typeof value==='string'&&value.length<570000&&/^data:(image\/(png|jpeg|webp|gif)|audio\/(mpeg|mp4|wav|x-wav|ogg|webm|aac|m4a|x-m4a));base64,[A-Za-z0-9+/=]+$/.test(value);
const cleanCard=v=>({
 sides:Array.from({length:Math.max(2,Math.min(8,v?.sides?.length||0))},(_,i)=>cap(v?.sides?.[i],5000)),
 type:Object.hasOwn(typeLabels,v?.type)?v.type:'basic',hint:cap(v?.hint,600),explanation:cap(v?.explanation,2500),source:safeLink(v?.source),tags:tags(v?.tags),
 mediaRefs:Array.isArray(v?.mediaRefs)?v.mediaRefs.filter(r=>r&&['picture','sound'].includes(r.kind)&&Number.isInteger(r.side)&&r.side>=1&&r.side<=8).slice(0,16).map(r=>({kind:r.kind,side:r.side,ref:cap(r.ref,1024)})):[],
 media:Array.from({length:Math.max(2,Math.min(8,v?.sides?.length||0))},(_,i)=>{const m=v?.media?.[i];return {image:validMedia(m?.image)&&m.image.startsWith('data:image/')?m.image:'',audio:validMedia(m?.audio)&&m.audio.startsWith('data:audio/')?m.audio:''};})
});
const hasSide=(card,i)=>Boolean(card.sides[i]||card.media?.[i]?.image||card.media?.[i]?.audio);
const mediaBytes=entries=>Object.entries(entries).reduce((n,[k,c])=>n+(k.startsWith('learning:card:')&&!c?.deleted&&Array.isArray(c?.media)?c.media.reduce((m,side)=>m+(side?.image?.length||0)+(side?.audio?.length||0),0):0),0);

export function assembleDeluxeImport(parsed,assets,budget){
 const warnings=parsed.warnings.filter(w=>!w.startsWith('Picture and sound references are kept as text only.'));
 let pictures=0,audio=0,notAttached=0,unavailable=0,overBudget=0,skippedCards=0;
 const cards=[];
 for(const raw of parsed.cards){
  const card=cleanCard(raw);
  let localBudget=budget;
  let rowPictures=0,rowAudio=0;
  for(const r of card.mediaRefs){
   const kind=r.kind==='picture'?'image':'audio',value=assets.get(r.kind+':'+r.ref);
   if(!validMedia(value)||!value.startsWith('data:'+kind+'/')){unavailable++;notAttached++;continue;}
   if(card.media[r.side-1]?.[kind]){notAttached++;continue;}
   if(value.length>localBudget){overBudget++;notAttached++;continue;}
   card.media[r.side-1]??={};
   card.media[r.side-1][kind]=value;
   localBudget-=value.length;
   if(kind==='image')rowPictures++;else rowAudio++;
  }
  if(!hasSide(card,0)||!hasSide(card,1)){skippedCards++;notAttached+=rowPictures+rowAudio;continue;}
  budget=localBudget;pictures+=rowPictures;audio+=rowAudio;cards.push(card);
 }
 if(unavailable)warnings.push(unavailable+' attachment references could not be matched to supported files.');
 if(overBudget)warnings.push(overBudget+' attachments would exceed the notebook’s media limit. Those attachments will be left out.');
 if(skippedCards)warnings.push(skippedCards+' cards would be incomplete without their picture or audio, and will not be imported.');
 return {...parsed,cards,warnings,mediaSummary:{pictures,audio,notAttached}};
}
const activeReviews=(entries)=>readSet(entries,'review').filter(e=>validId(e.card)&&Number.isFinite(e.created)&&learningRatings.some(r=>r.id===e.rating));
export function learningRead(entries){
 const decks=sorted(readSet(entries,'deck')),deckIds=new Set(decks.map(d=>d.id));
 const cards=sorted(readSet(entries,'card').filter(c=>deckIds.has(c.deck)&&Array.isArray(c.sides)));
 const history=sorted(activeReviews(entries)),schedules=new Map(),last=new Map(),eventsByCard=new Map();
 for(const e of history){const ks=e.card+(e.reverse?':reverse':'');schedules.set(ks,scheduleLearningReview(schedules.get(ks),e.rating,e.created));last.set(ks,e);if(!eventsByCard.has(e.card))eventsByCard.set(e.card,[]);eventsByCard.get(e.card).push(e);}
 return {decks,cards,history,schedules,last,eventsByCard};
}

export function createLearningTrainer({entries,saveEntries,render:refresh,esc,id,scope,canEdit,onReminder}){
 let account,view,deckId,session,draft,importText,review,lastRemoved,query,deckSearch,sort,scopeMode,tagFilter,helpQuery;
 let importMode,manualPaste,failedImport,importMessage;
 let aiChoice='',aiPending=false;
 const storage=()=>{try{return globalThis.localStorage;}catch{return undefined;}};
 let mutationPending=false,sessionAction=false,recording=null,importGeneration=0;
 const settings=()=>entries()[prefix+'settings']||{};
 function reset(){importGeneration++;stopRecording(true);view='home';deckId='';session=null;draft=null;importText='';review=null;importMode='new';manualPaste=false;failedImport=null;importMessage='';lastRemoved=null;query='';deckSearch='';sort='created';scopeMode='all';tagFilter='';helpQuery='';aiChoice=getLearningAIProvider(storage());aiPending=hasLearningAIPending(storage(),account);}
 function checkScope(){const k=scope();if(account!==k){account=k;reset();if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel();}}
 reset();
 function focus(selector){queueMicrotask(()=>document.querySelector(selector)?.focus({preventScroll:!['[data-learning-preview-title]','[data-learning-revealed]'].includes(selector)}));}
 function show(next,selector='[data-learning-title]'){if(next!=='editor')stopRecording(true);if(next!=='import')importGeneration++;view=next;refresh();focus(selector);}
 const setNotice=text=>{const notice=document.querySelector('[data-learning-notice]');if(notice)notice.textContent=text;};
 function stopRecording(discard=false){
  const work=recording;if(!work)return;
  work.discard ||=discard;
  if(work.recorder?.state==='recording'){try{work.recorder.stop();}catch{work.stream?.getTracks().forEach(t=>t.stop());recording=null;}}
  else if(discard){recording=null;work.stream?.getTracks().forEach(t=>t.stop());}
 }
 async function transact(changes){
  if(mutationPending)return false;
  if(!canEdit()){setNotice('This notebook needs to finish opening or resolve a sync issue first.');return false;}
  const data=entries(),before=scope();
  if(mediaBytes({...data,...changes})>attachmentBudget){setNotice('Notebook flashcard attachments are full. Remove an attachment or import a text-only deck.');return false;}
  mutationPending=true;
  try{
   let saved=false;
   try{saved=await saveEntries(changes);}catch{}
   if(before!==scope()||data!==entries())return false;
   if(saved)return true;
   setNotice('Not saved. This browser couldn’t save to either notebook store.');return false;
  }finally{mutationPending=false;}
 }
 const add=(action,label,classes='',more='')=>`<button type="button" class="${classes}" data-learn="${action}" ${more}>${label}</button>`;
 const aiCreate=(style='learning-primary')=>add('create-ai',svg('spark')+' <span>Create flashcards with AI</span>',style);
 const deleteIcon=(kind,id,label)=>add('remove-'+kind,svg('remove'),'learning-delete-icon',
  `data-id="${esc(id)}" aria-label="${esc('Delete '+kind+': '+cap(label,85))}" title="Delete ${kind}"`);
 const hiddenTitle=title=>`<h3 data-learning-title tabindex="-1">${title}</h3>`;
 const input=(label,name,value='',other='')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${other}></label>`;
 const panel=(title,body)=>`<div class="learning-panel">${hiddenTitle(title)}${body}</div>`;
 const part=(value)=>`<p class="learning-card-text">${esc(value)}</p>`;
 const subtitle=(text)=>`<p class="learning-muted">${text}</p>`;
 const labelDate=n=>n?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(n)):'Not scheduled';
 const learningFacts=[
  ['What is active recall?','Say, write or think of the answer before revealing it. The effort of remembering is the point.'],
  ['Why space it out?','We forget over time. Spaced sessions bring back hard cards sooner and leave longer gaps between easier ones.'],
  ['What do the ratings do?','Again means you missed it. Hard, Good and Easy all mean you recalled it, with different effort. New successful cards start at 1 day and then 6 days on SM‑2; ease affects later gaps.'],
  ['Does practice change my schedule?','Only Due study and Learn new cards save ratings. Sequential, Shuffle, Difficult, Cram, Reverse and the sample are practice only.'],
  ['Can I import from a spreadsheet?','Paste cells or upload UTF‑8 CSV or TSV. Review the preview first. Flashcards Deluxe Text columns are recognised; referenced media files aren’t automatically fetched.'],
  ['Can I use it offline?','If your notebook is already available offline, study changes save there and queue with the notebook. Check its save status before switching devices.'],
  ['Keyboard shortcuts','In study, press Space to reveal, 1–4 to rate, or Left/Right to navigate in practice. Buttons are available for every shortcut.'],
  ['How private is this?','Cards stay in your notebook unless you export a copy. Do not include identifiable patient information or material you do not have permission to use.']
 ];
 function render(){
  checkScope();if(!aiPending)aiChoice=getLearningAIProvider(storage());
  const model=learningRead(entries()),active=model.decks.filter(d=>!d.archived),available=model.cards.filter(c=>active.some(d=>d.id===c.deck)),open=model.decks.find(d=>d.id===deckId);
  const now=Date.now(),newCount=available.filter(c=>!model.schedules.has(c.id)).length;
  const due=available.filter(c=>model.schedules.has(c.id)&&model.schedules.get(c.id).due<=now).length;
  const next=available.map(c=>model.schedules.get(c.id)?.due).filter(d=>d>now).sort((a,b)=>a-b)[0];
  let body='';
  if(view==='home')body=`<section class="learning-hero"><div><span class="learning-eyebrow">Unbound Flashcard Studio</span><h3 data-learning-title tabindex="-1">A little today.<br>More remembered tomorrow.</h3><p>Build your own flashcards and revisit the ones you’re most likely to forget.</p><div class="learning-actions learning-hero-practice">${add('start',svg('play')+' Study now','learning-light','data-mode="due"')}${add('example','Try a sample','learning-light')}</div></div><div class="learning-hero-art" aria-hidden="true"><span></span><span></span><span>${svg('cards')}<i>RECALL</i></span></div></section>
   <div class="learning-shortcuts" aria-label="Flashcard Studio tools">${add('create-ai',`<span class="learning-ai-tile-icon">${svg('spark')}</span><span class="learning-ai-tile-text"><strong>Create flashcards with AI</strong><small id="learning-ai-start-help">Tell your AI what to learn and how many cards. Then paste the cards into Unbound.</small></span>`,'learning-primary learning-ai-main','aria-label="Create flashcards with AI" aria-describedby="learning-ai-start-help"')}${[['new-deck','plus','Create deck','Start with a blank deck'],['import','import','Import','Paste or upload cards'],['decks','cards','My decks','Find and organise your cards'],['progress','chart','Progress','See your learning activity']].map(([a,i,l,h])=>add(a,`${svg(i)}<strong>${l}</strong><small>${h}</small>`,'learning-shortcut')).join('')}</div>
   ${aiPending?`<div class="learning-pending">${add('resume-ai',svg('import')+' Continue flashcard import','learning-subtle')}</div>`:''}
   <div class="learning-folio" aria-label="Study overview"><div><span>Due now</span><strong>${due}</strong></div><div><span>New cards</span><strong>${newCount}</strong></div><div><span>Next review</span><strong>${next?esc(new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric'}).format(new Date(next))):'—'}</strong></div></div>
   <div class="learning-home-bottom">${add('help',svg('help')+' Quick guide & help','learning-subtle')}${add('setup','Study settings','learning-subtle')}${aiChoice?add('change-ai','Change AI','learning-subtle'):''}</div>`;
  else if(view==='decks'){
   const q=query.trim().toLowerCase(),shown=model.decks.filter(d=>(scopeMode==='archive'?d.archived:!d.archived)&&(!q||[d.title,d.subject,d.folder].some(s=>String(s||'').toLowerCase().includes(q)))).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):b.created-a.created);
   body=panel('My decks',`<form class="learning-filter" data-learning-form="deck-search">${input('Search decks','query',query,'type="search" maxlength="120"')}<label>Show<select name="scopeMode"><option value="all">Active decks</option><option value="archive" ${scopeMode==='archive'?'selected':''}>Archived decks</option></select></label><label>Sort<select name="sort"><option value="created">Newest</option><option value="title" ${sort==='title'?'selected':''}>A–Z</option></select></label><button type="submit">Apply</button></form><div class="learning-card-list">${shown.map(d=>`<article><div><strong>${esc(d.title)}</strong><small>${esc([d.subject,d.folder].filter(Boolean).join(' / ')||'No subject') } · ${model.cards.filter(c=>c.deck===d.id).length} cards</small></div><div class="learning-row-actions">${add('open-deck','Open deck','',`data-id="${esc(d.id)}"`)}${deleteIcon('deck',d.id,d.title)}</div></article>`).join('')||subtitle('No decks in this view.')}</div><div class="learning-actions">${aiCreate()}${add('new-deck','Create deck')}${add('import','Import cards')}${add('import-deluxe','Transfer from Flashcard Deluxe','learning-subtle')}</div>`);
  }else if(view==='deck-editor'){
   const d=draft||{};
   body=panel(d.id?'Edit deck':'Create a deck',`<form class="learning-edit" data-learning-form="save-deck">${input('Deck name','title',d.title,'required maxlength="100" autocomplete="off"')}${input('Subject (optional)','subject',d.subject,'maxlength="70"')}${input('Folder (optional)','folder',d.folder,'maxlength="70"')}<div class="learning-actions"><button class="learning-primary">Save deck</button>${add(d.id?'deck':'decks','Cancel')}</div></form>`);
  }else if(view==='deck'&&open){
   const all=model.cards.filter(c=>c.deck===open.id),q=deckSearch.toLowerCase();
   const list=all.filter(c=>(!tagFilter||c.tags?.includes(tagFilter))&&(!q||[...c.sides,...(c.tags||[])].some(x=>String(x).toLowerCase().includes(q))));
   body=panel(esc(open.title),`${subtitle(esc([open.subject,open.folder].filter(Boolean).join(' / ')||'Your cards')+' · '+all.length+' cards'+(open.archived?' · Archived':''))}
   <div class="learning-actions">${add('choose-study','Study this deck','learning-primary',all.length&&!open.archived?'':'disabled')}${add('new-card','Add card')}${add('import-here','Import into deck')}${add('edit-deck','Edit deck')}${deleteIcon('deck',open.id,open.title)}</div>
   <form class="learning-filter" data-learning-form="card-search">${input('Search cards','query',deckSearch,'type="search" maxlength="120"')}<label>Tag<select name="tag"><option value="">All tags</option>${[...new Set(all.flatMap(c=>c.tags||[]))].sort().map(t=>`<option value="${esc(t)}" ${tagFilter===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label><button type="submit">Apply</button></form>
   <div class="learning-card-list">${list.map(c=>`<article><div><strong>${esc(c.sides[0]||'Media card')}</strong><small>${esc(c.tags?.join(', ')||typeLabels[c.type]||'Flashcard')}</small></div><div class="learning-row-actions">${add('edit-card','Edit','',`data-id="${esc(c.id)}" aria-label="Edit card: ${esc(cap(c.sides[0],85)||'Media card')}"`)}${deleteIcon('card',c.id,c.sides[0]||'Media card')}</div></article>`).join('')||subtitle(all.length?'No matching cards.':'Add your first card or import a deck.')}</div>
   <details class="learning-detail"><summary>Deck options</summary><div class="learning-actions">${add('export-tsv','Export TSV')}${add('export-deck','Export deck copy')}${add('export-backup','Download private backup with history')}${add('duplicate-deck','Duplicate deck')}${add('archive',open.archived?'Restore deck':'Archive deck')}</div></details>`);
  }else if(view==='study-choices'&&open){
   const option=(mode,title,description,primary=false)=>add('start',`<strong>${title}</strong><small>${description}</small>`,`learning-mode ${primary?'learning-primary':''}`,`data-mode="${mode}" aria-label="${title}"`);
   const tag=tagFilter?' · '+esc(tagFilter):'';
   body=panel('How do you want to study?',`${subtitle(esc(open.title)+tag+' · Pick a mode to start.')}
   <div class="learning-mode-grid">${option('due','Review for today','Due cards, then new cards within your daily limit.',true)}${option('new','Learn new cards','Start with cards you haven’t studied yet.')}</div>
   <h4 class="learning-mode-heading">Practise without changing your schedule</h4>
   <div class="learning-mode-grid">${option('sequential','In order','Work through the deck in order.')}${option('shuffle','Shuffle','Practise the deck in a random order.')}${option('difficult','Difficult cards','Focus on flagged cards or ones you found hard.')}${option('reverse','Reverse','Start with the answer side.')}${option('cram','Cram','Run through the whole deck without a daily limit.')}</div>`);
  }else if(view==='editor'&&open&&draft){
   const c=draft;
   const sideFields=c.sides.map((text,i)=>editorSide(c,text,i)).join('');
   body=panel(c.id?'Edit card':'Add a card',`<form class="learning-edit learning-card-editor" data-learning-form="save-card"><label class="learning-card-type">Card type<select name="type">${Object.entries(typeLabels).map(([k,l])=>`<option value="${k}" ${c.type===k?'selected':''}>${l}</option>`).join('')}</select></label>${sideFields}${c.sides.length<8?add('add-side','Add another side'):''}<details class="learning-detail"><summary>Hints, explanation, source and tags</summary>${input('Hint','hint',c.hint,'maxlength="600"')}<label>Explanation<textarea name="explanation" rows="3" maxlength="2500">${esc(c.explanation)}</textarea></label>${input('Source link','source',c.source,'type="url" maxlength="1000"')}${input('Tags, separated by commas','tags',c.tags.join(', '),'maxlength="400"')}</details>
   <div class="learning-actions"><button class="learning-primary">Save card</button>${add('preview-card','Preview')}${add(c.fromStudy?'resume':'deck','Cancel')}${c.fromStudy||!c.id?'':add('remove-card','Delete card','learning-danger',`data-id="${esc(c.id)}"`)}</div></form>`);
   if(c.id&&!c.fromStudy&&active.length>1)body+=`<form class="learning-panel learning-filter" data-learning-form="move-card"><label>Move to another deck<select name="deck">${active.filter(d=>d.id!==open.id).map(d=>`<option value="${esc(d.id)}">${esc(d.title)}</option>`).join('')}</select></label><button>Move card</button></form>`;
  }else if(view==='preview'&&draft){
   body=panel('Card preview',draft.sides.map((v,i)=>`<section class="learning-study-card learning-preview-side" data-side-tone="${tone(i)}"><span class="learning-eyebrow">${sideLabel(i,draft.type)}</span>${v?part(v):''}${sideMedia(draft,i)}</section>`).join(''));
  }else if(view==='study'&&session){
   const c=studyCard(model);
   if(!c)body=panel(session.sample?'Sample complete':'Session complete',`${subtitle(session.sample?'You practised without adding anything to your notebook.':session.rated?`You rated ${session.rated} cards. Their next reviews are scheduled.`:'No schedule changes were made in this session.')}${add('previous', 'Previous card', '', session.mode!=='due'&&session.mode!=='new'&&session.pos?'':'hidden')}${add('undo-rating','Undo last rating','',session.undo?'':'hidden')}${add('home','Back to studio','learning-primary')}`);
   else{
    const front=session.mode==='reverse'?1:0,reveal=session.reveal;
    const old=model.schedules.get(c.id);
    const ratings=learningRatings.map((r,i)=>add('rate',`<strong>${r.label}</strong><small>${esc(learningIntervalLabel(scheduleLearningReview(old,r.id,now),now))}</small>`,'learning-rating learning-'+r.id,`data-rating="${r.id}" title="${esc(r.description)}" aria-label="${r.label}: ${esc(r.description)}" aria-keyshortcuts="${i+1}"`)).join('');
    body=`<div class="learning-panel learning-study"><div class="learning-study-top">${hiddenTitle(session.sample?'Try a sample':esc(open?.title||'Study session'))}<span>${session.pos+1} / ${session.ids.length} · ${session.scheduled?'Scheduled review':'Practice only'}</span></div><progress aria-label="Session progress" max="${session.ids.length}" value="${session.pos}"></progress>
    <div class="learning-study-card" data-side-tone="${tone(front)}"><span class="learning-eyebrow">${front===1?'Reverse prompt':'Question'}</span>${c.sides[front]?part(c.sides[front]):''}${sideMedia(c,front)}
    ${c.hint&&!reveal?`<details class="learning-detail"><summary>Show hint</summary>${part(c.hint)}</details>`:''}
    ${c.type==='typed'&&!reveal?input('Type your answer (optional)','typed',session.typed||'','autocomplete="off" maxlength="300"'):''}
    ${reveal?c.sides.map((v,i)=>i===front?'':`<div class="learning-answer" data-side-tone="${tone(i)}"><h4 class="learning-eyebrow" tabindex="-1" data-learning-revealed>${i<=1?'Answer':'Side '+(i+1)}</h4>${v?part(v):''}${sideMedia(c,i)}</div>`).join(''):''}
    ${reveal&&session.typed?`<p class="learning-muted">You typed: ${esc(session.typed)}</p>`:''}
    ${reveal&&c.explanation?subtitle(esc(c.explanation)):''}
    ${reveal&&safeLink(c.source)?`<a href="${esc(safeLink(c.source))}" target="_blank" rel="noopener noreferrer">Open source</a>`:''}</div>
    ${!reveal?add('reveal','Reveal answer','learning-primary','aria-keyshortcuts="Space"'):(session.scheduled?`<div class="learning-ratings">${ratings}</div>`:add('next','Next card','learning-primary'))}
    <div class="learning-actions learning-study-controls">${!session.scheduled&&session.pos?add('previous','Previous'):''}${!session.sample?add('edit-study-card','Edit card'):''}${!session.sample?add('flag',c.flagged?'Unflag':'Flag card'):''}${add('listen','Read aloud')}${add('fullscreen','Full screen')}${session.undo?add('undo-rating','Undo last rating'):''}${add('pause','Pause session')}</div></div>`;
   }
  }else if(view==='import'){
   if(importMode==='deluxe'){
    body=panel('Transfer from Flashcard Deluxe',`     <form class="learning-edit learning-deluxe-import" data-learning-form="deluxe-preview">
      <p class="learning-muted">Choose the deck’s text export and, if it has pictures or audio, the matching media ZIP. Categories become tags. Nothing is saved until you confirm the preview.</p>
      <label>Flashcards Deluxe deck text (.txt)<input type="file" name="deluxeText" accept=".txt,text/plain" required></label>
      <label>Pictures and audio (.zip, optional)<input type="file" name="deluxeZip" accept=".zip,application/zip"></label>
      <p class="learning-muted">ZIP up to 20 MiB; individual files up to 400 KiB. The preview flags anything that doesn’t fit in your notebook. Review history isn’t imported.</p>
      <div class="learning-actions"><button class="learning-primary">Preview Flashcards Deluxe import</button></div>
      <p class="learning-muted" data-learning-deluxe-status role="status"></p>
     </form>

    <div class="learning-actions">${add('template','Download TSV template')}</div>`+(review?importPreview(active):''));
   }else{
    const ai=importMode==='ai',append=importMode==='existing';
    const pasteForm=`<form class="learning-edit" data-learning-form="paste-import">
      <div class="learning-actions learning-clipboard-actions">${add('paste-cards',ai?'Paste cards':'Paste','learning-primary')}</div>
      ${ai?'':`<div class="learning-actions learning-upload-actions">${add('pick-import-file','Upload TSV')}<input type="file" data-learning-import-file accept=".tsv,.txt,.csv,.json,text/tab-separated-values" hidden></div>`}
      <p class="learning-muted" data-learning-paste-status role="status" tabindex="-1">${esc(importMessage)}</p>
      <div data-learning-manual-paste ${manualPaste?'':'hidden'}>
       <label>Paste flashcards here<textarea name="text" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false">${esc(importText)}</textarea></label>
       <div class="learning-actions"><button>${failedImport?'Retry save':append?'Preview import':ai?'Create deck from text':'Import pasted cards'}</button></div>
      </div>
     </form>`;
    if(ai){
     body=panel('Create flashcards with AI',`${aiHandoff()}${aiPending?pasteForm:''}`);
    }else{
     body=panel(append?'Import into deck':'Import flashcards',`<p class="learning-muted">${append?'Paste tab-separated cards or choose a saved file.':'Paste copied cards or upload a TSV file.'}</p>${pasteForm}`+(review?importPreview(active):''));
    }
   }
  }else if(view==='progress'){
   const cardIds=new Set(model.cards.map(c=>c.id)),logs=model.history.filter(e=>cardIds.has(e.card)),accurate=logs.filter(e=>e.rating!=='again').length,seconds=logs.reduce((sum,e)=>sum+(Number(e.seconds)||0),0);
   const seven=Array.from({length:7},(_,i)=>{const day=new Date(now);day.setDate(day.getDate()-6+i);return {day,n:logs.filter(e=>new Date(e.created).toDateString()===day.toDateString()).length};});
   body=panel('Your progress',`<div class="learning-folio"><div><span>Reviews</span><strong>${logs.length}</strong></div><div><span>Recalled</span><strong>${logs.length?Math.round(100*accurate/logs.length)+'%':'—'}</strong></div><div><span>Study time</span><strong>${logs.length?Math.round(seconds/60)+' min':'—'}</strong></div></div>
   ${subtitle('Recall is the share of rated cards marked Hard, Good or Easy. It is not a measure of permanent mastery.')}
   <div class="learning-actions">${add('reminder','Schedule a study session')}</div>
   <div class="learning-week" aria-label="Reviews in the last seven days">${seven.map(({day,n})=>`<div><strong>${n}</strong><i style="--bar:${30+Math.round(60*n/Math.max(1,...seven.map(j=>j.n)))}%"></i><span>${esc(new Intl.DateTimeFormat(undefined,{weekday:'short'}).format(day))}</span></div>`).join('')}</div>
   <div class="learning-card-list">${active.map(d=>{const cs=available.filter(c=>c.deck===d.id),seen=cs.filter(c=>model.schedules.has(c.id)).length;return `<article><strong>${esc(d.title)}</strong><small>${seen} reviewed / ${cs.length} cards</small></article>`;}).join('')}</div>`);
  }else if(view==='settings'){
   const prefs=settings();
   body=panel('Study settings',`<form class="learning-edit" data-learning-form="settings">${input('New cards per day','newLimit',prefs.newLimit??10,'type="number" min="0" max="200" required')}${input('Reviews per day','reviewLimit',prefs.reviewLimit??80,'type="number" min="0" max="500" required')}<details class="learning-detail"><summary>Advanced · Read aloud</summary>${input('Language code (e.g. en-GB or de)','lang',prefs.lang||'','maxlength="32"')}${input('Reading speed (0.5–2)','rate',prefs.rate||1,'type="number" min="0.5" max="2" step="0.1"')}<label>Voice<select name="voice"><option value="">Device default</option>${(typeof speechSynthesis==='undefined'?[]:speechSynthesis.getVoices()).map(v=>`<option value="${esc(v.voiceURI)}" ${prefs.voice===v.voiceURI?'selected':''}>${esc(v.name+' ('+v.lang+')')}</option>`).join('')}</select></label></details><button class="learning-primary">Save settings</button></form>`);
  }else if(view==='help'){
   body=panel('Quick guide',`<form class="learning-filter" data-learning-form="help-search">${input('Search help','query',helpQuery,'type="search" maxlength="100"')}<button>Search</button></form><ol class="learning-steps"><li>Try to recall the answer.</li><li>Reveal and rate how it felt.</li><li>Return when the card is due.</li></ol>${add('example','Try a sample','learning-primary')}${learningFacts.filter(x=>x.join(' ').toLowerCase().includes(helpQuery.toLowerCase())).map(([q,a])=>`<details class="learning-detail" ${helpQuery?'open':''}><summary>${q}</summary>${subtitle(a)}</details>`).join('')}`);
  }else {body=panel('Deck no longer available',add('decks','Back to My decks'));}
  const backTo=view==='preview'?'editor':view==='deck'||view==='import'&&importMode==='deluxe'?'decks':view==='editor'||view==='study-choices'||view==='import'&&importMode==='existing'?'deck':'home';
  return `<section class="learning-sheet" data-learning-sheet>${view==='home'?'':`<div class="learning-return">${add(backTo,backTo==='decks'?'‹ My decks':backTo==='deck'?'‹ Back to deck':backTo==='editor'?'‹ Back to editor':'Back to Flashcard Studio',backTo==='home'?'notebook-back':'learning-subtle')}</div>`}${lastRemoved?`<div class="learning-undo"><span role="status">${lastRemoved.k.startsWith(prefix+'deck:')?'Deck':'Card'} deleted.</span>${add('restore','Undo deletion')}</div>`:''}${body}${view==='home'&&session?.ids[session.pos]?`<div class="learning-actions">${add('resume','Resume study session','learning-primary')}</div>`:''}<p class="learning-notice" data-learning-notice role="status"></p><footer class="learning-footer"><span aria-hidden="true">✦</span><span>Private to your notebook. Check the notebook save indicator for sync.</span></footer></section>`;
 }
 const tone=i=>i===0?'question':i===1?'answer':'extra';
 function sideImage(c,i,thumbnail=false){
  const image=c.media?.[i]?.image;
  if(!validMedia(image)||!image.startsWith('data:image/'))return '';
  return `<img class="${thumbnail?'learning-image-thumbnail':'learning-image-inline'}" src="${esc(image)}" alt="${thumbnail?'Attached image thumbnail for':'Image attached to'} side ${i+1}" decoding="async">`;
 }
 function sideAudio(c,i){
  const audio=c.media?.[i]?.audio;
  return validMedia(audio)&&audio.startsWith('data:audio/')?`<audio controls preload="none" src="${esc(audio)}" aria-label="Audio for side ${i+1}"></audio>`:'';
 }
 function sideMedia(c,i){
  const image=sideImage(c,i),audio=sideAudio(c,i);
  return image||audio?`<div class="learning-side-media" data-learning-side-media="${i}">${image}${audio}</div>`:'';
 }
 function editorSide(card,text,i){
  const thumbnail=sideImage(card,i,true),audio=sideAudio(card,i),index='data-index="'+i+'"';
  const upload=(kind,icon,label,accept)=>`<label class="learning-attach-button"><input type="file" data-learning-media="${i}:${kind}" aria-label="${label} for side ${i+1}" title="${label} (up to 400 kB)" accept="${accept}">${svg(icon)}<span>${label}</span></label>`;
  const remove=(kind)=>add('clear-media',svg('remove'),'learning-attachment-remove',index+` data-kind="${kind}" title="Remove ${kind}" aria-label="Remove ${kind} from side ${i+1}"`);
  return `<section class="learning-side" data-learning-editor-side="${i}" data-side-tone="${tone(i)}">
   <label><span class="learning-eyebrow">${sideLabel(i,card.type)}</span><textarea name="side${i}" maxlength="5000" rows="3">${esc(text)}</textarea></label>
   ${thumbnail||audio?`<div class="learning-editor-media">
    ${thumbnail?`<div class="learning-editor-attachment">${thumbnail}${remove('image')}</div>`:''}
    ${audio?`<div class="learning-editor-attachment learning-editor-audio">${audio}${remove('audio')}</div>`:''}
   </div>`:''}
   <div class="learning-attachment-tools" role="group" aria-label="Media for side ${i+1}">
    ${upload('image','picture',thumbnail?'Replace image':'Upload image','image/png,image/jpeg,image/webp,image/gif')}
    ${add('ai-card-image',svg('pictureSpark')+'<span>Create image with AI</span>','learning-image-ai',index+` aria-label="Create image with AI for side ${i+1}"`)}
    ${upload('audio','audio',audio?'Replace audio':'Upload audio','audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/webm,audio/aac')}
    ${add('record-audio',svg('mic')+`<span>${recording?.index===i?'Stop recording':'Record audio'}</span>`,'learning-record-audio',index+' title="Record up to 25 seconds. Do not record identifiable patient information."')}
   </div>
  </section>`;
 }
 function aiHandoff(){
  const selected=learningAIProviders[aiChoice],name=selected?.name||'your AI';
  return `<div class="learning-ai-handoff">
   ${aiPending?'':'<p class="learning-muted">Choose the AI you use. Unbound remembers it on this device.</p>'}
   <form class="learning-edit learning-ai-choose" data-learning-form="ai-provider">
    <label>Your AI<select name="provider" required><option value="">Choose your AI</option>${Object.entries(learningAIProviders).map(([id,p])=>`<option value="${id}" ${id===aiChoice?'selected':''}>${p.name}</option>`).join('')}</select></label>
    <button class="learning-primary" data-ai-open>${aiChoice==='other'?'Copy flashcard prompt':'Copy flashcard prompt &amp; open'}</button>
   </form>
   <p data-learning-ai-status role="status" class="learning-muted"></p>
   <ol class="learning-ai-steps">
    <li><strong>${aiChoice==='chatgpt'?'Send the flashcard prompt in ChatGPT':'Paste the flashcard prompt in '+(selected?.url?name:'your AI')+' and press Send'}</strong><p>Tell it what you want to learn and how many cards you want.</p></li>
    <li><strong>Copy the cards from the reply</strong><p>Use Copy on the card block, not on the instructions.</p></li>
    <li><strong>Come back here and tap Paste cards</strong><p>Unbound opens your new deck. You can edit or study it straight away.</p></li>
   </ol>
   <details class="learning-detail learning-ai-prompt"><summary>Show flashcard prompt</summary>
    <label>Flashcard prompt<textarea data-learning-ai-prompt readonly rows="4">${esc(learningAIPrompt)}</textarea></label>
   </details></div>`;
 }
 function aiStatus(message){
  const status=document.querySelector('[data-learning-ai-status]');
  if(status)status.textContent=message;
 }
 function launchAI(provider){
  const launch=learningAILaunch(provider);if(!launch)return;
  const before=scope(),{name,url,prefilled}=launch;
  let copied;
  // Start both actions in the original tap. Awaiting the clipboard first can block the new tab.
  try{copied=navigator.clipboard?.writeText?.(learningAIPrompt)||Promise.reject(Error('Clipboard unavailable'));}catch(err){copied=Promise.reject(err);}
  if(url)try{window.open(url,'_blank','noopener,noreferrer');}catch{}
  aiChoice=provider;setLearningAIProvider(storage(),provider);aiPending=true;setLearningAIPending(storage(),before,true);
  if(view!=='import'||importMode!=='ai')startImport('ai');
  else show('import');
  const generation=++importGeneration;
  const current=()=>before===scope()&&generation===importGeneration&&view==='import'&&importMode==='ai';
  void copied.then(()=>{
   if(current())aiStatus(prefilled?
    'The flashcard prompt is ready in ChatGPT. If the chat opens blank or shows an old prompt, replace its text with the copied flashcard prompt before sending.':
    'Flashcard prompt copied. Paste it into '+(url?name:'your AI')+' and press Send.');
  }).catch(()=>{
   if(!current())return;
   aiStatus(prefilled?
    'The ChatGPT link includes the flashcard prompt, but it couldn’t be copied to your clipboard. If ChatGPT shows different text, use Show flashcard prompt to copy the correct one.':
    'Couldn’t copy automatically. Tap Show flashcard prompt to copy the text yourself.');
  });
 }
 function importPreview(active){
  const {cards,errors,warnings,native,mediaSummary}=review;
  const selected=learningRead(entries()).cards.filter(c=>c.deck===deckId),labels=new Set(selected.map(previewKey));
  const matching=cards.filter(c=>labels.has(previewKey(c))).length;
  return `<div class="learning-preview"><h4 data-learning-preview-title tabindex="-1">Import preview</h4>${subtitle(`${cards.length} valid card${cards.length===1?'':'s'} · ${errors.length} error${errors.length===1?'':'s'}`)}${mediaSummary?subtitle('Matched '+mediaSummary.pictures+' picture'+(mediaSummary.pictures===1?'':'s')+' and '+mediaSummary.audio+' audio clip'+(mediaSummary.audio===1?'':'s')+(mediaSummary.notAttached?' · '+mediaSummary.notAttached+' not attached':'')+'.'):''}${[...errors,...warnings].slice(0,15).map(x=>subtitle(esc(x))).join('')}
  <ol>${cards.slice(0,6).map(c=>`<li>${esc(cap(c.sides[0],110)||'Media card')} → ${esc(cap(c.sides[1],110)||'Media answer')}</li>`).join('')}</ol>
  <form class="learning-edit" data-learning-form="confirm-import"><label>Import into<select name="target"><option value="">A new deck</option>${active.map(d=>`<option value="${esc(d.id)}" ${deckId===d.id?'selected':''}>${esc(d.title)}</option>`).join('')}</select></label>${input('New deck name','name',native?.title||'Imported flashcards','maxlength="100"')}
  ${native?.history?.length?`<label class="learning-checkbox"><input type="checkbox" name="withHistory" checked> Restore review history when creating a new deck</label>`:''}<label>When a matching card is found<select name="match"><option value="skip">Skip it</option><option value="update">Update it, keep review history</option><option value="append">Add it as a separate card</option></select></label><button class="learning-primary" ${!cards.length||errors.length?'disabled':''}>Confirm import</button></form></div>`;
 }
 function studyCard(model){const k=session.ids[session.pos];return session.sample?SAMPLE.find(c=>c.id===k):model.cards.find(c=>c.id===k);}
 function begin(mode,sample=false){
  const model=learningRead(entries()),fromDeck=view==='deck'||view==='study-choices',now=Date.now(),prefs=settings();
  const active=new Set(model.decks.filter(d=>!d.archived).map(d=>d.id));
  let pool=(sample?SAMPLE:model.cards.filter(c=>active.has(c.deck)&&(!fromDeck||c.deck===deckId)&&(!fromDeck||!tagFilter||c.tags?.includes(tagFilter))));
  let scheduled=mode==='due'||mode==='new';
  if(scheduled){
   const start=new Date();start.setHours(0,0,0,0);
   const today=model.history.filter(e=>e.created>=+start&&e.created<=now);
   const allowance=Math.max(0,(prefs.reviewLimit??80)-today.length),newAllowance=Math.max(0,(prefs.newLimit??10)-today.filter(e=>e.first).length);
   const known=pool.filter(c=>model.schedules.has(c.id)&&model.schedules.get(c.id).due<=now).sort((a,b)=>model.schedules.get(a.id).due-model.schedules.get(b.id).due);
   const fresh=pool.filter(c=>!model.schedules.has(c.id)).slice(0,newAllowance);
   pool=(mode==='new'?fresh:[...known,...fresh]).slice(0,allowance);
  }else if(mode==='difficult')pool=pool.filter(c=>c.flagged||['again','hard'].includes(model.last.get(c.id)?.rating));
  else if(mode==='shuffle'||mode==='cram'){pool=[...pool];for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}}
  if(!pool.length){setNotice(scheduled?'Nothing to study within today’s limits. Create a deck, try a sample, or check Study settings.':'No cards match this practice mode.');return;}
  session={ids:pool.map(c=>c.id),pos:0,mode,scheduled,sample,reveal:false,rated:0,started:now,undo:null};
  if(!fromDeck)deckId='';show('study');
 }
 function nextCard(amount=1){session.pos=Math.min(session.ids.length,Math.max(0,session.pos+amount));session.reveal=false;session.typed='';session.started=Date.now();refresh();focus('[data-learning-title]');}
 async function promptRemove(kind,value){
  if(!value)return;
  const deck=kind==='deck',name=deck?value.title:cap(value.sides[0],85)||'Media card';
  const cards=deck?learningRead(entries()).cards.filter(c=>c.deck===value.id):[value];
  const what=deck?`the deck “${name}” and its ${cards.length} ${cards.length===1?'card':'cards'}`:`the card “${name}”`;
  if(!window.confirm(`Delete ${what}? You can undo the most recent deletion in this session.`))return;
  const k=key(kind,value.id),deleted={...value,deleted:true};
  if(!await transact({[k]:deleted}))return;
  lastRemoved={k,value};
  if(session&&!session.sample){
   const excluded=new Set(cards.map(c=>c.id)),ids=session.ids;
   if(ids.some(id=>excluded.has(id))){
    const current=ids[session.pos];
    session.pos=ids.slice(0,session.pos).filter(id=>!excluded.has(id)).length;
    session.ids=ids.filter(id=>!excluded.has(id));
    if(excluded.has(current)){session.reveal=false;session.typed='';session.started=Date.now();}
    if(session.undo){const undoPos=session.ids.indexOf(session.undo.event.card);if(undoPos<0)session.undo=null;else session.undo.pos=undoPos;}
   }
  }
  show(deck?'decks':'deck');
 }
 function download(name,text,mime){
  const url=URL.createObjectURL(new Blob([text],{type:mime}));
  const link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function downloadJSON(open,withHistory=false){
  const model=learningRead(entries());
  const cards=model.cards.filter(c=>c.deck===open.id).map(c=>({id:c.id,...cleanCard(c)}));
  const payload={format:'unbound-learning-deck',version:1,title:open.title,subject:open.subject,folder:open.folder,cards};
  if(withHistory){
   const ids=new Set(cards.map(c=>c.id));
   payload.history=model.history.filter(e=>ids.has(e.card)).map(({card,rating,created,seconds})=>({card,rating,created,seconds}));
  }
  download(open.title+(withHistory?' - private backup':'')+'.json',JSON.stringify(payload,null,2),'application/json');
 }
 function parsePreview(text,format){
  if(text.trimStart().startsWith('{')){
   try{
    const value=JSON.parse(text);
    if(value.format!=='unbound-learning-deck'||value.version!==1||!Array.isArray(value.cards)||value.cards.length>500)throw Error();
    const errors=[],cards=value.cards.map((v,i)=>{const c=cleanCard(v);if(!hasSide(c,0)||!hasSide(c,1))errors.push('Card '+(i+1)+': question or answer missing.');return {...c,sourceId:validId(v?.id)?v.id:''};});
    const history=Array.isArray(value.history)?value.history.slice(0,10000).filter(e=>e&&validId(e.card)&&Number.isFinite(e.created)&&e.created>=0&&e.created<=Date.now()&&learningRatings.some(r=>r.id===e.rating)):[];
    const warnings=value.history?.length!==undefined&&history.length!==value.history.length?['Invalid or excess review records were skipped.']:[];
    return {cards,errors,warnings,native:{title:cap(value.title,100),subject:cap(value.subject,70),folder:cap(value.folder,70),history}};
   }catch{return {cards:[],errors:['This is not a supported Unbound deck backup.'],warnings:[]};}
  }
  return parseLearningImport(text,format?{format}:undefined);
 }
 function editorDraft(existing={},fromStudy=false){return {...cleanCard(existing),id:existing.id||'',deck:existing.deck||deckId,created:existing.created||Date.now(),flagged:existing.flagged||false,fromStudy};}
 function getDraft(form){
  const F=new FormData(form);const a=Object.fromEntries(F);
  draft={...draft,type:a.type,hint:a.hint,explanation:a.explanation,source:a.source,tags:tags(a.tags),sides:draft.sides.map((s,i)=>String(a['side'+i]??s))};
 }
 document.addEventListener('input',e=>{
  if(!e.target.closest?.('[data-learning-sheet]'))return;
  if(view==='editor'&&e.target.form?.dataset.learningForm==='save-card')getDraft(e.target.form);
  if(view==='deck-editor'&&e.target.form?.dataset.learningForm==='save-deck')Object.assign(draft,Object.fromEntries(new FormData(e.target.form)));
  if(e.target.name==='typed'&&session)session.typed=e.target.value;
  if(e.target.name==='text')importText=e.target.value;
 });
 document.addEventListener('change',async e=>{
  if(!e.target.closest?.('[data-learning-sheet]'))return;
  if(mutationPending)return;
  if(e.target.name==='provider'&&e.target.form?.dataset.learningForm==='ai-provider'){
   e.target.form.querySelector('[data-ai-open]').textContent=e.target.value==='other'?'Copy flashcard prompt':'Copy flashcard prompt & open';return;
  }
  const file=e.target.files?.[0];
  if(e.target.hasAttribute('data-learning-import-file')&&file){
   e.target.value=''; // Permit choosing the same file on a retry.
   const before=scope(),generation=++importGeneration;
   const current=()=>generation===importGeneration&&before===scope()&&view==='import';
   if(file.size>4_000_002){importStatus('Choose a text or deck file under 4 MB.');return;}
   importStatus('Reading cards…');
   let value;
   try{value=decodeLearningImport(await file.arrayBuffer());}
   catch{if(current())importStatus('Couldn’t read this file. Try a UTF-8 TSV file.');return;}
   if(!current())return;
   if(importMode==='ai'||importMode==='new'&&/\.tsv$/i.test(file.name)){
    await importTextCards(value,{title:cap(file.name.replace(/\.tsv$/i,''),80),source:'file'});
   }else{
    importText=value;failedImport=null;manualPaste=false;importMessage='';
    review=parsePreview(value,/\.txt$/i.test(file.name)?'deluxe':undefined);show('import','[data-learning-preview-title]');
   }
   return;
  }
  if(e.target.dataset.learningMedia&&file&&draft){
   if(file.size>409600){setNotice('That attachment is over 400 kB. Choose a smaller file.');return;}
   const [i,k]=e.target.dataset.learningMedia.split(':'),same=draft,old=scope();
   const reader=new FileReader();
   reader.onload=()=>{if(scope()!==old||draft!==same||view!=='editor')return;if(!validMedia(reader.result)||!reader.result.startsWith('data:'+k+'/')){setNotice('Choose a supported '+k+' file.');return;}
    draft.media[i]??={};draft.media[i][k]=reader.result;refresh();setNotice('Attached to this draft. Save card to keep it.');};
   reader.onerror=()=>setNotice('This attachment could not be read.');reader.readAsDataURL(file);
  }
 });
 document.addEventListener('submit',async e=>{
  const form=e.target;
  if(!form.matches?.('[data-learning-form]')||!form.closest('[data-learning-sheet]'))return;
  e.preventDefault();if(mutationPending)return;checkScope();
  const a=Object.fromEntries(new FormData(form)),model=learningRead(entries());
  const open=model.decks.find(d=>d.id===deckId);
  switch(form.dataset.learningForm){
   case 'deck-search':query=a.query;sort=a.sort;scopeMode=a.scopeMode;show('decks');break;
   case 'card-search':deckSearch=a.query;tagFilter=a.tag;show('deck');break;
   case 'help-search':helpQuery=a.query;show('help');break;
   case 'settings':
    if(await transact({[prefix+'settings']:{...settings(),newLimit:Math.min(200,Math.max(0,Number(a.newLimit)||0)),reviewLimit:Math.min(500,Math.max(0,Number(a.reviewLimit)||0)),lang:cap(a.lang,32),rate:Math.min(2,Math.max(.5,Number(a.rate)||1)),voice:cap(a.voice,220)}}))show('home');break;
   case 'save-deck':{
    const title=cap(a.title,100);if(!title){setNotice('Enter a deck name.');return;}
    const value={...(open&&open.id===draft.id?open:{}),id:draft.id||id(),created:draft.created||Date.now(),title,subject:cap(a.subject,70),folder:cap(a.folder,70)};
    if(await transact({[key('deck',value.id)]:value})){deckId=value.id;draft=null;show('deck');}break;
   }
   case 'save-card':{
    if(!open||!draft)return;
    getDraft(form);
    const previous=model.cards.find(c=>c.id===draft.id),value={...previous,...cleanCard(draft),id:draft.id||id(),deck:open.id,created:draft.created,flagged:truth(draft.flagged)};
    if(!hasSide(value,0)||!hasSide(value,1)){setNotice('Add text, an image or audio to the question and answer.');return;}
    if(draft.id&&!previous){setNotice('This card was removed elsewhere. Open the deck again.');return;}
    if(await transact({[key('card',value.id)]:value})){const returnTo=draft.fromStudy?'study':'deck';if(draft.fromStudy)deckId=session?.priorDeck||'';draft=null;show(returnTo);}break;
   }
   case 'move-card':{
    const current=model.cards.find(c=>c.id===draft?.id),dest=model.decks.find(d=>d.id===a.deck&&!d.archived);
    if(current&&dest&&await transact({[key('card',current.id)]:{...current,deck:dest.id}})){deckId=dest.id;draft=null;show('deck');}break;
   }
   case 'deluxe-preview':{
    const textFile=a.deluxeText,zipFile=a.deluxeZip,feedback=form.querySelector('[data-learning-deluxe-status]'),button=e.submitter;
    if(!textFile?.size||textFile.size>4_500_000){feedback.textContent='Choose a TXT file under 4.5 MB.';return;}
    if(zipFile?.size>LEARNING_MEDIA_ZIP_LIMIT){feedback.textContent='Choose a media ZIP under 20 MiB.';return;}
    const generation=++importGeneration,accountKey=scope();
    if(button)button.disabled=true;
    feedback.textContent='Checking the deck and matching attached files…';
    try{
     const raw=decodeLearningImport(await textFile.arrayBuffer());
     const parsed=parseLearningImport(raw,{format:'deluxe',allowMediaOnly:true});
     const refs=parsed.cards.flatMap(c=>c.mediaRefs||[]);
     const result=zipFile?.size&&refs.length&&!parsed.errors.length?await readLearningMediaZip(await zipFile.arrayBuffer(),refs):{assets:new Map(),warnings:[]};
     if(generation!==importGeneration||accountKey!==scope()||view!=='import')return;
     const assembled=assembleDeluxeImport(parsed,result.assets,Math.max(0,attachmentBudget-mediaBytes(entries())));
     if(zipFile?.size&&!refs.length&&!parsed.errors.length)assembled.warnings.push('No picture or audio filenames were found in the deck text. The ZIP was not used.');
     review={...assembled,deluxe:true,warnings:[...assembled.warnings,...result.warnings],native:{title:textFile.name.replace(/\.txt$/i,'')}};
     importText=raw;show('import','[data-learning-preview-title]');
    }catch{
     if(generation===importGeneration&&accountKey===scope()&&view==='import'){feedback.textContent='The selected files could not be read. Check the export and try again.';if(button)button.disabled=false;}
    }
    break;
   }
   case 'paste-import':
    importGeneration++;
    await importTextCards(a.text,failedImport||undefined);break;
   case 'ai-provider':launchAI(a.provider);break;
   case 'confirm-import':await saveImport(a,model);break;
  }
 });
 async function saveImport(a,model,quick=false,incoming=review){
  if(!incoming?.cards?.length||incoming.errors.length)return;
  let target=model.decks.find(d=>d.id===a.target&&!d.archived);
  if(a.target&&!target){setNotice('That deck is no longer available.');return;}
  const freshDeck=!target,restoreMap=new Map(),changes={};if(!target){target={id:id(),created:Date.now(),title:cap(a.name,100)||'Imported flashcards',subject:incoming.native?.subject||'',folder:incoming.native?.folder||''};changes[key('deck',target.id)]=target;}
  const existing=model.cards.filter(c=>c.deck===target.id);
  const byFirst=new Map(),byStable=new Map(existing.flatMap(c=>[[c.id,c],...(c.sourceId?[[c.sourceId,c]]:[])]));
  for(const c of existing){const k=previewKey(c);byFirst.set(k,byFirst.has(k)?null:c);}
  let count=0,skipped=0,ambiguous=0;
  for(const raw of incoming.cards){
   const card=cleanCard(raw),k=previewKey(card),stable=raw.sourceId||raw.id;
   const found=(validId(stable)?byStable.get(stable):null)||byFirst.get(k);
   if(!hasSide(card,0)||!hasSide(card,1)){skipped++;continue;}
   if(a.match!=='append'&&!found&&byFirst.has(k)){ambiguous++;continue;}
   if(a.match==='skip'&&found){skipped++;continue;}
   if(a.match==='update'&&found){
    for(let i=0;i<(found.media?.length||0)&&i<8;i++){
     const old=found.media[i];if(!old?.image&&!old?.audio)continue;
     while(card.sides.length<=i)card.sides.push('');
     card.media[i]??={};
     for(const kind of ['image','audio'])if(!card.media[i][kind]&&validMedia(old[kind])&&old[kind].startsWith('data:'+kind+'/'))card.media[i][kind]=old[kind];
    }
    if(!card.mediaRefs.length)card.mediaRefs=cleanCard(found).mediaRefs;
    if(JSON.stringify(cleanCard(found))===JSON.stringify(card)){skipped++;continue;}
   }
   const value=a.match==='update'&&found?{...found,...card}:{...card,id:id(),deck:target.id,created:Date.now()+count,...(validId(stable)?{sourceId:stable}:{})};
   changes[key('card',value.id)]=value;if(validId(stable))restoreMap.set(stable,value.id);if(a.match!=='append')byFirst.set(k,value);count++;
  }
  if(freshDeck&&truth(a.withHistory)&&incoming.native?.history?.length){
   const first=new Set();
   for(const old of [...incoming.native.history].sort((a,b)=>a.created-b.created)){
    const card=restoreMap.get(old.card);if(!card)continue;
    const e={id:id(),card,rating:old.rating,created:old.created,first:!first.has(card),version:learningSchedulerVersion,seconds:Math.max(0,Math.min(600,Number(old.seconds)||0))};first.add(card);changes[key('review',e.id)]=e;
   }
  }
  if(!Object.keys(changes).length){setNotice('No cards changed.');return;}
  if(await transact(changes)){
   if(importMode==='ai'){aiPending=false;setLearningAIPending(storage(),scope(),false);}
   deckId=target.id;deckSearch='';tagFilter='';review=null;importText='';show('deck');
   setNotice(quick?`Deck created with ${count} flashcard${count===1?'':'s'}.`:`${count} saved, ${skipped} skipped${ambiguous?`, ${ambiguous} ambiguous matches left untouched`:''}.`);
   return true;
  }
  return false;
 }
 function importStatus(message){
  importMessage=message;
  const status=document.querySelector('[data-learning-paste-status]');
  if(status)status.textContent=message;
 }
 function startImport(mode='new'){
  importGeneration++;importMode=mode;importText='';review=null;failedImport=null;manualPaste=false;importMessage='';
  if(mode!=='existing')deckId='';
  show('import');
 }
 async function importTextCards(value,{title='',source='clipboard'}={}){
  if(mutationPending||view!=='import'||importMode==='deluxe')return;
  const parsed=importMode==='existing'?parsePreview(value):parseLearningClipboard(value);
  if(importMode==='existing'){
   importText=value;review=parsed;importMessage='';show('import','[data-learning-preview-title]');return;
  }
  if(parsed.errors.length){
   const hadPreview=!!review;review=null;
   importMessage=parsed.errors[0];
   if(hadPreview)show('import');
   importStatus(importMessage);
   return;
  }
  if(review){review=null;show('import');}
  const model=learningRead(entries()),names=new Set(model.decks.map(d=>d.title.toLowerCase()));
  const base=(importMode==='ai'?parsed.title:'')||title||'Imported flashcards';let name=base,n=2;
  while(names.has(name.toLowerCase()))name=base+' '+n++;
  const before=scope();
  importText=value;importStatus('Saving your deck…');
  if(!await saveImport({name,match:'append'},model,true,parsed)&&before===scope()&&view==='import'){
   // Never discard valid cards because both local stores refused the write.
   failedImport={title,source};manualPaste=true;review=null;
   const message=document.querySelector('[data-learning-notice]')?.textContent||'The deck was not saved.';
   importMessage=message+' Your cards are still below.';show('import','[data-learning-paste-status]');
  }
 }
 document.addEventListener('paste',e=>{
  const field=e.target.closest?.('[data-learning-manual-paste] textarea');
  const aiPaste=importMode==='ai'&&e.target.closest?.('[data-learn="paste-cards"]');
  if(view!=='import'||(!field&&!aiPaste)||!e.clipboardData)return;
  e.preventDefault();if(mutationPending)return;checkScope();if(view!=='import')return;
  importGeneration++;failedImport=null;importTextCards(e.clipboardData.getData('text/plain'));
 });
 async function click(e){
  const b=e.target.closest?.('[data-learn]');if(!b||!b.closest('[data-learning-sheet]'))return;
  e.preventDefault();if(sessionAction||mutationPending)return;checkScope();
  const a=b.dataset,model=learningRead(entries()),open=model.decks.find(d=>d.id===deckId),current=model.cards.find(c=>c.id===a.id);
  switch(a.learn){
   case 'home':case 'decks':case 'help':case 'progress':case 'editor':show(a.learn);break;
   case 'setup':show('settings');break;
   case 'deck':if(draft?.fromStudy&&session){deckId=session.priorDeck||'';draft=null;show('study');}else show('deck');break;
   case 'new-deck':draft={};show('deck-editor');break;
   case 'edit-deck':if(open){draft={...open};show('deck-editor');}break;
   case 'open-deck':if(model.decks.some(d=>d.id===a.id)){deckId=a.id;deckSearch='';tagFilter='';show('deck');}break;
   case 'new-card':if(open){draft=editorDraft();show('editor');}break;
   case 'edit-card':if(current){draft=editorDraft(current);show('editor');}break;
   case 'edit-study-card':{
    const c=session&&studyCard(model);if(!c||session.sample)return;
    session.priorDeck=deckId;deckId=c.deck;draft=editorDraft(c,true);show('editor');break;
   }
   case 'add-side':draft.sides.push('');draft.media.push({});show('editor');break;
   case 'ai-card-image':{
    const index=Number(a.index),cardDraft=draft,accountScope=scope();
    if(view!=='editor'||!draft||!Number.isInteger(index)||index<0||index>=draft.sides.length)return;
    const active=()=>view==='editor'&&draft===cardDraft&&accountScope===scope()&&!!document.querySelector('[data-learning-form=save-card]');
    openPersonalAIImage({title:`Create an image for side ${index+1}`,prefillChatGPT:true,isActive:active,onImage:async(file)=>{
     const jpeg=await compactSharedPhoto(file);
     if(!active())throw Error('The card is no longer open. Open it again before adding an image.');
     draft.media[index]??={};
     draft.media[index].image='data:image/jpeg;base64,'+jpeg;
     refresh();setNotice('Image attached to this draft. Save card to keep it.');
     return true;
    }});
    break;
   }
   case 'clear-media':if(draft?.media[a.index]){delete draft.media[a.index][a.kind];show('editor');}break;
   case 'preview-card':show('preview');break;
   case 'remove-card':if(current&&current.deck===open?.id)await promptRemove('card',current);break;
   case 'remove-deck':await promptRemove('deck',a.id?model.decks.find(d=>d.id===a.id):open);break;
   case 'restore':if(lastRemoved&&await transact({[lastRemoved.k]:lastRemoved.value})){lastRemoved=null;refresh();setNotice('Restored.');}break;
   case 'archive':
    if(open&&await transact({[key('deck',open.id)]:{...open,archived:!open.archived}}))show('deck');break;
   case 'duplicate-deck':{
    if(!open)return;const d={...open,title:cap(open.title+' (copy)',100),id:id(),created:Date.now(),archived:false},changes={[key('deck',d.id)]:d};
    for(const c of model.cards.filter(c=>c.deck===open.id)){const v={...cleanCard(c),id:id(),deck:d.id,created:c.created};changes[key('card',v.id)]=v;}
    if(await transact(changes)){deckId=d.id;show('deck');}break;
   }
   case 'reminder':if(typeof onReminder==='function')onReminder();break;
   case 'record-audio':{
    if(!draft||typeof MediaRecorder==='undefined'||!navigator.mediaDevices?.getUserMedia){setNotice('Recording is unavailable. You can still upload an audio file.');return;}
    if(recording){stopRecording();break;}
    const index=Number(a.index),same=account,work={index,discard:false};recording=work;
    try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:true});work.stream=stream;
     if(recording!==work||same!==scope()||view!=='editor'||!document.querySelector('[data-learning-sheet]')){stream.getTracks().forEach(t=>t.stop());if(recording===work)recording=null;return;}
     const type=['audio/webm;codecs=opus','audio/ogg;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
     work.recorder=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:24000}:{});
     const chunks=[];
     work.recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
     work.recorder.onerror=()=>{work.discard=true;stopRecording(true);setNotice('Recording failed. Try an audio upload.');};
     work.recorder.onstop=()=>{
      clearTimeout(work.timer);stream.getTracks().forEach(t=>t.stop());
      if(recording===work)recording=null;
      if(work.discard||same!==scope()||view!=='editor'||!draft)return;
      const mime=(work.recorder.mimeType||chunks[0]?.type||'').split(';')[0];
      const blob=new Blob(chunks,{type:mime});
      if(!blob.size||blob.size>409600){refresh();setNotice('This recording could not be saved. Try a shorter clip or upload an audio file.');return;}
      const reader=new FileReader();
      reader.onload=()=>{if(same!==scope()||view!=='editor'||!draft)return;if(!validMedia(reader.result)||!reader.result.startsWith('data:audio/')){refresh();setNotice('This recording format could not be read. Try an audio upload.');return;}
       draft.media[index]??={};draft.media[index].audio=reader.result;refresh();setNotice('Recording attached. Save card to keep it.');};
      reader.readAsDataURL(blob);
     };
     work.recorder.start();work.timer=setTimeout(()=>stopRecording(),25_000);
     b.querySelector('span').textContent='Stop recording';setNotice('Recording for up to 25 seconds. Tap Stop recording when finished.');
    }catch{if(recording===work)recording=null;work.stream?.getTracks().forEach(t=>t.stop());setNotice('Microphone unavailable or permission denied. You can upload an audio file instead.');}
    break;
   }
   case 'export-tsv':if(open)download(open.title+'.tsv',exportLearningTSV(model.cards.filter(c=>c.deck===open.id)),'text/tab-separated-values;charset=utf-8');break;
   case 'export-deck':if(open)downloadJSON(open);break;
   case 'export-backup':if(open)downloadJSON(open,true);break;
   case 'import':startImport();break;
   case 'create-ai':
    aiChoice=getLearningAIProvider(storage());
    if(!aiChoice)startImport('ai');else launchAI(aiChoice);
    break;
   case 'resume-ai':startImport('ai');break;
   case 'change-ai':startImport('ai');focus('[data-learning-form=ai-provider] select');break;
   case 'import-here':startImport('existing');break;
   case 'import-deluxe':startImport('deluxe');break;
   case 'template':download('Unbound-flashcard-template.tsv','Text 1\tText 2\tCategory 1\r\nGuten Morgen\tGood morning\tGerman\r\n','text/tab-separated-values;charset=utf-8');break;
   case 'pick-import-file':b.closest('form')?.querySelector('[data-learning-import-file]')?.click();break;
   case 'paste-cards':{
    if(view!=='import')return;
    const generation=++importGeneration,before=scope();
    const current=()=>generation===importGeneration&&before===scope()&&view==='import'&&!!document.querySelector('[data-learning-form="paste-import"]');
    b.disabled=true;
    if(importMode==='ai')importStatus('If your device asks, choose Paste to allow access.');
    let value;
    try{
     if(!navigator.clipboard?.readText)throw Error('Clipboard unavailable');
     value=await navigator.clipboard.readText();
    }catch{
     if(current()){
      manualPaste=true;
      importStatus(importMode==='ai'?'Paste the cards manually: press and hold in the box, then choose Paste.':'Clipboard access was blocked. Press and hold below, then choose Paste.');
      const area=document.querySelector('[data-learning-manual-paste]');
      if(area){area.hidden=false;area.querySelector('textarea').focus();}
     }
    }finally{b.disabled=false;}
    if(current()&&typeof value==='string'){failedImport=null;await importTextCards(value);}
    break;
   }
   case 'example':begin('sequential',true);break;
   case 'choose-study':if(open)show('study-choices');break;
   case 'start':begin(a.mode);break;
   case 'resume':
    if(session){if(draft?.fromStudy){deckId=session.priorDeck||'';draft=null;}show('study');}break;
   case 'pause':show('home');break;
   case 'reveal':if(session&&!session.reveal){session.reveal=true;refresh();focus('[data-learning-revealed]');}break;
   case 'next':if(session&&!session.scheduled)nextCard();break;
   case 'previous':if(session&&!session.scheduled)nextCard(-1);break;
   case 'rate':{
    if(!session?.scheduled||!session?.reveal||!learningRatings.some(r=>r.id===a.rating))return;
    const c=studyCard(model);if(!c)return;
    sessionAction=true;
    const now=Date.now(),previous=model.schedules.get(c.id),event={id:id(),card:c.id,rating:a.rating,created:now,first:!previous,seconds:Math.max(0,Math.min(600,Math.round((now-session.started)/1000))),version:learningSchedulerVersion,schedule:scheduleLearningReview(previous,a.rating,now)};
    try{if(await transact({[key('review',event.id)]:event})){session.undo={event,pos:session.pos};session.rated++;nextCard();}}finally{sessionAction=false;}
    break;
   }
   case 'undo-rating':
    if(session?.undo){const {event,pos}=session.undo;
     if(await transact({[key('review',event.id)]:{...event,deleted:true}})){session.undo=null;session.rated=Math.max(0,session.rated-1);session.pos=pos;session.reveal=true;refresh();focus('.learning-ratings button');}}
    break;
   case 'flag':{
    const c=session&&studyCard(model);if(c&&!session.sample&&await transact({[key('card',c.id)]:{...c,flagged:!c.flagged}}))refresh();
    break;
   }
   case 'listen':{
    const c=session&&studyCard(model);
    if(!c||typeof speechSynthesis==='undefined'||typeof SpeechSynthesisUtterance==='undefined'){setNotice('Read aloud is unavailable on this device.');return;}
    const side=session.mode==='reverse'?(session.reveal?0:1):(session.reveal?1:0),text=c.sides[side];
    if(!text){setNotice('There is no text to read on this side.');return;}
    const voice=settings(),u=new SpeechSynthesisUtterance(text);
    u.lang=voice.lang||document.documentElement.lang||'en-GB';u.rate=Number(voice.rate)||1;u.voice=speechSynthesis.getVoices().find(v=>v.voiceURI===voice.voice)||null;u.onerror=()=>setNotice('This device could not read the card aloud.');speechSynthesis.cancel();speechSynthesis.speak(u);break;
   }
   case 'fullscreen':
    try{const study=document.querySelector('.learning-sheet');if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else throw Error();}catch{setNotice('Full screen is not supported in this browser.');}break;
  }
 }
 document.addEventListener('click',click);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRecording(true);});
 document.addEventListener('click',e=>{if(recording&&!e.target.closest?.('[data-learning-sheet]'))stopRecording(true);},true);
 document.addEventListener('keydown',e=>{
  const sheet=document.querySelector('[data-learning-sheet]');if(!sheet||view!=='study'||!session||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.target.closest?.('input,textarea,select,[contenteditable],audio,a,summary,dialog'))return;
  if(e.code==='Space'&&e.target.closest?.('button'))return;
  const selector=e.code==='Space'&&!session.reveal?'[data-learn="reveal"]':/^[1-4]$/.test(e.key)&&session.reveal&&session.scheduled?`[data-learn="rate"]:nth-child(${e.key})`:e.key==='ArrowRight'&&!session.scheduled?'[data-learn="next"]':e.key==='ArrowLeft'&&!session.scheduled?'[data-learn="previous"]':'';
  const b=selector&&sheet.querySelector(selector);if(b){e.preventDefault();b.click();}
 });
 return {render,isHome:()=>view==='home'};
}
