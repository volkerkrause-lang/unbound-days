// Non-ML English proofreading. Suggestions are intentionally conservative:
// never rewrite wording, names, URLs, numbers, or formatted code. All work
// stays on the device and the writer chooses whether to apply the suggestion.
const COMMON=Object.freeze({teh:'the',recieve:'receive',recieved:'received',recieving:'receiving',definately:'definitely',aslo:'also',thier:'their',seperate:'separate',seperately:'separately',occured:'occurred',ocurring:'occurring',accomodate:'accommodate',acommodate:'accommodate',mispeled:'misspelled',becuase:'because',freind:'friend',untill:'until',woudl:'would',shoudl:'should',couldnt:"couldn't",wouldnt:"wouldn't",dont:"don't",doesnt:"doesn't",didnt:"didn't",cant:"can't",isnt:"isn't",arent:"aren't"});
const TOKEN=/(?:https?:\/\/[^\s]+|www\.[^\s]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|[@#][\p{L}\p{N}_]+|[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*)/gu;
const LETTERS=/^[a-z]+$/;
const keepLine=line=>/^\s*(?:[-*•#]|\d+[.)]\s|>|\x60{3})/.test(line)||/https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/.test(line);
const preserveCase=(source,word)=>/^[A-Z][a-z]+$/.test(source)?word[0].toUpperCase()+word.slice(1):word;
function distance(a,b){
 const d=Array.from({length:a.length+1},()=>Array(b.length+1));for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}
 return d[a.length][b.length];
}
const complement=/\b(?:and|or|but|that|whether|because|if|when|where|why|how|what|which|as|since|until|although|unless|like|so|think|thinks|thought|believe|believes|believed|know|knows|knew|hope|hopes|hoped|say|says|said|tell|told|hear|heard|feel|feels|felt|wonder|wondered|mean|means|meant|remember|remembered|expect|expected|assume|assumed|realise|realised|realize|realized|imagine|imagined|notice|noticed|see|saw|understand|understood|agree|agreed|suggest|suggested|decide|decided|sure|certain|clear|obvious|possible|likely|important|fact|idea|reason|way|time|day|moment|thing|point|would|could|should|will|have|has|had|is|are|was|were)\s*$/i;
const finite=/\b(?:am|is|are|was|were|have|has|had|will|would|shall|should|can|could|do|does|did|went|came|made|took|saw|said|got|left|felt|found|thought|wanted|needed|liked|loved|worked|enjoyed|finished|arrived|started|visited|celebrated|stayed|watched|looked|seemed)\b/i;
const introductory=/^(\s*(?:however|therefore|fortunately|unfortunately|nevertheless|in fact|for example|on the other hand|in the meantime|to be honest|first of all|in other words))\s+(?=[\p{L}])/iu;
function punctuate(line){
 if(keepLine(line)||!line.trim())return line;
 // Split high-confidence run-on clauses at overt subject starts, only after
 // a full statement and never after conjunctions or complement-taking words.
 // Intentionally avoid guessing every possible boundary.
 const starts=/\s+(?=(?:(?:this|that)\s+(?:is|was|seems|seemed|feels|felt|will|has)\b|(?:the|my|our|their|your)\s+[a-z]+\s+(?:will|are|were|have|had|has|is|was)\b))/gi;
 let out='',last=0,segStart=0;
 for(const m of line.matchAll(starts)){
  const previous=line.slice(segStart,m.index),sentence=previous.split(/[.!?;:]\s*/).at(-1)||'';
  if(sentence.trim().split(/\s+/).length<4||!finite.test(sentence)||complement.test(sentence)||/[,;:—-]\s*$/.test(sentence)||/\b(?:think|believe|hope|know|said|told|wonder|remember|realise|realize|suspect|expect|assume)\b/i.test(sentence))continue;
  out+=line.slice(last,m.index)+'. ';last=m.index+m[0].length;segStart=last;
 }
 line=out+line.slice(last);
 // Add commas to clear independent contrasts and familiar introductory
 // transitions, but not between two verbs with the same subject.
 line=line.replace(/([^.!?;:,]+?)\s+(but|yet)\s+(?=(?:i|we|you|he|she|they|it|this|that)\s+(?:am|is|are|was|were|have|has|had|will|would|can|could|do|does|did)\b)/gi,(all,left,join)=>finite.test(left)&&left.trim().split(/\s+/).length>=4?left+', '+join+' ':all);
 line=line.split(/(?<=[.!?])\s+/).map(s=>s.replace(introductory,'$1, ')).join(' ');
 return line;
}
export function offlineProofread(text,checker,{limit=25000,maxUnknown=80}={}){
 const original=String(text);if(original.length>limit)return {text:original,spelling:0,punctuation:false,uncertain:[],limited:true};
 let spelling=0,unknown=0,limited=false;const uncertain=new Map(),cache=new Map();
 const corrected=original.split('\n').map(line=>{
  if(keepLine(line))return line;
  return line.replace(TOKEN,(word,offset)=>{
   const lower=word.toLowerCase();if(!/^[A-Za-z]+$/.test(word)||word.length<3||word.length>32||/^[A-Z]{2,}$/.test(word)||/\b(?:Dr|Mr|Mrs|Ms|Prof)\.?\s+$/i.test(line.slice(0,offset)))return word;
   if(Object.hasOwn(COMMON,lower)){const next=preserveCase(word,COMMON[lower]);if(next!==word)spelling++;return next;}
   // Capitalised unfamiliar words may be names or places: leave them alone.
   if(word!==lower||checker.correct(word))return word;
   let candidate=cache.get(word);
   if(candidate===undefined){
    if(++unknown>maxUnknown){limited=true;return word;}
    const suggestions=[...new Set(checker.suggest(word))].filter(w=>LETTERS.test(w)&&distance(word,w)<=2);
    candidate=suggestions.length===1?suggestions[0]:null;
    cache.set(word,candidate);
    if(!candidate&&suggestions.length&&uncertain.size<8)uncertain.set(word,suggestions.slice(0,3));
   }
   if(candidate&&candidate!==word){spelling++;return candidate;}
   return word;
  });
 }).join('\n');
 const final=corrected.split('\n').map(line=>{
  if(keepLine(line))return line;
  return punctuate(line).replace(/([^\s.!?:;,]) +([,.;!?])/g,'$1$2')
   .replace(/(^\s*|[.!?]\s+)([a-z])/g,(_,start,letter)=>start+letter.toUpperCase())
   .replace(/(^|\s)i(?=\s|[,.!?]|['’]|$)/g,'$1I')
   .replace(/\b(?:new year)(?=(?:['’]s)?\s+(?:eve|day)\b)/gi,'New Year')
   .replace(/\b(celebrat(?:e|es|ed|ing) (?:the )?)new year\b/gi,'$1New Year')
   .replace(/^(?=.*\S)(.*(?:[A-Za-zÀ-ž]|[0-9]))$/g,(whole,words)=>words.trim().split(/\s+/).length>=4?words+'.':whole);
 }).join('\n');
 return {text:final,spelling,punctuation:final!==corrected,uncertain:[...uncertain].map(([word,suggestions])=>({word,suggestions})),limited};
}
