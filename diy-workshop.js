import {plumbingLessons} from './diy-workshop-plumbing.js?v=1';
import {serviceLessons} from './diy-workshop-services.js?v=1';
import {fixingLessons} from './diy-workshop-fixings.js?v=1';
import {diyIcon as icon} from './diy-workshop-illustrations.js?v=1';
import {workshopLesson,lessonItems,nextLessonSection,quizKey,sectionIds} from './diy-workshop-lesson.js?v=1';

const originalChapters=[
 {id:'measure', title:'Measure twice', icon:'ruler', medal:'True Measure', time:8, intro:'Read a metric tape measure and record dimensions you can trust.', video:'Ioo4a2-9NI0', source:'Howcast', tools:'Tape measure, pencil, paper and a small box', read:'Use the centimetre and millimetre markings. Keep the blade straight, and write down both the number and its unit. Get a second reading before using any measurement.', practice:['Measure a small box along its straight edge.', 'Record width and depth in millimetres, then repeat to check.'], question:'The tape shows 12 cm and 5 mm. What should you write in millimetres?', answers:['120 mm','125 mm','150 mm'], correct:1, explanation:'12 cm is 120 mm. Add the remaining 5 mm to get 125 mm.'},
 {id:'patch', title:'Fill a small wall hole', icon:'wall', medal:'Smooth Finish', time:12, intro:'Practise a tidy repair for a small, shallow nail hole in sound plaster.', video:'ddXpxup3lhc', source:'Wickes', tools:'Ready-mixed filler, filling knife and a scrap practice surface', read:'For a small nail hole on a sound, dry surface, follow the filler label and smooth lightly with a filling knife. Leave it to dry for the time on the pack before finishing. Stop if there’s damp, a spreading crack or an unknown coating; don’t disturb it.', practice:['Choose a practice board or a small, suitable existing nail hole.', 'Smooth the filler and check the drying time on the pack.'], question:'When can you finish or decorate the patch?', answers:['As soon as it looks white','Once it has dried as specified on the pack','Straight after filling'], correct:1, explanation:'The label’s drying guidance is more reliable than colour or touch alone.'},
 {id:'prep', title:'Prepare before you paint', icon:'paint', medal:'Perfect Prep', time:10, intro:'Set up a clean painting area so the finish is smoother and the edges are neater.', video:'WrIk-fWCbwM', source:'Wickes', tools:'Dust sheet, low-tack masking tape and a clean cloth', read:'Clear and protect the work area, then make sure the sound surface is clean and dry. Test masking tape in an inconspicuous place before using it on a finished surface. Don’t sand unknown old coatings.', practice:['Put a dust sheet down and clear a safe space to work.', 'Clean a test patch and leave it to dry.'], question:'What should the surface be like before you start painting?', answers:['Clean, dry and sound','Dusty but dry','Still damp from cleaning'], correct:0, explanation:'Paint adheres more reliably to a clean, dry, sound surface.'},
 {id:'hinge', title:'Align a cupboard door', icon:'door', medal:'Steady Hand', time:10, intro:'Learn what the adjustment screws do on a standard concealed hinge.', video:'FKGoPsgsb6M', source:'Woodworker Express', tools:'A correctly fitting hand screwdriver and a standard cabinet hinge', read:'Identify the hinge model and use its instructions; adjustment screws vary. Support the door and make one small adjustment at a time. Do not remove mounting screws; stop if the door or hinge is loose or damaged.', practice:['Identify the adjustment screw using the hinge instructions.', 'Compare the door gap before and after one small adjustment, or rehearse on a spare hinge.'], question:'What is the easiest way to tell which adjustment helped?', answers:['Turn all screws together','Remove the mounting screws','Make one small adjustment, then recheck the gap'], correct:2, explanation:'Changing one thing at a time lets you see its effect and undo it if needed.'}
];
const newChapters=[...plumbingLessons,...serviceLessons,...fixingLessons];
const additionOrder=['dripping-tap','wall-mounting','blocked-sink','running-toilet','radiators','household-electrics','door-repairs'];
const chapters=[...originalChapters,...additionOrder.map(id=>newChapters.find(ch=>ch.id===id))];
export const workshopChapterIds=chapters.map(ch=>ch.id);
const key=(chapter,item)=>`diy-workshop:${chapter.id}:${item}`;
export function createDiyWorkshop({entries,saveEntries,render,toast,scope,canEdit,isOpen}){
 let active=null, account=null, feedback='', saving=false, quizFeedback={}, panels=new Map();
 const done=(chapter,item)=>entries()[key(chapter,item)]==='yes';
 const lessonTotal=chapter=>lessonItems(chapter).filter(item=>done(chapter,item)).length;
 const complete=chapter=>lessonTotal(chapter)===lessonItems(chapter).length;
 const getLocalResume=()=>{try{return JSON.parse(localStorage.getItem('diy-workshop-resume:'+account));}catch{return null;}};
 function remember(chapter,section){
  if(!chapter?.quiz||!sectionIds.includes(section)||!account)return;
  try{localStorage.setItem('diy-workshop-resume:'+account,JSON.stringify({id:chapter.id,section}));}catch{}
 }
 function getResume(){
  const saved=newChapters.find(ch=>ch.id===getLocalResume()?.id);
  return saved&&!complete(saved)?saved:chapters.find(ch=>ch.quiz&&lessonTotal(ch)>0&&!complete(ch));
 }
 function resetScope(){const id=scope();if(id!==account){account=id;active=null;feedback='';quizFeedback={};panels=new Map();}}
 function openPanels(chapter){
  if(!panels.has(chapter.id)){
   const local=getLocalResume();
   const preferred=local?.id===chapter.id&&sectionIds.includes(local.section)?local.section:null;
   panels.set(chapter.id,new Set([preferred||nextLessonSection(chapter,item=>done(chapter,item))]));
  }
  return panels.get(chapter.id);
 }
 function refresh(focus){if(!isOpen())return;render();document.querySelector(focus)?.focus({preventScroll:true});}
 function view(){
  resetScope();
  const learned=chapters.reduce((sum,chapter)=>sum+lessonTotal(chapter),0), total=chapters.reduce((sum,ch)=>sum+lessonItems(ch).length,0), medals=chapters.filter(complete).length, next=getResume()||chapters.find(chapter=>!complete(chapter));
  const chapter=chapters.find(chapter=>chapter.id===active);
  const progress=`<section class="diy-progress" aria-label="Your workshop progress"><div><strong>${Math.round(learned/total*100)}% complete</strong><span>${learned} of ${total} steps · ${medals} of ${chapters.length} medals</span></div><progress aria-label="Workshop steps finished" value="${learned}" max="${total}"></progress></section>`;
  const marker=(item,label)=>`<button type="button" class="diy-marker" data-diy-mark="${item}" aria-pressed="${done(chapter,item)}" ${!canEdit()?'disabled':''}><span class="diy-tick" aria-hidden="true">${done(chapter,item)?'✓':''}</span>${label}</button>`;
  const body=chapter?`<article class="diy-page"><div class="diy-page-top"><button type="button" class="notebook-back" data-diy-open="contents">Back to contents</button><span>Chapter ${chapters.indexOf(chapter)+1} of ${chapters.length} · ${chapter.time} min${chapter.difficulty?' · '+chapter.difficulty:''}</span></div><h2 tabindex="-1" data-diy-heading>${chapter.title}</h2><p class="diy-intro">${chapter.intro}</p>${chapter.quiz?workshopLesson(chapter,{marker,done:item=>done(chapter,item),open:openPanels(chapter),feedback:quizFeedback,canEdit:canEdit()}):`<div class="diy-book-spread"><section><h3>1. Read or watch</h3><p>${chapter.read}</p><a class="diy-video" href="https://www.youtube.com/watch?v=${chapter.video}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span> Watch on YouTube <small>${chapter.source}</small></a>${marker('read','I reviewed this lesson')}</section><section><h3>2. Try it yourself</h3><p><strong>Have ready:</strong> ${chapter.tools}.</p>${chapter.practice.map((item,index)=>marker('practice-'+index,item)).join('')}<h3>3. Check your understanding</h3><fieldset class="diy-quiz"><legend>${chapter.question}</legend>${chapter.answers.map((answer,index)=>`<button type="button" data-diy-answer="${index}" ${done(chapter,'quiz')||!canEdit()?'disabled':''}>${answer}</button>`).join('')}</fieldset><p class="diy-feedback" role="status" tabindex="-1">${done(chapter,'quiz')?'Correct. '+chapter.explanation:feedback}</p></section></div>`}${complete(chapter)?`<div class="diy-earned" role="status">${icon('medal')} <strong>${chapter.medal} medal earned</strong></div>`:''}<div class="diy-page-turn">${chapters[chapters.indexOf(chapter)-1]?`<button type="button" data-diy-open="${chapters[chapters.indexOf(chapter)-1].id}">‹ Previous chapter</button>`:''}${chapters[chapters.indexOf(chapter)+1]?`<button type="button" data-diy-open="${chapters[chapters.indexOf(chapter)+1].id}">Next chapter ›</button>`:`<button type="button" data-diy-open="contents">All chapters ›</button>`}</div></article>`:
   `<section class="diy-hero"><div><span class="diy-kicker">The home skills handbook</span><h2 tabindex="-1" data-diy-heading>Small fixes, real skills</h2><p>Watch, try it yourself and check what you remember. Finish every step in a chapter to earn its medal.</p></div><div class="diy-crest">${icon('book')}</div>${next?`<button type="button" data-diy-open="${next.id}">${learned||getResume()?'Continue learning':'Start the first chapter'} <span aria-hidden="true">→</span></button>`:''}</section><section aria-label="Contents"><div class="diy-contents-label"><h3>Chapters</h3><span>${chapters.length} chapters</span></div><div class="diy-index">${chapters.map((ch,i)=>`<button type="button" class="diy-index-chapter" data-diy-open="${ch.id}"><span class="diy-chapter-icon">${icon(ch.icon)}</span><span class="diy-chapter-text"><small>CHAPTER ${i+1} · ${ch.time} MIN${ch.difficulty?' · '+ch.difficulty.toUpperCase():''}</small><strong>${ch.title}</strong><span>${ch.intro}</span><span class="diy-medal ${complete(ch)?'is-earned':''}">${icon('medal')}${complete(ch)?ch.medal+' earned':lessonTotal(ch)+' of '+lessonItems(ch).length+' steps'}</span></span><span aria-hidden="true">›</span></button>`).join('')}</div></section>`;
  return `<div class="diy-workshop">${progress}${body}</div>`;
 }
 function handle(data,button){
  resetScope();
  if(data.diyOpen){
   if(data.diyOpen!=='contents'&&!chapters.some(ch=>ch.id===data.diyOpen))return true;
   active=data.diyOpen==='contents'?null:data.diyOpen;feedback='';quizFeedback={};
   const opened=chapters.find(ch=>ch.id===active);
   if(opened?.quiz)remember(opened,[...openPanels(opened)].at(-1)||nextLessonSection(opened,item=>done(opened,item)));
   refresh('[data-diy-heading]');return true;
  }
  const chapter=chapters.find(ch=>ch.id===active);
  if(data.diySection){
   if(!chapter?.quiz||!sectionIds.includes(data.diySection))return true;
   const shown=openPanels(chapter), section=data.diySection;
   if(shown.has(section))shown.delete(section);else{shown.add(section);remember(chapter,section);}
   refresh(`[data-diy-section="${section}"]`);return true;
  }
  if(!data.diyMark&&!('diyAnswer' in data))return false;
  if(!chapter||saving||!canEdit())return true;
  const answer='diyAnswer' in data;
  const question=chapter.quiz&&answer&&/^\d+$/.test(data.diyQuestion??'')?Number(data.diyQuestion):null;
  if(chapter.quiz&&answer&&(question===null||!chapter.quiz[question]))return true;
  const item=answer?(chapter.quiz?quizKey(question):'quiz'):data.diyMark;
  if(!lessonItems(chapter).includes(item)||!answer&&(item==='quiz'||item.startsWith('quiz-')))return true;
  let focus=`[data-diy-mark="${item}"]`;
  if(answer){
   if(done(chapter,item)||!/^\d+$/.test(data.diyAnswer??''))return true;
   const selected=Number(data.diyAnswer), correct=chapter.quiz?chapter.quiz[question].correct:chapter.correct;
   if(selected>=(chapter.quiz?chapter.quiz[question].answers.length:chapter.answers.length))return true;
   focus=chapter.quiz?`[data-diy-feedback="${question}"]`:'.diy-feedback';
   if(selected!==correct){
    if(chapter.quiz)quizFeedback[question]=selected;
    else feedback='Not quite. Revisit the lesson and try another answer.';
    refresh(focus);return true;
   }
  }
  const flag=answer||!done(chapter,item)?'yes':'no',originalAccount=account;
  const patch={[key(chapter,item)]:flag};
  saving=true;if(button)button.disabled=true;
  (async()=>{try{
   if(!await saveEntries(patch))throw new Error();
   if(account===originalAccount&&scope()===originalAccount&&active===chapter.id)refresh(focus);
  }catch{if(scope()===originalAccount&&isOpen())toast('Could not save your DIY progress. Please try again.');}
  finally{saving=false;if(button?.isConnected)button.disabled=!canEdit();}})();
  return true;
 }
 return {render:view,handle};
}
