import {diyIcon,mechanismDrawing,stepIcon} from './diy-workshop-illustrations.js?v=0.4.328';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const link=raw=>{try{const u=new URL(raw);if(u.protocol==='https:'&&!u.username&&!u.password)return esc(u.href);}catch{}return '#';};
export const quizKey=i=>'quiz-'+i;
export const sectionIds=['understand','guide','practice','quiz'];
export const lessonItems=ch=>ch.quiz?['read','guide','practice-0','practice-1',...ch.quiz.map((_,i)=>quizKey(i))]:['read','practice-0','practice-1','quiz'];
export function nextLessonSection(ch,done){
 if(!done('read'))return 'understand';
 if(!done('guide'))return 'guide';
 if(ch.practice.some((_,i)=>!done('practice-'+i)))return 'practice';
 if(ch.quiz.some((_,i)=>!done(quizKey(i))))return 'quiz';
 return 'understand';
}
export function workshopLesson(ch,{marker,done,open,feedback,canEdit}){
 function panel(id,n,title,sub,html){
  const expanded=open.has(id);
  return `<section class="diy-lesson-panel"><h3><button class="diy-panel-toggle" type="button" data-diy-section="${id}" aria-expanded="${expanded}" aria-controls="diy-panel-${id}"><small>${n}</small><span>${title}<span class="diy-panel-hint">${sub}</span></span><span class="diy-chevron" aria-hidden="true">⌄</span></button></h3><div id="diy-panel-${id}" class="diy-panel-body" ${expanded?'':'hidden'}>${html}</div></section>`;
 }
 const video=`<a class="diy-video diy-media-card" href="${link(ch.video.url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">▶</span><span><strong>${esc(ch.video.title)}</strong><small>${esc(ch.video.source)} · Opens in a new tab</small></span></a>`;
 const sources=`<details class="diy-sources"><summary>Sources and further reading</summary><ul>${ch.sources.map(([name,url])=>`<li><a href="${link(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a></li>`).join('')}</ul></details>`;
 const fundamentals=`<h4>How it works</h4><div class="diy-fundamentals"><div>${ch.principles.map(p=>`<p>${esc(p)}</p>`).join('')}<ol class="diy-flow" aria-label="How the parts work together">${ch.diagram.map(t=>`<li>${esc(t)}</li>`).join('')}</ol></div>${mechanismDrawing(ch.id,esc)}</div>
  <h4>Tools and materials</h4><ul class="diy-tool-grid">${ch.tools.map(([name,purpose,icon])=>`<li><span class="diy-tool-mark">${diyIcon(icon)}</span><div><strong>${esc(name)}</strong><small>${esc(purpose)}</small></div></li>`).join('')}</ul>
  <aside class="diy-safety"><h4>${diyIcon('shield')} Safety first</h4><ul>${ch.safety.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></aside>
  <h4>Watch and learn</h4>${video}${sources}${marker('read','I’ve reviewed the mechanism and safety checks')}`;
 const steps=`<ol class="diy-steps">${ch.steps.map(([name,body],i)=>`<li><span class="diy-step-picture" aria-hidden="true">${stepIcon(ch.id,i)}</span><div><h4>${esc(name)}</h4><p>${esc(body)}</p></div></li>`).join('')}</ol>
  <h4>What if it doesn’t work?</h4><p>Choose the symptom you see to check the likely cause and what to do next.</p>
  <div class="diy-troubleshooting">${ch.trouble.map(([symptom,cause,solution])=>`<details><summary>${esc(symptom)}</summary><p><strong>Likely cause:</strong> ${esc(cause)}</p><p><strong>What to do:</strong> ${esc(solution)}</p></details>`).join('')}</div>
  ${marker('guide','I’ve worked through the guide and checked when to stop')}`;
 const challenge=`<p>The challenge isn’t a test of speed. If the job isn’t safe, do the observation or rehearsal only.</p>${ch.practice.map((task,i)=>marker('practice-'+i,esc(task))).join('')}`;
 const checked=ch.quiz.filter((_,i)=>done(quizKey(i))).length;
 const questions=ch.quiz.map((q,i)=>{
  const solved=done(quizKey(i)),answer=feedback?.[i],played=Number.isInteger(answer)&&answer>=0&&answer<q.answers.length;
  const message=solved?'Correct. '+q.explanations[q.correct]:played?'Not quite. '+q.explanations[answer]:'';
  return `<fieldset class="diy-quiz diy-question"><legend><span class="diy-question-number">${i+1}</span> ${esc(q.question)}</legend>${q.answers.map((label,j)=>`<button type="button" data-diy-question="${i}" data-diy-answer="${j}" ${solved||!canEdit?'disabled':''} class="${solved&&q.correct===j?'is-correct':!solved&&played&&j===answer?'is-retry':''}">${solved&&q.correct===j?'<span aria-hidden="true">✓ </span>':''}${esc(label)}</button>`).join('')}<p class="diy-feedback" data-diy-feedback="${i}" role="status" tabindex="-1">${esc(message)}</p></fieldset>`;
 }).join('');
 return `<div class="diy-expanded-lesson">${panel('understand','01','Understand, equip and prepare','Mechanism, tools, safety and video',fundamentals)}${panel('guide','02','Follow the practical guide','Illustrated steps and troubleshooting',steps)}${panel('practice','03','Try the practical challenge','Two ways to put it into practice',challenge)}${panel('quiz','04','Check your knowledge',`${checked} of ${ch.quiz.length} answered correctly`,questions)}</div>`;
}
