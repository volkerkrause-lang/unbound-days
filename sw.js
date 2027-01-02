
const CACHE='unbound-days-v0.4.547';
const COVER_CACHE='unbound-days-cover-artwork-v1';
const SPEECH_CACHE='ringbound-private-speech-v1';
const NARRATION_CACHE='ringbound-narration-v1';
const NIGHTFALL_MEDIA_CACHE='ringbound-nightfall-media-v1';
const NIGHTFALL_ART_CACHE='ringbound-nightfall-art-v1';
/* NIGHTFALL_VIDEO_ALLOWLIST_BEGIN */
const NIGHTFALL_VIDEO_BYTES=Object.freeze({"./assets/nightfall/video/rain-window-loop-v1.mp4":1689136,"./assets/nightfall/video/hearth-loop-v1.mp4":1465736,"./assets/nightfall/video/moonlit-ocean-loop-v1.mp4":1870525,"./assets/nightfall/video/forest-stream-loop-v1.mp4":2199838,"./assets/nightfall/video/winter-sanctuary-loop-v1.mp4":2401351,"./assets/nightfall/video/rainforest-loop-v1.mp4":1450011,"./assets/nightfall/video/night-train-loop-v1.mp4":843162,"./assets/nightfall/video/summer-evening-loop-v1.mp4":2206749,"./assets/nightfall/video/deep-stillness-loop-v1.mp4":1455175,"./assets/nightfall/video/aurora-loop-v1.mp4":1617416,"./assets/nightfall/video/selene-loop-v1.mp4":1216464,"./assets/nightfall/video/thousand-moons-loop-v1.mp4":1248372,"./assets/nightfall/video/midnight-express-loop-v1.mp4":1189969,"./assets/nightfall/video/alexandria-loop-v1.mp4":610763,"./assets/nightfall/video/heather-hills-loop-v1.mp4":1547099,"./assets/nightfall/video/whispering-fountains-loop-v1.mp4":1203332,"./assets/nightfall/video/bookshop-loop-v1.mp4":1138146,"./assets/nightfall/video/world-tree-loop-v1.mp4":882471,"./assets/nightfall/video/lighthouse-loop-v1.mp4":1325873,"./assets/nightfall/video/stars-loop-v1.mp4":1001684});
/* NIGHTFALL_VIDEO_ALLOWLIST_END */

// Exact resource URLs used by the shipped HTML entry points and their
// relative module graph. Keep distinct version aliases only if a live
// importer actually requests them. See tests/offline-cache.test.mjs.
const ASSETS=[
/* CORE_ASSET_LIST_BEGIN */
  './',
  './account-config.js?v=0.4.547',
  './account-device-cleanup.js?v=0.4.547',
  './account-sync.js?v=0.4.547',
  './account-ui.js?v=0.4.547',
  './accounts.js?v=0.4.547',
  './app.js?v=0.4.547',
  './artwork-preload.js?v=0.4.547',
  './assets/caveat.ttf',
  './assets/icon-leather-192.png',
  './assets/icon-leather-512.png',
  './assets/icon-leather.svg',
  './assets/planner-art/verdant.svg',
  './assets/planner-art/verdant.webp',
  './assets/plants/flaming-katy-thumb.jpg',
  './assets/plants/flaming-katy.jpg',
  './assets/plants/poinsettia-thumb.jpg',
  './assets/plants/poinsettia.jpg',
  './assets/recipe-thai-red-curry-paste.jpg',
  './background-reminders.js?v=0.4.547',
  './backup-recovery.js?v=0.4.547',
  './backup-reminder.js?v=0.4.547',
  './box.js?v=0.4.547',
  './budget-planner.css?v=0.4.547',
  './budget-planner.js?v=0.4.547',
  './calendar-weather.js?v=0.4.547',
  './calendar.js?v=0.4.547',
  './cloud-config.js?v=0.4.547',
  './connection-setup.js?v=0.4.547',
  './cook-guide.css?v=0.4.547',
  './cook-guide.js?v=0.4.547',
  './cookbook-cloud.js?v=0.4.547',
  './cover-gallery.js?v=0.4.547',
  './cover-library.js?v=0.4.547',
  './custom-form-finish.css?v=0.4.547',
  './data/countries.json',
  './data/destination-stories.json',
  './data/weather-cities.json?v=1',
  './day-rituals.css?v=0.4.547',
  './day-rituals.js?v=0.4.547',
  './day-timeline.css?v=0.4.547',
  './day-timeline.js?v=0.4.547',
  './debt-tracker.js?v=0.4.547',
  './desk-background.js?v=0.4.547',
  './desk-cloud.js?v=0.4.547',
  './desk-presets.js?v=0.4.547',
  './diary-book.css?v=0.4.547',
  './diary-book.js?v=0.4.547',
  './diary-covers.js?v=0.4.547',
  './diary-vault.js?v=0.4.547',
  './diary.css?v=0.4.547',
  './diary.js?v=0.4.547',
  './dictation.js?v=0.4.547',
  './diy-workshop-finishes.js?v=0.4.547',
  './diy-workshop-fixings.js?v=0.4.547',
  './diy-workshop-illustrations.js?v=0.4.547',
  './diy-workshop-lesson.js?v=0.4.547',
  './diy-workshop-plumbing.js?v=0.4.547',
  './diy-workshop-services.js?v=0.4.547',
  './diy-workshop.css?v=0.4.547',
  './diy-workshop.js?v=0.4.547',
  './dropbox.js?v=0.4.547',
  './event-colours.js?v=0.4.547',
  './feature-help.js?v=0.4.547',
  './form-calculations.js?v=0.4.547',
  './form-inputs.js?v=0.4.547',
  './form-rules.js?v=0.4.547',
  './form-tables.js?v=0.4.547',
  './form-templates.js?v=0.4.547',
  './google-broker-client.js?v=0.4.547',
  './google-calendar-cache.js?v=0.4.547',
  './google-event-drafts.js?v=0.4.547',
  './google-session.js?v=0.4.547',
  './google-tasks.js?v=0.4.547',
  './google.js?v=0.4.547',
  './gym.js?v=0.4.547',
  './idea-workspace.js?v=0.4.547',
  './image-optimisation.js?v=0.4.547',
  './index.html',
  './learning-ai.js?v=0.4.547',
  './learning-import.js?v=0.4.547',
  './learning-media-zip.js?v=0.4.547',
  './learning-scheduler.js?v=0.4.547',
  './learning-trainer.css?v=0.4.547',
  './learning-trainer.js?v=0.4.547',
  './link-preview.js?v=0.4.547',
  './local-speech.js?v=0.4.547',
  './manifest.webmanifest',
  './matrix.js?v=0.4.547',
  './meal-ai.js?v=0.4.547',
  './meal-planner.css?v=0.4.547',
  './meal-planner.js?v=0.4.547',
  './meditation-course.js?v=0.4.547',
  './meditation-data.js?v=0.4.547',
  './meditation-foundation.js?v=0.4.547',
  './meditation-guided-audio.js?v=0.4.547',
  './meditation-media.js?v=0.4.547',
  './meditation-recordings.js?v=0.4.547',
  './meditation.css?v=0.4.547',
  './meditation.js?v=0.4.547',
  './microsoft-calendar-return.html',
  './microsoft-calendar-return.js?v=0.4.547',
  './microsoft-calendar.js?v=0.4.547',
  './moving-planner.css?v=0.4.547',
  './moving-planner.js?v=0.4.547',
  './nightfall-catalogue.js?v=0.4.547',
  './nightfall-offline.js?v=0.4.547',
  './nightfall-player.js?v=0.4.547',
  './nightfall-preferences.js?v=0.4.547',
  './nightfall-video-scenes.js?v=0.4.547',
  './nightfall.css?v=0.4.547',
  './nightfall.js?v=0.4.547',
  './note-media.js?v=0.4.547',
  './notebook-back.css?v=0.4.547',
  './notebook-tabs.css?v=0.4.547',
  './notebook-transport.js?v=0.4.547',
  './onedrive-backup.js?v=0.4.547',
  './onedrive-return.html',
  './onedrive-return.js?v=0.4.547',
  './onedrive.js?v=0.4.547',
  './owner-progress.css?v=0.4.547',
  './owner-progress.js?v=0.4.547',
  './pack-go.js?v=0.4.547',
  './packing-design.css?v=0.4.547',
  './payday-cycle.js?v=0.4.547',
  './pdf.worker.min.mjs',
  './personal-ai-image.js?v=0.4.547',
  './personal-ai-photo-source.css?v=0.4.547',
  './personal-ai-photo-source.js?v=0.4.547',
  './personal-ai.css?v=0.4.547',
  './personal-ai.js?v=0.4.547',
  './personal-backup.js?v=0.4.547',
  './planning-builder.js?v=0.4.547',
  './private-media.js?v=0.4.547',
  './quick-capture.html',
  './quick-capture.js?v=0.4.547',
  './quick-capture.webmanifest',
  './reading-room-cloud.js?v=0.4.547',
  './reading-room-data.js?v=0.4.547',
  './reading-room-player.js?v=0.4.547',
  './reading-room.css?v=0.4.547',
  './reading-room.js?v=0.4.547',
  './ritual-landscapes.js?v=0.4.547',
  './rituals.js?v=0.4.547',
  './savings-ai.js?v=0.4.547',
  './savings-finder-data.js?v=0.4.547',
  './savings-finder-extras.js?v=0.4.547',
  './savings-finder-upgrade.css?v=0.4.547',
  './savings-finder.css?v=0.4.547',
  './savings-finder.js?v=0.4.547',
  './shared-note-file-controls.js?v=0.4.547',
  './shared-note-gallery.js?v=0.4.547',
  './shared-note-guest.js?v=0.4.547',
  './shared-note-undo.js?v=0.4.547',
  './shared-note.html',
  './shared-notes.css?v=0.4.547',
  './shared-notes.js?v=0.4.547',
  './shared-page-photos.js?v=0.4.547',
  './shared-photo-picker.css?v=0.4.547',
  './shared-photo-picker.html',
  './shared-photo-picker.js?v=0.4.547',
  './shopping-list-controls.css?v=0.4.547',
  './shopping-lists.js?v=0.4.547',
  './shopping-voice.js?v=0.4.547',
  './storage.js?v=0.4.547',
  './streaming-speech.js?v=0.4.547',
  './styles.css?v=0.4.547',
  './supabase-client.js?v=0.4.547',
  './survey-distribution.js?v=0.4.547',
  './survey-qr.js?v=0.4.547',
  './survey-report-pdf.js?v=0.4.547',
  './survey-summary.js?v=0.4.547',
  './survey-templates.js?v=0.4.547',
  './surveys.css?v=0.4.547',
  './surveys.html',
  './surveys.js?v=0.4.547',
  './sync.js?v=0.4.547',
  './task-clock.css?v=0.4.547',
  './task-clock.js?v=0.4.547',
  './task-completion.css?v=0.4.547',
  './task-composer.css?v=0.4.547',
  './task-date-picker.js?v=0.4.547',
  './task-scheduling.js?v=0.4.547',
  './task-view.js?v=0.4.547',
  './task-voice-dialog.js?v=0.4.547',
  './task-voice-parser.js?v=0.4.547',
  './task-widget.js?v=0.4.547',
  './tasks.js?v=0.4.547',
  './templates.js?v=0.4.547',
  './third-party-notices.txt',
  './travel-extractor.js?v=0.4.547',
  './travel-hub.css?v=0.4.547',
  './travel-hub.js?v=0.4.547',
  './travel-planner.js?v=0.4.547',
  './verdant-analysis.js?v=0.4.547',
  './verdant-care.js?v=0.4.547',
  './verdant-match.js?v=0.4.547',
  './verdant-storage.js?v=0.4.547',
  './verdant.css?v=0.4.547',
  './verdant.js?v=0.4.547',
  './voice-recorder.js?v=0.4.547',
  './writing-assistance.js?v=0.4.547',
  './writing-proofreader-runtime.js?v=0.4.547'
/* CORE_ASSET_LIST_END */
];

// Cover gallery assets are registered, not preloaded as a gallery.
const COVER_ASSETS=[
/* COVER_ASSET_LIST_BEGIN */"./assets/collection/cover-40.webp?v=4",
  "./assets/collection/cover-41.webp?v=4",
  "./assets/collection/cover-42.webp?v=4",
  "./assets/collection/cover-43.webp?v=4",
  "./assets/collection/cover-44.webp?v=4",
  "./assets/collection/cover-45.webp?v=4",
  "./assets/collection/cover-46.webp?v=4",
  "./assets/collection/cover-47.webp?v=4",
  "./assets/collection/cover-48.webp?v=4",
  "./assets/collection/cover-49.webp?v=4",
  "./assets/collection/cover-50.webp?v=4",
  "./assets/collection/cover-51.webp?v=4",
  "./assets/collection/cover-52.webp?v=4",
  "./assets/collection/cover-53.webp?v=4",
  "./assets/collection/cover-54.webp?v=4",
  "./assets/collection/cover-55.webp?v=4",
  "./assets/collection/cover-56.webp?v=4",
  "./assets/collection/cover-57.webp?v=4",
  "./assets/collection/cover-58.webp?v=4",
  "./assets/collection/cover-59.webp?v=4",
  "./assets/collection/cover-60.webp?v=4",
  "./assets/collection/cover-61.webp?v=4",
  "./assets/collection/cover-62.webp?v=4",
  "./assets/collection/cover-63.webp?v=4",
  "./assets/collection/cover-64.webp?v=4",
  "./assets/collection/cover-65.webp?v=4",
  "./assets/collection/cover-66.webp?v=4",
  "./assets/collection/cover-67.webp?v=4",
  "./assets/collection/cover-68.webp?v=4",
  "./assets/collection/cover-69.webp?v=4",
  "./assets/collection/cover-70.webp?v=4",
  "./assets/collection/cover-71.webp?v=4",
  "./assets/collection/cover-72.webp?v=4",
  "./assets/collection/cover-73.webp?v=4",
  "./assets/collection/cover-74.webp?v=4",
  "./assets/collection/cover-75.webp?v=4",
  "./assets/collection/cover-76.webp?v=4",
  "./assets/collection/cover-77.webp?v=4",
  "./assets/collection/cover-78.webp?v=4",
  "./assets/collection/cover-79.webp?v=4",
  "./assets/collection/cover-80.webp?v=4",
  "./assets/collection/cover-81.webp?v=4",
  "./assets/collection/cover-82.webp?v=4",
  "./assets/collection/cover-83.webp?v=4",
  "./assets/collection/cover-84.webp?v=4",
  "./assets/collection/cover-85.webp?v=4",
  "./assets/collection/cover-86.webp?v=4",
  "./assets/collection/cover-87.webp?v=4",
  "./assets/collection/cover-88.webp?v=4",
  "./assets/collection/cover-89.webp?v=4",
  "./assets/collection/cover-90.webp?v=4",
  "./assets/collection/cover-91.webp?v=4",
  "./assets/collection/cover-92.webp?v=4",
  "./assets/collection/cover-93.webp?v=4",
  "./assets/collection/cover-94.webp?v=4",
  "./assets/collection/cover-95.webp?v=4",
  "./assets/collection/cover-96.webp?v=4",
  "./assets/collection/cover-97.webp?v=4",
  "./assets/collection/cover-98.webp?v=4",
  "./assets/collection/cover-99.webp?v=4",
  "./assets/collection/cover-100.webp?v=4",
  "./assets/collection/cover-101.webp?v=4",
  "./assets/collection/cover-102.webp?v=4",
  "./assets/collection/cover-103.webp?v=4",
  "./assets/collection/cover-104.webp?v=4",
  "./assets/collection/cover-105.webp?v=4",
  "./assets/collection/cover-106-premium-v4.webp?v=4",
  "./assets/collection/cover-107-premium-v4.webp?v=4",
  "./assets/collection/cover-108-premium-v4.webp?v=4",
  "./assets/collection/cover-109-premium-v4.webp?v=4",
  "./assets/collection/cover-110.webp?v=4",
  "./assets/collection/cover-111-premium-v4.webp?v=4",
  "./assets/collection/cover-112-premium-v4.webp?v=4",
  "./assets/collection/cover-113-premium-v4.webp?v=4",
  "./assets/collection/cover-114-premium-v4.webp?v=4",
  "./assets/collection/cover-115-premium-v4.webp?v=4",
  "./assets/collection/cover-116-premium-v4.webp?v=4",
  "./assets/collection/cover-117-premium-v4.webp?v=4",
  "./assets/collection/cover-118-premium-v4.webp?v=4",
  "./assets/collection/cover-119-premium-v4.webp?v=4",
  "./assets/collection/cover-120-premium-v4.webp?v=4",
  "./assets/collection/cover-121-premium-v4.webp?v=4",
  "./assets/collection/cover-122-premium-v4.webp?v=4",
  "./assets/collection/cover-123-premium-v4.webp?v=4",
  "./assets/collection/cover-124-premium-v4.webp?v=4",
  "./assets/collection/cover-125-premium-v4.webp?v=4",
  "./assets/collection/cover-126-premium-v4.webp?v=4",
  "./assets/collection/cover-127-premium-v4.webp?v=4",
  "./assets/collection/cover-128-premium-v4.webp?v=4",
  "./assets/collection/cover-129-premium-v4.webp?v=4",
  "./assets/collection/cover-130-premium-v4.webp?v=4",
  "./assets/collection/cover-131-premium-v4.webp?v=4",
  "./assets/collection/cover-132-premium-v4.webp?v=4",
  "./assets/collection/cover-133-premium-v4.webp?v=4",
  "./assets/collection/cover-134-premium-v4.webp?v=4",
  "./assets/collection/cover-135-premium-v4.webp?v=4"/* COVER_ASSET_LIST_END */,
...Array.from({length:21},(_,i)=>`./assets/cover-${String(i).padStart(2,'0')}-premium-v3.webp`),
'./assets/cover-atlas-realistic-v2.webp',
  './assets/cover-atlas-classic-realistic-v2.webp',
  './assets/leather-saddle.webp',
  './assets/leather-oxblood.webp',
  './assets/leather-black.webp',
  './assets/leather-ivory.webp',
  './assets/leather-vintage.webp',
  './assets/steampunk.webp',
  './assets/rococo.webp',
  './assets/titanium.webp',
  './assets/japanese.webp',
  './assets/marquetry.webp',
  './assets/moonstone.webp',
  './assets/velvet.webp',
  './assets/steampunk-luxe.webp',
  './assets/gold-filigree-luxe.webp',
  './assets/navy-leather-luxe.webp',
  './assets/oxblood-leather-luxe.webp',
  './assets/clockwork-clasp-v2.webp',
  './assets/gold-phoenix-v2.webp',
  './assets/turquoise-filigree-v2.webp',
  './assets/black-clasp-v2.webp'
];

const scopeURL=new URL('./',self.location.href);
const coreURLs=new Set(ASSETS.map(asset=>new URL(asset,scopeURL).href));
// Pages redirects .html entry points to extensionless canonical URLs. Keep
// offline shortcuts working without adding arbitrary page routes.
const htmlShells=new Map();
for(const href of coreURLs){
 const url=new URL(href);
 if(url.search||!url.pathname.endsWith('.html'))continue;
 htmlShells.set(url.pathname,href);
 const canonical=url.pathname.endsWith('/index.html')?scopeURL.pathname:url.pathname.slice(0,-5);
 htmlShells.set(canonical,href);
}
function canonicalHTML(url){
 const path=url.pathname.endsWith('/index.html')?scopeURL.pathname:url.pathname.endsWith('.html')?url.pathname.slice(0,-5):url.pathname;
 return new URL(path,scopeURL.origin).href;
}
// Only known public shell/resources and ordinary static media may use the
// shared worker cache. New server API routes are network-only by default.
function apiPath(url){
 const path=url.pathname;
 return path==='/api'||path.startsWith('/api/')||path===new URL('api',scopeURL).pathname||path.startsWith(new URL('api/',scopeURL).pathname);
}
function versionQuery(url){
 if(!url.search)return true;
 const entries=[...url.searchParams];
 return entries.length===1&&/^(?:v|art)$/.test(entries[0][0])&&/^[a-zA-Z0-9._-]{1,80}$/.test(entries[0][1]);
}
function publicStaticURL(url){
 if(coreURLs.has(url.href)||(!url.search&&htmlShells.has(url.pathname)))return true;
 if(!url.pathname.startsWith(scopeURL.pathname)||!versionQuery(url))return false;
 const path=url.pathname.slice(scopeURL.pathname.length);
 return /^(?:assets|data|ocr)\/[a-zA-Z0-9_.\/-]+\.(?:webp|png|jpe?g|svg|ttf|woff2?|mp3|mp4|m4a|ogg|wav|webm|txt|md|json|js|mjs|wasm|gz|css)$/i.test(path);
}
function shellLaunchURL(url){
 if(!url.search)return false;
 if([new URL('shared-photo-picker.html',scopeURL).pathname,new URL('shared-photo-picker',scopeURL).pathname].includes(url.pathname))
  return url.search==='?use=cover';
 if(![scopeURL.pathname,new URL('index.html',scopeURL).pathname].includes(url.pathname))return false;
 const entries=[...url.searchParams];
 return entries.length<=7&&new Set(entries.map(([key])=>key)).size===entries.length&&entries.every(([key,value])=>
  (['quickCapture','saveToIdeas','shareIntakeError','shopping','quickNotes'].includes(key)&&['','1'].includes(value))||
  (key==='planning'&&value==='categories')||(key==='reminderDay'&&/^\d{4}-\d{2}-\d{2}$/.test(value)));
}
function privateResponse(response){
 const control=response.headers.get('Cache-Control')||'',vary=response.headers.get('Vary')||'';
 return /(?:^|,)\s*(?:private|no-store)(?:\s*(?:=|,)|\s*$)/i.test(control)||vary.split(',').some(value=>/^(?:\*|authorization|cookie)$/i.test(value.trim()));
}
function publicResponse(response,request,{installed=false}={}){
 if(!response||response.status!==200||privateResponse(response))return false;
 if(response.redirected){
  // Pages canonicalizes public HTML entry points during installation.
  const original=new URL(request.url);
  return installed&&!original.search&&htmlShells.has(original.pathname)&&response.url===canonicalHTML(original);
 }
 return !response.url||response.url===request.url;
}
// Navigation redirects use redirect:manual. Returning an already-followed
// response from CacheStorage can cause Chromium to reject it. Rewrap only
// the verified public canonical HTML response; retain security headers and
// the requested navigation URL, not the original redirect metadata.
function offlinePublicResponse(response){
 if(!response.redirected)return response;
 const headers=new Headers(response.headers);
 headers.delete('Content-Encoding');headers.delete('Content-Length');
 return new Response(response.body,{status:200,headers});
}
function provenPrivateURL(url){
 if(apiPath(url))return true;
 return [...url.searchParams.keys()].some(key=>/^(?:code|state|token|access_token|refresh_token|id_token|session|authorization|google-broker|title|text|url)$/i.test(key));
}

const nightfallVideoURLs=new Map(Object.entries(NIGHTFALL_VIDEO_BYTES).map(([path,bytes])=>[new URL(path,scopeURL).href,bytes]));
const narrationURLs=new Set(['assets/narration/open-the-day.mp3?v=580c3d04','assets/narration/open-the-day-guide.mp3?v=6e1cf7a6','assets/narration/open-the-day-summary.mp3?v=aa793f24','assets/narration/close-the-day.mp3?v=716d7242','assets/narration/close-the-day-summary.mp3?v=b4d90b51','assets/narration/plan-a-meal-summary.mp3?v=8ae9f97b','assets/day-page-guidance/habits-summary.mp3?v=410737aa','assets/narration/meal-planner-guide.mp3?v=3a37e185','assets/day-page-guidance/todo-brief.mp3?v=4be9ba96','assets/narration/planning-tools-intro.mp3?v=80a2d319','assets/narration/notes-ideas-intro.mp3?v=e5b203eb','assets/day-page-guidance/countdowns.mp3?v=1c2f5b08','assets/day-page-guidance/plant-care-group.mp3?v=eb31a61c','assets/day-page-guidance/things-to-do-habits.mp3?v=ecd504db','assets/day-page-guidance/reminders.mp3?v=e462199c','assets/day-page-guidance/on-the-agenda.mp3?v=1eb1c6ca'].map(asset=>new URL(asset,scopeURL).href));
// Safari often probes audio with a Range request. Cache a single full
// public recording on demand, and return the requested slice, so seeking
// and playback also work offline after the first successful Listen.
const narrationPending=new Map();
async function fullNarration(url){
 let cache;
 try{cache=await caches.open(NARRATION_CACHE);const saved=await cache.match(new Request(url));if(saved)return saved;}catch{}
 if(!narrationPending.has(url))narrationPending.set(url,(async()=>{
  const response=await fetch(new Request(url));
  if(response.ok&&response.status===200&&cache)try{await cache.put(new Request(url),response.clone());}catch{}
  return response;
 })().finally(()=>{narrationPending.delete(url);}));
 return (await narrationPending.get(url)).clone();
}
async function narrationResponse(request){
 const response=await fullNarration(request.url);
 const range=request.headers.get('Range');
 if(!range||response.status!==200)return response;
 const blob=await response.blob(),size=blob.size;
 const match=/^bytes=(\d*)-(\d*)$/.exec(range);
 let start=0,end=size-1;
 if(!match||(!match[1]&&!match[2]))return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 if(match[1]){start=Number(match[1]);if(match[2])end=Math.min(Number(match[2]),size-1);}
 else start=Math.max(0,size-Number(match[2]));
 if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}});
 return new Response(blob.slice(start,end+1,'audio/mpeg'),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'}});
}
// Nightfall recordings are large public assets. Do not put network streams
// in the core cache. Only the explicit download path writes a full hash-
// verified response to the separate media cache; Range uses the same entry.
// Some static origins/proxies return a full 200 for an audio Range probe.
// Serve a valid range from that response, not a second network download.
// Keep only a bounded, temporary memory window; explicit offline downloads
// are still the only data persisted to Nightfall's verified media cache.
const nightfallRangeBuffers=new Map(),nightfallRangePending=new Map();
const NIGHTFALL_RANGE_MEMORY_LIMIT=25*1024*1024;
function rememberNightfallRange(url,blob){
  if(blob.size>NIGHTFALL_RANGE_MEMORY_LIMIT)return;
  nightfallRangeBuffers.delete(url);
  nightfallRangeBuffers.set(url,blob);
  let total=[...nightfallRangeBuffers.values()].reduce((sum,b)=>sum+b.size,0);
  while(total>NIGHTFALL_RANGE_MEMORY_LIMIT||nightfallRangeBuffers.size>4){
    const [old,body]=nightfallRangeBuffers.entries().next().value;
    total-=body.size;nightfallRangeBuffers.delete(old);
  }
}
function nightfallRangeSlice(blob,range){
  const size=blob.size;
  const invalid=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size,'Accept-Ranges':'bytes'}});
  const match=/^bytes=(\d*)-(\d*)$/.exec(range);
  if(!size||!match||(!match[1]&&!match[2]))return invalid();
  let start=0,end=size-1;
  if(match[1]){start=Number(match[1]);if(match[2])end=Math.min(Number(match[2]),size-1);}
  else {const suffix=Number(match[2]);if(!Number.isSafeInteger(suffix)||suffix<=0)return invalid();start=Math.max(0,size-suffix);}
  if(!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start<0||start>=size||end<start)return invalid();
  return new Response(blob.slice(start,end+1,'audio/mpeg'),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${size}`,'Accept-Ranges':'bytes'}});
}
async function nightfallAudioResponse(request){
  if(request.cache==='no-store'&&!request.headers.get('Range'))return fetch(request);
  let saved;
  try{saved=await (await caches.open(NIGHTFALL_MEDIA_CACHE)).match(request.url);}catch{}
  const range=request.headers.get('Range');
  if(saved&&saved.status===200&&/^[a-f0-9]{64}$/.test(saved.headers.get('X-Ringbound-Nightfall-SHA256')||'')){
    if(!range)return saved;
    const blob=await saved.blob();
    if(blob.size&&blob.size===Number(saved.headers.get('Content-Length')))return nightfallRangeSlice(blob,range);
  }
  if(!range)return fetch(request);
  const memory=nightfallRangeBuffers.get(request.url);
  if(memory){rememberNightfallRange(request.url,memory);return nightfallRangeSlice(memory,range);}
  // If an overlapping seek already caused a full response, reuse it.
  const pending=nightfallRangePending.get(request.url);
  if(pending){const full=await pending;if(full)return nightfallRangeSlice(full,range);}
  let settle;
  const current=new Promise(resolve=>settle=resolve);
  nightfallRangePending.set(request.url,current);
  try{
    const response=await fetch(request);
    const length=Number(response.headers.get('Content-Length'));
    if(response.status!==200||!response.headers.get('Content-Type')?.toLowerCase().startsWith('audio/')||length>NIGHTFALL_RANGE_MEMORY_LIMIT){
      settle(null);return response;
    }
    const blob=await response.blob();
    if(!blob.size||(length>0&&blob.size!==length)) {settle(null);return new Response(blob,{status:200,headers:response.headers});}
    rememberNightfallRange(request.url,blob);
    settle(blob);
    return nightfallRangeSlice(blob,range);
  }catch(error){settle(null);throw error;}
  finally{if(nightfallRangePending.get(request.url)===current)nightfallRangePending.delete(request.url);}
}
async function nightfallArtworkResponse(request){
  let cache;
  try{cache=await caches.open(NIGHTFALL_ART_CACHE);const saved=await cache.match(request);if(saved&&saved.ok&&saved.headers.get('Content-Type')?.startsWith('image/'))return saved;}catch{}
  const response=await fetch(request);
  if(response.status===200&&response.headers.get('Content-Type')?.startsWith('image/')&&cache)try{await cache.put(request,response.clone());}catch{}
  return response;
}
// Decorated desk photographs use the same on-demand artwork cache, so
// selected scenes survive updates without pre-downloading every alternative.
const DESK_ASSETS=['walnut','marble','coastal','kyoto','slate'].flatMap(id=>[
  './assets/desks/'+id+'-table.webp','./assets/desks/'+id+'-props.webp','./assets/desks/'+id+'-photo.webp'
]).concat(['./assets/desks/kyoto-landscape-v2.webp','./assets/desks/kyoto-portrait-v2.webp','./assets/desks/traveller-landscape-v1.webp','./assets/desks/traveller-portrait-v1.webp'],['plant','cup','pen','cube','calculator','espresso','cocktail','matcha','whisk','origami','glasses'].map(id=>'./assets/desks/scene-'+id+'.webp'),'./a_clean_warmly_lit_top_down_angled_overhead_stil.webp');
const deskURLs=new Set(DESK_ASSETS.map(asset=>new URL(asset,scopeURL).href));
// The supplied founder portrait is packaged with the website and cached
// only when About opens; it does not add a download to app startup.
const aboutURL=new URL('./assets/ringbound-founder.webp',scopeURL).href;
const coverURLs=new Set([...COVER_ASSETS,...DESK_ASSETS].map(asset=>new URL(asset,scopeURL).href).concat(aboutURL,new URL('./assets/planner-art/diary.webp',scopeURL).href));

function isCoverURL(url){
  return coverURLs.has(url.href);
}

function isImageResponse(response){
  return response?.ok && /^image\//i.test(response.headers.get('content-type')||'');
}

// An unseen design may be selected while offline. Do not cache this neutral
// fallback under the artwork URL: the actual image will load when online.
function offlineCover(){
  return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="900" viewBox="0 0 600 900"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#825237"/><stop offset="1" stop-color="#493021"/></linearGradient></defs><rect width="600" height="900" rx="12" fill="url(#g)"/><rect x="24" y="24" width="552" height="852" rx="8" fill="none" stroke="#b98b61" stroke-opacity=".65" stroke-width="3"/></svg>',{
    headers:{'Content-Type':'image/svg+xml; charset=utf-8','Cache-Control':'no-store'}
  });
}

async function fetchArtwork(request){
  let coverCache;
  try{
    coverCache=await caches.open(COVER_CACHE);
    const cached=await coverCache.match(request);
    if(isImageResponse(cached))return cached;
    // A failed migration (for example, insufficient space to copy) leaves
    // the older cache intact until the next update can safely retry it.
    for(const key of await caches.keys()){
      if(!key.startsWith('unbound-days-')||key===COVER_CACHE||key===CACHE)continue;
      // Listing and reading can race an activation retiring this cache.
      // CacheStorage.match with a cacheName does not create a missing cache;
      // open() would resurrect a retired store after deletion.
      const old=await caches.match(request,{cacheName:key});
      if(isImageResponse(old))return old;
    }
  }catch{/* Cache Storage may be unavailable in private browsing. */}
  try{
    const response=await fetch(request);
    if(isImageResponse(response)){
      if(coverCache)try{await coverCache.put(request,response.clone());}catch{/* Display the real image even if storage is full. */}
      return response;
    }
  }catch{/* Offline or temporary network error. */}
  return null;
}
// A preload, a CSS image and the active-artwork message can race; share a
// single cache/network operation, cloning the response for each caller.
const artworkRequests=new Map();
async function getCover(request,{fallback=true}={}){
 let pending=artworkRequests.get(request.url);
 if(!pending){pending=fetchArtwork(request).finally(()=>artworkRequests.delete(request.url));artworkRequests.set(request.url,pending);}
 const response=await pending;
 return response?response.clone():(fallback?offlineCover():null);
}


self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const core=await caches.open(CACHE);
    await core.addAll([...new Set(ASSETS.map(asset=>new URL(asset,scopeURL).href))]);
    // Covers and desks are fetched only when selected or browsed; the
    // install never downloads an unrelated default desktop or cover.
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const artwork=await caches.open(COVER_CACHE);
    for(const key of await caches.keys()){
      if(!key.startsWith('unbound-days-')||key===CACHE||key===COVER_CACHE)continue;
      const old=await caches.open(key);
      let preserved=true;
      // Copy only known cover responses already on disk. No network fetches
      // or changes to the selected cover ID or notebook records.
      for(const request of await old.keys()){
        const url=new URL(request.url);
        // Remove private preview metadata explicitly before retiring the cache:
        // another tab or an artwork lookup may still hold an old cache handle.
        if(provenPrivateURL(url)){try{await old.delete(request);}catch{preserved=false;}continue;}
        if(!isCoverURL(url))continue;
        try{
          if(isImageResponse(await artwork.match(request)))continue;
          const response=await old.match(request);
          if(isImageResponse(response))await artwork.put(request,response);
        }catch{preserved=false;}
      }
      if(preserved)await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

// Registration can finish after the first cover image has already loaded.
// Warm only the active, registered artwork after initial render; never trust
// arbitrary URLs, custom uploaded pictures or data URLs from a message.
self.addEventListener('message',event=>{
  if(event.data?.type!=='CACHE_ACTIVE_COVER'||typeof event.data.url!=='string')return;
  let url;
  try{url=new URL(event.data.url,scopeURL);}catch{return;}
  if(!isCoverURL(url))return;
  event.waitUntil(getCover(new Request(url.href),{fallback:false}));
});

// Local share handover: use a transient fragment rather than a request query,
// cache entry or unscoped IndexedDB record. The foreground reads it into its
// existing account-specific session and immediately removes it from the URL.
const SHARE_INPUT_LIMIT=128*1024;
function shareRedirect(params){
 const target=new URL('./',scopeURL);target.searchParams.set('saveToIdeas','1');
 const bounded=new URLSearchParams();
 for(const [name,max] of [['title',500],['text',8000],['url',4096]]){
  const value=params.get(name)?.trim();if(typeof value==='string'&&value){if(value.length>max){return shareRedirect(new URLSearchParams());}bounded.set(name,value);}
 }
 if(!bounded.size){target.searchParams.set('shareIntakeError','1');}
 else target.hash='ringboundShare&'+bounded.toString();
 return new Response(null,{status:303,headers:{Location:target.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
}
async function sharePost(request){
 try{
  if(!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get('Content-Type')||'')||Number(request.headers.get('Content-Length'))>SHARE_INPUT_LIMIT||!request.body)throw Error('invalid share');
  const reader=request.body.getReader(),bytes=new Uint8Array(SHARE_INPUT_LIMIT);let size=0,expired=false;
  const timer=setTimeout(()=>{expired=true;void reader.cancel().catch(()=>{});},3500);
  try{while(true){const part=await reader.read();if(expired)throw Error('share timeout');if(part.done)break;if(size+part.value.byteLength>bytes.length){void reader.cancel().catch(()=>{});throw Error('share too large');}bytes.set(part.value,size);size+=part.value.byteLength;}}
  finally{clearTimeout(timer);reader.releaseLock();}
  return shareRedirect(new URLSearchParams(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size))));
 }catch{return shareRedirect(new URLSearchParams());}
}

self.addEventListener('fetch',event=>{
  const request=event.request,requestUrl=new URL(request.url);
  if(requestUrl.origin!==scopeURL.origin)return;
  // Retain old installed GET share targets while preparing the POST manifest.
  // No request carrying shared text or URL is forwarded by an active worker.
  if(request.mode==='navigate'&&request.method==='POST'&&requestUrl.pathname===new URL('share-intake',scopeURL).pathname){event.respondWith(sharePost(request));return;}
  if(request.mode==='navigate'&&request.method==='GET'&&[scopeURL.pathname,new URL('index.html',scopeURL).pathname].includes(requestUrl.pathname)&&['title','text','url'].some(k=>requestUrl.searchParams.has(k))&&(requestUrl.searchParams.has('saveToIdeas')||[...requestUrl.searchParams.keys()].every(k=>['title','text','url'].includes(k)))){event.respondWith(shareRedirect(requestUrl.search.length<=SHARE_INPUT_LIMIT?requestUrl.searchParams:new URLSearchParams()));return;}
  if(request.method!=='GET')return;
  // OAuth callback URLs may contain one-time codes and state. Do not cache or
  // serve an offline shell for any OAuth exchange, redirect, or broker status.
  // Weather stores are account-scoped in the app; never cache requests containing location in the shared service worker.
  // Link previews may include private notebook URLs and metadata. Never put
  // them in shared Cache Storage, even if an older endpoint caches publicly.
  if(request.headers.has('Authorization')||provenPrivateURL(requestUrl))return;
  if(['shared-note.html','shared-note','api/shared-note-card'].some(path=>
    requestUrl.pathname===new URL(path,scopeURL).pathname||requestUrl.pathname==='/'+path))return;
  const safeLaunch=shellLaunchURL(requestUrl);
  if(!safeLaunch&&!versionQuery(requestUrl)&&!coreURLs.has(requestUrl.href))return;
  // Public, version-pinned speech runtime and model assets are fetched only
  // on the first actual use. Never cache any microphone data or transcript.
  if(narrationURLs.has(requestUrl.href)){event.respondWith(narrationResponse(request).catch(()=>Response.error()));return;}
  if(requestUrl.pathname.startsWith(new URL('assets/nightfall/audio/',scopeURL).pathname)){
    event.respondWith(nightfallAudioResponse(request).catch(()=>Response.error()));return;
  }
  // Cache only the generated public, bounded clip allowlist on demand.
  const videoSize=nightfallVideoURLs.get(requestUrl.href);
  if(videoSize&&!request.headers.has('Range')){
    event.respondWith((async()=>{
      let cache;try{cache=await caches.open(NIGHTFALL_ART_CACHE);const saved=await cache.match(request);if(saved){if(saved.status===200&&saved.headers.get('Content-Type')?.startsWith('video/mp4')&&(await saved.clone().blob()).size===videoSize)return saved;await cache.delete(request);}}catch{}
      const response=await fetch(request);
      if(cache&&response.status===200&&response.headers.get('Content-Type')?.startsWith('video/mp4'))try{
        const blob=await response.clone().blob();if(blob.size===videoSize)await cache.put(request,response.clone());
      }catch{}
      return response;
    })().catch(()=>Response.error()));return;
  }
  if(requestUrl.pathname.startsWith(new URL('assets/nightfall/covers/',scopeURL).pathname)){
    event.respondWith(nightfallArtworkResponse(request).catch(()=>Response.error()));return;
  }
  // Vosk persists its extracted public model in IndexedDB; avoid a second
  // compressed copy in Cache Storage.
  if(requestUrl.pathname.startsWith(new URL('speech/vosk/model-part-',scopeURL).pathname))return;
  if(requestUrl.pathname.startsWith(new URL('speech/',scopeURL).pathname)){
    event.respondWith((async()=>{
      let cache;try{cache=await caches.open(SPEECH_CACHE);const saved=await cache.match(request);if(saved)return saved;}catch{}
      const response=await fetch(request);
      if(cache&&response.ok)try{await cache.put(request,response.clone());}catch{}
      return response;
    })());
    return;
  }
  if(isCoverURL(requestUrl)){
    event.respondWith(getCover(request,{fallback:!deskURLs.has(requestUrl.href)&&requestUrl.href!==aboutURL}).then(response=>response||Response.error()));
    return;
  }
  const knownStatic=publicStaticURL(requestUrl);
  // Launch queries load the public shell but are not themselves cached; never
  // turn an unknown API/path or a private response into an offline page.
  if(!knownStatic&&!safeLaunch)return;
  event.respondWith(fetch(request).then(response=>{
    if(knownStatic&&request.cache!=='no-store'&&publicResponse(response,request)){
      const copy=response.clone();
      event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{}));
    }else if(knownStatic&&(privateResponse(response)||response.status===401||response.status===403||response.redirected&&!publicResponse(response,request,{installed:true}))){
      // A previously public route can become protected. Retire only its
      // exact old core-cache copy; do not touch downloads or notebook data.
      event.waitUntil(caches.open(CACHE).then(cache=>cache.delete(request)).catch(()=>{}));
    }
    return response;
  }).catch(async()=>{
    if(request.cache==='no-store')return Response.error();
    const cache=await caches.open(CACHE);
    if(knownStatic){
      const saved=await cache.match(request);
      if(publicResponse(saved,request,{installed:true}))return offlinePublicResponse(saved);
    }
    if(request.mode==='navigate'&&(safeLaunch||!requestUrl.search&&htmlShells.has(requestUrl.pathname))){
      const href=htmlShells.get(requestUrl.pathname);
      if(href){
        // The bare root is precached without a redirect on Pages.
        const shell=new Request(requestUrl.pathname===scopeURL.pathname?scopeURL.href:href),saved=await cache.match(shell);
        if(publicResponse(saved,shell,{installed:true}))return offlinePublicResponse(saved);
      }
    }
    return Response.error();
  }));
});

// Standard Web Push only. Payload never supplies an arbitrary notification URL.
function ringboundPushMessage(raw){
 if(!raw||raw.kind!=='ringbound-reminder'||typeof raw.tag!=='string'||!/^[A-Za-z0-9_-]{1,32}$/.test(raw.tag)||!/^\d{4}-\d{2}-\d{2}$/.test(raw.day||'')||!Number.isFinite(Date.parse(raw.day+'T00:00:00Z'))||new Date(raw.day+'T00:00:00Z').toISOString().slice(0,10)!==raw.day)return null;
 return {title:'Ringbound reminder',body:typeof raw.body==='string'?raw.body.slice(0,200):'Something to remember.',tag:raw.tag,day:raw.day,...(typeof raw.task==='string'&&/^[A-Za-z0-9_-]{1,123}$/.test(raw.task)?{task:raw.task}:{})};
}
self.addEventListener('push',event=>{
 let message;try{message=ringboundPushMessage(event.data?.json())}catch{return;}
 if(!message)return;
 event.waitUntil(self.registration.showNotification(message.title,{body:message.body,tag:'rb-'+message.tag,renotify:false,data:{kind:'ringbound-reminder',day:message.day,...(message.task?{task:message.task}:{})},actions:[{action:'open',title:'Open Ringbound'}]}));
});
self.addEventListener('notificationclick',event=>{
 const data=event.notification?.data;if(!data||data.kind!=='ringbound-reminder')return;
 if(!ringboundPushMessage({...data,tag:'click'}))return;
 event.notification.close();
 const url=new URL('./',self.registration.scope);url.searchParams.set('reminderDay',data.day);if(typeof data.task==='string'&&/^[A-Za-z0-9_-]{1,123}$/.test(data.task))url.hash='ringboundTask='+data.task;
 event.waitUntil((async()=>{const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});const same=clients.find(c=>c.url===url.href);if(same)return same.focus();return self.clients.openWindow(url.href)})());
});
