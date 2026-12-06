// Text interchange only: never execute markup or load remote media from decks.
// Flashcards Deluxe schema: https://orangeorapple.com/Flashcards/Default.aspx
const MAX_TEXT=2_000_000, MAX_ROWS=5000, MAX_COLUMNS=64, MAX_FIELD=10000, MAX_SIDES=8;
const SAFE_TSV='# Unbound Learning TSV v1';

export const learningImportPrompt=[
 'Create flashcards for Unbound about the topic or notes below. Make 10 cards unless I specify otherwise.',
 'Return the flashcards as TSV (tab-separated text) in one copyable tsv code block. Do not return only a link, attach a file, add commentary or use a Markdown table.',
 'Use the exact header below, real tab characters, and one card per line:',
 'Front\tBack',
 'Put one clear question in Front and a short, accurate answer in Back. Do not put tabs or line breaks inside a question or answer. If a field contains double quotes, wrap that field in double quotes and double the quotes inside.',
 '',
 'My topic, notes or instructions:'
].join('\n');

export function parseLearningClipboard(text){
 const fail=message=>({cards:[],errors:[message],warnings:[]});
 if(typeof text!=='string'||!text.trim())return fail('The clipboard is empty. Copy the flashcards from your AI chat first.');
 if(text.length>MAX_TEXT)return fail('Those cards are too large to paste all at once. Split them into smaller batches.');
 const value=text.trimStart();
 if(value.startsWith(learningImportPrompt.split('\n')[0])||value.startsWith('Create flashcards for Unbound from the topic')){
  return fail('You copied the AI instructions. Copy the TSV block from the AI’s reply instead.');
 }
 // Copying a whole chat reply may include a sentence around its one TSV block.
 // Never combine competing blocks or treat prose outside a block as cards.
 const blocks=[...text.matchAll(/^[ \t]*```(?:tsv|txt|text)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```[ \t]*\r?$/gim)];
 const data=blocks.length===1?blocks[0][1]:text;
 if(blocks.length>1)return fail('There’s more than one text block. Copy just the TSV block with your cards.');
 if(!data.includes('\t'))return fail('No TSV cards found. Copy the text inside the AI’s TSV block, not the download link. If you downloaded the file, use Upload a saved file instead.');
 return parseLearningImport(data);
}

export function decodeLearningImport(bytes){
 const input=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);
 if(input.byteLength>MAX_TEXT*2+2)throw Error('Import is too large. Split it into smaller files.');
 const encoding=input[0]===0xff&&input[1]===0xfe?'utf-16le':input[0]===0xfe&&input[1]===0xff?'utf-16be':'utf-8';
 try{return new TextDecoder(encoding,{fatal:true}).decode(input);}catch{
  throw Error('The file could not be decoded. Save it as UTF-8 text or UTF-16 Unicode Text with a byte-order marker.');
 }
}

function column(raw){
 const name=raw.trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');
 if(['front','question','term','prompt'].includes(name))return {kind:'side',side:1};
 if(['back','answer','definition','response'].includes(name))return {kind:'side',side:2};
 const side=/^(text|side|picture|image|sound|audio) ?([1-8])$/.exec(name);
 if(side){
  const kind=['text','side'].includes(side[1])?'side':['image','picture'].includes(side[1])?'picture':'sound';
  return {kind,side:Number(side[2]),deluxe:/^(text|picture|sound)$/.test(side[1])};
 }
 if(/^category(?: ?[1-4])?$/.test(name))return {kind:'category',deluxe:true};
 if(name==='tags'||name==='tag')return {kind:'tags'};
 if(name==='notes'||name==='extra info')return {kind:'explanation',deluxe:true};
 if(['hint','explanation','source','type'].includes(name))return {kind:name};
 if(name==='ignore'||/^(?:statistics|wrong answer)(?: ?[1-4])?$/.test(name))return {kind:'ignored',deluxe:true};
 return {kind:'unknown'};
}

function chooseDelimiter(text,deluxe){
 let quoted=false,start=true,line='';
 const counts={'\t':0,',':0,';':0,'\\':0};
 for(let i=0;i<text.length;i++){
  const ch=text[i];line+=ch;
  if(ch==='"'&&(quoted||start)){
   if(quoted&&text[i+1]==='"'){i++;line+='"';continue;}
   quoted=!quoted;start=false;continue;
  }
  if(quoted)continue;
  if(ch==='\n')break;
  if(Object.hasOwn(counts,ch)){counts[ch]++;start=true;}else start=false;
 }
 if(counts['\t'])return '\t';
 if(deluxe&&counts['\\']&&!counts[',']&&!counts[';'])return '\\';
 if(counts[';']&&counts[',']){
  const candidates=[',',';'].map(sep=>[sep,line.split(sep).map(c=>column(c.replace(/^"|"$/g,''))).filter(c=>c.kind==='side').length]);
  if(candidates[1][1]>candidates[0][1])return ';';
 }
 return counts[';']&&!counts[',']?';':',';
}

function readRows(text,sep,startLine){
 const rows=[],errors=[];
 let row=[],field='',quoted=false,closed=false,bad=false,line=startLine,rowLine=startLine;
 const add=()=>{row.push(field);field='';closed=false;};
 const finish=()=>{
  add();
  if(row.length>MAX_COLUMNS){if(errors.length<40)errors.push(`Row ${rowLine}: too many columns (limit ${MAX_COLUMNS}).`);}
  else if(bad){if(errors.length<40)errors.push(`Row ${rowLine}: unexpected text after a closing quote.`);}
  else if(row.some(value=>value.trim()))rows.push({row,line:rowLine});
  row=[];bad=false;
 };
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}
   else{field+=ch;if(ch==='\n')line++;}
   continue;
  }
  if(ch===sep){add();continue;}
  if(ch==='\n'){
   finish();line++;rowLine=line;
   if(rows.length>MAX_ROWS+1)return {rows:[],errors:[`Too many cards for one import. Split the file into batches of ${MAX_ROWS} or fewer.`]};
   continue;
  }
  if(!field&&!closed&&ch==='"'){quoted=true;continue;}
  if(closed&&ch.trim())bad=true;
  else if(!closed)field+=ch;
 }
 if(quoted){if(errors.length<40)errors.push(`Row ${rowLine}: the quoted field was not closed.`);}
 else finish();
 return {rows,errors};
}

const formulaLike=text=>/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(text)||/^[\t\r\n]/.test(text);
const decodeCell=(value,safe)=>safe&&value.startsWith("'")&&(value[1]==="'"||formulaLike(value.slice(1)))?value.slice(1):value;
const printable=value=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value);
// FCD supports lightweight formatting. Convert only known presentation syntax,
// leaving any other markup as inert plain text for the UI to escape.
const deluxeText=value=>value.replace(/\||<br\s*\/?>/gi,'\n')
 .replace(/<\/?(?:b|i|u|sup|sub|center|color|size)(?: [^<>]*)?>/gi,'').replace(/<sp>/gi,' ');

function addTags(tags,value){
 for(const tag of value.split(';').map(s=>s.trim()).filter(Boolean)){
  if(!tags.includes(tag))tags.push(tag);
 }
}

export function learningCardFingerprint(card){
 const sides=(card?.sides||[]).map(side=>String(side??'').trim().normalize('NFC'));
 while(sides.length>2&&!sides.at(-1))sides.pop();
 return JSON.stringify(sides);
}

export function parseLearningImport(input,{format,allowMediaOnly=false}={}){
 const cards=[],errors=[],warnings=[];
 if(typeof input!=='string'||!input.trim())return {cards,errors:['Paste some flashcards or choose a CSV, TSV or TXT file.'],warnings};
 if(input.length>MAX_TEXT)return {cards,errors:['Import is too large. Split it into smaller files.'],warnings};
 let text=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
 let firstLine=1,safe=false,preamble=false;
 const fence=/^[\t ]*```(?:csv|tsv|txt|text)?[\t ]*\n([\s\S]*?)\n[\t ]*```[\t ]*\n?$/i.exec(text);
 if(fence){text=fence[1];firstLine++;}
 const leading=/^(?:[ \t]*\n)+/.exec(text)?.[0];
 if(leading){text=text.slice(leading.length);firstLine+=leading.split('\n').length-1;}
 if(text.startsWith(SAFE_TSV+'\n')){text=text.slice(SAFE_TSV.length+1);firstLine++;safe=true;}
 if(!safe){
  // App exports can begin with deck options such as *deck name: .... These
  // never become card data. Require the conventional asterisk/key separator.
  while(/^\*(?:[\w -]+)\s*[:=\t]/.test(text)){
   const end=text.indexOf('\n');text=end<0?'':text.slice(end+1);firstLine++;preamble=true;
  }
  if(preamble){
   warnings.push('Flashcards Deluxe deck settings and review history are not imported.');
   if(text.startsWith('\n')){const blank=/^\n+/.exec(text)[0];text=text.slice(blank.length);firstLine+=blank.length;}
  }
 }
 const result=readRows(text,chooseDelimiter(text,format==='deluxe'||preamble),firstLine);
 errors.push(...result.errors);
 const rows=result.rows;
 let fields=null,deluxe=!safe&&(format==='deluxe'||preamble);
 if(rows.length){
  const header=rows[0].row.map(column);
  if(safe||header.filter(c=>c.kind==='side').length>=2||(header.length>=2&&header.every(c=>c.kind!=='unknown')&&header.some(c=>['side','picture','sound'].includes(c.kind)))){
   fields=header;rows.shift();
   deluxe ||=header.some(c=>c.deluxe)&&!safe;
   if(header.some(c=>c.kind==='unknown'))warnings.push('Some column headings were not recognised and will be skipped.');
   if(header.some(c=>c.kind==='ignored'))warnings.push('Unsupported columns such as Flashcards Deluxe review history and wrong answers will be skipped.');
   const names=fields.filter(c=>!['unknown','ignored','category','explanation'].includes(c.kind)).map(c=>`${c.kind}:${c.side||''}`);
   if(new Set(names).size!==names.length)return {cards,errors:[...errors,'The heading row contains duplicate columns. Keep only one column for each side or field.'],warnings};
  }
 }
 if(rows.length>MAX_ROWS)return {cards,errors:[`Too many cards for one import. Split the file into batches of ${MAX_ROWS} or fewer.`],warnings};
 const seen=new Map();let duplicates=0,duplicateExample='',media=false;
 let omittedErrors=0;
 const error=(line,message)=>{if(errors.length<40)errors.push(`Row ${line}: ${message}`);else omittedErrors++;};
 for(const {row,line} of rows){
  const cells=row.map(value=>decodeCell(value,safe));
  if(cells.some(value=>value.length>MAX_FIELD||!printable(value))){error(line,'a field is too long or contains an unsupported control character.');continue;}
  if(fields?cells.length>fields.length&&cells.slice(fields.length).some(Boolean):cells.length>MAX_SIDES){error(line,'too many fields. Use quotes around any cells that include the separator.');continue;}
  const card={sides:[],tags:[]},mediaRefs=[];let badMedia=false;
  if(fields){
   for(let i=0;i<fields.length;i++){
    const {kind,side}=fields[i],value=cells[i]??'';
    if(kind==='side')card.sides[side-1]=deluxe?deluxeText(value):value;
    else if(!value.trim())continue;
    else if(kind==='tags'||kind==='category')addTags(card.tags,value);
    else if(kind==='picture'||kind==='sound'){
     if(value.trim().length<=1024)mediaRefs.push({kind,side,ref:value.trim()});
     else badMedia=true;
    }else if(['hint','explanation','source','type'].includes(kind)){
     const content=deluxe?deluxeText(value):value;
     card[kind]=card[kind]?card[kind]+'\n'+content:content;
    }
   }
  }else{
   // The old Deluxe positional format is ambiguous with arbitrary sheets;
   // only treat columns 4 and 5 as categories for explicitly Deluxe imports.
   card.sides=(deluxe?cells.slice(0,3):cells).map(value=>deluxe?deluxeText(value):value);
   if(deluxe){cells.slice(3,5).forEach(value=>addTags(card.tags,value));if(cells.slice(5).some(Boolean)){error(line,'use labelled Text and Category columns for more than five fields in Deluxe TXT.');continue;}}
  }
  if(badMedia){error(line,'a picture or sound reference is too long.');continue;}
  card.sides=Array.from(card.sides,value=>value??'');
  const hasReference=side=>mediaRefs.some(r=>r.side===side);
  const sideCount=Math.max(card.sides.length,2,...mediaRefs.map(r=>r.side));
  while(card.sides.length<sideCount)card.sides.push('');
  while(card.sides.length>2&&!card.sides.at(-1).trim()&&!hasReference(card.sides.length))card.sides.pop();
  if(![0,1].every(i=>card.sides[i]?.trim()||(allowMediaOnly&&hasReference(i+1)))){
   error(line,allowMediaOnly?'both Front and Back need text or a picture/sound reference.':'both Front and Back need text.');continue;
  }
  if(card.tags.length>40||card.tags.some(tag=>tag.length>120)){error(line,'use at most 40 tags, each up to 120 characters.');continue;}
  if(mediaRefs.length){card.mediaRefs=mediaRefs;media=true;}
  const signature=learningCardFingerprint(card)+(allowMediaOnly&&(!card.sides[0].trim()||!card.sides[1].trim())?JSON.stringify(mediaRefs):'');
  if(seen.has(signature)){
   duplicates++;
   if(!duplicateExample)duplicateExample=` (for example, row ${line} matches row ${seen.get(signature)})`;
   continue;
  }
  seen.set(signature,line);cards.push(card);
 }
 if(duplicates)warnings.push(`Skipped ${duplicates} duplicate ${duplicates===1?'card':'cards'}${duplicateExample}. The first copy was kept.`);
 if(media)warnings.push('Picture and sound references are kept as text only. Files and URLs are not loaded.');
 errors.sort((a,b)=>Number(/^Row (\d+)/.exec(a)?.[1]||0)-Number(/^Row (\d+)/.exec(b)?.[1]||0));
 if(omittedErrors)errors.push(`${omittedErrors} additional invalid rows were not listed.`);
 if(!cards.length&&!errors.length)errors.push('No flashcard rows found. Use at least a front and a back on each row.');
 return {cards,errors,warnings};
}

export function exportLearningTSV(cards){
 const sides=Math.min(MAX_SIDES,Math.max(2,...cards.map(card=>card.sides?.length||0)));
 const media=[...new Set(cards.flatMap(card=>(card.mediaRefs||[]).filter(ref=>['picture','sound'].includes(ref.kind)&&Number.isInteger(ref.side)&&ref.side>0&&ref.side<=MAX_SIDES).map(ref=>ref.kind+' '+ref.side)))].sort();
 const header=['Front','Back',...Array.from({length:sides-2},(_,i)=>'Side '+(i+3)),'Tags','Hint','Explanation','Source','Type',...media];
 const encode=value=>{
  let s=String(value??'');
  // Spreadsheets interpret even quoted formula-like cells. Neutralise each
  // one before quoting; our marker lets this importer restore the exact text.
  if(formulaLike(s)||s.startsWith("'"))s="'"+s;
  return /["\t\r\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;
 };
 const body=cards.map(card=>[
  ...Array.from({length:sides},(_,i)=>card.sides?.[i]||''),card.tags?.join(';')||'',
  card.hint,card.explanation,card.source,card.type,...media.map(key=>card.mediaRefs?.find(ref=>ref.kind+' '+ref.side===key)?.ref)
 ].map(encode).join('\t'));
 return [SAFE_TSV,header.join('\t'),...body].join('\n')+'\n';
}
