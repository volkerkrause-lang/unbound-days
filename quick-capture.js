import {aiPhotoButton,openAIPhotoSource} from './personal-ai-photo-source.js?v=0.4.540';
const DRAFT_DB = 'unbound-quick-capture';
const DRAFT_STORE = 'drafts';

function openDraftDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DRAFT_DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(DRAFT_STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function draftStore(method, key, value) {
  const db = await openDraftDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, 'readwrite');
    const store = tx.objectStore(DRAFT_STORE);
    const request = method === 'get' ? store.get(key) : method === 'delete' ? store.delete(key) : store.put(value, key);
    tx.oncomplete = () => { resolve(request.result); db.close(); };
    request.onerror = () => reject(request.error);
    tx.onabort = tx.onerror = () => reject(tx.error || Error('Draft storage is unavailable.'));
  });
}

export function normaliseShareUrl(value) {
  if (!value) return null;
  const candidate = String(value).trim().replace(/[),.;!?\]}]+$/u, '');
  if (candidate.length > 4096) return null;
  try {
    const parsed = new URL(candidate);
    return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password ? parsed.href : null;
  } catch { return null; }
}

export function shareSource(value) {
  const safe = normaliseShareUrl(value);
  if (!safe) return '';
  try { return new URL(safe).hostname.replace(/^www\./iu, ''); } catch { return ''; }
}

export function localShareParameters(hash){
  const prefix='#ringboundShare&';
  if(typeof hash!=='string'||!hash.startsWith(prefix)||hash.length>128*1024)return null;
  const params=new URLSearchParams(hash.slice(prefix.length));
  return ['title','text','url'].some(key=>params.has(key))?params:null;
}

export function parseShareTarget(params) {
  const title = (params.get('title') || '').trim().slice(0, 500);
  const text = (params.get('text') || '').trim().slice(0, 8000);
  const rawUrl = params.get('url') || text.match(/https?:\/\/[^\s<>"']+/iu)?.[0] || '';
  const url = normaliseShareUrl(rawUrl);
  let comment = text;
  if (url) comment = comment.replace(rawUrl, '').trim();
  if (title && comment.toLocaleLowerCase('en-GB') === title.toLocaleLowerCase('en-GB')) comment = '';
  return { title, text: comment, url, fromShare: true };
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/gu, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function imagePreviewUrl(blob) {
  return blob ? URL.createObjectURL(blob) : '';
}

async function imageToJpeg(file) {
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw Error('This image could not be opened. Choose another photo.'); }
  let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  for (let attempt = 0; attempt < 5; attempt++) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', [0.78, 0.72, 0.66, 0.6, 0.54][attempt]));
    if (blob && blob.size <= 350 * 1024) { bitmap.close?.(); return blob; }
    if (attempt >= 2) scale *= 0.78;
  }
  bitmap.close?.();
  throw Error('This photo is too large to store safely. Try a smaller image.');
}

// Interpret only unmistakable commands and dates. Always present a preview.
const weekdays = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];
const datePart = 'today|tomorrow|in a week|in [1-9]\\d? days?|next week|' + weekdays.join('|') + '|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}/\\d{4}';
const timePart = '(?:1[0-2]|0?[1-9])(?::[0-5]\\d)?\\s*(?:am|pm)|(?:[01]?\\d|2[0-3]):[0-5]\\d';
const schedulePart = `(?:on )?(?<day>${datePart})(?: (?:at )?(?<clock>${timePart}))?`;
const localDate = date => [date.getFullYear(), date.getMonth()+1, date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
export function captureDateIn(now, days) {
  const date = new Date(now);
  date.setDate(date.getDate()+days);
  return localDate(date);
}
function captureDate(day, now) {
  if (!day) return '';
  day = day.toLowerCase();
  if (day === 'today') return localDate(now);
  if (day === 'tomorrow') return captureDateIn(now,1);
  if (day === 'in a week' || day === 'next week') return captureDateIn(now,7);
  if (day.startsWith('in ')) return captureDateIn(now,Number(day.split(' ')[1]));
  const weekday = weekdays.indexOf(day);
  if (weekday >= 0) return captureDateIn(now,(weekday-now.getDay()+7)%7 || 7);
  if (day.includes('/')) {
    const [d,m,y] = day.split('/');
    day = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;
  }
  const parsed = new Date(day+'T12:00:00');
  return Number.isFinite(+parsed) && localDate(parsed) === day ? day : '';
}
function captureTime(value) {
  if (!value) return '';
  const [,hour,minute='00',meridiem] = value.trim().toLowerCase().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/u)||[];
  if (!hour) return '';
  const h = meridiem ? Number(hour)%12 + (meridiem==='pm'?12:0) : Number(hour);
  return String(h).padStart(2,'0')+':'+minute;
}
export function quickCaptureIntent(text) {
  const raw = text.trim();
  if (/^(?:shopping(?: list)?|groceries)\s*:/iu.test(raw)) return 'shopping';
  if (/^remind me\b/iu.test(raw)) return 'reminder';
  if (/^(?:to-?do(?: list)?|tasks?)\s*:/iu.test(raw)) return 'task';
  return raw && !/[\r\n]/u.test(raw) && new RegExp(`(?:^| )${schedulePart}$`,'iu').test(raw) ? 'task' : '';
}
export function capturePreview(text, kind, now = new Date()) {
  let raw = text.trim(), date = '', time = '';
  if (kind==='shopping') {
    raw = raw.replace(/^(?:shopping(?: list)?|groceries)\s*:\s*/iu,'');
  } else {
    const explicitReminder = /^remind me\b/iu.test(raw);
    raw = raw.replace(/^(?:to-?do(?: list)?|tasks?|reminder)\s*:\s*/iu,'').replace(/^remind me\s+(?:to\s+)?/iu,'');
    if (!/[\r\n]/u.test(raw)) {
      const prefix = explicitReminder ? new RegExp(`^${schedulePart} to (?<title>.+)$`,'iu').exec(raw) : null;
      const suffix = new RegExp(`^(?<title>.+?)\\s+${schedulePart}$`,'iu').exec(raw);
      const clock = new RegExp(`^(?<title>.+?) at (?<clock>${timePart})$`,'iu').exec(raw);
      const match = prefix || suffix || clock;
      if (match) {
        date = captureDate(match.groups.day,now);
        time = captureTime(match.groups.clock);
        if (date || !match.groups.day) raw = match.groups.title.replace(/[\s,;:]+$/u,'');
      }
    }
  }
  return {text: captureItems(raw,kind).join('\n'),date,time};
}
const shoppingVerb = '(?:buy|get|grab|pick\\s+up|add)';
const shoppingCommand = new RegExp(`^(?:(?:please|then)\\s+)?${shoppingVerb}\\s+(?:me\\s+)?`, 'iu');
const shoppingCommandBoundary = new RegExp(`(?:[.!?]\\s+|\\s+)(?:(?:and\\s+)?then\\s+|and\\s+)?(?=${shoppingVerb}\\s+)`, 'giu');
const shoppingListPrefix = new RegExp(`^(?:(?:my\\s+)?shopping(?:\\s+list)?|groceries)(?:\\s*[:–—]\\s*|\\s+(?=${shoppingVerb}\\s+))`, 'iu');
const joinedProducts = /\b(?:mac(?:aroni)?\s+and\s+cheese|fish\s+and\s+chips|salt\s+and\s+(?:vinegar|pepper)|sweet\s+and\s+sour|cheese\s+and\s+onion|bread\s+and\s+butter|half\s+and\s+half|ham\s+and\s+cheese|marks\s+and\s+spencer|henderson\s+and\s+sons)\b/giu;
// Infer missing punctuation only when the whole phrase can be read as known
// groceries. Prefer complete product names and attach quantities to the item
// immediately after them. Unknown phrases stay intact for editable review.
const shoppingNames = new Set([
 ...'apples apricots avocados bananas blueberries blackberries bread broccoli butter cabbage carrots cauliflower cheese chicken chocolate coffee corn courgettes cream cucumbers eggs flour garlic grapes ham hummus ketchup leeks lemons lettuce limes mangoes margarine mayonnaise milk mushrooms noodles oats oil onions oranges pasta peaches pears peas pepper peppers paprika turmeric tumeric cumin coriander cinnamon nutmeg ginger cloves cardamom chilli chillies oregano basil thyme rosemary parsley dill mint saffron honey seeds chickpeas lentils vinegar mustard plums potatoes raspberries rice salmon salt sausages spinach strawberries sugar tea tofu tomatoes tuna yoghurt yogurt'.split(' '),
 ...'apple juice|baked beans|basmati rice|bell peppers|brown bread|brown rice|brown sugar|bread flour|cherry tomatoes|chicken breast|chicken breasts|chicken thighs|coconut milk|cream cheese|cottage cheese|extra virgin olive oil|fish and chips|frozen peas|garlic bread|garlic naan bread|green beans|green peppers|greek yoghurt|greek yogurt|ham and cheese|hot chocolate|jasmine rice|mac and cheese|macaroni and cheese|minced beef|naan bread|oat milk|olive oil|orange juice|peanut butter|plain flour|red onions|red peppers|self raising flour|skimmed milk|smoked salmon|sourdough bread|spring onions|sweet potatoes|tea bags|tinned tomatoes|tomato ketchup|white bread|white rice|whole milk|wholemeal bread|black pepper|white pepper|ground pepper|ground turmeric|smoked paprika|sweet paprika|ground cumin|curry powder|coriander seeds|sesame seeds|sesame oil|squeezy honey|sunflower oil|vegetable oil|balsamic vinegar|soy sauce|fish sauce|garam masala|chilli flakes|bay leaves|baking powder|bicarbonate of soda'.split('|')
]);
const shoppingQuantity = /^(?:\d+(?:\.\d+|\/\d+)?(?:kg|g|ml|l|oz|lb)?|one|two|three|four|five|six|seven|eight|nine|ten|half|a|an)$/iu;
const shoppingUnit = /^(?:x|kgs?|kilograms?|g|grams?|ml|millilitres?|l|litres?|bags?|bottles?|boxes?|cartons?|cans?|jars?|packs?|packets?|tins?|dozen|loaves|loaf|of)$/iu;
function splitInferredGroceries(item) {
 const original=item.split(/\s+/u);
 if(original.length<2||original.length>120)return [item];
 const words=original.map(word=>word.toLowerCase().replace(/[-‑]/gu,' '));
 const memo=new Map();
 function read(start){
  if(start===words.length)return [];
  if(memo.has(start))return memo.get(start);
  let itemStart=start;
  if(shoppingQuantity.test(words[itemStart])){
   itemStart++;
   while(itemStart<words.length&&itemStart<=start+3&&shoppingUnit.test(words[itemStart]))itemStart++;
  }
  for(let end=Math.min(words.length,itemStart+4);end>itemStart;end--){
   if(!shoppingNames.has(words.slice(itemStart,end).join(' ')))continue;
   const rest=read(end);
   if(rest){const found=[original.slice(start,end).join(' '),...rest];memo.set(start,found);return found;}
  }
  memo.set(start,null);return null;
 }
 const parts=read(0);
 return parts?.length>1?parts:[item];
}
const stripListMarker = line => line.trim().replace(/^(?:[-*•]\s+|\d+[.)]\s+)/u,'').trim();
export function shoppingCaptureItems(text) {
 const raw=String(text).trim().replace(shoppingListPrefix,'');
 return raw.split(/[\r\n,;]+/u).flatMap((line,index)=>{
  line=stripListMarker(line);
  if(index>0)line=line.replace(/^(?:and|then)\s+/iu,'');
  if(!line)return [];
  // Retain negative wording for review rather than converting it into a purchase.
  if(/\b(?:do not|don['’]t|never)\s+(?:buy|get|grab|pick up|add)\b/iu.test(line))return [line];
  return line.split(shoppingCommandBoundary).flatMap(fragment=>{
   const clean=fragment.trim().replace(shoppingCommand,'').replace(/[.!?]+$/u,'').trim();
   if(!clean)return [];
   const protectedRanges=[...clean.matchAll(joinedProducts)].map(match=>[match.index,match.index+match[0].length]);
   const segments=[];
   let start=0;
   for(const match of clean.matchAll(/\s+(?:(?:and\s+)?next\s+item\s*[:–—]?|and)\s+/giu)){
    if(protectedRanges.some(([left,right])=>left<match.index&&match.index<right))continue;
    segments.push(clean.slice(start,match.index).trim());
    start=match.index+match[0].length;
   }
   segments.push(clean.slice(start).trim());
   return segments.filter(Boolean).flatMap(splitInferredGroceries);
  });
 });
}
export function captureItems(text,kind) {
  if(kind==='shopping')return shoppingCaptureItems(text);
  return (kind==='reminder' ? [text.replace(/\s+/gu,' ')] : text.split(/\n+/u)).map(stripListMarker).filter(Boolean);
}

export function mountQuickCapture({ root, shared = null, scope, standalone = false, dictation, onSave, onClose, onViewNotes, onViewShopping, readingDraft=null,onViewReadingRoom=null, shoppingListTitle = 'Shopping List', toast, previewPromise = null }) {
  const mode = shared?.fromShare ? 'type' : 'dictate';
  if(typeof scope!=='string'||!scope)throw Error('Open your notebook before using Quick Notes.');
  // Retain earlier ownerless drafts for private recovery; never load them into another account.
  const draftKey = JSON.stringify([scope,shared?.fromShare ? `share:${shared.url || shared.title || 'incoming'}` : 'capture']);
  const sharedUrl = normaliseShareUrl(shared?.url) || '';
  const sourceHost = sharedUrl ? shareSource(sharedUrl) : '';
  const videoId = sharedUrl ? (() => { const u=new URL(sharedUrl),h=u.hostname.toLowerCase(); return h==='youtu.be'?u.pathname.split('/').filter(Boolean)[0]||'':(h==='youtube.com'||h==='www.youtube.com'||h==='m.youtube.com')?(u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([^/?]+)/u)?.[1]||''):''; })() : '';
  const fallbackThumbnail = /^[\w-]{11}$/u.test(videoId) ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : '';
  const isVideo = !!fallbackThumbnail || (sharedUrl && /^(?:www\.)?(?:vimeo\.com|player\.vimeo\.com)$/iu.test(new URL(sharedUrl).hostname));
  let value = { mode, text: shared?.text || '', image: null, sharedTitle: shared?.title || '', sharedUrl, previewMetadata: sharedUrl ? { source: sourceHost, title: shared?.title || sourceHost, thumbnailUrl: fallbackThumbnail, contentType: isVideo ? 'video' : 'webpage' } : null, fromShare: !!shared?.fromShare, captureId: crypto.randomUUID() };
  let imageUrl = '';
  let busy = false, preparingPhoto = false, destroyed = false;
  let shoppingReceipt = null;
  let discarding = false;
  let saveTimer;
  let successCloseTimer;
  if (previewPromise && value.fromShare) previewPromise.then(preview => {
    if (!preview) return;
    value.previewMetadata = preview;
    value.sharedTitle = preview.title || value.sharedTitle;
    const card=root.querySelector('[data-qc-preview]');
    if(card){const image=preview.thumbnailUrl?`<a class="quick-preview-image" href="${escapeHtml(value.sharedUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open shared ${preview.contentType==='video'?'video':'website'}"><img src="${escapeHtml(preview.thumbnailUrl)}" alt="" referrerpolicy="no-referrer"><span class="idea-preview-play" aria-hidden="true">▶</span></a>`:'';card.classList.toggle('is-video',preview.contentType==='video');card.innerHTML=`${image}<small>${preview.faviconUrl?`<img class="idea-favicon" src="${escapeHtml(preview.faviconUrl)}" alt="" referrerpolicy="no-referrer">`:''}${preview.contentType==='video'?'Video · ':''}${escapeHtml(preview.source||sourceHost)}</small><strong>${escapeHtml(preview.title||sourceHost)}</strong>${preview.description?`<p>${escapeHtml(preview.description)}</p>`:''}<a href="${escapeHtml(value.sharedUrl)}" target="_blank" rel="noopener noreferrer">Open original ${preview.contentType==='video'?'video':'website'} ↗</a>`;}
  }).catch(()=>{});

  root.innerHTML = `<section class="quick-capture${value.fromShare?'':' qc-one-page'}" aria-label="Quick Notes">
    ${!value.fromShare ? '<div class="qc-capture-scroll">' : ''}
    <div data-qc-compose>
    <p class="quick-capture-intro">${value.fromShare ? (value.previewMetadata?.contentType === 'video' ? 'Save this video to Quick Notes.' : 'Save this page to Quick Notes.') : 'A thought, a list or something to remember.'}</p>
    ${value.sharedUrl ? `<article class="quick-capture-link quick-preview-card ${isVideo?'is-video':''}" data-qc-preview>${fallbackThumbnail?`<a class="quick-preview-image" href="${escapeHtml(value.sharedUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open shared video"><img src="${fallbackThumbnail}" alt="" referrerpolicy="no-referrer"><span class="idea-preview-play" aria-hidden="true">▶</span></a>`:''}<small>${isVideo?'Video · ':''}${escapeHtml(sourceHost)}</small><strong>${escapeHtml(value.sharedTitle || sourceHost)}</strong><a href="${escapeHtml(value.sharedUrl)}" target="_blank" rel="noopener noreferrer">Open original ${isVideo?'video':'website'} ↗</a></article>` : ''}
    ${readingDraft&&onViewReadingRoom?'<button type="button" class="primary" data-qc-action="reading-room">Add to Reading Room</button><p class="quick-capture-intro">Schedule this book instead of saving it as a Quick Note.</p>':''}
    <div class="quick-capture-photo" data-qc-photo-wrap hidden>
      <div class="quick-capture-photo-preview" data-qc-photo-preview hidden></div>
      <div class="quick-capture-photo-actions"><button type="button" class="text-action danger" data-qc-action="remove-photo" hidden>Remove photo</button></div>
    </div>
    <input type="file" data-qc-file accept="image/*" capture="environment" hidden>
    <div class="quick-capture-writing"><label id="quick-capture-label" data-qc-label for="quick-capture-text">${value.fromShare ? 'Why save this? · optional' : 'Your note'}</label><span class="quick-capture-editor"><textarea id="quick-capture-text" data-qc-text aria-labelledby="quick-capture-label" rows="5" maxlength="8000" placeholder="${value.fromShare ? 'Add a note for later…' : 'Your note…'}">${escapeHtml(value.text)}</textarea><span class="quick-capture-edit-actions"><button type="button" data-qc-action="undo-text" aria-label="Undo last text change" title="Undo" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12"/></svg></button><button type="button" data-qc-action="delete-text" aria-label="Delete all text" title="Delete"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button></span></span></div>
    <div class="quick-capture-controls" aria-label="Capture methods">
      <button type="button" class="quick-capture-method" data-qc-action="type" aria-label="Type a note"><svg class="quick-capture-vintage-icon quick-capture-typewriter" viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="type-enamel" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="#78906a"/><stop offset=".45" stop-color="#43583c"/><stop offset="1" stop-color="#26372c"/></linearGradient><linearGradient id="type-brass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff0bd"/><stop offset=".3" stop-color="#bd9250"/><stop offset=".64" stop-color="#f3d18a"/><stop offset="1" stop-color="#8b602b"/></linearGradient><linearGradient id="type-key" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#fff9e8"/><stop offset=".48" stop-color="#e5d3a9"/><stop offset="1" stop-color="#b69a6c"/></linearGradient></defs><ellipse cx="62" cy="88" rx="48" ry="6" fill="#4c38254d"/><path d="M21 43 13 76q-1 5 5 7l79 1q7 0 8-6l-9-35Z" fill="#213025" opacity=".45" transform="translate(2 3)"/><path d="M19 40h82l9 34q2 7-6 9H17q-8-2-6-9l8-34Z" fill="url(#type-enamel)" stroke="#3c3123" stroke-width="2.5"/><path d="M18 42h84l-2 8H16Z" fill="url(#type-brass)" stroke="#76542c" stroke-width="1.6"/><path d="M26 38V26q0-5 5-5h58q5 0 5 5v12M28 21V15h59v6m-50-6V9h42v6" fill="none" stroke="url(#type-brass)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 29h56" stroke="#5a4426" stroke-width="7" stroke-linecap="round"/><path d="M31 57h57" stroke="#d6b875" stroke-width="2" opacity=".9"/><g fill="url(#type-key)" stroke="#725a35" stroke-width="1"><rect x="27" y="52" width="10" height="8" rx="2"/><rect x="40" y="52" width="10" height="8" rx="2"/><rect x="53" y="52" width="10" height="8" rx="2"/><rect x="66" y="52" width="10" height="8" rx="2"/><rect x="79" y="52" width="10" height="8" rx="2"/><rect x="32" y="63" width="10" height="8" rx="2"/><rect x="45" y="63" width="10" height="8" rx="2"/><rect x="58" y="63" width="10" height="8" rx="2"/><rect x="71" y="63" width="10" height="8" rx="2"/><path d="M42 75h35q2 0 2 2v2H40v-2q0-2 2-2Z"/></g><path d="M96 25 107 17M104 17h7v8" fill="none" stroke="#9a432f" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="100" cy="31" r="3" fill="url(#type-brass)"/></svg><small>Type</small></button>
      <button type="button" class="quick-capture-method" data-qc-action="camera" aria-label="Add a photo"><svg class="quick-capture-vintage-icon quick-capture-camera" viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="cam-leather" x1="0" y1="0" x2="0.9" y2="1"><stop stop-color="#b86f49"/><stop offset=".5" stop-color="#80452f"/><stop offset="1" stop-color="#4c3028"/></linearGradient><linearGradient id="cam-brass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff1bf"/><stop offset=".34" stop-color="#c39343"/><stop offset=".7" stop-color="#f2d58c"/><stop offset="1" stop-color="#815728"/></linearGradient><radialGradient id="cam-glass" cx="35%" cy="28%"><stop stop-color="#8bc3c3"/><stop offset=".35" stop-color="#304e54"/><stop offset=".72" stop-color="#192a34"/><stop offset="1" stop-color="#080e16"/></radialGradient></defs><ellipse cx="61" cy="87" rx="48" ry="6" fill="#4c38254d"/><path d="M18 35h84q6 0 6 6v34q0 6-7 7H18q-7 0-7-7V42q0-7 7-7Z" fill="#382a25" opacity=".4" transform="translate(2 3)"/><path d="M18 32h84q6 0 6 6v34q0 6-7 7H18q-7 0-7-7V39q0-7 7-7Z" fill="url(#cam-leather)" stroke="#493322" stroke-width="2.5"/><path d="M18 34h84v8H18Z" fill="url(#cam-brass)" stroke="#755125" stroke-width="1.5"/><path d="M29 31 36 20h26l7 11M30 20h31" fill="url(#cam-brass)" stroke="#755125" stroke-width="2" stroke-linejoin="round"/><rect x="76" y="23" width="16" height="9" rx="2" fill="#24312b" stroke="url(#cam-brass)" stroke-width="2"/><circle cx="84" cy="27" r="2.4" fill="#f7df9a"/><path d="M16 49h8v24h-8Zm82 0h7v24h-7Z" fill="#e5c783" opacity=".55"/><circle cx="60" cy="56" r="25" fill="#202324" stroke="url(#cam-brass)" stroke-width="5"/><circle cx="60" cy="56" r="19" fill="#604731" stroke="#e6c781" stroke-width="2.5"/><circle cx="60" cy="56" r="14" fill="url(#cam-glass)" stroke="#2d3234" stroke-width="3"/><circle cx="55" cy="50" r="4" fill="#e5ffff" opacity=".58"/><path d="M33 77h54" stroke="#e0bd78" stroke-width="2" opacity=".8"/><circle cx="29" cy="46" r="2" fill="#f2d18c"/><circle cx="91" cy="46" r="2" fill="#f2d18c"/><path d="M40 82h41" stroke="#463126" stroke-width="2" stroke-linecap="round"/></svg><small>Camera</small></button>
      <button type="button" class="quick-capture-mic" data-qc-action="dictate" aria-label="Start dictation" aria-pressed="false"><svg class="vintage-mic" viewBox="0 0 64 88" aria-hidden="true"><defs><linearGradient id="mic-metal" x1="0" x2="1"><stop stop-color="#7c5730"/><stop offset=".22" stop-color="#f6e0a7"/><stop offset=".48" stop-color="#a16c34"/><stop offset=".7" stop-color="#fff0bc"/><stop offset="1" stop-color="#76502c"/></linearGradient></defs><rect x="20" y="5" width="24" height="50" rx="12" fill="url(#mic-metal)" stroke="#53391d" stroke-width="2"/><path d="M24 17h16M24 23h16M24 29h16M24 35h16M24 41h16" stroke="#493a29" stroke-width="2.4" stroke-linecap="round"/><path d="M14 35v7a18 18 0 0 0 36 0v-7M32 60v12m-10 0h20" fill="none" stroke="url(#mic-metal)" stroke-width="5" stroke-linecap="round"/><path d="M27 75h10" stroke="#674621" stroke-width="4" stroke-linecap="round"/></svg><small data-qc-dictate-label>Dictate</small></button>
      ${aiPhotoButton('data-qc-action="ai-photo"','Create image with AI','quick-ai-photo')}
      <span class="quick-capture-draft" role="status" data-qc-status></span>
      <span class="quick-capture-speech" role="status" data-qc-speech></span>
    </div>
    </div>
    ${!value.fromShare ? `<div class="qc-save-options" id="qc-action-review" hidden>
      <div class="qc-review-head"><strong data-qc-review-title tabindex="-1"></strong><button type="button" class="quiet-button" data-qc-action="back-to-note">‹ Edit capture</button></div>
      <div class="qc-destination-preview">
        <label><span data-qc-item-label>Items</span><textarea rows="3" maxlength="8000" data-qc-items></textarea></label>
        <div data-qc-schedule hidden>
          <div class="qc-date-shortcuts"><button type="button" data-qc-action="date-0">Today</button><button type="button" data-qc-action="date-1">Tomorrow</button><button type="button" data-qc-action="date-7">In a week</button></div>
          <div class="qc-date-fields"><label>Date<input type="date" data-qc-date></label><label>Time<input type="time" data-qc-time></label></div>
        </div>
        <small data-qc-destination-hint></small><p class="qc-action-error" data-qc-action-error role="alert" hidden></p>
        <button type="button" class="primary" data-qc-action="confirm-save">Confirm</button>
      </div>
    </div>
    </div>
    <footer class="qc-save-bar">
      <div class="qc-note-links">
        <button type="button" class="quiet-button qc-view-notes" data-qc-action="view-notes">View Quick Notes</button>
        <button type="button" class="quiet-button" data-qc-action="cancel">Discard</button>
      </div>
      <div class="qc-destinations" role="group" aria-label="Save to">
        <button type="button" data-qc-action="save" aria-label="Save to Quick Notes" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7m-7 4h7"/></svg><span data-qc-save-label>Quick Notes</span></button>
        <button type="button" data-qc-action="reminder" aria-controls="qc-action-review" aria-expanded="false" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></svg><span>Reminder</span></button>
        <button type="button" data-qc-action="shopping" aria-controls="qc-action-review" aria-expanded="false" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10h18l-2 10H5zm4 0 3-6m7 6-3-6m-4 10v2m4-2v2"/></svg><span>Shopping List</span></button>
        <button type="button" data-qc-action="task" aria-controls="qc-action-review" aria-expanded="false" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14v16H5zM8 11l3 3 5-5"/></svg><span>To-Do</span></button>
      </div>
    </footer>` : `<footer class="quick-capture-footer">
      ${standalone ? '<a class="secondary quick-capture-open-app" href="./">Open Ringbound</a>' : ''}
      <button type="button" class="secondary" data-qc-action="cancel">Cancel</button>
      <button type="button" class="primary" data-qc-action="save" disabled>Save to Ideas</button>
    </footer>`}
  </section>`;

  const field = root.querySelector('[data-qc-text]');
  // Quick Notes has its own capture methods: use the same cursor-first
  // behaviour without replacing its photo, link or destination workflow.
  field.setAttribute('inputmode','none');
  const status = root.querySelector('[data-qc-status]');
  const saveButton = root.querySelector('[data-qc-action="save"]');
  const saveLabel = saveButton.querySelector('[data-qc-save-label]') || saveButton;
  const contentScroll = root.querySelector('.qc-capture-scroll');
  const photoWrap = root.querySelector('[data-qc-photo-wrap]');
  const fileInput = root.querySelector('[data-qc-file]');
  const options = root.querySelector('#qc-action-review');
  const compose = root.querySelector('[data-qc-compose]');
  const choices = [...root.querySelectorAll('[aria-controls="qc-action-review"]')];
  const confirmSave = root.querySelector('[data-qc-action="confirm-save"]');
  const items = root.querySelector('[data-qc-items]');
  const dueDate = root.querySelector('[data-qc-date]');
  const dueTime = root.querySelector('[data-qc-time]');
  const labels = {shopping:'Shopping List',task:'To-Do',reminder:'Calendar'};
  let destination = '';
  const actionError = message => {
    const error = root.querySelector('[data-qc-action-error]');
    if (error) { error.hidden = !message; error.textContent = message; }
  };
  const showDestination = kind => {
    destination = kind;
    options.hidden = !kind;
    compose.hidden = !!kind;
    contentScroll.scrollTop = 0;
    choices.forEach(button=>button.setAttribute('aria-expanded',String(button.dataset.qcAction===kind)));
  };
  const chooseDestination = kind => {
    if (destination===kind) return;
    dictation?.stop();
    field.blur();
    const draft = capturePreview(field.value,kind);
    actionError('');
    items.value = draft.text;
    dueDate.value = draft.date;
    dueTime.value = draft.time;
    root.querySelector('[data-qc-schedule]').hidden = kind==='shopping';
    root.querySelector('[data-qc-item-label]').textContent = kind==='reminder'?'Reminder':kind==='shopping'?'Shopping items · one per line':'Tasks · one per line';
    root.querySelector('[data-qc-destination-hint]').textContent = kind==='reminder'?'Date and time required. Ringbound must be open to show the alert.':kind==='shopping'?`Adds checkable items to Forms → Home → ${shoppingListTitle}.`:'Adds to To-Do → My tasks. Date and time apply to every line.';
    const title = root.querySelector('[data-qc-review-title]');
    title.textContent = kind==='reminder'?'Set a reminder':`Add to ${kind==='shopping'?shoppingListTitle:labels[kind]}`;
    confirmSave.textContent = kind==='reminder'?'Set reminder':title.textContent;
    showDestination(kind);
    title.focus({preventScroll:true});
  };
  const showState = text => { if (status) status.textContent = text; };
  const micButton = root.querySelector('.quick-capture-mic');
  const micLabel = root.querySelector('[data-qc-dictate-label]');
  const speechStatus = root.querySelector('[data-qc-speech]');
  let dictationState = 'idle';
  const setDictationState = state => {
    dictationState = state;
    micButton.dataset.state = state;
    const active = ['starting','preparing','listening','reconnecting'].includes(state);
    micButton.setAttribute('aria-pressed', String(active));
    micButton.setAttribute('aria-label', active ? 'Stop dictation' : state === 'processing' ? 'Dictate again' : state === 'error' ? 'Retry dictation' : 'Start dictation');
    micLabel.textContent = state === 'listening' ? 'Stop' : state === 'starting'||state==='preparing' ? 'Starting…' : state === 'reconnecting' ? 'Reconnecting…' : state === 'processing' ? 'Dictate again' : state === 'error' ? 'Retry' : 'Dictate';
    speechStatus.textContent = state === 'starting' ? 'Allow the microphone if asked.' : state==='preparing'?'Preparing recognition in the background.':state==='processing'?'Microphone off; finishing the last phrase. Tap again to continue.':state === 'reconnecting' ? 'Reconnecting. Your words are kept.' : state === 'error' ? 'Tap Retry or use the keyboard microphone.' : '';
    micButton.classList.toggle('starting', state === 'starting');
    if (state === 'listening') micButton.classList.remove('starting', 'reconnecting', 'error');
    else micButton.classList.remove('recording');
    if (state === 'error') micButton.classList.add('error');
    else micButton.classList.remove('error');
  };
  const undoButton = root.querySelector('[data-qc-action="undo-text"]');
  const editHistory = [];
  let followingText = true;
  let undoing = false;
  let lastKnownText = field.value;
  const rememberText = (text = lastKnownText) => {
    if (undoing) return;
    if (editHistory.at(-1)?.text !== text) editHistory.push({ text, start: Math.min(field.selectionStart, text.length), end: Math.min(field.selectionEnd, text.length) });
    if (editHistory.length > 60) editHistory.shift();
    undoButton.disabled = !editHistory.length;
  };
  const fitTextArea = () => {
    field.style.height = 'auto';
    const maxHeight = Math.max(120, Math.floor(window.innerHeight * 0.42));
    field.style.height = `${Math.min(field.scrollHeight, maxHeight)}px`;
    field.style.overflowY = field.scrollHeight > maxHeight ? 'auto' : 'hidden';
  };
  const fitOnViewportChange = () => fitTextArea();
  window.visualViewport?.addEventListener('resize', fitOnViewportChange);
  field.addEventListener('scroll', () => { followingText = field.scrollHeight - field.clientHeight - field.scrollTop < 20; });
  const update = () => {
    value.text = field.value;
    const canSave = !!(value.text.trim() || value.image || value.sharedUrl || value.sharedTitle);
    const photo = !value.fromShare && !!value.image;
    saveButton.disabled = busy || preparingPhoto || !canSave;
    saveButton.setAttribute('aria-label', photo ? 'Save photo to Quick Notes' : 'Save to Quick Notes');
    saveLabel.textContent = preparingPhoto ? 'Preparing photo…' : busy && !destination ? 'Saving…' : value.fromShare ? 'Save to Ideas' : photo ? 'Save photo' : 'Quick Notes';
    field.placeholder = value.fromShare ? 'Add a note for later…' : value.image || value.mode === 'camera' ? 'Add a caption if you like…' : 'Your note…';
    const suggestion = quickCaptureIntent(value.text);
    choices.forEach(button => {
      button.disabled = busy || preparingPhoto || !value.text.trim();
      button.title = button.dataset.qcAction===suggestion ? 'Suggested for this capture' : '';
    });
    if(confirmSave)confirmSave.disabled=busy;
    root.querySelector('.quick-capture').dataset.mode = value.mode;
    photoWrap.hidden = value.mode !== 'camera' && !value.image;
    root.querySelector('[data-qc-label]').textContent = value.fromShare ? 'Why save this? · optional' : (value.image || value.mode === 'camera') ? 'Caption · optional' : 'Your note';
  };
  const persist = () => {
    value.text = field.value;
    showState('Saving draft…');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(flushDraft, 100);
  };
  let draftWrites=Promise.resolve();
  const flushDraft = () => {
    if (busy || discarding) return draftWrites;
    clearTimeout(saveTimer); value.text = field.value;
    const draft={...value};
    draftWrites=draftWrites.then(()=>draftStore('put',draftKey,draft)).then(()=>showState('Draft saved on this device')).catch(()=>showState('Draft recovery is unavailable'));
    return draftWrites;
  };
  const flushWhenHidden = () => { if (document.visibilityState === 'hidden') flushDraft(); };
  document.addEventListener('visibilitychange', flushWhenHidden);
  window.addEventListener('pagehide', flushDraft);
  const displayPhoto = () => {
    const preview = root.querySelector('[data-qc-photo-preview]');
    const remove = root.querySelector('[data-qc-action="remove-photo"]');
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = imagePreviewUrl(value.image);
    preview.hidden = !imageUrl;
    preview.innerHTML = imageUrl ? `<img src="${imageUrl}" alt="Photo ready to save">` : '';
    remove.hidden = !value.image;
    update();
  };

  let editedBeforeRestore = false;
  draftStore('get', draftKey).then(draft => {
    if (destroyed || !draft || editedBeforeRestore) return;
    value = { ...value, ...draft, sharedUrl, fromShare: !!shared?.fromShare, captureId: draft.captureId || value.captureId, previewMetadata: value.previewMetadata };
    field.value = value.text || '';
    lastKnownText = field.value;
    fitTextArea();
    displayPhoto();
    showState('Draft restored');
  }).catch(() => showState('Draft recovery is unavailable'));

  field.addEventListener('input', () => {
    editedBeforeRestore = true;
    rememberText();
    lastKnownText = field.value;
    fitTextArea();
    if (followingText) field.scrollTop = field.scrollHeight;
    update(); persist();
  });
  root.addEventListener('click', async event => {
    const button = event.target.closest('button');
    if (!button || !root.contains(button)) return;
    const action = button.dataset.qcAction;
    if (shoppingReceipt) {
      if (action==='open-shopping') {
        if (standalone) location.href='./?shopping=1';
        else onViewShopping?.(shoppingReceipt.listId);
      }
      if (action==='shopping-done'||action==='cancel') onClose();
      return;
    }
    if (action === 'undo-text') {
      const previous = editHistory.pop();
      if (previous) { undoing = true; field.value = previous.text; lastKnownText = field.value; field.setSelectionRange(Math.min(previous.start, field.value.length), Math.min(previous.end, field.value.length)); undoing = false; fitTextArea(); update(); persist(); }
      undoButton.disabled = !editHistory.length;
      return;
    }
    if (action === 'delete-text') {
      if (!field.value) return;
      dictation?.stop();
      field.value = '';
      fitTextArea();
      field.setSelectionRange(0, 0);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      followingText = true;
      return;
    }
    if (busy || discarding || preparingPhoto && !['cancel','view-notes'].includes(action)) return;
    if (action === 'back-to-note') {
      const previous = choices.find(choice=>choice.dataset.qcAction===destination);
      showDestination('');
      fitTextArea();
      previous?.focus({preventScroll:true});
      return;
    }
    if (Object.hasOwn(labels,action)) { chooseDestination(action); return; }
    if (/^date-[017]$/u.test(action)) { dueDate.value=captureDateIn(new Date(),Number(action.slice(-1))); return; }
    if (action === 'reading-room'&&readingDraft&&onViewReadingRoom) {
      if(destroyed)return;button.disabled=true;dictation?.dismiss();await flushDraft();if(!destroyed)onViewReadingRoom();return;
    }
    if (action === 'view-notes') {
      const saved=flushDraft();
      if (standalone) { await saved; location.href='./?quickNotes=1'; }
      else onViewNotes?.();
      return;
    }
    if (action === 'cancel') {
      value.text = field.value;
      const hasContent = !!(value.text.trim() || value.image || value.sharedUrl || value.sharedTitle);
      if (hasContent && !window.confirm('Discard this unsaved capture?')) return;
      discarding = true;
      clearTimeout(saveTimer);
      dictation?.stop();
      button.disabled = true;
      try { await draftWrites; await draftStore('delete', draftKey); } catch {
        discarding = false;
        button.disabled = false;
        showState('This capture could not be discarded. Try again.');
        toast('Could not remove this capture from recovery storage. Try again before closing.');
        return;
      }
      onClose();
      return;
    }
    if (action === 'type') { dictation?.dismiss(); value.mode = 'type'; update(); if(field.getAttribute('inputmode')==='none'&&document.activeElement===field)field.blur();field.setAttribute('inputmode','text');field.focus({ preventScroll: true });try{navigator.virtualKeyboard?.show?.();}catch{}return; }
    if (action === 'camera' || action === 'choose') { value.mode = 'camera'; fileInput.setAttribute('capture', action === 'camera' ? 'environment' : 'user'); update(); fileInput.click(); return; }
    if(action==='ai-photo'){
      dictation?.dismiss();
      openAIPhotoSource({title:'Create an image for Quick Notes',
       isActive:()=>field.isConnected&&!destroyed&&!discarding&&!busy&&!preparingPhoto,
       onPhoto:({file})=>addPhoto(file)});
      return;
    }
    if (action === 'remove-photo') { value.image = null; displayPhoto(); persist(); return; }
    if (action === 'dictate') {
      if (!dictation) { toast('Speech dictation is unavailable. Use the keyboard microphone.'); return; }
      // Do not focus the textarea here: on Android that opens the IME and
      // obscures the capture controls. Speech recognition can update its value
      // without moving input focus.
      field.blur();field.setAttribute('inputmode','none');
      dictation.start(field, button, { focusField: false, continuous: true, onStateChange: setDictationState });
      return;
    }
    if (action === 'save' || action === 'confirm-save') {
      if (busy) return;
      clearTimeout(saveTimer);
      value.text = field.value;
      if (!(value.text.trim() || value.image || value.sharedUrl || value.sharedTitle)) { toast('Add a note, photo or shared link before saving.'); return; }
      let target = null;
      if (action==='confirm-save') {
        actionError('');
        if (!destination) return;
        const titles = destination==='shopping'?items.value.split(/\r?\n/u).map(line=>line.trim()).filter(Boolean):captureItems(items.value,destination);
        if (!titles.length || titles.length>50 || titles.some(title=>title.length>200)) { actionError('Enter 1–50 items with no more than 200 characters each.'); items.focus(); return; }
        const date = dueDate.value, time = dueTime.value;
        if (destination==='reminder' && (!date || !time || !(new Date(`${date}T${time}`) > new Date()))) { actionError('Choose a date and time in the future.'); dueDate.focus(); return; }
        if (destination==='task' && time && !date) { actionError('Choose a date for that time.'); dueDate.focus(); return; }
        target = {kind:destination,titles,date,time};
      }
      busy = true; update(); showState('Saving to this device…');
      dictation?.stop();
      try {
        const result = await onSave({ ...value, draftKey, target });
        await draftWrites; await draftStore('delete', draftKey).catch(()=>{});
        if(result?.listId && target?.kind==='shopping'){
          shoppingReceipt = result;
          const itemCount = target.titles.length;
          root.querySelector('.quick-capture').innerHTML = `<div class="qc-destination-preview" role="status"><p><strong>${itemCount} ${itemCount===1?'item':'items'} added to ${escapeHtml(result.listTitle)}</strong></p><button type="button" class="primary" data-qc-action="open-shopping">Open Shopping List</button><button type="button" class="secondary" data-qc-action="shopping-done">Done</button></div>`;
          root.querySelector('[data-qc-action="open-shopping"]').focus();
          return;
        }
        const message = target ? (target.kind==='reminder'?'Reminder set in Calendar':`Added to ${labels[target.kind]}`) : value.image ? 'Photo saved to Quick Notes' : 'Saved to Quick Notes';
        showState(message);
        (target ? confirmSave : saveLabel).textContent = target || value.fromShare ? message : 'Saved ✓';
        toast(message);
        successCloseTimer = setTimeout(() => onClose(), 850);
      } catch (error) {
        busy = false; update(); persist(); showState('Not saved · your draft is still here');
        if (target) actionError(error?.message || 'Not saved. Your draft is still here.');
        toast(error?.message || 'Could not save this capture. Your draft is still here.');
      }
    }
  });
  async function addPhoto(file) {
    if (!file || preparingPhoto || busy || discarding || destroyed) return false;
    editedBeforeRestore = true;
    preparingPhoto = true;
    field.blur();
    update();
    showState('Preparing photo…');
    try {
      const image = await imageToJpeg(file);
      if (destroyed || discarding) return;
      value.image = image;
      value.mode = 'camera';
      displayPhoto();
      persist();
      showState('Photo ready to save. Caption optional.');
      return true;
    } catch (error) {
      if (!destroyed && !discarding) { showState('Photo could not be opened'); toast(error.message); }
    } finally {
      preparingPhoto = false;
      if (!destroyed && !discarding) update();
    }
  }
  fileInput.addEventListener('change',()=>{const file=fileInput.files?.[0];fileInput.value='';void addPhoto(file);});
  fitTextArea();
  update();
  if(!value.fromShare&&!field.value.trim()){field.focus({preventScroll:true});field.setSelectionRange(0,0);}
  return { destroy({discard=false}={}) { destroyed = true; clearTimeout(successCloseTimer); if (!discard && !busy && !discarding) flushDraft(); else clearTimeout(saveTimer); document.removeEventListener('visibilitychange', flushWhenHidden); window.removeEventListener('pagehide', flushDraft); window.visualViewport?.removeEventListener('resize', fitOnViewportChange); dictation?.dismiss(); if (imageUrl) URL.revokeObjectURL(imageUrl); return draftWrites; } };
}
