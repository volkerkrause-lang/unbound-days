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
const htmlEscape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
export function surveyInvitationEmail(survey,link){
 const url=new URL(link);
 if(!['https:','http:'].includes(url.protocol))throw new TypeError('Invalid survey link');
 const href=htmlEscape(url.href),cover=htmlEscape(new URL('./assets/survey-invitation-v3.jpg',url).href);
 const title=htmlEscape(survey.title),intro=htmlEscape(survey.intro?.trim()).replace(/\r?\n/g,'<br>');
 const invite=surveyInvitation(survey,url.href);
 const html=`<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;border:1px solid #d8c4a2;border-radius:14px;background-color:#fbf5e7;color:#213e30;font-family:Arial,sans-serif"><tbody><tr><td><a href="${href}"><img src="${cover}" alt="Ringbound survey invitation" width="538" style="display:block;width:100%;max-width:538px;height:auto;border:0;border-radius:13px 13px 0 0"></a></td></tr><tr><td style="padding:24px"><p style="margin:0;color:#745127;font-size:12px;letter-spacing:2px">RINGBOUND SURVEY</p><h1 style="font-family:Georgia,serif;font-size:28px;margin:10px 0">${title}</h1>${intro?`<p style="line-height:1.5">${intro}</p>`:''}<p style="font-size:14px;color:#4a584c">${htmlEscape(invite.detail)}. No sign-in needed.</p><p style="margin:24px 0 8px"><a href="${href}" style="display:inline-block;background-color:#234b39;color:#fff;text-decoration:none;padding:12px 19px;border-radius:8px;font-weight:bold">Open survey</a></p></td></tr></tbody></table>`;
 return {html,text:invite.message};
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
