// Definitions only. A template never includes responses or private records.
const choice=(prompt,...options)=>({kind:'choice',prompt,options:options.join('\n')});
const rating=prompt=>({kind:'rating',prompt,options:''});
const text=prompt=>({kind:'text',prompt,options:''});
export const surveyTemplates=[
 {id:'teaching',title:'Teaching session feedback',tag:'Learning',kind:'rating',intro:'Tell us how well this teaching session worked for you.',questions:[rating('How clearly were the main ideas explained?'),rating('How useful was the session for your learning?'),text('What would make the next session better?')]},
 {id:'course',title:'Course evaluation',tag:'Learning',kind:'rating',intro:'Help us improve the course for the next group.',questions:[rating('How well did the course meet its stated aims?'),choice('How did the pace feel?','Too slow','About right','Too fast'),text('Which part of the course would you change?')]},
 {id:'audit',title:'Departmental audit',tag:'Work',kind:'choice',intro:'Review a process, not an individual. Do not include names, records, patient details or confidential information.',questions:[choice('Was the agreed process followed?','Yes','Partly','No','Not applicable'),choice('Was the relevant checklist available?','Yes','No','Not applicable'),text('What could make this process easier to follow?')]},
 {id:'improvement',title:'Quality improvement project',tag:'Work',kind:'choice',intro:'Help us assess a change in our way of working. Do not include patient or confidential details.',questions:[choice('What effect has the change had on your work?','Easier','No noticeable change','Harder','Not sure'),rating('How easy is the new process to use?'),text('What one thing should we try next?')]},
 {id:'wellbeing',title:'Team wellbeing',tag:'Work',kind:'rating',intro:'Share your experience of the working environment. Please do not identify individuals or include medical information.',questions:[rating('How manageable has your workload felt recently?'),rating('How well supported do you feel by the team?'),text('What practical change would most help the team?')]},
 {id:'event',title:'Event feedback',tag:'Events',kind:'rating',intro:'Tell us what worked and what we should change next time.',questions:[rating('How would you rate the event overall?'),choice('How was the event length?','Too short','About right','Too long'),text('What should we keep or change next time?')]},
 {id:'training',title:'Training needs assessment',tag:'Learning',kind:'choice',intro:'Help us choose the most useful training and how to deliver it.',questions:[text('What skill would you most like to develop?'),choice('Which training format would suit you best?','In person','Live online','Self-paced','No preference'),rating('How confident do you feel in this area currently?')]},
 {id:'customer',title:'Customer feedback',tag:'Work',kind:'rating',intro:'Tell us about your experience so we can improve it.',questions:[rating('How easy was it to get what you needed?'),rating('How satisfied were you overall?'),text('What could we do better?')]},
 {id:'personal',title:'Personal questionnaire',tag:'Personal',kind:'text',intro:'Share your preferences to help me make a decision.',questions:[choice('Which option suits you best?','Option A','Option B','No preference'),text('What matters most to you about this decision?')]},
 {id:'blank',title:'Blank survey',tag:'Start from scratch',kind:'text',intro:'',questions:[]}
];
export function templateDraft(id){
 const item=surveyTemplates.find(template=>template.id===id);
 if(!item)return null;
 if(id==='blank')return {title:'',intro:'',questions:[choice('','Yes','No')]};
 return {title:item.title,intro:item.intro,questions:structuredClone(item.questions)};
}

// Only copy author-editable definition fields. Never copy IDs, receipts,
// responses, active windows, or sharing status from a published record.
export function privateTemplate(source,newKey=()=>crypto.randomUUID()){
 const sourceKeys=new Map();
 const questions=source.questions.map(q=>{
  const key=newKey();
  if(q.key)sourceKeys.set(q.key,key);
  return {key,kind:q.kind,prompt:q.prompt,options:Array.isArray(q.options)?q.options.join('\n'):q.options||'',required:q.required!==false};
 });
 for(const [i,q] of source.questions.entries()){
  if(q.rule&&sourceKeys.has(q.rule.source))questions[i].rule={source:sourceKeys.get(q.rule.source),choice:q.rule.choice};
  const route=source.routing?.[i];
  if(route&&questions[route.source]){
   const choice=source.questions[route.source].options?.[route.option];
   if(typeof choice==='string')questions[i].rule={source:questions[route.source].key,choice};
  }
 }
 return {isTemplate:true,title:source.title,intro:source.intro,thanks:source.thanks||source.thank_you||'',questions};
}
export function editableTemplateCopy(template,newKey){
 const draft=privateTemplate(template,newKey);
 delete draft.isTemplate;
 return draft;
}
