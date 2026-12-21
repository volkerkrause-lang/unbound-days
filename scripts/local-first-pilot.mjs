// Offline test-only pilot. No production import, schema changes or network calls.
// A future server endpoint must enforce auth, revision/CAS and idempotency in SQL.
import {validNotebookEntry} from '../account-sync.js';
import {sameNotebookValue} from '../sync.js';
const isRecord=key=>/^learning:(deck|card|review):[A-Za-z0-9_-]{1,100}$/.test(key);
const clone=value=>value===undefined?undefined:structuredClone(value);
export function recordDelta(base,draft){
 const changes=[];
 for(const key of new Set([...Object.keys(base),...Object.keys(draft)])){
  if(!isRecord(key))continue;
  const before=base[key],after=draft[key];
  if(sameNotebookValue(before,after))continue;
  // Existing flashcard deletes already use explicit tombstones. Do not interpret
  // missing keys (old migration, incomplete read, etc.) as deletion.
  if(!after||typeof after!=='object'||!validNotebookEntry(key,after)||
    (before!==undefined&&(!before||typeof before!=='object'||!validNotebookEntry(key,before))))throw Error('Invalid or missing record: explicit tombstone required');
  changes.push({key,before:clone(before),after:clone(after)});
 }
 return changes;
}
export function mergeRecordDelta(server,changes){
 const result=structuredClone(server),conflicts=[];
 for(const {key,before,after} of changes){
  if(!isRecord(key)||!after||typeof after!=='object'||!validNotebookEntry(key,after))throw Error('Invalid record');
  if(sameNotebookValue(result[key],after))continue; // idempotent repeat
  if(!sameNotebookValue(result[key],before)){conflicts.push({key,local:clone(after),remote:clone(result[key])});continue;}
  result[key]=clone(after);
 }
 return {entries:result,conflicts};
}
