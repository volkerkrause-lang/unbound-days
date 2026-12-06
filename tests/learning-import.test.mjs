import test from 'node:test';
import assert from 'node:assert/strict';
import {parseLearningImport,exportLearningTSV,learningImportPrompt,decodeLearningImport,learningCardFingerprint,parseLearningClipboard} from '../learning-import.js';

test('CSV supports BOM, quoted separators, CRLF, quotes and physical line numbers',()=>{
 const result=parseLearningImport('\ufeffFront,Back,Tags,Hint,Explanation,Source\r\n¿Qué es esto?,"日本語, العربية and ""hello""\r\nsecond line",lang;recall,"",Résumé,Textbook\r\nMissing,');
 assert.deepEqual(result.cards,[{sides:['¿Qué es esto?','日本語, العربية and "hello"\nsecond line'],tags:['lang','recall'],explanation:'Résumé',source:'Textbook'}]);
 assert.deepEqual(result.errors,['Row 4: both Front and Back need text.']);
});

test('paste sheet, raw TSV and semicolon CSV retain scripts and blank side positions',()=>{
 assert.deepEqual(parseLearningImport('māori\tहिन्दी\t\tκόσμος').cards,[{sides:['māori','हिन्दी','','κόσμος'],tags:[]}]);
 assert.deepEqual(parseLearningImport('Question;Answer;Explanation\nOù?;Ici, maintenant;"Avec; un exemple"').cards,[{sides:['Où?','Ici, maintenant'],tags:[],explanation:'Avec; un exemple'}]);
 assert.deepEqual(parseLearningImport('```tsv\nTerm\tDefinition\nБанк\tBank\n```\n').cards,[{sides:['Банк','Bank'],tags:[]}]);
});

test('official labelled Flashcards Deluxe TXT maps text sides, tags, notes and inert media references',()=>{
 const data='*deck name: Example\nText 2\tText 1\tText 3\tText 4\tCategory 1\tCategory 2\tPicture 1\tSound 2\tNotes\tStatistics 1\tWrong Answer 1\n' +
  'hablar\t<b>speak</b>|say<br>talk\t\t<sp>usage\tSpanish;verbs\tverbs;unit one\tphoto.jpg\tjavascript:alert(1)\tA note\t99999\tfalse';
 const {cards,errors,warnings}=parseLearningImport(data);
 assert.deepEqual(errors,[]);
 assert.deepEqual(cards,[{sides:['speak\nsay\ntalk','hablar','',' usage'],tags:['Spanish','verbs','unit one'],explanation:'A note',mediaRefs:[{kind:'picture',side:1,ref:'photo.jpg'},{kind:'sound',side:2,ref:'javascript:alert(1)'}]}]);
 assert.match(warnings.join(' '),/not imported/);
 assert.match(warnings.join(' '),/not loaded/);
});

test('only explicit Flashcards Deluxe format interprets ambiguous four-column classic decks as categorised',()=>{
 const raw='book\tlibro\tlos libros\tnouns\tchapter 1';
 assert.deepEqual(parseLearningImport(raw,{format:'deluxe'}).cards,[{sides:['book','libro','los libros'],tags:['nouns','chapter 1']}]);
 assert.deepEqual(parseLearningImport(raw).cards,[{sides:['book','libro','los libros','nouns','chapter 1'],tags:[]}]);
 assert.deepEqual(parseLearningImport('one\\eins\ntwo\\zwei',{format:'deluxe'}).cards.map(c=>c.sides),[['one','eins'],['two','zwei']]);
});

test('duplicate matching preserves case and first occurrence but spots canonical Unicode equivalence',()=>{
 const {cards,errors,warnings}=parseLearningImport('Front\tBack\tTags\ne\u0301\tÉté\tfirst\né\tÉté\tsecond\nÉ\tÉté\tuppercase');
 assert.equal(errors.length,0);assert.equal(cards.length,2);
 assert.deepEqual(cards[0].tags,['first']);
 assert.match(warnings[0],/row 3 matches row 2/);
 assert.equal(learningCardFingerprint(cards[0]),learningCardFingerprint({sides:[' é ','Été']}));
});

test('import preview reports bad rows and keeps the valid ones without evaluating text',()=>{
 const {cards,errors}=parseLearningImport('Front,Back\nWorks,Yes\n"broken"x,No\nOnly front,\nExtra,columns,oops\n"Open,quote');
 assert.equal(cards.length,1);assert.equal(errors.length,4);
 assert.match(errors[0],/Row 3/);assert.match(errors[3],/Row 6/);
 assert.equal(parseLearningImport('Front,Tags\nA,example').cards.length,0);
 assert.equal(parseLearningImport('Front,Back,Text 1\nA,B,C').cards.length,0);
 assert.equal(parseLearningImport('Front,Back\na,b\u0000').cards.length,0);
 assert.equal(parseLearningImport('A'.repeat(2_000_001)).cards.length,0);
 assert.equal(parseLearningImport('a,b\n'.repeat(5001)).cards.length,0);
});

test('safe TSV neutralises formula-looking cells and round-trips exact text and metadata',()=>{
 const cards=[{sides:['=SUM(A1:A3)','\t+cmd','',"'literal"],tags:['@tag','タグ'],hint:' -1',source:'https://example.test/例',explanation:'Steps\n1. "again"',type:'recall',mediaRefs:[{kind:'picture',side:3,ref:"@picture.png"}]}];
 const text=exportLearningTSV(cards);
 assert.match(text,/\n'=SUM\(A1:A3\)\t/);
 assert.match(text,/''literal/);
 assert.match(text,/'@tag/);
 assert.deepEqual(parseLearningImport(text).cards,cards);
 // An external sheet's literal apostrophe is not a special escape.
 assert.equal(parseLearningImport("'=one\tText").cards[0].sides[0],"'=one");
 assert.match(learningImportPrompt,/Front\tBack/);
});

test('UTF-8 and Excel Unicode Text bytes decode without legacy guessing',()=>{
 const input='Ärztin\t врач';
 assert.equal(decodeLearningImport(new TextEncoder().encode('\ufeff'+input)),input);
 const le=Uint8Array.from([0xff,0xfe,...Array.from(input).flatMap(ch=>[ch.charCodeAt(0)&255,ch.charCodeAt(0)>>8])]);
 const be=Uint8Array.from([0xfe,0xff,...Array.from(input).flatMap(ch=>[ch.charCodeAt(0)>>8,ch.charCodeAt(0)&255])]);
 assert.equal(decodeLearningImport(le.buffer),input);assert.equal(decodeLearningImport(be),input);
 assert.throws(()=>decodeLearningImport(Uint8Array.of(0x80)),/could not be decoded/);
});

test('AI prompt requests one copyable TSV block rather than a file-only reply',()=>{
 assert.match(learningImportPrompt,/one copyable tsv code block/i);
 assert.match(learningImportPrompt,/Do not return only a link, attach a file/i);
 const content='Front\tBack\nBore da\tGood morning';
 for(const input of [content,'```tsv\n'+content+'\n```']){
  const parsed=parseLearningImport(input);
  assert.deepEqual(parsed.errors,[]);
  assert.deepEqual(parsed.cards[0].sides,['Bore da','Good morning']);
 }
});

test('clipboard accepts TSV or one fenced TSV block and rejects unrelated text',()=>{
 const data='Front\tBack\r\nOne?\tOne\r\nTwo?\tTwo';
 const fenced='```tsv\r\n'+data+'\r\n```';
 for(const input of [data,fenced,'Here are two cards.\r\n'+fenced+'\r\nCopy above!']){
  const parsed=parseLearningClipboard(input);
  assert.deepEqual(parsed.errors,[]);
  assert.deepEqual(parsed.cards.map(c=>c.sides),[['One?','One'],['Two?','Two']]);
 }
 assert.match(parseLearningClipboard('Download unbound-flashcards.tsv\nhttps://example.org/deck.tsv').errors[0],/not the download link/);
 assert.match(parseLearningClipboard(learningImportPrompt).errors[0],/AI instructions/);
 assert.match(parseLearningClipboard('Front\\tBack\nOne?\\tOne').errors[0],/No TSV cards/);
 assert.match(parseLearningClipboard(fenced+'\r\n'+fenced).errors[0],/more than one text block/);
 assert.ok(parseLearningClipboard(data+'\r\nInvalid row').errors.length);
});
