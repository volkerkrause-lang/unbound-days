import nspell from 'nspell';
import aff from './node_modules/dictionary-en-gb/index.aff';
import dic from './node_modules/dictionary-en-gb/index.dic';
import {offlineProofread} from './writing-proofreader-rules.js';
let dictionary;
self.addEventListener('message',event=>{
 try{
  if(typeof event.data!=='string')throw Error();
  dictionary??=nspell({aff,dic});
  self.postMessage({ok:true,result:offlineProofread(event.data,dictionary)});
 }catch{self.postMessage({ok:false});}
});
