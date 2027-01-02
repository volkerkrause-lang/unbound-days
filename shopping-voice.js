// A dedicated, user-started voice mode can match names to the current checklist.
// Recognition is never a write: the caller decides whether to apply these IDs.
const words = value => String(value ?? '').normalize('NFKC').toLowerCase()
  .replace(/&/gu, ' and ').replace(/[’']/gu, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ').trim().replace(/\s+/gu, ' ');
const command = /^(?:please\s+)?(?:(?:can|could|would) you\s+)?(?:(?:tick|check|cross)\s+off|mark|(?:ive|i have|i)\s+(?:got|bought|picked up)|got|bought|picked up)\s+/u;
const negativeOrQuestion = /\b(?:dont|do not|didnt|did not|havent|have not|not yet|untick|uncheck|remove|undo)\b|^(?:what|which|should|did)\b/u;

function itemPhrase(value) {
  return words(value).replace(command, '').replace(/^(?:please)\s+/u, '')
    .replace(/\s+(?:(?:as )?(?:bought|done|complete|completed|ticked off|checked off)|please)$/u, '').trim();
}

export function matchShoppingVoice(transcript, pendingItems) {
  const raw = String(transcript ?? '').trim().slice(0, 2000);
  const result = {ids:[], titles:[], unmatched:[], ambiguous:[]};
  if (!raw) return result;
  // A rejected or uncertain command should not accidentally complete part of a list.
  if (negativeOrQuestion.test(words(raw)) || /\?\s*$/u.test(raw)) {
    result.unmatched.push(raw);
    return result;
  }
  const index = new Map();
  for (const item of pendingItems ?? []) {
    if (!item?.id || item.done || item.archived || item.deleted) continue;
    const name = words(item.title);
    if (!name) continue;
    if (!index.has(name)) index.set(name, []);
    if(!index.get(name).some(existing=>existing.id===item.id))index.get(name).push(item);
  }
  function lookup(phrase) {
    const name = itemPhrase(phrase);
    return index.get(name) ?? index.get(name.replace(/^(?:the|some)\s+/u, ''));
  }
  function record(phrase) {
    const found = lookup(phrase);
    if (!found) result.unmatched.push(phrase.trim());
    else if (found.length > 1) result.ambiguous.push(phrase.trim());
    else if (!result.ids.includes(found[0].id)) {
      result.ids.push(found[0].id);
      result.titles.push(found[0].title);
    }
  }
  // Try the whole utterance before dividing it, so e.g. "fish and chips"
  // or a punctuated product name can be a single item.
  if (lookup(raw)) {
    record(raw);
    return result;
  }
  // Browsers sometimes return a list as one unpunctuated run. Only split
  // when its entire wording has one unambiguous partition into item names.
  function wholeRun(phrase) {
    const tokens = itemPhrase(phrase).split(' ');
    if (tokens.length < 2 || tokens.length > 60) return null;
    const ways = Array.from({length: tokens.length + 1}, () => []);
    ways[tokens.length].push([]);
    for (let start = tokens.length - 1; start >= 0; start--) {
      for (let end = start + 1; end <= tokens.length && ways[start].length < 2; end++) {
        const segment = tokens.slice(start,end).join(' ');
        if (lookup(segment)?.length !== 1) continue;
        const next = tokens[end] === 'and' ? end + 1 : end;
        if (tokens[end] === 'and' && next === tokens.length) continue;
        for (const rest of ways[next]) {
          ways[start].push([segment,...rest]);
          if (ways[start].length === 2) break;
        }
      }
    }
    return ways[0].length === 1 ? ways[0][0] : null;
  }
  for (const clause of raw.split(/[,;!\n]+|\.(?=\s|$)|\s+(?:and\s+)?then\s+/iu).map(s=>s.trim()).filter(Boolean)) {
    if (lookup(clause)) { record(clause); continue; }
    const run = wholeRun(clause);
    if (run) { run.forEach(record); continue; }
    const chunks = clause.split(/\s+and\s+|\s*&\s*/iu);
    // Prefer the longest exact item at each point (milk, fish and chips,
    // eggs). Consume unknown clauses separately and report them for review.
    for (let i = 0; i < chunks.length;) {
      let end = chunks.length;
      while (end > i + 1 && !lookup(chunks.slice(i, end).join(' and '))) end--;
      record(chunks.slice(i, end).join(' and '));
      i = end;
    }
  }
  return result;
}

// Give the native recognizer the current list's vocabulary where the browser
// supports contextual biasing. No audio or item names go to a new service.
export function configureShoppingRecognition(recognizer,items,language='en-GB'){
  recognizer.lang=language||'en-GB';
  recognizer.continuous=true;
  recognizer.interimResults=false;
  try{recognizer.maxAlternatives=5;}catch{}
  try{
    const Phrase=globalThis.SpeechRecognitionPhrase;
    if(typeof Phrase==='function'&&'phrases' in recognizer)recognizer.phrases=[...new Set(items.map(x=>String(x.title||x.body||'').trim()).filter(Boolean))].slice(0,60).map(name=>new Phrase(name,5));
  }catch{}
}
// Trust a clear top result. If it is unrecognised, accept an alternative
// only when every viable interpretation selects the same item IDs.
export function matchShoppingRecognition(result,pendingItems){
  const primary=String(result?.[0]?.transcript||'').trim();
  const first=matchShoppingVoice(primary,pendingItems);
  if(!primary||negativeOrQuestion.test(words(primary))||/\?\s*$/u.test(primary)||first.ids.length||first.ambiguous.length)return first;
  const viable=Array.from(result||[]).slice(1,5).map(x=>matchShoppingVoice(x.transcript,pendingItems)).filter(x=>x.ids.length&&!x.unmatched.length&&!x.ambiguous.length);
  if(!viable.length)return first;
  const key=x=>[...x.ids].sort().join('|');
  if(viable.every(x=>key(x)===key(viable[0])))return viable[0];
  return {...first,ambiguous:[primary]};
}
