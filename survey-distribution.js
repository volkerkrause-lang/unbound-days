// No requests or tracking. These helpers operate only on supplied definitions
// and the response rows the owner is already permitted to see.
const weights={choice:12,rating:10,text:40};
export function surveyInvitation(survey,link){
 const questionCount=survey.questions.length;
 const minutes=Math.max(1,Math.ceil(survey.questions.reduce((n,q)=>n+(weights[q.kind]??25),0)/60));
 const detail=`${questionCount} ${questionCount===1?'question':'questions'} · About ${minutes} ${minutes===1?'minute':'minutes'} (estimated)`;
 const text=[survey.title,survey.intro?.trim(),detail,'No sign-in needed.'].filter(Boolean).join('\n\n');
 return {detail,text,message:text+'\n\n'+link};
}
export function responseCell(q,value){
 if(q.kind==='multi')return Array.isArray(value)?value.filter(n=>Number.isInteger(n)&&q.options[n]!=null).map(n=>q.options[n]).join('; '):'';
 if(q.kind==='number')return Number.isFinite(value)?String(value):'';
 if(['choice','select'].includes(q.kind))return Number.isInteger(value)&&value>=0&&value<q.options.length?q.options[value]:'';
 if(q.kind==='rating')return Number.isInteger(value)&&value>=1&&value<=5?String(value):'';
 return typeof value==='string'?value:'';
}
function csvCell(value){
 // Force formula-looking cells to text for Excel-compatible export, including
 // values with leading whitespace/control characters. Every cell is quoted.
 const literal=String(value??'');
 const safe=/^[\s\u0000-\u001f\u007f]*[=+\-@\uff1d\uff0b\uff0d\uff20]|^[\t\r\n]/u.test(literal)?"'"+literal:literal;
 return '"'+safe.replaceAll('"','""')+'"';
}
export function surveyDay(value){
 if(!value)return '';
 const d=new Date(value);return Number.isFinite(d.valueOf())?d.toISOString().slice(0,10):'';
}
export function filterSurveyRows(rows,from='',to=''){
 if(!from&&!to)return rows;
 return rows.filter(row=>{const day=surveyDay(row.submitted_at);return day&&(!from||day>=from)&&(!to||day<=to);});
}
export function surveyDayTotals(rows){
 const days=new Map();let undated=0;
 for(const row of rows){
  const day=surveyDay(row.submitted_at);
  if(!day){undated++;continue;}
  days.set(day,(days.get(day)||0)+1);
 }
 return {days:[...days.entries()].sort(([a],[b])=>a.localeCompare(b)),undated};
}
export function surveyCsv(questions,rows,{includeDate=false}={}){
 return '\ufeff'+[
  ['Response',...(includeDate?['Submitted (UTC)']:[]),...questions.map((q,i)=>`Q${i+1}: ${q.prompt}`)],
  ...rows.map((r,i)=>[i+1,...(includeDate?[surveyDay(r.submitted_at)?new Date(r.submitted_at).toISOString():'']:[]),...questions.map((q,n)=>responseCell(q,r.answers?.[n]))])
 ].map(line=>line.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
