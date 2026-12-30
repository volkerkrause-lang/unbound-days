// Non-ML English proofreading. Suggestions are intentionally conservative:
// never rewrite wording, names, URLs, numbers, or formatted code. All work
// stays on the device and the writer chooses whether to apply the suggestion.
const COMMON=Object.freeze({teh:'the',recieve:'receive',recieved:'received',recieving:'receiving',definately:'definitely',aslo:'also',thier:'their',seperate:'separate',seperately:'separately',occured:'occurred',ocurring:'occurring',accomodate:'accommodate',acommodate:'accommodate',mispeled:'misspelled',becuase:'because',freind:'friend',untill:'until',woudl:'would',shoudl:'should',couldnt:"couldn't",wouldnt:"wouldn't",dont:"don't",doesnt:"doesn't",didnt:"didn't",isnt:"isn't",arent:"aren't",havnt:"haven't",havent:"haven't",hasnt:"hasn't",wasnt:"wasn't",werent:"weren't",shouldnt:"shouldn't",realy:'really'});
const TOKEN=/(?:https?:\/\/[^\s]+|www\.[^\s]+|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|[@#][\p{L}\p{N}_]+|[\p{L}\p{M}]+(?:['’\-][\p{L}\p{M}]+)*)/gu;
const LETTERS=/^[a-z]+$/;
// Modern vocabulary is not always in the older dictionary. Never strip its
// initial letter merely because the remaining letters form another word.
const MODERN=new Set(['ecommerce','ehealth','ebook','ebooks','email','emails','podcast','podcasts','website','websites','smartphone','smartphones','apps','wifi','online','offline','blog','blogs','blogging','emoji','emojis','webinar','webinars','webcam','webcams','chatbot','chatbots','crowdfunding']);
const quoted=line=>/["“”]|(?:^|\s)[‘'][^‘’'\n]+[’'](?=\s|[.,!?;:]|$)/.test(line);
const keepLine=line=>/^\s*(?:[-*•#]|\d+[.)]\s|>|\x60{3})/.test(line)||/https?:\/\/|www\.|\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/.test(line);
const preserveCase=(source,word)=>/^[A-Z][a-z]+$/.test(source)?word[0].toUpperCase()+word.slice(1):word;
function distance(a,b){
 const d=Array.from({length:a.length+1},()=>Array(b.length+1));for(let i=0;i<=a.length;i++)d[i][0]=i;for(let j=0;j<=b.length;j++)d[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1);}
 return d[a.length][b.length];
}
const complement=/\b(?:and|or|but|that|whether|because|if|when|where|why|how|what|which|as|since|until|although|unless|like|so|think|thinks|thinking|thought|guess|guesses|guessing|guessed|worry|worries|worried|worrying|hoping|wondering|believe|believes|believed|know|knows|knew|hope|hopes|hoped|say|says|said|tell|told|hear|heard|feel|feels|felt|wonder|wondered|mean|means|meant|remember|remembered|expect|expected|assume|assumed|realise|realised|realize|realized|imagine|imagined|notice|noticed|see|saw|understand|understood|agree|agreed|suggest|suggested|decide|decided|sure|certain|clear|obvious|possible|likely|important|fact|idea|reason|way|time|day|moment|thing|point|would|could|should|will|have|has|had|is|are|was|were)\s*$/i;
const finite=/\b(?:(?:i|you|he|she|it|we|they|this|that)['’](?:m|re|s|ve|ll|d)|am|is|are|was|were|have|has|had|will|would|shall|should|can|could|do|does|did|went|came|made|took|saw|said|got|left|felt|found|thought|wanted|needed|liked|loved|worked|enjoyed|finished|arrived|started|visited|celebrated|stayed|watched|looked|seemed|bought|walked|travelled|ate|drank|met|cooked|read|played)\b/i;
const introductory=/^(\s*(?:however|therefore|fortunately|unfortunately|nevertheless|in fact|for example|on the other hand|in the meantime|to be honest|first of all|in other words))\s+(?=[\p{L}])/iu;
// Remove only unmistakable consecutive filler repetitions. Keep emphatic
// repetitions, valid 'that that' and 'had had', punctuation and quotes.
const repeatedFiller=/\b((?:i|you|he|she|it|we|they)['’](?:m|re|s|ve|ll|d)|the|an|a)(?:\s+\1\b)+/gi;
function removeRepetitions(line){return line.replace(repeatedFiller,'$1');}
function punctuate(line){
 if(keepLine(line)||quoted(line)||!line.trim())return line;
 // Split high-confidence run-on clauses at overt subject starts, only after
 // a full statement and never after conjunctions or complement-taking words.
 // Intentionally avoid guessing every possible boundary.
 const starts=/\s+(?=(?:(?:i|you|he|she|it|we|they)['’](?:m|re|s|ve|ll|d)\b|(?:i|you|he|she|it|we|they|this|that)\s+(?:am|is|are|was|were|seems|seemed|feels|felt|will|would|can|could|have|had|has|went|came|bought|walked|travelled|ate|drank|cooked|played|saw|met|made|took|got|left|found|finished|arrived|started|visited|stayed|watched|enjoyed|needed|wanted|do|does|did|don['’]t|doesn['’]t|didn['’]t)\b|(?:the|my|our|their|your)\s+[a-z]+\s+(?:will|are|were|have|had|has|is|was)\b))/gi;
 let out='',last=0,segStart=0;
 // Respect sentences the writer (or dictation engine) has already terminated.
 // Without a parser, guessing a break inside an already punctuated sentence
 // can turn a relative clause into a fragment.
 for(const m of /[.!?]\s*$/.test(line)?[]:line.matchAll(starts)){
  const previous=line.slice(segStart,m.index),sentence=previous.split(/[.!?;:]\s*/).at(-1)||'';
  if(sentence.trim().split(/\s+/).length<3||!finite.test(sentence)||complement.test(sentence)||/[,;:—-]\s*$/.test(sentence)||/\b(?:think|believe|hope|know|said|told|wonder|remember|realise|realize|suspect|expect|assume)\b/i.test(sentence))continue;
  // Clear introductory dependent clauses take a comma, not a full stop.
  const dependent=/^\s*(?:when|while|after|before|once|until|although|if|because|since|as|whenever|unless|though|even though)\b/i.test(sentence);
  // Do not split subordinate clauses embedded in an existing statement.
  if(!dependent&&/\b(?:when|while|after|before|once|until|although|if|because|since|whenever|unless|though)\b/i.test(sentence))continue;
  // A likely object-relative clause is not a complete new sentence:
  // 'the person we were looking for', 'the tickets we had discussed'.
  const remainder=line.slice(m.index+m[0].length).split(/[.!?;:]/)[0].trim();
  if(!dependent&&/\b(?:the|my|our|their|your)\s+[a-z]+$/i.test(sentence.trim())&&/\b(?:for|to|with|about|at|of|from|taken|discussed|mentioned|chosen|bought|ordered|read|written|seen|made|wanted|needed|lost|found|met|known)$/i.test(remainder))continue;
  if(/\b(?:then|however|therefore|nevertheless|fortunately|unfortunately)\s*$/i.test(sentence))continue;
  out+=line.slice(last,m.index)+(dependent?', ':'. ');last=m.index+m[0].length;segStart=last;
 }
 line=out+line.slice(last);
 line=line.replace(/([^.!?;:,]+?)\s+then\s+(?=(?:i|we|you|he|she|they|it)\s+(?:went|came|walked|travelled|made|took|got|left|started|finished|had|were|was|will)\b)/gi,(all,left)=>finite.test(left)&&left.trim().split(/\s+/).length>=3&&!/\b(?:if|when|until|whether|that|think|said)\b/i.test(left)?left+', then ':all);
 // Add commas to clear independent contrasts and familiar introductory
 // transitions, but not between two verbs with the same subject.
 line=line.replace(/([^.!?;:,]+?)\s+(but|yet)\s+(?=(?:i|we|you|he|she|they|it|this|that)\s+(?:am|is|are|was|were|have|has|had|will|would|can|could|do|does|did)\b)/gi,(all,left,join)=>finite.test(left)&&left.trim().split(/\s+/).length>=4?left+', '+join+' ':all);
 line=line.split(/(?<=[.!?])\s+/).map(s=>s.replace(introductory,'$1, ')).join(' ');
 return line;
}

// Small, explicit non-AI grammar rules. Preserve dialect, reported speech,
// quotations, uncertain words and intentional subjunctives where possible.
function fixGrammar(line){
 if(keepLine(line)||quoted(line))return {line,count:0};
 let count=0;
 const change=(pattern,replacement)=>{
  line=line.replace(pattern,(...args)=>{
   const result=replacement(...args);
   if(result!==args[0])count++;
   return result;
  });
 };
 const startOfClause=(offset,source)=>/^\s*$/.test(source.slice(0,offset).split(/[.!?]\s*/).at(-1));
 change(/\b(I|we|you|they)\s+(was|is|has)\b/gi,(all,subject,verb,offset,source)=>{
  if(!startOfClause(offset,source))return all;
  const subj=subject.toLowerCase(),v=verb.toLowerCase();
  const next=v==='has'?'have':v==='was'?(subj==='i'?'was':'were'):(subj==='i'?'am':'are');
  return next===v?all:subject+' '+next;
 });
 change(/\b(he|she|it)\s+(are|have|go|do|want|need|like|love|walk|work|live|eat|drink|play|take|make|know|think|feel|look|seem|visit|enjoy|watch|try|carry)\b/gi,(all,subject,verb,offset,source)=>{
  // Avoid "I suggest she go", "if she were", "It may be that he have".
  if(!startOfClause(offset,source))return all;
  const lower=verb.toLowerCase(),next=lower==='are'?'is':lower==='have'?'has':lower==='go'||lower==='do'||lower==='watch'?lower+'es':lower.endsWith('y')&&!/[aeiou]y$/.test(lower)?lower.slice(0,-1)+'ies':lower+'s';
  return subject+' '+next;
 });
 change(/\b(should|could|would|might|must)\s+of\s+(?=been\b|had\b|done\b|gone\b|come\b|seen\b|taken\b|made\b|known\b|thought\b|called\b|finished\b|started\b|said\b|left\b|arrived\b|asked\b)/gi,(_,modal)=>modal+' have ');
 change(/\b(have|has|had)\s+(went|took|ran|came|did|ate|drank|wrote|gave|broke)\b/gi,(all,aux,verb)=>aux+' '+({went:'gone',took:'taken',ran:'run',came:'come',did:'done',ate:'eaten',drank:'drunk',wrote:'written',gave:'given',broke:'broken'}[verb.toLowerCase()]));
 change(/(^\s*|[.!?]\s+)(i|we|you|he|she|they)\s+seen\b/gi,(_,start,subject)=>start+subject+' saw');
 change(/(^\s*|[.!?]\s+|\b(?:and|but)\s+)its\s+(?=a\b|an\b|the\b|been\b|going\b)/gi,(_,start)=>start+"it's ");
 return {line,count};
}
function finalMark(line){
 const words=line.trim().split(/\s+/);
 if(!/[A-Za-zÀ-ž0-9]$/.test(line))return line;
 const last=line.split(/[.!?]\s+/).at(-1)||line;
 const question=/^\s*(?:who|what|where|when|why|how|which)\s+(?:am|is|are|was|were|do|does|did|can|could|will|would|should|have|has|had)\b/i.test(last);
 return question?line+'?':words.length>=4?line+'.':line;
}

export function offlineProofread(text,checker,{limit=25000,maxUnknown=80}={}){
 const original=String(text);if(original.length>limit)return {text:original,spelling:0,punctuation:false,uncertain:[],limited:true};
 let spelling=0,unknown=0,limited=false,repetitions=0,grammar=0;const uncertain=new Map(),cache=new Map();
 const corrected=original.split('\n').map(line=>{
  if(keepLine(line)||quoted(line))return line;
  return line.replace(TOKEN,(word,offset)=>{
   const lower=word.toLowerCase();if(!/^[A-Za-z]+$/.test(word)||word.length<3||word.length>32||/^[A-Z]{2,}$/.test(word)||/\b(?:Dr|Mr|Mrs|Ms|Prof)\.?\s+$/i.test(line.slice(0,offset)))return word;
   if(MODERN.has(lower)||checker.correct(word))return word;
   if(Object.hasOwn(COMMON,lower)){const next=preserveCase(word,COMMON[lower]);if(next!==word)spelling++;return next;}
   // Capitalised unfamiliar words may be names or places: leave them alone.
   if(word!==lower)return word;
   // Some proper nouns (weekdays, months, places and languages) are only
   // valid capitalised in the dictionary. Keep ambiguous common nouns.
   const titleCase=word[0].toUpperCase()+word.slice(1);
   if(checker.correct(titleCase)){spelling++;return titleCase;}
   let candidate=cache.get(word);
   if(candidate===undefined){
    if(++unknown>maxUnknown){limited=true;return word;}
    const suggestions=[...new Set(checker.suggest(word))].filter(w=>LETTERS.test(w)&&distance(word,w)<=2);
    // A single dictionary suggestion is not certainty. Never auto-delete a
    // letter unless it is a doubled character, and limit non-curated
    // corrections to one edit. More ambiguous results remain suggestions.
    const only=suggestions.length===1?suggestions[0]:null;
    const doubled=only&&only.length===word.length-1&&[...word].some((ch,i)=>ch===word[i+1]&&word.slice(0,i)+word.slice(i+1)===only);
    candidate=only&&distance(word,only)===1&&(only.length>=word.length||doubled)?only:null;
    cache.set(word,candidate);
    if(!candidate&&suggestions.length&&uncertain.size<8)uncertain.set(word,suggestions.slice(0,3));
   }
   if(candidate&&candidate!==word){spelling++;return candidate;}
   return word;
  });
 }).join('\n');
 const grammatical=corrected.split("\n").map(line=>{const r=fixGrammar(line);grammar+=r.count;return r.line;}).join("\n");
 const final=grammatical.split('\n').map(line=>{
  if(keepLine(line)||quoted(line))return line;
  const deduped=removeRepetitions(line);if(deduped!==line)repetitions++;
  return punctuate(deduped).replace(/([^\s.!?:;,]) +([,.;!?])/g,'$1$2')
   .replace(/(^\s*|[.!?]\s+)([a-z])/g,(_,start,letter)=>start+letter.toUpperCase())
   .replace(/(^|\s)i(?=\s|[,.!?]|['’]|$)/g,'$1I')
   .replace(/\b(?:new year)(?=(?:['’]s)?\s+(?:eve|day)\b)/gi,'New Year')
   .replace(/\b(celebrat(?:e|es|ed|ing) (?:the )?)new year\b/gi,'$1New Year')
   .replace(/^(?=.*\S)(.*(?:[A-Za-zÀ-ž]|[0-9]))$/g,finalMark);
 }).join('\n');
 return {text:final,spelling,punctuation:final!==grammatical,repetitions,grammar,uncertain:[...uncertain].map(([word,suggestions])=>({word,suggestions})),limited};
}
