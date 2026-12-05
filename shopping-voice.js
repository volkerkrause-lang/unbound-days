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
    index.get(name).push(item);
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
  for (const clause of raw.split(/[,;!\n]+|\.(?=\s|$)|\s+(?:and\s+)?then\s+/iu).map(s=>s.trim()).filter(Boolean)) {
    if (lookup(clause)) { record(clause); continue; }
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
