import {writingSelector,isWritingField,isProofreadableField,isReviewableField,openWritingReview,prepareOfflineCorrection} from './writing-assistance.js?v=0.4.547';
import {READING_PROVIDERS,readingLink,validReadingEvent,cleanReadingEvent,makeReadingEvent,sharedReadingDraft} from './reading-room-data.js?v=0.4.547';
import {createMicrosoftCalendar} from './microsoft-calendar.js?v=0.4.547';
import {featureHelpIcon,installFeatureHelp,settingsHeading,createHelpNarrator,calendarDayHelp,helpTranscriptMarkup,helpCompactSummaryMarkup,narrationToggleMarkup,updateNarrationToggle} from './feature-help.js?v=0.4.547';
import {imageProfiles,optimiseImage,readImageData} from './image-optimisation.js?v=0.4.547';
import { createDayDisclosurePreferences, dayRitualTasks, ritualTaskDate, dayRitualKeys, unfinishedRitualPriorities, ritualPriorityMovePatch, dailyDiarySections, dailyDiaryText, dayRitualLine, ritualPriorityPatch, dayRitualArt, dayRitualStepIcon, ritualWeekday, ritualWeekGlance, ritualStripChoices, ritualStripPrefs, appointmentLookahead, appointmentLookaheadItems, countdownPinKey, countdownPins, resolveCountdownPin, countdownDays } from './day-rituals.js?v=0.4.547';
import { renderDayTimeline, updateDayTimelineNow } from './day-timeline.js?v=0.4.547';
import { projectTripCalendarEvents } from './travel-hub.js?v=0.4.547';
import {cookbookKey,cookbookCache,openCookbookDrive,syncCookbook,applyCookbookRecipe,recoverableCookbookRecipes} from './cookbook-cloud.js?v=0.4.547';
import {gardenPhotoMarkup,createGardenCache,separateGardenMedia,gardenKey,gardenRecord,openGardenDrive,syncGarden,hydrateGardenImages} from './verdant-storage.js?v=0.4.547';
import { projectVerdantCalendar,applyCareAction as applyVerdantCareAction } from './verdant-care.js?v=0.4.547';
import {renderBackgroundReminderSettings,createBackgroundReminderController,liveBackgroundReminderMarkup,reminderProjection} from './background-reminders.js?v=0.4.547';
import {
  plannerTemplates,
  plannerCategories,
  availableApplications,
  libraryApplications,
  libraryPreferences,
  libraryCategory,
  legacyPlanningForms,
  plannerFlows,
} from './templates.js?v=0.4.547';
import { createSavingsFinder } from './savings-finder.js?v=0.4.547';
import { openPersonalAISettings } from './personal-ai-image.js?v=0.4.547';
import { aiPhotoButton, openAIPhotoSource } from './personal-ai-photo-source.js?v=0.4.547';
import {
  createSharedNotes,
  sharedNotesDay,
  hasSharedInvite,
} from './shared-notes.js?v=0.4.547';
import { createDiyWorkshop } from './diy-workshop.js?v=0.4.547';
import { createLearningTrainer } from './learning-trainer.js?v=0.4.547';
import {
  weatherLocationName,
  weatherWeekDays,
  weatherPeriodHeading,
  weatherForecastDay,
  weatherHasDay,
  weatherNeedsUpdate,
  weatherCityPreference,
  weatherMatchesCity,
  searchWeatherCity,
  metCalendarForecast,
} from './calendar-weather.js?v=0.4.547';
import {
  newCovers,
  coverById,
  readCoverOptions,
  coverAttributes,
  ornaments,
  coverInscription,
} from './cover-library.js?v=0.4.547';
import { createCoverGallery } from './cover-gallery.js?v=0.4.547';
import {
  createNoteMedia,
  noteFormAttachmentAccept,
  prepareFormNoteAttachment,
  stageFormNoteAttachment,
} from './note-media.js?v=0.4.547';
import { createTemplateLibrary } from './form-templates.js?v=0.4.547';
import {
  EVENT_PALETTE,
  eventColour,
  setEventColour,
  colourKey as colourKeyForEditor,
} from './event-colours.js?v=0.4.547';
import { createTaskSync } from './google-tasks.js?v=0.4.547';
import {
  lists as taskLists,
  setTaskDone,
  priorityTaskSlot,
  isPrioritySlot, prioritySlotCount, priorityCountKey, MAX_PRIORITY_SLOTS,
  priorityTaskFor,
  restoreTask,
  shoppingItems,
  addShoppingItems,
  shoppingAisles,
  groupShoppingItems,
  copyShoppingText,
  normaliseShoppingStores,
  shoppingSnapshotItems,
  savedShoppingLists,
  restoreShoppingList,
} from './tasks.js?v=0.4.547';
import {mealListId,shoppingRecord,listItems,privateLists,createPrivateList,pantryItems,inPantry,materializeMealList,migrateManualShopping,addUniqueShopping,shoppingVoiceCandidates,combineShoppingRows,shoppingOriginKey} from './shopping-lists.js?v=0.4.547';
import { matchShoppingRecognition,configureShoppingRecognition } from './shopping-voice.js?v=0.4.547';
import { compactSharedPhoto, coverDisplayMarkup, existingCoverJpeg } from './shared-page-photos.js?v=0.4.547';
import {projectRitualReminders} from './rituals.js?v=0.4.547';
import {projectVerdantReminders} from './verdant-care.js?v=0.4.547';
import {pickTaskTime} from './task-clock.js?v=0.4.547';
import {pickTaskDate} from './task-date-picker.js?v=0.4.547';
import {parseTaskWhen,parseTaskReminder,parseTaskRepeat} from './task-voice-parser.js?v=0.4.547';
import {openTaskVoiceDialog,repeatLabel,reminderLabel} from './task-voice-dialog.js?v=0.4.547';
import {taskQuickDate,taskReminderChoices,taskReminderValue,taskReminderFromInput,taskRepeatFromInput,taskScheduleZone,projectTaskReminders,findTaskForReminderTarget} from './task-scheduling.js?v=0.4.547';
import { createTaskView } from './task-view.js?v=0.4.547';
import { createTaskWidget } from './task-widget.js?v=0.4.547';
import { createDictation, prefersKeyboardDictation, keyboardDictationHint } from './dictation.js?v=0.4.547';
import * as Accounts from './accounts.js?v=0.4.547';
import { mountAccounts } from './account-ui.js?v=0.4.547';
import { scopeKey, notebookEntries, validNotebookEntry } from './account-sync.js?v=0.4.547';
import * as Gym from './gym.js?v=0.4.547';
import * as PackGo from './pack-go.js?v=0.4.547';
import { createMatrix } from './matrix.js?v=0.4.547';
import {
  dateKey,
  parseDate,
  addDays,
  monday,
  isoWeek,
  monthCells,
  eventOnDate,
  dueCalendarReminders,
  formatDate,
  pad,
  toICS,
  eventMapsUrl,
  eventWhatsAppUrl,
  eventReminderConfig,
  reminderInstant, reminderLocalParts, reminderOccurrenceKey,
  normalizeAppointmentTime,
  validAppointmentTime,
  appointmentEndForDuration,
  isBirthdayEvent,
  birthYearValue,
  birthdayYearKey,
  eventBirthYear,
  birthdayAge,
  calendarEventLabel,
  birthdayNotificationLabel,
  birthdayNoticesForDay,
  birthdayPersonKey,
  birthdayYearChanges,
  importBirthdayYears,
} from './calendar.js?v=0.4.547';
import * as Google from './google.js?v=0.4.547';
import {createOwnerProgressView,ownerProgressIcon,ownerProgressOrigin} from './owner-progress.js?v=0.4.547';
import {
  RECOVERY_FORMAT,
  AUTO_INTERVAL_MS,
  autoBackupDelay,
  confirmedRecovery,
  createRecoveryWriter,
  backupData,
  readBackupValue,
  digestText,
} from './backup-recovery.js?v=0.4.547';
import {
  backupReminderKey,
  refreshBackupReminder,
  recordManualBackup,
} from './backup-reminder.js?v=0.4.547';
import {createGoogleEventDrafts} from './google-event-drafts.js?v=0.4.547';
import {createIndependentGoogle} from './google-broker-client.js?v=0.4.547';
import {shouldOfferConnections,rememberConnections,connectionSetupMarkup} from './connection-setup.js?v=0.4.547';
import * as OneDrive from './onedrive.js?v=0.4.547';
import {createOneDriveBackupAdapter} from './onedrive-backup.js?v=0.4.547';
import {createPersonalBackupWriter,createDriveBackupAdapter,createDropboxBackupAdapter} from './personal-backup.js?v=0.4.547';
import * as Dropbox from './dropbox.js?v=0.4.547';
import * as Box from './box.js?v=0.4.547';
import { cloudConfig } from './cloud-config.js?v=0.4.547';
import {
  notebookContent,
  sameNotebookValue,
  unwrapBackup,
  createBackupReviewState,
  reconcileLegacyEdits,
  observeLegacyEdits,
  recordLegacyEdits,
  preserveLegacyAlternatives,
  legacyAlternativesPrefix,
} from './sync.js?v=0.4.547';
import { loadNotebookCopies, readMirror, writeMirror, validNotebook, createNotebookHistory, listMirrorKeys } from './storage.js?v=0.4.547';
import {
  createPlanningBuilder,
  renderBuilder,
  renderCustomLibrary,
  definitionFromTemplate,
  compactFormToolbar,
  pinTabButton,
  formHasSavedWork,
  renderSavedFormCard,
  renderFormBatch,
  renderFormNotebookReminders,
  formCalendarDraftTimes,
  linkedLocalDateChange,
  linkedLocalTaskDateChange,
  formExistingRecords,
  localTaskForFormAction,
  isFormReferenceSource,
  resolveNumericFormReference,
  resolveFormNoteLink,
  readFormMediaAssets,
  resolveFormMediaLink,
} from './planning-builder.js?v=0.4.547';
import {
  drawInkStroke,
  eventToInkPoint,
  appendPointerSamples,
  createHoldStraightener,
  createInkLayerCache,
  normaliseStroke,
  selectedStrokeIndexes,
  selectionBounds,
  moveStrokes,
  scaleStrokes,
  eraseWholeStrokes,
  paperEntry,
} from './idea-workspace.js?v=0.4.547';
import {
  isScheduled,
  isComplete,
  ritualProgress,
  currentStreak,
  ritualDailyTarget, ritualCompletedCount, isOccurrenceComplete, ritualInterval, setRitualDailyTarget,
  weekdayLabels,
  rangeDates, activeRituals, ritualGroup, ritualActivityGroup, chooseRitualSchedule, restoreRitualActivity, relatedRitualSchedules, toggleRitualGroup, setRitualPresence, ritualsWithDeletionReceipts,
} from './rituals.js?v=0.4.547';
import {
  mountQuickCapture,
  captureItems,
  parseShareTarget,
  localShareParameters,
  normaliseShareUrl,
  shareSource,
} from './quick-capture.js?v=0.4.547';
import { saveCaptureIdea, fetchLinkPreview } from './link-preview.js?v=0.4.547';
import * as TravelPlanner from './travel-planner.js?v=0.4.547';
import * as MealPlanner from './meal-planner.js?v=0.4.547';
import {
  createBudgetPlanner,
  savedBudgetRows,
  plannedBudgetReview,
} from './budget-planner.js?v=0.4.547';
import { createMovingPlanner } from './moving-planner.js?v=0.4.547';

const KEY = scopeKey(Accounts.user?.id), HISTORY=KEY+'-history';
let reminderPush=null;
const captureQuery = new URLSearchParams(location.search);
const shareSessionKey = KEY+'-save-to-ideas-intake';
const localShare=localShareParameters(location.hash),isLocalShare=location.hash.startsWith('#ringboundShare&');
const shareIntakeError=captureQuery.has('shareIntakeError')||(isLocalShare&&!localShare);
const legacyShare=captureQuery.has('url')||captureQuery.has('text')||captureQuery.has('title');
let incomingShare=localShare?parseShareTarget(localShare):legacyShare?parseShareTarget(captureQuery):null;
if (incomingShare) {
  try {
    sessionStorage.setItem(shareSessionKey, JSON.stringify(incomingShare));
  } catch {}
}
// Retire the private handoff immediately, after placing it only in memory and
// this signed-in account's tab-scoped session. Leave unrelated URL fragments alone.
if(isLocalShare||legacyShare||shareIntakeError){
 try{const clean=new URL(location.href);for(const key of ['title','text','url','shareIntakeError'])clean.searchParams.delete(key);if(isLocalShare)clean.hash='';history.replaceState(null,'',clean);}catch{}
}
if (!incomingShare) {
  try {
    const pending = JSON.parse(sessionStorage.getItem(shareSessionKey) || 'null');
    if (pending?.fromShare) incomingShare = pending;
  } catch {}
}
const launchSaveToIdeas = captureQuery.has('saveToIdeas') || shareIntakeError || !!incomingShare?.fromShare;
let launchQuickCapture = captureQuery.has('quickCapture') || launchSaveToIdeas;
if (launchQuickCapture) document.body.classList.add('quick-capture-launch');
let quickCaptureController = null;

let plannerPage = null,
  plannerCategory = null,
  plannerSearch = '',
  plannerSavedSearch = '',
  plannerPinned = false,
  plannerMode = null,
  plannerManagingForms = false,
  packingTripReturn = null;

let accountManager = null,
  accountLocked = false;
const microsoftCalendar=createMicrosoftCalendar({
 scope:()=>KEY,
 configId:cloudConfig.microsoftCalendarClientId,
 enabled:()=>!accountLocked,
 onChange:()=>{if(typeof startupReady!=='undefined'&&startupReady&&section==='calendar'){calendarEventRepaintPending=true;queueCalendarTaskRepaint();}}
});

let sharedNotesInstance;
function getSharedNotes() {
  return (sharedNotesInstance ??= createSharedNotes({ openModal, modal, accounts: Accounts, getPantry:()=>pantryItems(state),getFavourites:()=>savedShoppingLists(state.entries),getShoppingPreference:note=>{try{return JSON.parse(state.entries['shopping:shared-prefs:'+note]||'{}');}catch{return {}; }},saveShoppingPreference:(note,prefs)=>{if(accountLocked||storageCorrupt||externalChange)return false;state.entries['shopping:shared-prefs:'+note]=JSON.stringify(prefs);return save({skipGoogleTaskSync:true});} }));
}
const TODAY = dateKey(new Date()),
  months = Array.from({ length: 12 }, (_, i) =>
    new Date(2026, i, 1).toLocaleDateString('en-GB', { month: 'long' }),
  );
const coverNames = [
  'Cognac leather',
  'Forest leather',
  'Kintsugi',
  'Stained glass',
  'Pressed botanicals',
  'Retro futurism',
  'Topographic relief',
  'Mother of pearl',
  'Embroidered tapestry',
  'Liquid chrome',
  'Navy linen',
  'Ivory leather',
  'Burgundy leather',
  'Ocean suede',
  'Terracotta linen',
  'Walnut wood',
  'Art Deco',
  'Watercolour landscape',
  'Celestial',
  'Botanical linen',
  'Saddle stitched leather',
  'Oxblood tooled leather',
  'Midnight leather',
  'Ivory quilted leather',
  'Heritage leather',
  'Steampunk brass',
  'Rococo gilded sage',
  'Brushed titanium',
  'Indigo sashiko',
  'Wood marquetry',
  'Moonstone silver',
  'Plum velvet',
  'Clockwork brass leather',
  'Gilded filigree',
  'Navy heirloom leather',
  'Oxblood heirloom leather',
  'Clockwork clasp',
  'Golden phoenix',
  'Turquoise silver filigree',
  'Black leather gold clasp',
];
const coverFiles = [
  'leather-saddle',
  'leather-oxblood',
  'leather-black',
  'leather-ivory',
  'leather-vintage',
  'steampunk',
  'rococo',
  'titanium',
  'japanese',
  'marquetry',
  'moonstone',
  'velvet',
  'steampunk-luxe',
  'gold-filigree-luxe',
  'navy-leather-luxe',
  'oxblood-leather-luxe',
  'clockwork-clasp-v2',
  'gold-phoenix-v2',
  'turquoise-filigree-v2',
  'black-clasp-v2',
];
coverNames.push(...newCovers.map((c) => c.name));
const lightCovers = [4, 5, 6, 7, 9, 11, 17, 19, 23, 26, 30];
const emptyState = () => ({
  version: 1,
  events: [],
  tasks: [],
  notes: [],
  collections: [],
  habits: [],
  travel: {
    trips: [],
    bookings: [],
    activities: [],
    ideaLinks: [],
    checklists: [],
    budgetEntries: [],
    attachments: [],
  },
  entries: {},
  ink: {},
  trash: [],
  bookmarks: [],
  settings: {
    cover: 0,
    coverYear: new Date().getFullYear(),
    owner: '',
    title: '',
    font: 'Caveat',
    ink: '#313a41',
    googleClientId: cloudConfig.googleClientId,
    backupProvider: 'google',
    selectedCalendars: [],
    defaultCalendar: 'primary',
    favorites: [],
    coverPosition: 50,
    coverInk: '',
    navigationOrder: ['calendar', 'goals', 'tasks', 'launchpad'],
    customTabs: [],
  },
  cachedGoogle: [],
  googleCalendars: [],
});
let ideaCollectionFilter = 'inbox',
  ideaInboxOpen = false;
let startupReady = false;
let backupReminderGoogleReady = !Accounts.user,
  backupReminderDropboxReady = false;
let state = emptyState(),
  storageError = false,
  storageCorrupt = false,
  externalChange = false,
  mirrorQueue = Promise.resolve(),
  cloudTimer,
  cloudBusy = false,
  cloudDirty = false,
  lastCloud = 0,
  cloudStatus = 'Not connected',
  saveGeneration = 0;
let deviceId;
try {
  deviceId = localStorage.getItem(KEY + '-device') || crypto.randomUUID();
  localStorage.setItem(KEY + '-device', deviceId);
} catch {
  deviceId = crypto.randomUUID();
}
const localCopies = await loadNotebookCopies({
  key: KEY,
  defaults: state,
  readLocal: (key) => localStorage.getItem(key),
});
if (localCopies.notebook) state = localCopies.notebook;
state.habits=ritualsWithDeletionReceipts(state.habits,state.trash);
let observedLegacy=observeLegacyEdits(state);
if (cloudConfig.googleClientId) state.settings.googleClientId = cloudConfig.googleClientId;
storageCorrupt = localCopies.needsRecovery;
storageError = storageCorrupt;
let unreadableCopyPreserved = localCopies.archived;
async function keepUnreadableCopy() {
  if (unreadableCopyPreserved || localCopies.damaged === null) return;
  try {
    await writeMirror(localCopies.damaged, KEY + '-unreadable-startup');
    unreadableCopyPreserved = true;
  } catch {
    try {
      localStorage.setItem(KEY + '-unreadable-startup', localCopies.damaged);
      unreadableCopyPreserved = true;
    } catch {
      throw Error(
        'The unreadable copy could not be kept separately. The notebook was left unchanged.',
      );
    }
  }
}
let date = TODAY,
  section = launchQuickCapture ? 'launchpad' : 'calendar',
  view = 'week',
  closed = !launchQuickCapture,
  noteId = state.notes[0]?.id || null,
  focusField = null,
  lastSnapshot = 0,
  previousView = '',
  googleBusy = false,
  onlyFavorites = false,
  ritualProgressAnchor = TODAY,
  ritualProgressTab = 'week';
const app = document.querySelector('#app'),
  modal = document.querySelector('#modal');
document.querySelector('.notebook-skip-link')?.addEventListener('click', event => {
  const target=document.querySelector('#notebook-content');
  if (!target) return;
  event.preventDefault();
  target.focus();
});
const weatherCacheKey = KEY+'-weather-cache-met-v1';
function readWeatherCache(){
 try{
  const saved=JSON.parse(localStorage.getItem(weatherCacheKey)||'null');
  return saved?.provider==='met-no'&&Number.isFinite(saved?.lat)&&Number.isFinite(saved?.lon)&&Array.isArray(saved?.dates)&&Array.isArray(saved?.min)&&Array.isArray(saved?.max)?saved:null;
 }catch{return null;}
}
let weatherData = readWeatherCache(),
  weatherOpen = false;
const weatherCodeLabel = (code) =>
  code == null ? 'Weather' : code === 0
    ? 'Sunny'
    : code <= 2
      ? 'Partly cloudy'
      : code === 3
        ? 'Cloudy'
        : code <= 48
          ? 'Foggy'
          : code <= 67
            ? 'Rain'
            : code <= 77
              ? 'Snow'
              : code <= 82
                ? 'Showers'
                : 'Thunderstorms';
const weatherCodeIcon = (code) => {
  if (code === null || code === undefined)
    return '<svg class="weather-icon weather-icon-cloud" viewBox="0 0 32 32" aria-hidden="true"><path d="M9 24h14a5 5 0 0 0 .3-10A8 8 0 0 0 8 15a4.5 4.5 0 0 0 1 9Z"/></svg>';
  if (code === 0)
    return '<svg class="weather-icon weather-icon-sun" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="6.2"/><g class="weather-sun-rays"><path d="M16 2.8v4M16 25.2v4M2.8 16h4m18.4 0h4M6.7 6.7l2.9 2.9m12.8 12.8 2.9 2.9m0-18.6-2.9 2.9M9.6 22.4l-2.9 2.9"/></g></svg>';
  if (code <= 2)
    return '<svg class="weather-icon weather-icon-partly" viewBox="0 0 32 32" aria-hidden="true"><circle cx="11" cy="11" r="5"/><g class="weather-sun-rays"><path d="M11 2v2m0 14v2M2 11h2m14 0h2M4.6 4.6 6 6m10 10 1.4 1.4"/></g><path class="weather-cloud" d="M10 26h13a4.5 4.5 0 0 0 .2-9A7 7 0 0 0 10 19a3.5 3.5 0 0 0 0 7Z"/></svg>';
  if (code <= 48)
    return '<svg class="weather-icon weather-icon-cloud" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 21h16a4.5 4.5 0 0 0 .2-9A7 7 0 0 0 11 14a3.5 3.5 0 0 0-3 7Z"/><path d="M7 26h17M11 29h12"/></svg>';
  if (code <= 67 || code <= 82)
    return `<svg class="weather-icon weather-icon-rain" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 19h16a4.5 4.5 0 0 0 .2-9A7 7 0 0 0 11 12a3.5 3.5 0 0 0-3 7Z"/><path d="m12 22-2 4m8-4-2 4m8-4-2 4"/></svg>`;
  return '<svg class="weather-icon weather-icon-storm" viewBox="0 0 32 32" aria-hidden="true"><path d="M8 19h16a4.5 4.5 0 0 0 .2-9A7 7 0 0 0 11 12a3.5 3.5 0 0 0-3 7Z"/><path d="m17 20-4 6h4l-1 4 5-7h-4l1-3"/></svg>';
};
let weatherMode = 'day',
  weatherFocusDate = null,
  weatherRequest = 0,
  weatherLoading = false,
  weatherAutoAttempt=0,
  weatherAutoChecking=false,
  weatherAutoPrompted=false,
  weatherAutoPromptRequested=false,
  weatherAutoKey='',
  weatherSessionGps=false,
  weatherCityOverride=null;
function preferredWeatherCity(){return weatherSessionGps?null:weatherCityPreference(weatherCityOverride||state.settings.weatherCity);}
function displayedWeather(){const city=preferredWeatherCity();return city&&!weatherMatchesCity(weatherData,city)?null:weatherData;}
const weatherLocationKey=()=>{const city=preferredWeatherCity();return city?`${city.lat},${city.lon}:${city.location}`:'device-location';};
function paintWeatherViews(){
 if(closed||section!=='calendar'||!['day','week'].includes(view))return;
 // No redraw of the notebook or interruption of writing while weather arrives.
 if(weatherOpen&&!modal.open){render();return;}
 const badge=app.querySelector('.day-weather');
 if(!badge)return;
 const template=document.createElement('template');
 template.innerHTML=weatherMarkup(view);
 const updated=template.content.querySelector('.day-weather');
 if(updated){badge.innerHTML=updated.innerHTML;badge.setAttribute('aria-label',updated.getAttribute('aria-label'));}
}
async function ensureWeatherForDay(day=date,{allowPrompt=false}={}){
 const today=dateKey(new Date());
 if(!weatherForecastDay(day,today)||weatherLoading||!navigator.onLine||!weatherNeedsUpdate(displayedWeather(),day)||(weatherAutoKey===weatherLocationKey()&&Date.now()-weatherAutoAttempt<60000))return;
 if(allowPrompt)weatherAutoPromptRequested=true;
 if(weatherAutoChecking)return;
 weatherAutoChecking=true;
 try{
  if(preferredWeatherCity()||weatherData||readWeatherCache()){await loadWeather(null,null,'',day);return;}
  // A direct weather request can request location without waiting on a
  // permissions API that some desktop/tablet browsers leave unresolved.
  if(allowPrompt&&!weatherAutoPrompted){weatherAutoPrompted=true;await loadWeather(null,null,'',day);return;}
  // Auto-refresh a previously allowed location, but do not repeatedly ask
  // permission just because the calendar is repainted or a date is changed.
  let granted=false;
  try{granted=(await Promise.race([navigator.permissions?.query({name:'geolocation'}),new Promise(resolve=>setTimeout(()=>resolve(null),800))]))?.state==='granted';}catch{}
  if(granted||(weatherAutoPromptRequested&&!weatherAutoPrompted)){weatherAutoPrompted=true;await loadWeather(null,null,'',day);}
 }finally{weatherAutoChecking=false;weatherAutoPromptRequested=false;}
}
function weatherMarkup(calendarMode = 'day') {
  const w = displayedWeather(),
    weekDays = weatherWeekDays(date),
    selected = weatherFocusDate || date;
  const lookup = (day) => w?.dates?.indexOf(day) ?? -1;
  const dayIndex = lookup(selected),
    badgeDay = lookup(date);
  const weekIndex = badgeDay >= 0 ? badgeDay : (weekDays.map(lookup).find((i) => i >= 0) ?? -1);
  const badgeIndex = calendarMode === 'week' ? weekIndex : badgeDay;
  const temp = (i) =>
    Number.isFinite(w?.max?.[i]) && Number.isFinite(w?.min?.[i])
      ? `${w.min[i]}°–${w.max[i]}°C`
      : '—';
  const rain = (i) => (Number.isFinite(w?.rain?.[i]) ? `Rain ${w.rain[i]}%` : 'Rain chance unavailable');
  const weatherAvailable = (i) =>
    i >= 0 && Number.isFinite(w?.max?.[i]) && Number.isFinite(w?.min?.[i]);
  const today=dateKey(new Date()),withinRange=weatherMode==='week'?weekDays.some(key=>weatherForecastDay(key,today)):weatherForecastDay(selected,today);
  const message = !withinRange
    ? `Forecast unavailable for this ${weatherMode === 'week' ? 'week' : 'date'}.`
    : weatherLoading
    ? 'Loading forecast…'
    : !w
      ? 'Use your location or choose a city to load the forecast.'
      : `Forecast unavailable for this ${weatherMode === 'week' ? 'week' : 'date'}.`;
  const day = weatherAvailable(dayIndex)
    ? `<div class="weather-range"><span class="weather-main-icon">${weatherCodeIcon(w.codes[dayIndex])}</span> ${temp(dayIndex)} <span>${rain(dayIndex)}</span></div><div class="weather-periods">${[
        'Morning',
        'Afternoon',
        'Evening',
      ]
        .map((label, i) => {
          const part = w.parts?.[dayIndex]?.[i];
          return `<span>${label}<b>${Number.isFinite(part?.temp) ? `<span class="weather-period-icon">${weatherCodeIcon(part.code)}</span> ${part.temp}°` : '—'}</b></span>`;
        })
        .join('')}</div>`
    : `<p role="status">${message}</p>`;
  const week = weekDays.some((key) => weatherAvailable(lookup(key)))
    ? `<div class="weather-week-list">${weekDays
        .map((key) => {
          const i = lookup(key),
            label = formatDate(key, { weekday: 'short', day: 'numeric' });
          return `<button type="button" class="weather-week-row" data-weather-day="${key}" aria-label="Day forecast for ${formatDate(key, { weekday: 'long', day: 'numeric', month: 'long' })}"><span>${label}</span>${weatherAvailable(i) ? `<span class="weather-period-icon">${weatherCodeIcon(w.codes[i])}</span><span>${temp(i)}</span><small>${rain(i)}</small>` : `<span class="weather-unavailable">—</span><span class="weather-unavailable">Unavailable</span><small>—</small>`}</button>`;
        })
        .join('')}</div>`
    : `<p role="status">${message}</p>`;
  const badge =
    calendarMode === 'week'
      ? 'Week'
      : weatherAvailable(badgeIndex)
        ? `${w.max[badgeIndex]}°C`
        : 'Weather';
  const badgeLabel =
    calendarMode === 'week'
      ? 'Open weather forecast for this week'
      : weatherAvailable(badgeIndex)
        ? `${weatherCodeLabel(w.codes[badgeIndex])}, ${badge} forecast`
        : 'Open weather forecast';
  return `<div class="day-weather-wrap"><button type="button" class="day-weather" data-action="weather-toggle" aria-expanded="${weatherOpen}" aria-label="${badgeLabel}"><span class="day-weather-icon">${weatherCodeIcon(w?.codes?.[badgeIndex])}</span><span>${badge}</span><small>⌄</small></button>${weatherOpen ? `<div class="weather-scrim" data-weather-close></div><section class="weather-popover" role="dialog" aria-label="Weather forecast"><button class="weather-close" data-action="weather-close" aria-label="Close forecast">×</button><strong class="weather-period-heading">${weatherPeriodHeading(weatherMode === 'week' ? date : selected, weatherMode)}</strong><p class="weather-week-location">${esc(w?.location || 'Choose a location')}</p><div class="weather-mode" role="group" aria-label="Forecast view"><button type="button" data-weather-mode="day" aria-pressed="${weatherMode === 'day'}">Day</button><button type="button" data-weather-mode="week" aria-pressed="${weatherMode === 'week'}">Week</button></div>${weatherMode === 'week' ? week : day}<p class="weather-credit"><a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a> · adapted forecast. Temperatures reflect available forecast samples; times use your device time zone.${w?.fetchedAt?' Updated '+esc(new Date(w.fetchedAt).toLocaleString()):''}${w?.stale?' · cached forecast':''}</p><div class="weather-actions"><button data-action="weather-locate">Use my location</button><button data-action="weather-city">Choose city</button></div><label class="weather-city-entry" hidden>City<input data-weather-city-input placeholder="e.g. London"><button data-action="weather-search">Search</button></label></section>` : ''}</div>`;
}
function weekWeatherMarkup() {
  return weatherMarkup('week');
}
async function loadWeather(lat = null, lon = null, label = '', requestedDay = null) {
  const request = ++weatherRequest;
  weatherAutoAttempt=Date.now();weatherAutoKey=weatherLocationKey();
  weatherLoading = true;
  const saved=readWeatherCache(),city=preferredWeatherCity();
  // Prefer the notebook's explicitly selected city when GPS is unavailable or
  // the browser's cache belongs to a different location.
  if(lat===null&&city&&!weatherMatchesCity(saved,city)){lat=city.lat;lon=city.lon;label=city.location;}
  if(!weatherData&&saved)weatherData=saved;
   try {
    if (lat === null) {
      if (Number.isFinite(saved?.lat) && Number.isFinite(saved?.lon) && (!city||weatherMatchesCity(saved,city))) {
        if (Number.isFinite(saved.refreshAfter)&&Date.now()<saved.refreshAfter) {
          const location = await weatherLocationName(saved.lat, saved.lon, saved.location);
          if (request === weatherRequest) {
            weatherData = { ...saved, location };
            try {
              localStorage.setItem(weatherCacheKey, JSON.stringify(weatherData));
            } catch {}
          }
          return;
        }
        lat = saved.lat;
        lon = saved.lon;
        label = saved.location || '';
      } else {
        if (!navigator.geolocation) return;
        const p = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            timeout: 9000,
            maximumAge: 3600000,
          }),
        );
        lat = p.coords.latitude;
        lon = p.coords.longitude;
      }
    }
    // Weather needs only a neighbourhood-level location, not exact GPS.
    lat=Math.round(Number(lat)*100)/100;lon=Math.round(Number(lon)*100)/100;
    const [geo,location]=await Promise.all([
      fetch(`/api/weather?lat=${lat.toFixed(2)}&lon=${lon.toFixed(2)}`,{signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(15000):undefined}),
      weatherLocationName(lat,lon,label),
    ]);
    if(!geo.ok)throw Error('Weather unavailable');
    const j=await geo.json();
    if(request!==weatherRequest)return;
    const refreshAfter=Number(geo.headers.get('X-Ringbound-Refresh-After'))||Date.now()+3*3600000;
    const fetchedAt=Number(geo.headers.get('X-Ringbound-Fetched-At'))||Date.now();
    const forecast=metCalendarForecast(j,{refreshAfter,fetchedAt,stale:geo.headers.get('X-Ringbound-Stale')==='1'});
    if(!forecast.dates.length)return;
    weatherData={...forecast,lat,lon,location};
    try {
      localStorage.setItem(weatherCacheKey, JSON.stringify(weatherData));
    } catch {}
  } catch {
    if (request === weatherRequest && !weatherData && saved) weatherData = saved;
  } finally {
    if (request === weatherRequest) {
      weatherLoading = false;
      paintWeatherViews();
    }
  }
}


async function chooseWeatherCity(input,status){
 const query=input?.value.trim();if(!query)return;
 const panel=input.closest('.weather-city-entry');
 const button=panel?.querySelector('[data-action="weather-search"]');
 if(button?.disabled)return;
 if(button)button.disabled=true;
 if(status)status.textContent='Finding city…';
 try{
  const city=await searchWeatherCity(query);
  if(!city)throw Error('City not found or ambiguous. Try a larger nearby city, or use your location.');
  // Only a deliberately chosen city (not exact GPS) becomes an account
  // preference. Save it independently of success fetching the forecast.
  const saved=await saveNotebookPatch({}, {weatherCity:city});
  weatherCityOverride=saved?null:city;
  weatherSessionGps=false;
  if(status)status.textContent=saved?'City saved · loading forecast…':'Could not sync the city; using it for this session.';
  if(!saved)toast('Weather city could not be saved to your notebook.');
  await loadWeather(city.lat,city.lon,city.location);
  if(status?.isConnected)status.textContent=saved?'Remembered on your notebook.':'Location is set for this session.';
  if(panel?.tagName==='DETAILS'&&saved&&displayedWeather())panel.open=false;
 }catch(error){if(status?.isConnected)status.textContent=error.message;else toast(error.message);}
 finally{if(button?.isConnected)button.disabled=false;}
}
function requestWeatherLocation(status){
 if(!navigator.geolocation){if(status)status.textContent='Location is not available. Choose a city instead.';else toast('Location is not available in this browser.');return;}
 if(status)status.textContent='Finding your location…';
 navigator.geolocation.getCurrentPosition(
  position=>{weatherSessionGps=true;if(status)status.textContent='Using your current location for this session.';loadWeather(position.coords.latitude,position.coords.longitude);},
  ()=>{if(status)status.textContent='Location access is unavailable. Choose a city instead.';else{const field=document.querySelector('.weather-city-entry');if(field)field.hidden=false;toast('Location access is blocked. Enter a city to load the forecast.');document.querySelector('[data-weather-city-input]')?.focus();}},
  {timeout:10000,maximumAge:3600000}
 );
}

function refreshVisibleWeather(){
 if(!startupReady||closed||section!=='calendar'||!['day','week'].includes(view))return;
 const today=dateKey(new Date()),forecastDay=view==='week'&&weatherWeekDays(date).includes(today)?today:date;
 ensureWeatherForDay(forecastDay);
}
window.addEventListener('online',()=>{weatherAutoAttempt=0;refreshVisibleWeather();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshVisibleWeather();});

// Desk preferences travel with the existing account notebook sync; no notebook layout changes.
window.addEventListener('unbound:desk-change', (e) => {
  if (accountLocked) return;
  const next = e.detail;
  if (!next || typeof next !== 'object') return;
  state.settings.deskBackground = next;
  save();
});
function publishDeskState() {
  window.dispatchEvent(new CustomEvent('unbound:desk-scope', {detail:accountLocked?null:KEY}));
  if(!accountLocked)window.dispatchEvent(new CustomEvent('unbound:desk-state', {detail:state.settings.deskBackground||null}));
}
window.addEventListener('unbound:desk-request', publishDeskState);

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const id = () => crypto.randomUUID();
const entry = (k) => state.entries[k] || '';
const year = () => parseDate(date).getFullYear();
const month = () => parseDate(date).getMonth();
const setEntry = (k, v) => {
  state.entries[k] = v;
  save();
};
function toast(message) {
  if (/Google.*(quota|rate.?limit)|too many requests/i.test(String(message))) {
    toast.syncMessage = String(message);
    updateSaveStatus();
    return;
  }
  const el = document.querySelector('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 4000);
}
const notebookHistory=createNotebookHistory({key:HISTORY,storage:localStorage});
function snapshot() {
  if(accountLocked)return Promise.resolve(false);
  lastSnapshot=Date.now();
  return notebookHistory.append(state);
}
let taskSyncTimer,
  taskSyncSaving = false,
  taskSyncStatus = 'Reconnect Google in Settings to synchronise tasks';
let pendingNotebookPatch = null;
let ownNotebookCacheWrite=null;
async function preserveCompetingLocalSave(scope, notebook){
  if(KEY!==scope||accountLocked||state!==notebook)return;
  externalChange=true;
  const draft=structuredClone(notebook);
  let saved=false;
  try{saved=await notebookHistory.append(draft);}catch{}
  if(KEY!==scope||accountLocked||state!==notebook)return;
  if(saved){
    try{
      const newer=await readMirror(scope),own=ownNotebookCacheWrite;
      // Only replace the exact compatibility cache this tab last wrote,
      // never a subsequent cache written by another tab.
      if(newer&&own?.scope===scope&&localStorage.getItem(scope)===own.raw)
        localStorage.setItem(scope,JSON.stringify(newer));
    }catch{/* Both copies and the archived draft remain recoverable. */}
    updateSaveStatus();
    toast('Newer notebook writing was found. Your draft is in Recent saved copies. Reload before continuing.');
  }else{
    storageError=true;updateSaveStatus();
    toast('Two notebook copies differ. Export your writing before reloading; the other copy was not overwritten.');
  }
}

function applyNotebookPatch(target, changes) {
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined) delete target[key];
    else target[key] = value;
  }
}
// Merge requests from rapid edits, but defer cloud work until the local
// recovery queue has settled. Later device-only edits must not cancel earlier
// ordinary task/backup work.
let pendingSavedNotebook=null;
function queueSavedNotebook(options) {
  const flags=['skipDriveBackup','skipAccountSync','skipGoogleTaskSync'];
  if(pendingSavedNotebook?.notebook===state&&pendingSavedNotebook.scope===KEY){
    for(const flag of flags)pendingSavedNotebook.options[flag]=Boolean(pendingSavedNotebook.options[flag]&&options[flag]);
    return;
  }
  const request={notebook:state,scope:KEY,options:{...options}};
  pendingSavedNotebook=request;
  void (async()=>{
    while(pendingSavedNotebook===request){
      const queued=mirrorQueue;
      await queued.catch(()=>{});
      if(pendingSavedNotebook!==request)return;
      if(queued!==mirrorQueue)continue;
      pendingSavedNotebook=null;
      if(state!==request.notebook||KEY!==request.scope||externalChange||accountLocked||storageCorrupt||storageError)return;
      flushSavedNotebook(request.options);
      return;
    }
  })();
}
function flushSavedNotebook(options) {

  if(!storageError&&!accountLocked)reminderPush?.queue();
  if (!options.skipDriveBackup) {
    cloudDirty = true;
    queueCloudBackup(true);
  }
  if (!options.skipAccountSync) accountManager?.queue();
  const taskFingerprint = JSON.stringify(state.tasks);
  if (
    !options.skipGoogleTaskSync &&
    taskFingerprint !== save.taskFingerprint &&
    !taskSyncSaving &&
    Google.tasksConnected()
  ) {
    clearTimeout(taskSyncTimer);
    taskSyncTimer = setTimeout(() => syncTasks().catch((e) => toast(e.message)), 1200);
  }
  save.taskFingerprint = taskFingerprint;
}
function save(options = {}) {
  if (accountLocked) return false;
  state.habits=ritualsWithDeletionReceipts(state.habits,state.trash);
  for (const t of state.tasks)
    if (!t.googleTask && !t.taskOriginDevice && String(t.listId || '').startsWith('gt:'))
      t.taskOriginDevice = deviceId;
  const anchors = new Set();
  for (const t of state.tasks) {
    if (
      t.matrixWeek &&
      t.anchorActive &&
      !t.done &&
      !t.deleted &&
      t.effort === 'high' &&
      t.importance === 'high'
    ) {
      if (anchors.has(t.matrixWeek)) t.anchorActive = false;
      else anchors.add(t.matrixWeek);
    }
  }
  if (storageCorrupt || externalChange) {
    storageError = true;
    document.querySelector('#save-status').textContent = 'Changes need recovery';
    toast(
      externalChange
        ? 'Another tab changed this notebook. Export any unsaved writing, then reload.'
        : 'Saved data needs recovery. Restore a backup before saving.',
    );
    return false;
  }
  if(!Accounts.user){
    const observed=observeLegacyEdits(state);
    if(!options.legacyRemote&&!sameNotebookValue(observedLegacy,observed))state._legacyEdits=recordLegacyEdits(observedLegacy,observed,state._legacyEdits,deviceId);
    observedLegacy=observed;
  }
  const notebook=state,priorTime=state.savedAt;
  state.savedAt = new Date(
    Math.max(Date.now(), (Date.parse(priorTime) || 0) + 1),
  ).toISOString();
  const data = structuredClone(state),
    generation = ++saveGeneration,
    storageKey = KEY,
    patch = pendingNotebookPatch;
  let localOK = false;
  try {
    const raw=JSON.stringify(data);
    localStorage.setItem(storageKey,raw);
    ownNotebookCacheWrite={scope:storageKey,raw};
    storageError = false;
    localOK = true;
    if (Date.now() - lastSnapshot > 300000) snapshot();
  } catch {
    storageError = true;
  }
  document.querySelector('#save-status').textContent = localOK
    ? 'Saved on this device'
    : 'Saving recovery copy…';
  mirrorQueue = mirrorQueue
    .catch(() => {})
    .then(() => {
      if(externalChange||accountLocked||KEY!==storageKey||state!==notebook)return;
      // Preserve a verified entry or preference patch if this snapshot was
      // taken while recovery storage was committing it.
      if (patch?.committed && patch.key === storageKey) {
        applyNotebookPatch(data.entries, patch.entries);
        applyNotebookPatch(data.settings, patch.settings);
      }
      const allowedTime=patch?.committed&&patch.mirrorSavedAt&&Date.parse(patch.mirrorSavedAt)>(Date.parse(priorTime)||0)?patch.mirrorSavedAt:priorTime;
      return writeMirror(data, storageKey,{notNewerThan:allowedTime});
    })
    .then(() => {
      if (generation === saveGeneration && KEY === storageKey && !externalChange && !accountLocked) {
        storageError = false;
        updateSaveStatus();
      }
    })
    .catch(async error => {
      if(error?.code==='newer_local_notebook'){await preserveCompetingLocalSave(storageKey,notebook);return;}
      if (!localOK && generation === saveGeneration && KEY === storageKey) {
        storageError = true;
        document.querySelector('#save-status').textContent = 'Not saved — export a backup';
        toast('Storage unavailable. Export your notebook now.');
      }
    });
  queueSavedNotebook(options);
  try{readingRoomInstance?.calendarChanged();}catch{}
  return localOK || options.acceptRecoveryMirror === true;
}
// Pilot: Flashcard Studio acknowledges the IndexedDB transaction first.
 // Keep the legacy cache as a compatibility/recovery copy while old builds exist.
const saveLearningEntries = (changes) => saveNotebookPatch(changes, {}, {mirrorFirst:true});
async function saveNotebookPatch(changes, settingChanges = {}, {mirrorFirst=false,localOnly=false}={}) {
  if (accountLocked || storageCorrupt || externalChange || pendingNotebookPatch) return false;
  const notebook = state,
    storageKey = KEY,
    entries = state.entries,
    settings = state.settings;
  const savedAt = new Date(
    Math.max(Date.now(), (Date.parse(notebook.savedAt) || 0) + 1),
  ).toISOString();
  const next = () => {
    const data = structuredClone({
      ...notebook,
      savedAt: new Date(
        Math.max(Date.parse(notebook.savedAt) || 0, Date.parse(savedAt)),
      ).toISOString(),
    });
    applyNotebookPatch(data.entries, changes);
    applyNotebookPatch(data.settings, settingChanges);
    return data;
  };
  const acceptable = () =>
    state === notebook &&
    state.entries === entries &&
    state.settings === settings &&
    KEY === storageKey &&
    !externalChange &&
    !storageCorrupt;
  const commit = () => {
    applyNotebookPatch(entries, changes);
    applyNotebookPatch(settings, settingChanges);
    if (!(Date.parse(notebook.savedAt) >= Date.parse(savedAt))) notebook.savedAt = savedAt;
    storageError = false;
    queueSavedNotebook({skipGoogleTaskSync:true,skipDriveBackup:localOnly,skipAccountSync:localOnly});
  };
  const data = next(),
    generation = ++saveGeneration;
  let localOK = false;
  if (!mirrorFirst) {
    try { localStorage.setItem(storageKey, JSON.stringify(data)); localOK = true; } catch {}
  }
  if (!localOK) {
    const pending = {
      key: storageKey,
      entries: changes,
      settings: settingChanges,
      committed: false,
    };
    pendingNotebookPatch = pending;
    document.querySelector('#save-status').textContent = 'Saving recovery copy…';
    const write = mirrorQueue
      .catch(() => {})
      .then(async () => {
        if (!acceptable() || accountLocked) return false;
        let mirrored = false;
        try {
          const patchCopy=next();
          await writeMirror(patchCopy, storageKey, mirrorFirst?{notNewerThan:notebook.savedAt}:{});
          pending.mirrorSavedAt=patchCopy.savedAt;
          mirrored = true;
        } catch (error) {
          // In browsers with a failed IndexedDB transaction, retain the
          // previous localStorage fallback; never report two failed stores as saved.
          if (error?.code==='newer_local_notebook') { externalChange=true; storageError=true; updateSaveStatus(); throw error; }
          if (!mirrorFirst || !acceptable() || accountLocked) throw error;
          localStorage.setItem(storageKey, JSON.stringify(next()));
        }
        pending.committed = true;
        if (!acceptable() || accountLocked) return false;
        if (mirrorFirst && mirrored) {
          // Preserve old versions' recovery path and cross-tab storage events.
          // Quota failure here is harmless: IndexedDB already committed.
          try { localStorage.setItem(storageKey, JSON.stringify(next())); } catch {}
        }
        commit();
        return true;
      });
    mirrorQueue = write.catch(() => {});
    try {
      return await write;
    } catch {
      if (acceptable() && generation === saveGeneration) {
        storageError = true;
        updateSaveStatus();
      }
      return false;
    } finally {
      if (pendingNotebookPatch === pending) pendingNotebookPatch = null;
    }
  }
  mirrorQueue = mirrorQueue
    .catch(() => {})
    .then(() => {if(!externalChange&&!accountLocked&&KEY===storageKey&&state===notebook)return writeMirror(data,storageKey);})
    .catch(() => {});
  commit();
  return true;
}
let personalBackupBusy=false,personalBackupSelection=null;
async function personalBackupSession(provider){
 const notebook=state,account=Accounts.user?.id,scope=KEY;
 const active=()=>state===notebook&&Accounts.user?.id===account&&KEY===scope&&!accountLocked&&!externalChange&&!storageCorrupt;
 if(!active()||!navigator.onLine)throw Error('Connect to the internet and recover this notebook before making a private backup.');
 const session=provider==='google'?await Google.openPersonalBackupSession(active):provider==='onedrive'?await OneDrive.openPersonalBackupSession(scope,active):await Dropbox.openPersonalBackupSession(active);
 const adapter=provider==='google'?createDriveBackupAdapter(session):provider==='onedrive'?createOneDriveBackupAdapter(session):createDropboxBackupAdapter(session);
 return {writer:createPersonalBackupWriter({provider:adapter,scope,active}),active};
}
// A separate, explicitly opted-in desk gallery uses the existing private
// Drive session. No notebook backup, provider switch or Supabase write.
window.addEventListener('unbound:desk-google-settings',()=>settings());
window.addEventListener('unbound:desk-drive-session',e=>{
 const d=e.detail;if(!d||typeof d.resolve!=='function'||typeof d.reject!=='function'||typeof d.active!=='function')return;
 d.handled=true;const notebook=state,account=Accounts.user?.id,scope=KEY;
 const active=()=>d.active()&&state===notebook&&Accounts.user?.id===account&&KEY===scope&&!accountLocked&&!externalChange&&!storageCorrupt;
 if(!active()||!navigator.onLine){d.reject(Error('Connect to the internet and recover your notebook before syncing desks.'));return;}
 Google.openPersonalBackupSession(active).then(d.resolve,d.reject);
});
async function privateBackupSave(provider){
 if(personalBackupBusy)return;personalBackupBusy=true;
 try{
  const {writer,active}=await personalBackupSession(provider),generation=saveGeneration;
  await mirrorQueue.catch(()=>{});
  if(!active()||storageError)throw Error('Save or export your notebook locally before backing up.');
  const result=await writer.save(structuredClone(state));
  if(!active())return;
  if(result.status!=='saved'&&result.status!=='unchanged')throw Error('Private backup not confirmed.');
  toast((result.status==='unchanged'?'Existing private copy verified':'Private copy saved and verified')+(generation!==saveGeneration?' · newer edits are still on this device':''));
 }finally{personalBackupBusy=false;}
}
async function privateBackupCopies(provider){
 const {writer,active}=await personalBackupSession(provider),files=await writer.list();if(!active())return;
 personalBackupSelection={writer,active,files};
 openModal('Private saved copies','<p>These separate, verified copies do not depend on your notebook cloud. Restoring requires confirmation, and a local pre-restore copy is kept.</p><div class="backup-list">'+(files.map((file,i)=>'<button type="button" data-private-copy="'+i+'">'+esc(new Date(file.createdTime).toLocaleString())+'</button>').join('')||'<p>No private copies yet.</p>')+'</div><div class="modal-footer"><button class="secondary" data-action="settings">Back to settings</button></div>');
}
async function privateBackupRestore(index){
 const selected=personalBackupSelection;
 if(!selected?.active()||!selected.files[index])throw Error('Choose a private saved copy again.');
 const review=captureRestoreReview();
 const record=await selected.writer.read(selected.files[index]);if(!selected.active())throw Error('Notebook changed.');requireRestoreReview(review);
 const restored=restorePayload({...record,format:RECOVERY_FORMAT});validateBackup(restored);
 confirmAction('Restore this private notebook copy?','This replaces the current notebook. Export a file first to keep a separate copy. A local recovery copy will also be kept. The usual cloud conflict checks will apply if notebook sync is connected.',async()=>{if(!selected.active())throw Error('Notebook changed.');await applyVerifiedRestore(restored,review);});
}
function cloudProvider() {
  return state.settings.backupProvider === 'dropbox' ? Dropbox : Google;
}
function cloudConnected() {
  return state.settings.backupProvider === 'dropbox'
    ? Dropbox.connected()
    : Google.backupConnected();
}
function updateBackupReminder() {
  const ready =
    startupReady &&
    !accountLocked &&
    backupReminderDropboxReady &&
    (backupReminderGoogleReady || !navigator.onLine);
  let due = false;
  try {
    due = refreshBackupReminder(localStorage, KEY, { connected: cloudConnected(), ready });
  } catch {}
  // Never mask urgent recovery or storage warnings with an ordinary reminder.
  due = due && !storageCorrupt && !storageError && !externalChange && !launchQuickCapture;
  document.querySelectorAll('[data-backup-reminder]').forEach((el) => {
    el.hidden = !due;
  });
}
function noteManualBackupExport() {
  try {
    recordManualBackup(localStorage, KEY);
  } catch {}
  updateBackupReminder();
}
function updateSaveStatus() {
  updateBackupReminder();
  const recovery = document.querySelector('[data-action="notebook-recovery"]');
  if (recovery) recovery.hidden = !storageCorrupt;
  let text = storageError
    ? 'Not saved · export a backup'
    : externalChange
      ? 'Another tab changed this notebook'
      : cloudBusy
        ? 'Saved locally · backing up…'
        : !navigator.onLine
          ? 'Saved locally · offline'
          : cloudConnected()
            ? cloudDirty
              ? 'Saved locally · cloud copy pending'
              : lastCloud
                ? 'Saved · cloud copy ' +
                  new Date(lastCloud).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                : 'Saved locally · cloud connected'
            : 'Saved locally · cloud disconnected';
  if (formDirty) text = 'Unsaved draft · choose Save to keep it';
  if (legacyReviewPending()&&!storageError&&!storageCorrupt&&!externalChange&&!formDirty) text = 'Saved locally · backup reconciliation pending';
  if (cloudFailure) text = 'Saved locally · backup needs attention';
  if (Accounts.user && accountManager && !storageError && !externalChange && !formDirty)
    text = accountManager.cloudStatus();
  if (Google.syncStatus()) text += ' · ' + Google.syncStatus();
  else if (toast.syncMessage) text += ' · ' + toast.syncMessage;
  const accountText = Accounts.user && accountManager ? String(accountManager.cloudStatus()) : '';
  const headerText = storageCorrupt
    ? 'Recovery needed'
    : storageError
      ? 'Not saved'
      : externalChange
        ? 'Reload needed'
        : formDirty
          ? 'Draft not saved'
          : cloudFailure || /retry needed|conflict/i.test(accountText)
            ? 'Sync needs attention'
            : !navigator.onLine
              ? 'Offline · saved locally'
              : cloudBusy || cloudDirty || /pending|checking|retrying/i.test(accountText)
                ? 'Saved locally'
                : 'Saved';
  const saveStatus = document.querySelector('#save-status');
  if (saveStatus) {
    const confirmed = accountText === 'Saved to cloud';
    saveStatus.textContent =
      storageError || externalChange || formDirty
        ? headerText
        : Accounts.user
          ? confirmed
            ? 'Saved to cloud'
            : accountText || 'Checking cloud…'
          : 'Saved on this device';
  }
  const reviewPending=legacyReviewPending();
  const settingsButton=document.querySelector('.app-bar [data-action="settings"]');
  if(settingsButton){settingsButton.toggleAttribute('data-backup-review-needed',reviewPending&&cloudFailure);settingsButton.title=reviewPending&&cloudFailure?'Settings · backup temporarily paused':'Settings';}
  document.querySelectorAll('[data-backup-review]').forEach(el=>{el.hidden=!reviewPending;});
  document.querySelectorAll('[data-saving-status]').forEach((x) => (x.textContent = text));
  const budgetSyncStatus = document.querySelector('[data-budget-save-state]');
  if (budgetSyncStatus) {
    let budgetStatus =
      Accounts.user && accountManager
        ? String(accountManager.cloudStatus())
        : 'Saved on this device · log in to sync';
    if (budgetStatus === 'Saved to cloud') budgetStatus = 'Saved to cloud';
    else if (/retry needed|sync failed|failed/i.test(budgetStatus))
      budgetStatus = 'Saving failed – retry required';
    else if (!navigator.onLine && /pending|checking/i.test(budgetStatus))
      budgetStatus = 'Offline – changes pending';
    else if (/pending|checking|retrying|busy/i.test(budgetStatus)) budgetStatus = 'Saving…';
    budgetSyncStatus.textContent = budgetStatus;
  }
  const backupStatus = document.querySelector('#backup-status');
  if (backupStatus)
    backupStatus.textContent =
      'Notebook backup: ' +
      (reviewPending?(cloudFailure?'Automatic reconciliation waiting · both copies kept':'Reconciling saved backups automatically'):cloudConnected() ? cloudStatus : 'Disconnected — choose a backup account');
  const accountStatus = document.querySelector('#account-backup-status');
  if (accountStatus)
    accountStatus.textContent = 'Account sync: ' + (accountText || 'Not signed in');
}
let driveRetryAt = 0,
  backupRevisionQueued = 0,
  recoveryWriter = null,
  recoveryAccount = '',
  recoveryJournalLoaded = false,
  recoveryJournal = null;
const authenticatedDrive = () => !!Accounts.user && state.settings.backupProvider === 'google';
function queueCloudBackup(changed = false) {
  updateSaveStatus();
  if (changed && cloudTimer) {
    clearTimeout(cloudTimer);
    cloudTimer = null;
  }
  if (
    !cloudDirty ||
    accountLocked ||
    storageCorrupt ||
    !cloudConnected() ||
    cloudTimer ||
    cloudBusy ||
    cloudFailure ||
    !navigator.onLine
  )
    return;
  const wait = Math.max(autoBackupDelay(lastCloud), driveRetryAt - Date.now(), Accounts.user?0:legacyNextCheck-Date.now());
  cloudTimer = setTimeout(() => {
    cloudTimer = null;
    runCloudBackup().catch(() => {});
  }, wait);
}
function accountCloudStatusChanged() {
  updateSaveStatus();
  const revision = Number(state._cloud?.revision) || 0;
  if (
    authenticatedDrive() &&
    revision &&
    accountManager?.cloudStatus() === 'Saved to cloud' &&
    revision !== backupRevisionQueued
  ) {
    backupRevisionQueued = revision;
    cloudDirty = true;
    queueCloudBackup(true);
  }
}
async function getRecoveryAccount() {
  return digestText('unbound-recovery-v3:' + Accounts.user.id);
}
async function loadRecoveryJournal() {
  if (recoveryJournalLoaded) return;
  try {
    recoveryJournal = (await readMirror(KEY + '-recovery-v3-google')) || null;
  } catch {}
  recoveryJournalLoaded = true;
  if (recoveryJournal?.lastWrite) lastCloud = Math.max(lastCloud, recoveryJournal.lastWrite);
  if (recoveryJournal?.retryAt) driveRetryAt = recoveryJournal.retryAt;
}
async function saveRecoveryJournal(record) {
  recoveryJournal = record;
  await writeMirror(record, KEY + '-recovery-v3-google');
}
async function runAuthenticatedDriveBackup(force = false) {
  await loadRecoveryJournal();
  if (!force && Date.now() < driveRetryAt) {
    cloudDirty = true;
    return;
  }
  if (!force && lastCloud && Date.now() - lastCloud < AUTO_INTERVAL_MS) {
    cloudDirty = true;
    return;
  }
  const current = state,
    accountId = Accounts.user?.id,
    generation = saveGeneration;
  const record = await confirmedRecovery(current, accountManager?.cloudStatus(), deviceId);
  if (!record) {
    cloudDirty = true;
    cloudStatus = 'Waiting for confirmed account sync before backing up.';
    if (force)
      throw Error(cloudStatus + ' Export your notebook first if you need an emergency copy.');
    return;
  }
  if (state !== current || Accounts.user?.id !== accountId || accountLocked) return;
  if (
    !force &&
    recoveryJournal?.sourceRevision === record.sourceRevision &&
    recoveryJournal?.checksum === record.checksum &&
    !recoveryJournal.deferred
  ) {
    cloudDirty = generation !== saveGeneration;
    cloudStatus =
      'Last confirmed recovery copy ' + new Date(recoveryJournal.lastWrite).toLocaleString();
    return;
  }
  // Read the tiny revision marker immediately before backing up. A device
  // with a stale confirmed base cannot publish it as the newest recovery.
  const rows = await Accounts.result(Accounts.client.from('notebooks').select('revision').limit(1));
  if (state !== current || Accounts.user?.id !== accountId || accountLocked) return;
  if (Number(rows?.[0]?.revision) !== record.sourceRevision) {
    cloudDirty = true;
    cloudStatus =
      'A newer account revision is waiting to sync. Drive recovery was not overwritten.';
    accountManager?.queue();
    return;
  }
  const account = await getRecoveryAccount();
  // Rebind after account or notebook changes during reconciliation.
  if (!recoveryWriter || recoveryAccount !== account || recoveryWriter.state !== current) {
    recoveryAccount = account;
    recoveryWriter = createRecoveryWriter({
      provider: Google.recoveryProvider(account),
      account,
      active: () =>
        !accountLocked &&
        !externalChange &&
        !storageCorrupt &&
        Accounts.user?.id === accountId &&
        state === current &&
        authenticatedDrive() &&
        Google.backupConnected(),
    });
    recoveryWriter.state = current;
  }
  const result = await recoveryWriter.save(record, { force });
  if (['waiting', 'retry', 'busy'].includes(result.status)) {
    cloudDirty = true;
    driveRetryAt = result.retryAt || Date.now() + AUTO_INTERVAL_MS;
    cloudStatus = 'Recovery backup waiting for its next safe save.';
    return;
  }
  if (result.status === 'newer') {
    cloudDirty = generation !== saveGeneration;
    cloudStatus =
      'A newer notebook recovery copy is already in Drive; this device did not overwrite it.';
    return;
  }
  if (result.deferred) {
    cloudDirty = true;
    driveRetryAt = result.retryAt;
    cloudStatus = 'Safe daily recovery copy kept; next automatic backup tomorrow.';
    await saveRecoveryJournal({
      sourceRevision: record.sourceRevision,
      checksum: record.checksum,
      deferred: true,
      retryAt: driveRetryAt,
      lastWrite: lastCloud,
    });
    return;
  }
  lastCloud =
    result.status === 'unchanged'
      ? Math.max(
          lastCloud,
          Date.parse(result.file?.modifiedTime || result.file?.createdTime) || Date.now(),
        )
      : Date.now();
  driveRetryAt = 0;
  cloudDirty = generation !== saveGeneration;
  cloudStatus =
    result.status === 'rolling-only'
      ? 'Verified recovery copy saved (safe rolling mode)'
      : 'Last verified recovery copy ' + new Date(lastCloud).toLocaleString();
  if (result.size) cloudStatus += ' · ' + (result.size / 1024 / 1024).toFixed(2) + ' MB';
  await saveRecoveryJournal({
    sourceRevision: record.sourceRevision,
    checksum: record.checksum,
    lastWrite: lastCloud,
    fileId: result.file?.id || null,
    mode: result.status,
  });
}

let cloudFailure = false,
  writingSequence = 0,
  formDirty = false;
const backupReviewState=createBackupReviewState(localStorage);
const legacyReviewPending=()=>!Accounts.user&&backupReviewState.pending(KEY,state.settings.backupProvider);
let legacyPullBusy=false,legacyNextCheck=0;
let seenCloud = new Set(),
  syncBase = null, syncEditBase=null;
function cloudJournal() {
  return KEY + '-journal-' + state.settings.backupProvider;
}
async function loadJournal() {
  const key = cloudJournal();
  let journal = null;
  try {
    journal = (await readMirror(key)) || null;
  } catch {}
  if (!journal) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) journal = JSON.parse(raw);
    } catch {}
    if (journal) {
      try {
        await writeMirror(journal, key);
        localStorage.removeItem(key);
      } catch {
        /* Keep the legacy copy if migration cannot be committed. */
      }
    }
  }
  seenCloud = new Set(Array.isArray(journal?.seen) ? journal.seen : []);
  syncBase = journal?.base || null;
  syncEditBase=journal?.editBase||null;
}
async function saveJournal() {
  const key = cloudJournal();
  await writeMirror({ seen: [...seenCloud], base: syncBase, editBase:syncEditBase }, key);
  try {
    localStorage.removeItem(key);
  } catch {}
}
// Background checks may detect real conflicts, but must never open a
// dialogue, interrupt writing, or repeatedly reread the same old archives.
async function pullCloud() {
  if (accountLocked || storageCorrupt || externalChange || Accounts.user || inkDrawing || pendingIdeaSave || pendingNotebookPatch || formDirty) return 'skipped';
  if (legacyPullBusy) return 'busy';
  if(Date.now()<legacyNextCheck)return 'waiting';
  if (!cloudConnected()) throw Error('Reconnect your backup account first.');
  legacyPullBusy=true;
  const scope=KEY, notebook=state, providerName=state.settings.backupProvider,
    provider=cloudProvider(), identity=provider===Google?Google.calendarIdentity():null,
    startGeneration=saveGeneration;
  const active=()=>KEY===scope&&state===notebook&&!Accounts.user&&!accountLocked&&!externalChange&&!storageCorrupt&&state.settings.backupProvider===providerName&&cloudConnected()&&(provider!==Google||Google.calendarIdentity()===identity);
  const unchanged=()=>active()&&saveGeneration===startGeneration&&!inkDrawing&&!pendingIdeaSave&&!pendingNotebookPatch&&!formDirty;
  try{
    await loadJournal();
    if(!unchanged())return 'skipped';
    const checked=new Set(seenCloud);
    const copies=(await provider.listBackups()).filter(x=>!checked.has(x.id)).reverse();
    const batch=copies.slice(0,3);
    if(!unchanged())return 'skipped';
    const local=notebookContent(state);
    let working=local,workingEdits=state._legacyEdits,hadAlternatives=false;
    for(const c of batch){
      const record=await provider.readBackup(c.id);
      if(!unchanged())return 'skipped';
      const remote=unwrapBackup(record);validateBackup(remote);
      if(record.format!=='unbound-days-snapshot-v2'){checked.add(c.id);continue;}
      const content=notebookContent(remote);
      const merged=reconcileLegacyEdits(record.base||notebookContent(emptyState()),working,content,workingEdits,remote._legacyEdits);
      if(merged.conflicts.length){
        // Preserve every alternative before acknowledging the archive. Keep the
        // active version, so an older copy cannot undo a local conflicting edit.
        hadAlternatives=true;
        backupReviewState.mark(scope,providerName);
        updateSaveStatus();
        await preserveLegacyAlternatives({scope,provider:providerName,source:c,conflicts:merged.conflicts,read:readMirror,write:writeMirror,digest:digestText});
        if(!unchanged())return 'skipped';
      }
      working=merged.data;workingEdits=merged.ledger;
      checked.add(c.id);
    }
    if(!unchanged())return 'skipped';
    if(!sameNotebookValue(local,working)||!sameNotebookValue(state._legacyEdits,workingEdits)){
      if(!await snapshot())throw Error('Could not keep a local recovery copy. No backup changes were applied.');
      if(!unchanged())return 'skipped';
      applyCloudContent(working);
      state._legacyEdits=workingEdits;
      save({skipDriveBackup:true,skipGoogleTaskSync:true,legacyRemote:true});
      await mirrorQueue;
      if(!active()||storageError)throw Error('Could not confirm saving the merged notebook. Both cloud copies are kept.');
      cloudDirty=true;
      if(!modal.open)render();
    }
    if(!active())return 'skipped';
    seenCloud=checked;
    await saveJournal();
    if(hadAlternatives)cloudDirty=true;
    if(batch.length<copies.length){
      legacyNextCheck=Date.now()+60000;
      cloudFailure=false;updateSaveStatus();
      return 'more';
    }
    backupReviewState.clear(scope,providerName);
    legacyNextCheck=0;
    cloudFailure=false;updateSaveStatus();
    return 'checked';
  }catch(error){
    // Do not hammer old large files when recovery storage or Drive is unavailable.
    legacyNextCheck=Date.now()+300000;
    cloudFailure=true;cloudStatus='Automatic backup reconciliation waiting: '+error.message;
    updateSaveStatus();throw error;
  }finally{legacyPullBusy=false;}
}
async function showBackupAlternatives(){
  if(accountLocked)throw Error('Open your notebook first.');
  const scope=KEY,provider=state.settings.backupProvider,prefix=legacyAlternativesPrefix(scope,provider);
  const keys=(await listMirrorKeys(prefix)).sort().reverse();
  if(KEY!==scope||accountLocked||state.settings.backupProvider!==provider)return;
  const row=key=>`<div class="trash-item"><span>Saved backup · ${esc(key.slice(prefix.length).split(':')[0])}</span><button type="button" class="secondary" data-action="download-backup-alternative" data-alternative-key="${esc(key)}">Download</button></div>`;
  openModal('Saved backup alternatives',`<p>Ringbound automatically keeps the active version when an old backup disagrees. These private recovery files contain the competing versions; your original cloud copies are also untouched. Nothing needs to be selected.</p>${keys.length?keys.slice(0,30).map(row).join(''):'<p>No saved alternatives on this device.</p>'}${keys.length>30?`<details class="hub-details"><summary>${keys.length-30} older recovery files</summary>${keys.slice(30).map(row).join('')}</details>`:''}`);
}
async function downloadBackupAlternative(key){
  if(accountLocked||typeof key!=='string'||!key.startsWith(legacyAlternativesPrefix(KEY,state.settings.backupProvider)))throw Error('Choose a recovery file from this notebook.');
  const scope=KEY,provider=state.settings.backupProvider,record=await readMirror(key);
  if(KEY!==scope||accountLocked||provider!==state.settings.backupProvider||record?.format!=='ringbound-legacy-alternatives-v1')throw Error('Recovery file could not be read.');
  download('ringbound-backup-alternatives.json',JSON.stringify(record,null,2),'application/json');
}

function applyCloudContent(content) {
  try{
    const local=JSON.parse(state.entries[cookbookKey]||'null'),incoming=content.entries?.[cookbookKey];
    const next=typeof incoming==='string'?JSON.parse(incoming):incoming;
    const ids=new Set((next?.recipes||[]).map(r=>r.id));
    if(local?.recipes?.some(r=>!r.removedFromCookbook&&!ids.has(r.id)))void snapshot();
  }catch{/* Preserve the existing recovery flow for malformed legacy data. */}
  const deviceSettings = {
    taskView: state.settings.taskView,
    googleClientId: state.settings.googleClientId,
    selectedCalendars: state.settings.selectedCalendars,
    defaultCalendar: state.settings.defaultCalendar,
    backupProvider: state.settings.backupProvider,
  };
  Object.assign(state, content, { entries: notebookEntries(content.entries) });
  state.habits=ritualsWithDeletionReceipts(state.habits,state.trash);
  Object.assign(state.settings, deviceSettings);
  if (
    !Number.isInteger(Number(state.settings.coverYear)) ||
    Number(state.settings.coverYear) < 2000 ||
    Number(state.settings.coverYear) > 2100
  )
    state.settings.coverYear = new Date().getFullYear();
  // Reconcile visible fields in place; a remote value must not leave a stale editor
  // which could replace that value on the next keystroke.
  document.querySelectorAll('[data-entry]').forEach((el) => {
    if (el !== document.activeElement && el.value !== (state.entries[el.dataset.entry] || ''))
      el.value = state.entries[el.dataset.entry] || '';
  });
  document.querySelectorAll('[data-task-notes]').forEach((el) => {
    const task = state.tasks.find((t) => t.id === el.dataset.taskNotes);
    if (task && el !== document.activeElement && el.value !== (task.notes || ''))
      el.value = task.notes || '';
  });
  document.querySelectorAll('[data-note-title]').forEach((el) => {
    const note = state.notes.find((n) => n.id === el.dataset.noteTitle);
    if (note && el !== document.activeElement) el.value = note.title || '';
  });
  if (!inkDrawing && !pendingIdeaSave && inkNoteKey && inkCanvas?.isConnected) {
    inkPaths = (state.ink[inkNoteKey] || []).map(normaliseStroke);
    drawInk();
  }
  document
    .querySelectorAll('[data-custom-canvas], [data-custom-page]')
    .forEach((node) => node.dispatchEvent(new Event('notebook-content-updated')));
}
async function runCloudBackup(force = false) {
  if (accountLocked || storageCorrupt || cloudBusy || externalChange) return;
  if (!cloudConnected()) throw Error('Reconnect your backup account to continue.');
  if (!cloudDirty && !force) return;
  if (!force && lastCloud && Date.now() - lastCloud < AUTO_INTERVAL_MS) {
    queueCloudBackup();
    return;
  }
  clearTimeout(cloudTimer);
  cloudTimer = null;
  cloudBusy = true;
  cloudFailure = false;
  updateSaveStatus();
  try {
    if (authenticatedDrive()) {
      await runAuthenticatedDriveBackup(force);
      return;
    }
    // Preserve the legacy signed-out merge protocol (immutable IDs and bases).
    if(Accounts.user)await loadJournal();
    else if(await pullCloud()!=='checked')return;
    const generation = saveGeneration,
      copy = structuredClone(state),
      content = notebookContent(copy);
    if (syncBase && sameNotebookValue(content, syncBase) && sameNotebookValue(copy._legacyEdits||null,syncEditBase) && !force) {
      cloudDirty = generation !== saveGeneration;
      return;
    }
    const record = {
      format: 'unbound-days-snapshot-v2',
      device: deviceId,
      revision: id(),
      base: syncBase || notebookContent(emptyState()),
      data: copy,
    };
    const result = await cloudProvider().backupNotebook(record, deviceId);
    seenCloud.add(result.id);
    syncBase = content;syncEditBase=copy._legacyEdits||null;
    await saveJournal();
    lastCloud = Date.now();
    cloudDirty = generation !== saveGeneration;
    cloudStatus = 'Last complete copy ' + new Date(lastCloud).toLocaleString();
    try {
      localStorage.setItem(KEY + '-backup-onboarding', 'connected');
    } catch {}
  } catch (e) {
    cloudFailure = true;
    cloudStatus = e.message;
    throw e;
  } finally {
    cloudBusy = false;
    updateSaveStatus();
    if (cloudDirty && !cloudFailure) queueCloudBackup();
  }
}
function restorePayload(record) {
  const restored = structuredClone(backupData(record));
  if (record?.format === RECOVERY_FORMAT) {
    // New recovery data omits caches and device-only preferences.
    const defaults = emptyState(),
      settings = { ...defaults.settings, ...restored.settings };
    for (const key of [
      'googleClientId',
      'selectedCalendars',
      'defaultCalendar',
      'backupProvider',
      'taskView',
    ])
      if (state.settings[key] !== undefined) settings[key] = structuredClone(state.settings[key]);
    return {
      ...defaults,
      ...restored,
      settings,
      cachedGoogle: structuredClone(state.cachedGoogle || []),
      googleCalendars: structuredClone(state.googleCalendars || []),
      googleCacheAccount: state.googleCacheAccount,
      googleFetchedYear: state.googleFetchedYear,
      googleUpdatedAt: state.googleUpdatedAt,
    };
  }
  return restored;
}
function captureRestoreReview(){
  return {notebook:state,generation:saveGeneration,account:Accounts.user?.id,scope:KEY,raw:JSON.stringify(state)};
}
function restoreReviewCurrent(review){
  return !!review&&state===review.notebook&&saveGeneration===review.generation&&Accounts.user?.id===review.account&&KEY===review.scope&&!accountLocked&&!externalChange&&JSON.stringify(state)===review.raw;
}
function requireRestoreReview(review){
  if(!restoreReviewCurrent(review))throw Error('The notebook changed while reviewing recovery. Select the backup again.');
}
async function applyVerifiedRestore(restored,review,reviewedCloud=null,acceptReview=()=>true) {
  requireRestoreReview(review);
  if(!acceptReview())throw Error('The review is no longer current. No changes applied.');
  // Keep one durable, explicitly downloadable copy of the device before
  // changing its notebook. Never depend on localStorage's small quota.
  const prior = state,
    account = Accounts.user?.id,
    scope = KEY;
  if (cloudBusy)
    throw Error('A cloud backup is in progress. Wait for it to finish before restoring.');
  await keepUnreadableCopy();
  await mirrorQueue.catch(() => {});
  const unchanged = () => restoreReviewCurrent(review)&&acceptReview();
  if (!unchanged())
    throw Error('The notebook changed while preparing recovery. Please review and retry.');
  const existing=await readMirror(scope);
  if(!unchanged())throw Error('New writing was saved while preparing recovery. No restore was applied.');
  const existingTime=Date.parse(existing?.savedAt)||0,priorTime=Date.parse(prior.savedAt)||0;
  if(existingTime>priorTime)throw Error('A newer saved notebook exists on this device. Reload and review your recovery copy.');
  // Same timestamp with materially different writing also needs review.
  if(existing&&existingTime>0&&existingTime===priorTime){
    const defaults=emptyState(),hydrated={...defaults,...existing,settings:{...defaults.settings,...existing.settings}};
    hydrated.habits=ritualsWithDeletionReceipts(hydrated.habits,hydrated.trash);
    if(!sameNotebookValue(notebookContent(hydrated),notebookContent(prior)))throw Error('A different saved notebook exists on this device. Reload and review your recovery copy.');
  }
  const expectedMirror=existing==null?null:JSON.stringify(existing);
  await writeMirror(structuredClone(prior), scope + '-before-restore');
  if (!unchanged())
    throw Error('New writing was saved while preparing recovery. No restore was applied.');
  const next = {
    ...(reviewedCloud?structuredClone(prior):emptyState()),
    ...structuredClone(restored),
    settings: { ...emptyState().settings, ...restored.settings },
  };
  // Never take live reconciliation metadata from a recovery file. Keep this
  // device's last acknowledged base so an explicit restore cannot overwrite a
  // newer edit made elsewhere without the ordinary conflict check.
  if(reviewedCloud){
    if(!account)throw Error('Notebook account changed.');
    next._cloud=structuredClone(reviewedCloud);
    for(const key of ['taskView','googleClientId','selectedCalendars','defaultCalendar','backupProvider'])next.settings[key]=prior.settings[key];
  }else if (account && prior._cloud) next._cloud = structuredClone(prior._cloud);
  if(!account)next._legacyEdits=recordLegacyEdits(observedLegacy,observeLegacyEdits(next),prior._legacyEdits,deviceId);
  next.savedAt = new Date(Math.max(Date.now(), (Date.parse(prior.savedAt) || 0) + 1)).toISOString();
  await writeMirror(next, scope, {expectedNotebookJSON:expectedMirror});
  if (!unchanged()) {
    await mirrorQueue.catch(() => {});
    // Do not unconditionally overwrite another tab or an old account after
    // a durable restore. Roll back only the exact copy this operation wrote.
    if (state === prior && Accounts.user?.id === account && KEY===scope && !accountLocked && !externalChange){
      try{await writeMirror(structuredClone(state), scope, {expectedNotebookJSON:JSON.stringify(next)});}catch{}
    }
    throw Error('The notebook changed during recovery. The prior recovery copy was kept. Reload before continuing.');
  }
  snapshot();
  state = next;
  state.habits=ritualsWithDeletionReceipts(state.habits,state.trash);
  observedLegacy=observeLegacyEdits(state);
  ++saveGeneration;
  storageCorrupt = false;
  storageError = false;
  noteId = state.notes[0]?.id || null;
  try {
    localStorage.setItem(scope, JSON.stringify(state));
  } catch {
    /* The complete restored copy is already durable in IndexedDB. */
  }
  queueSavedNotebook({ skipGoogleTaskSync: true });
  render();
}
async function cloudCopies() {
  const legacy = await cloudProvider().listBackups();
  let copies = legacy;
  if (authenticatedDrive()) {
    const current = await Google.listRecoveryBackups(await getRecoveryAccount());
    copies = [
      ...current.filter(
        (c) => c.appProperties?.kind === 'current' || c.appProperties?.verified === 'yes',
      ),
      ...legacy,
    ];
  }
  copies.sort((a, b) => String(b.createdTime).localeCompare(String(a.createdTime)));
  openModal(
    'Saved notebook copies',
    `<p>Recovery copies include your notebook and handwriting. Restoring replaces this device’s notebook only after you confirm.</p><div class="backup-list">${copies.map((c) => `<button data-cloud-copy="${esc(c.id)}" ${c.recovery ? 'data-recovery-copy="true"' : ''}>${c.recovery ? (c.appProperties?.kind === 'current' ? 'Canonical recovery · ' : 'Rolling recovery · ') : 'Legacy copy · '}${esc(new Date(c.createdTime).toLocaleString())}</button>`).join('') || '<p>No cloud copies yet.</p>'}</div>`,
  );
}
function mobileNewComposerTitle(root) {
  const ua=navigator.userAgent||'',touch=navigator.maxTouchPoints>0;
  // Tablets (including iPad's desktop UA) and narrow desktop windows must
  // keep their existing full editor. Use screen dimensions for touch phones.
  const tablet=/iPad|Tablet/i.test(ua)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1||/Android/i.test(ua)&&!/Mobile/i.test(ua);
  const phone=/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)||navigator.userAgentData?.mobile===true||touch&&Math.min(screen.width,screen.height)<=650;
  if(tablet||!phone||!matchMedia('(max-width:650px), (max-height:650px) and (pointer:coarse)').matches)return null;
  return root.querySelector('#task-form[data-id=""] input[name=title],#ritual-form[data-id=""] input[name=title],#event-form[data-id=""]:not(.meal-event-form) input[name=title],#idea-capture input[name=title]');
}
// The mobile keyboard shrinks or pans the visual viewport, not necessarily
// the layout viewport used by a fixed native dialog. Keep composer content in
// the actual visible area; leave ordinary notebook dialogs untouched.
function syncComposerViewport(){
  const vv=window.visualViewport,form=modal.querySelector('#task-form,#ritual-form,#event-form:not(.meal-event-form),#idea-capture');
  const touch=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches;
  const layoutHeight=window.innerHeight,virtualHeight=navigator.virtualKeyboard?.boundingRect?.height||0;
  const reduced=vv&&Math.abs(vv.scale-1)<.05?Math.max(0,layoutHeight-vv.height):0;
  const keyboard=!!(modal.open&&form&&touch&&(reduced>80||virtualHeight>80));
  modal.classList.toggle('composer-keyboard-open',keyboard);
  if(keyboard){
    const height=reduced>80?vv.height:Math.max(140,layoutHeight-virtualHeight);
    const top=reduced>80?vv.offsetTop:0;
    modal.style.setProperty('--rb-composer-visible-height',height+'px');
    modal.style.setProperty('--rb-composer-keyboard-bottom',Math.max(0,layoutHeight-top-height)+'px');
  }else{
    modal.style.removeProperty('--rb-composer-visible-height');modal.style.removeProperty('--rb-composer-keyboard-bottom');
  }
}
window.visualViewport?.addEventListener('resize',syncComposerViewport,{passive:true});
window.visualViewport?.addEventListener('scroll',syncComposerViewport,{passive:true});
window.addEventListener('resize',syncComposerViewport,{passive:true});
navigator.virtualKeyboard?.addEventListener?.('geometrychange',syncComposerViewport);
modal.addEventListener('close',syncComposerViewport);
let composerStageCleanup=null;
function stageMobileComposer(title) {
  const form=title?.form;
  if(!form||title.value.trim())return;
  form.dataset.composerStage='title';
  const titleLabel=title.closest('label');
  titleLabel?.setAttribute('data-composer-title','');
  // Keep the appointment title's grid mounted, without displaying later fields.
  for(let ancestor=titleLabel?.parentElement;ancestor&&ancestor!==form;ancestor=ancestor.parentElement)ancestor.setAttribute('data-composer-title-container','');
  modal.classList.add('composer-title-stage');
  modal.classList.toggle('composer-phone-stage',!!mobileNewComposerTitle(form.closest('#modal-content')));
  const next=document.createElement('button');
  next.type='button';next.className='primary';next.dataset.composerContinue='';next.textContent='Continue';next.disabled=true;
  (form.querySelector('.modal-footer')||form).append(next);
  let timer=null,gestureTimer=null,gesture=false,pending=false;
  const active=()=>modal.open&&form.isConnected&&form.dataset.composerStage==='title';
  const cleanup=()=>{clearTimeout(timer);clearTimeout(gestureTimer);document.removeEventListener('pointerdown',begin,true);modal.removeEventListener('pointerup',end,true);modal.removeEventListener('pointercancel',end,true);modal.removeEventListener('click',afterClick,true);modal.removeEventListener('close',cleanup);if(composerStageCleanup===cleanup)composerStageCleanup=null;};
  composerStageCleanup=cleanup;
  const reveal=({blur=false,explicit=false}={})=>{
    clearTimeout(timer);
    if(!active()||!title.value.trim())return;
    // Stopping dictation/focusing another control can dispatch synchronously
    // on pointerdown. Never remove Continue while that tap is in progress.
    if(!explicit&&(gesture||modal.classList.contains('composer-keyboard-open'))){pending=true;return;}
    cleanup();delete form.dataset.composerStage;
    next.remove();modal.classList.remove('composer-title-stage','composer-phone-stage');
    if(blur){title.blur();(form.querySelector('.unified-task-quick-dates button,.ritual-frequency input,.event-all-day')||form.querySelector('[type=submit]'))?.focus({preventScroll:true});}
    syncComposerViewport();
  };
  const defer=()=>{clearTimeout(timer);if(!active()||!title.value.trim())return;timer=setTimeout(()=>{if(!form.closest('.modal-body')?.querySelector('.shared-write-tools[data-writing-busy="true"]'))reveal();},500);};
  const begin=e=>{if(!active()||!form.contains(e.target))return;gesture=true;clearTimeout(timer);clearTimeout(gestureTimer);if(e.target.closest('[data-composer-continue]')&&e.cancelable)e.preventDefault();};
  const end=()=>{clearTimeout(gestureTimer);gestureTimer=setTimeout(()=>{gesture=false;if(pending)defer();},350);};
  const afterClick=()=>{clearTimeout(gestureTimer);gestureTimer=setTimeout(()=>{gesture=false;if(pending)defer();},0);};
  document.addEventListener('pointerdown',begin,true);modal.addEventListener('pointerup',end,true);modal.addEventListener('pointercancel',end,true);modal.addEventListener('click',afterClick,true);modal.addEventListener('close',cleanup,{once:true});
  title.addEventListener('input',()=>{next.disabled=!title.value.trim();pending=!next.disabled;defer();});
  title.addEventListener('ringbound:composer-dictation-complete',()=>{next.disabled=!title.value.trim();reveal();});
  title.addEventListener('keydown',e=>{if(e.key==='Enter'&&form.dataset.composerStage==='title'){e.preventDefault();reveal({blur:true,explicit:true});dictation.dismissField(title);}});
  next.addEventListener('click',e=>{e.preventDefault();reveal({blur:true,explicit:true});dictation.dismissField(title);});
}
function openModal(title, body) {
  const replacing = modal.open;
  composerStageCleanup?.();
  howToUse.stop?.();
  dayFeatureHelp.close();
  stopShoppingVoice();
  modal.classList.remove('ritual-modal', 'ritual-progress-modal','day-ritual-modal','composer-title-stage','composer-phone-stage');
  formDirty = false;
  dictation.dismissWithin(document.querySelector('#modal-content'));
  document.querySelector('#modal-content').innerHTML =
    `<div class="modal-head"><h2 id="modal-title" tabindex="-1">${title}</h2><button class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><div class="modal-body">${body}</div>`;
  const content=document.querySelector('#modal-content'),mobileTitle=mobileNewComposerTitle(content),entryTitle=content.querySelector('#task-form[data-id=""] input[name=title]')||mobileTitle;
  // Keep a real caret in the title while suppressing the software keyboard.
  // Merely opening a form never requests the microphone.
  if(entryTitle){prepareCursorField(entryTitle);stageMobileComposer(entryTitle);}
  attachWritingTools(content);
  if (!modal.open) modal.showModal();
  else if(replacing && !modal.contains(document.activeElement)){
    // Replacing content in an already-open native dialog doesn't run its
    // initial focus algorithm. Respect explicit autofocus (e.g. search).
    const target=modal.querySelector('[autofocus]')||modal.querySelector('#modal-title');
    target?.focus({preventScroll:true});
  }
  if(entryTitle){entryTitle.focus({preventScroll:true});entryTitle.setSelectionRange(entryTitle.value.length,entryTitle.value.length);}
  fitPriorityFields(document.querySelector('#modal-content'));
  syncComposerViewport();
}
function closeModal() {
  howToUse.stop?.();
  dayFeatureHelp.close();
  const wasDayRitual=modal.classList.contains('day-ritual-modal');
  quickCaptureController?.destroy();
  quickCaptureController = null;
  document.body.classList.remove('quick-capture-launch');
  dictation.dismiss();
  formDirty = false;
  modal.classList.remove('ritual-modal', 'ritual-progress-modal','day-ritual-modal','composer-title-stage','composer-phone-stage');
  modal.close();
  updateSaveStatus();
  if(wasDayRitual){dayRitualSession=null;if(startupReady)render();}
}
function openQuickNotes(note = null) {
  closed = false;
  section = 'launchpad';
  ideaCollectionFilter = 'inbox';
  ideaInboxOpen = true;
  if (note) noteId = note;
  render();
  const list = document.querySelector('.idea-collection-popover');
  list?.scrollIntoView({ block: 'nearest' });
  list?.querySelector('[data-idea-filter="inbox"]')?.focus({ preventScroll: true });
}
let shoppingSelection={key:'',id:'',fromMeal:false};
const currentShoppingId=()=>shoppingSelection.key===KEY?shoppingSelection.id:'';
const currentShoppingItems=()=>listItems(state,currentShoppingId());
const currentShoppingRecord=()=>shoppingRecord(state,currentShoppingId());
const currentShoppingName=()=>currentShoppingRecord()?.title||'Shopping Lists';
const currentShoppingCoverKey=()=>currentShoppingId()?shoppingCoverKey+':'+currentShoppingId():shoppingCoverKey;
let shoppingFromCalendar = '',
  shoppingUndo = null,
  shoppingClearOffer = null;
let shoppingVoiceSession = null,
  shoppingVoiceResult = null;
let shoppingFolds = { add: null, options: false, bought: false };
let shoppingDraft = { key: '', text: '' };
const shoppingGlyph = (path) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
const shoppingIcon = () =>
  shoppingGlyph('M4 9h16l-1.7 10H5.7L4 9Zm3 0 3-5m7 5-3-5M9 13v3m6-3v3M3 9h18');
const shoppingDots = () =>
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.65"/><circle cx="12" cy="12" r="1.65"/><circle cx="19" cy="12" r="1.65"/></svg>';
const shoppingCoverKey = 'shopping:cover-photo:v1';
const shoppingPhotoGlyph = () => shoppingGlyph('M4 5h16v14H4zM4 15l4-4 5 5 3-3 4 4M9 9h.01');
const shoppingResetGlyph = () => shoppingGlyph('M4 11a8 8 0 1 1 1.7 5M4 5v6h6');
const shoppingTrashGlyph = () => shoppingGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7');
function currentMealShoppingRecipes(record=currentShoppingRecord()){
  if(!record?.shoppingMealDay)return [];
  const live=listItems(state,record.id),keys=new Set(live.map(t=>t.shoppingOriginKey).filter(Boolean));
  const recipes=mealPlanner.dayShoppingRecipes(eventsFor(record.shoppingMealDay),record.shoppingMealDay,record.shoppingRecipeSelections||[]);
  const contributing=recipes.filter(r=>combineShoppingRows(mealPlanner.shoppingDataForRecipe(r.id,r.portions)).some(row=>keys.has(shoppingOriginKey(row))));
  const legacy=record.shoppingCoverRecipeId;
  if(!recipes.length&&legacy&&live.length&&!record.shoppingRecipeSelections?.length){const image=mealPlanner.recipeCover(legacy);if(image)return [{id:legacy,image,title:'Saved recipe'}];}
  return contributing;
}
function shoppingCoverPhoto() {
  const value = state.entries[currentShoppingCoverKey()];
  if(value===undefined&&currentShoppingRecord()?.shoppingMealDay)return currentShoppingItems().length?(currentMealShoppingRecipes().find(r=>r.image)?.image||''):'';
  return typeof value === 'string' &&
    value.length <= 245760 &&
    /^\/9j\/[A-Za-z0-9+/=]+$/u.test(value)
    ? 'data:image/jpeg;base64,' + value
    : '';
}
function shoppingCoverMarkup(photo){
  const record=currentShoppingRecord();
  const recipes=record?.shoppingMealDay&&!Object.hasOwn(state.entries,currentShoppingCoverKey())&&currentShoppingItems().length?currentMealShoppingRecipes().filter(r=>r.image):[];
  if(recipes.length>1)return '<div class="shopping-recipe-covers" aria-label="Meals in this shopping list">'+recipes.map(r=>'<figure><img src="'+esc(r.image)+'" alt="'+esc(r.title)+'" referrerpolicy="no-referrer"><figcaption>'+esc(r.title)+'</figcaption></figure>').join('')+'</div>';
  return photo?coverDisplayMarkup('<img class="shopping-cover-image" src="'+esc(photo)+'" alt="Shopping list cover" referrerpolicy="no-referrer">'):'';
}
function editShoppingCover() {
  const photo = shoppingCoverPhoto();
  openModal(
    photo ? 'Change cover photo' : 'Add cover photo',
    `<section data-shopping-cover-editor>
  ${photo ? `<img class="shopping-cover-preview" src="${esc(photo)}" alt="Current shopping list cover">` : ''}
  <div class="shopping-photo-choices">
   <label>${shoppingPhotoGlyph()} Choose photo or file<input data-shopping-cover-file type="file" accept="image/*" aria-label="Choose photo or file"></label>
   <label>${shoppingGlyph('M3 7h4l2-3h6l2 3h4v12H3zM15 13a3 3 0 1 1-6 0 3 3 0 0 1 6 0')} Take photo<input data-shopping-cover-file type="file" accept="image/*" capture="environment" aria-label="Take cover photo"></label>
   ${aiPhotoButton('data-shopping-cover-ai')}
  </div>
  <p class="shopping-cover-status" role="status"></p>
  ${photo ? '<button class="text-action" data-shopping-cover-remove type="button">Remove cover photo</button>' : ''}
 </section>`,
  );
}
async function saveShoppingCover(root, file, jpeg) {
  if (!root?.isConnected || root.dataset.busy || accountLocked || storageCorrupt || externalChange)
    return;
  const status = root.querySelector('.shopping-cover-status'),
    key = KEY,coverKey=currentShoppingCoverKey();
  root.dataset.busy = '1';
  root.querySelectorAll('input,button').forEach((el) => {
    el.disabled = true;
  });
  status.textContent = file ? 'Preparing photo…' : 'Removing photo…';
  try {
    const data = jpeg || (file ? await compactSharedPhoto(file) : '');
    if (!root.isConnected || !modal.open || key !== KEY || accountLocked) return;
    if (!(await saveNotebookPatch({ [coverKey]: data })))
      throw Error('The cover photo wasn’t saved. Your list is unchanged.');
    if (key !== KEY || !root.isConnected) return;
    closeModal();
    render();
    document.querySelector('[data-shopping-cover]')?.focus({ preventScroll: true });
    return true;
  } catch (e) {
    if (root.isConnected)
      status.textContent = e.message || 'Couldn’t save this photo. Try another one.';
  } finally {
    delete root.dataset.busy;
    root.querySelectorAll('input,button').forEach((el) => {
      el.disabled = false;
    });
  }
}
function recordShoppingEdit(action, items) {
  shoppingUndo = { key: KEY, listId:currentShoppingId(), action, items, direction: 'undo' };
}
function changeShoppingChecklist(action, approvedIds) {
  const records = currentShoppingItems().filter(
    (item) => (!approvedIds || approvedIds.has(item.id)) && (action === 'clear' || item.done),
  );
  if (!records.length) return;
  stopShoppingVoice();
  shoppingVoiceResult = null;
  shoppingFolds.bought = false;
  shoppingFolds.options = false;
  const items = records.map((item) => {
    const before = structuredClone(item);
    if (action === 'untick') {
      item.done = false;
      delete item.shoppingVoiceChecked;
    } else item.archived = true;
    return { id: item.id, before, after: structuredClone(item) };
  });
  recordShoppingEdit(action, items);
  save({ skipGoogleTaskSync: true });
  render();
  document.querySelector('[data-shopping-undo]')?.focus({ preventScroll: true });
}
function replayShoppingChecklist(direction) {
  if (shoppingUndo?.key !== KEY || shoppingUndo.listId!==currentShoppingId() || shoppingUndo.direction !== direction) return;
  stopShoppingVoice();
  shoppingVoiceResult = null;
  const { items, action } = shoppingUndo,
    kept = [];
  for (const receipt of items) {
    const index = state.tasks.findIndex((item) => item.id === receipt.id && !item.deleted);
    const expected = direction === 'undo' ? receipt.after : receipt.before;
    if (index < 0 || JSON.stringify(state.tasks[index]) !== JSON.stringify(expected)) continue;
    state.tasks[index] = structuredClone(direction === 'undo' ? receipt.before : receipt.after);
    kept.push(receipt);
  }
  shoppingUndo = kept.length
    ? { key: KEY,listId:currentShoppingId(), items: kept, action, direction: direction === 'undo' ? 'redo' : 'undo' }
    : null;
  if (kept.length) {
    shoppingFolds.bought = direction === 'undo' && (action === 'bought' || action === 'untick');
    save({ skipGoogleTaskSync: true });
  }
  render();
  document
    .querySelector(direction === 'undo' ? '[data-shopping-redo]' : '[data-shopping-undo]')
    ?.focus({ preventScroll: true });
  if (kept.length !== items.length)
    toast(kept.length ? 'Only unchanged items were updated.' : 'No unchanged items to update.');
}
function openShoppingList(fromCalendar = false,listId='',fromMeal=false) {
  stopShoppingVoice();shoppingUndo=null;shoppingVoiceResult=null;shoppingClearOffer=null;
  shoppingSelection={key:KEY,id:shoppingRecord(state,listId)?listId:'',fromMeal};
  shoppingDraft={key:KEY,text:''};
  if(!accountLocked&&!storageCorrupt&&!externalChange&&migrateManualShopping(state,mealPlanner.shoppingLegacy()))save({skipGoogleTaskSync:true});
  shoppingFromCalendar = fromCalendar;
  closed = false;
  section = 'goals';
  plannerMode = 'shopping';
  shoppingFolds = { add: null, options: false, bought: false };
  plannerPage = null;
  plannerPinned = false;
  plannerManagingForms = false;
  render();
  document.querySelector('#shopping-list-title')?.focus({ preventScroll: true });
  // A fresh revision check when opening the list, rather than waiting for a polling interval.
  void accountManager?.check();
}
function validShoppingDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
    dateKey(parseDate(value)) === value
  );
}
function shoppingDate(listId=currentShoppingId()) {
  const record=shoppingRecord(state,listId);
  if(record?.shoppingSource==="meal")return mealShoppingDate(record.shoppingMealDay);
  if(record)return validShoppingDate(record.shoppingDate)?record.shoppingDate:dateKey(new Date());
  return validShoppingDate(state.settings.shoppingCalendarDate)
    ? state.settings.shoppingCalendarDate
    : dateKey(new Date());
}
const shoppingDateGlyph = () => shoppingGlyph('M4 6h16v14H4zM7 3v6m10-6v6M4 10h16');
function shoppingTodayLink(d = date, compact = false, inHub = false) {
  if (state.settings.shoppingCalendarHidden === true || d !== shoppingDate('')) return '';
  const items = shoppingItems(state),
    remaining = items.filter((item) => !item.done).length;
  // Only an unfinished list follows today. An explicitly planned trip never rolls forward.
  if (!items.length || (!remaining && !validShoppingDate(state.settings.shoppingCalendarDate)))
    return '';
  if (compact)
    return `<button type="button" class="entry-chip shopping-calendar-chip" data-shopping-open="${d}">${shoppingIcon()}Shopping List</button>`;
  return `<div class="shopping-day-entry"><button type="button" class="shopping-today-link" data-shopping-open="${d}">${shoppingIcon()}<span class="shopping-day-label"><strong class="small-heading">${inHub?'My groceries':'Shopping List'}</strong><small>${remaining ? `${remaining} to buy` : 'All items ticked off'}</small></span><span aria-hidden="true">›</span></button><button type="button" class="shopping-day-action" data-shopping-move aria-label="Move Shopping List to another date" title="Move to another date">${shoppingDateGlyph()}</button><button type="button" class="shopping-day-action" data-shopping-calendar-remove aria-label="Remove Shopping List from Calendar" title="Remove from Calendar">${shoppingGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7')}</button></div>`;
}
function shoppingCalendarChips(day){
 const general=shoppingTodayLink(day,true);
 const lists=privateLists(state),hasMeal=lists.some(l=>l.shoppingMealDay&&shoppingDate(l.id)===day&&entry(mealShoppingHiddenKey(l.shoppingMealDay))!=='true'),hasNamed=lists.some(l=>l.shoppingSource!=='meal'&&!l.shoppingHidden&&shoppingDate(l.id)===day&&listItems(state,l.id).length);
 if(general)return general;
 return hasMeal||hasNamed?'<button type="button" class="entry-chip shopping-calendar-chip" data-date="'+esc(day)+'">'+shoppingIcon()+'Shopping List</button>':'';
}
const shoppingBookGlyph = () => shoppingGlyph('M5 4h14v16H5zM9 4v8l3-2 3 2V4');
const shoppingShareGlyph = () => shoppingGlyph('M12 15V3m-4 4 4-4 4 4M7 11H4v9h16v-9h-3');
const shoppingRetailers = Object.freeze({
  waitrose: {
    name: 'Waitrose',
    url: 'https://www.waitrose.com/ecom/shop/browse/groceries',
    help: 'Open Waitrose and choose Multi-search in the search bar. Use the copied list to find your items, then choose the products yourself.',
  },
  tesco: {
    name: 'Tesco',
    url: 'https://www.tesco.com/groceries/',
    help: 'Open Tesco Groceries and use the copied items to search and choose your products.',
  },
  asda: {
    name: 'Asda',
    url: 'https://www.asda.com/instore/scan-and-go',
    help: 'Use the copied items to build a list in Asda’s Scan & Go app, or search for the products in Asda Groceries.',
  },
  sainsburys: {
    name: 'Sainsbury’s',
    url: 'https://www.sainsburys.co.uk/gol-ui/groceries',
    help: 'Open Sainsbury’s Groceries and use the copied items to search and choose your products.',
  },
  lidl: {
    name: 'Lidl',
    url: 'https://www.lidl.co.uk/c/lidl-plus/s10023095',
    help: 'Open Lidl Plus and use the copied items to build your list in the app.',
  },
});
function shoppingSaveForLater() {
  const items = currentShoppingItems();
  if (!items.length || savedShoppingLists(state.entries).length >= 30) {
    toast(
      items.length ? 'You can keep up to 30 saved lists.' : 'Add some items before saving a list.',
    );
    return;
  }
  openModal(
    'Save for next time',
    `<form id="shopping-save-list-form"><label>List name<input name="name" required maxlength="80" placeholder="e.g. Weekly shop"></label>${items.some((item) => item.done) ? '<label class="shopping-save-inclusion"><input type="checkbox" name="includeBought" checked> Include items already ticked off</label>' : ''}<p>Save a reusable copy. The current checklist and its Calendar date stay unchanged.</p><div id="form-error" class="error-text" role="alert"></div><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save list</button></div></form>`,
  );
}
function shoppingSavedLists() {
  const lists = savedShoppingLists(state.entries);
  openModal(
    'Favourite Shopping Lists',
    `<p>Add items from a saved list without replacing what’s already on your checklist. Items already waiting to be bought won’t be duplicated.</p>${lists.length ? `<ul class="shopping-saved-lists">${lists.map((list) => `<li><span><strong>${esc(list.name)}</strong><small>${list.items.length} ${list.items.length === 1 ? 'item' : 'items'}</small></span><button class="secondary" type="button" data-shopping-reuse="${esc(list.id)}" aria-label="Use ${esc(list.name)}">Use list</button><button type="button" class="quiet-button" data-shopping-pick-favourite="${esc(list.id)}">Choose items</button><button type="button" class="shopping-day-action" data-shopping-forget="${esc(list.id)}" aria-label="Delete saved list ${esc(list.name)}" data-tooltip="Delete saved list">${shoppingGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7')}</button></li>`).join('')}</ul>` : '<p>No saved lists yet. Choose <strong>Save for next time</strong> in List options first.</p>'}`,
  );
}
function shoppingRetailerPicker(key = '') {
  const pending = currentShoppingItems().filter((item) => !item.done);
  const retailer = Object.hasOwn(shoppingRetailers, key) ? shoppingRetailers[key] : null;
  if (!pending.length) return;
  if (!retailer) {
    openModal(
      'Use at a supermarket',
      `<p>Copy your items to buy, then open a shop. This does not sign you in, create a supermarket list or add anything to a basket.</p><div class="shopping-retailers">${Object.entries(
        shoppingRetailers,
      )
        .map(
          ([id, shop]) =>
            `<button type="button" class="secondary" data-shopping-retailer="${id}">${esc(shop.name)} <span aria-hidden="true">›</span></button>`,
        )
        .join('')}</div>`,
    );
    return;
  }
  openModal(
    esc(retailer.name),
    `<p>${esc(retailer.help)}</p><label>Items to buy<textarea data-shopping-retail-text data-no-writing-tools readonly rows="5">${esc(key === 'waitrose' ? pending.map((item) => item.title).join('\n') : copyShoppingText(pending))}</textarea></label><p role="status" data-shopping-retail-status></p><div class="modal-footer"><button type="button" class="notebook-back" data-shopping-retailer="">Back to shops</button><button type="button" class="secondary" data-shopping-retail-copy>Copy items</button><a class="primary" href="${retailer.url}" target="_blank" rel="noopener noreferrer">Open ${esc(retailer.name)} ↗</a></div>`,
  );
}
async function shoppingRetailerCopy(button) {
  const root = button.closest('dialog');
  const field = root?.querySelector('[data-shopping-retail-text]'),
    status = root?.querySelector('[data-shopping-retail-status]');
  if (!field || !status) return;
  try {
    await navigator.clipboard.writeText(field.value);
    status.textContent = 'Copied to clipboard.';
  } catch {
    field.focus();
    field.select();
    status.textContent = 'Text selected. Use your device’s Copy command.';
  }
}
function shoppingMove(listId=currentShoppingId()) {
  const scheduled = shoppingDate(listId);
  openModal(
    'Schedule Shopping List',
    `<form id="shopping-date-form" data-id="${esc(listId)}"><p>Choose the exact day it should appear on your calendar. Your items and ticks stay as they are.</p><label>Shopping day<input name="date" type="date" required value="${scheduled}"></label><div class="modal-footer"><button type="button" class="secondary" data-shopping-follow-today>Follow Today instead</button><button class="primary" type="submit">Save shopping day</button></div></form>`,
  );
}
function saveShoppingDate(next,listId=currentShoppingId()) {
  if (next && !validShoppingDate(next)) throw Error('Choose a valid shopping day.');
  const record=shoppingRecord(state,listId);
  if(record?.shoppingSource==='meal'){
    state.entries[mealShoppingDateKey(record.shoppingMealDay)]=next||dateKey(new Date());
    delete state.entries[mealShoppingHiddenKey(record.shoppingMealDay)];
  }else if(record){record.shoppingDate=next;record.shoppingHidden=false;}
  else{
  if (next) state.settings.shoppingCalendarDate = next;
  else delete state.settings.shoppingCalendarDate;
  state.settings.shoppingCalendarHidden = false;
  delete state.settings.shoppingCalendarHiddenDay;
  }
  if (shoppingFromCalendar) shoppingFromCalendar = shoppingDate(listId);
  shoppingFolds.options = false;
  save();
  closeModal();
  render();
  toast(
    next
      ? `Shopping List moved to ${formatDate(next, { weekday: 'short', day: 'numeric', month: 'short' })}.`
      : 'Unfinished shopping will show on Today.',
  );
}
function addToShoppingList(titles, ideaId,listId='') {
  const current = state.settings.shoppingCalendarDate;
  const finishedPastTrip =
    validShoppingDate(current) &&
    current < dateKey(new Date()) &&
    !shoppingItems(state).some((item) => !item.done);
  if (!addUniqueShopping(state,listId,titles,id,ideaId)) return;
  if (!listId&&finishedPastTrip && state.settings.shoppingCalendarHidden !== true) {
    state.settings.shoppingCalendarHidden = false;
    delete state.settings.shoppingCalendarDate;
  }
}
const getShoppingStores = () => normaliseShoppingStores(state.settings.shoppingStores);
function shoppingStoreEditor(storeId = '') {
  const stores = getShoppingStores(),
    store = stores.find((item) => item.id === storeId);
  if (!store && stores.length >= 20) {
    toast('You can save up to 20 shop layouts.');
    return;
  }
  openModal(
    store ? 'Edit shop layout' : 'Add a shop layout',
    `<form id="shopping-store-form" data-id="${esc(store?.id || '')}"><label>Shop or branch name<input name="name" required maxlength="80" placeholder="e.g. Tesco Woolwich" value="${esc(store?.name || '')}"></label><p>Enter the aisle numbers you know for this branch. Leave unknown sections blank. Aisle numbers are your own notes, not live store data.</p><div class="shopping-store-aisles">${Object.entries(
      shoppingAisles,
    )
      .map(
        ([key, label]) =>
          `<label>${esc(label)}<input name="aisle-${key}" type="number" min="1" max="999" step="1" inputmode="numeric" value="${esc(store?.aisles[key] ?? '')}"></label>`,
      )
      .join(
        '',
      )}</div><div class="modal-footer"><button type="submit" class="primary">Save shop layout</button></div></form>`,
  );
}
const shoppingMic = () =>
  shoppingGlyph('M9 9v-3a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0V9m-3 2a6 6 0 0 0 12 0m-6 6v4m-3 0h6');
function shoppingVoiceAvailable() {
  return (
    !closed &&
    section === 'goals' &&
    plannerMode === 'shopping' &&
    !accountLocked &&
    !storageCorrupt &&
    !externalChange &&
    !document.hidden &&
    !modal.open
  );
}
function paintShoppingVoice() {
  const session = shoppingVoiceSession;
  const button = document.querySelector('[data-shopping-voice]'),
    live = document.querySelector('[data-shopping-voice-status]');
  if (button) {
    const label = session ? 'Stop listening' : 'Voice tick-off';
    button.setAttribute('aria-pressed', String(!!session));
    button.setAttribute('aria-label', label);
    button.querySelector('span').textContent = label;
    button.disabled = !session && !currentShoppingItems().some((item) => !item.done);
  }
  if (live) live.textContent = session?.status || '';
}
function stopShoppingVoice(message = '') {
  const session = shoppingVoiceSession;
  if (!session) return;
  shoppingVoiceSession = null;
  clearTimeout(session.timer);
  clearTimeout(session.restart);
  const { recognizer } = session;
  recognizer.onstart = recognizer.onresult = recognizer.onerror = recognizer.onend = null;
  try {
    recognizer.abort();
  } catch {}
  paintShoppingVoice();
  const live = document.querySelector('[data-shopping-voice-status]');
  if (live) live.textContent = message;
}
function shoppingVoice(button) {
  if (shoppingVoiceSession) {
    stopShoppingVoice();
    return;
  }
  if (!shoppingVoiceAvailable()) return;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    toast('Voice tick-off is unavailable in this browser. Tap the checkboxes instead.');
    return;
  }
  dictation.dismiss();
  let recognizer;
  try {
    recognizer = new Recognition();
  } catch {
    toast('Voice tick-off could not start.');
    return;
  }
  const session = {
    recognizer,
    key: KEY,
    seen: new Set(),
    started: false,
    idleSince: Date.now(),
    status: 'Starting microphone…',
  };
  shoppingVoiceSession = session;
  const active = () => shoppingVoiceSession === session;
  const allowed = () => active() && session.key === KEY && shoppingVoiceAvailable();
  const watch = (ms) => {
    clearTimeout(session.timer);
    session.timer = setTimeout(() => {
      if (active()) stopShoppingVoice('Mic paused. Tap to listen again.');
    }, ms);
  };
  const listen = 'Listening · say item names or “stop listening”.';
  const start = () => {
    if (!allowed()) {
      if (active()) stopShoppingVoice();
      return;
    }
    session.seen.clear();
    session.started = false;
    try {
      recognizer.start();
    } catch {
      stopShoppingVoice('Mic could not restart. Tap to try again.');
    }
  };
  configureShoppingRecognition(recognizer,shoppingVoiceCandidates(currentShoppingItems().filter(item=>!item.done)),navigator.language||'en-GB');
  recognizer.onstart = () => {
    if (allowed()) {
      session.started = true;
      session.status = listen;
      paintShoppingVoice();
      watch(Math.max(1, 60000 - (Date.now() - session.idleSince)));
    }
  };
  recognizer.onresult = (e) => {
    if (!allowed()) {
      if (active()) stopShoppingVoice();
      return;
    }
    for (let i = e.resultIndex || 0; i < e.results.length; i++) {
      if (!e.results[i].isFinal || session.seen.has(i)) continue;
      session.seen.add(i);
      const phrase = String(e.results[i][0]?.transcript || '').trim();
      if (!phrase) continue;
      if (/^(?:please\s+)?stop listening[.!]?$/iu.test(phrase)) {
        stopShoppingVoice();
        return;
      }
      session.idleSince = Date.now();
      watch(60000);
      const pending = currentShoppingItems().filter((item) => !item.done);
      const { ids, titles, unmatched, ambiguous } = matchShoppingRecognition(e.results[i], shoppingVoiceCandidates(pending));
      const wanted = new Set(ids),
        checked = pending.filter((item) => wanted.has(item.id));
      if (!checked.length) {
        session.status = 'Heard “'+phrase.slice(0,90)+'” · no unambiguous match. Still listening.';
        paintShoppingVoice();
        continue;
      }
      const missed = [...unmatched, ...ambiguous];
      shoppingVoiceResult = {
        key: KEY,
        ids: checked.map((item) => item.id),
        message:
          `Ticked off: ${titles.join(', ')}.` +
          (missed.length ? ` Not ticked: ${missed.join(', ')}.` : ''),
      };
      session.status = `${checked.length} ticked off · still listening`;
      const restoreFocus = document.activeElement?.matches('[data-shopping-voice]');
      for (const item of checked) {
        item.done = true;
        item.shoppingVoiceChecked = true;
      }
      save({ skipGoogleTaskSync: true });
      if (checked.length === pending.length) {
        stopShoppingVoice();
        render();
      } else render();
      if (restoreFocus)
        document
          .querySelector(
            checked.length === pending.length
              ? '.shopping-bought summary'
              : '[data-shopping-voice]',
          )
          ?.focus({ preventScroll: true });
      if (!active()) return;
    }
  };
  recognizer.onend = () => {
    if (!allowed()) {
      if (active()) stopShoppingVoice();
      return;
    }
    if (!session.started) {
      stopShoppingVoice('Mic stopped. Tap to listen again.');
      return;
    }
    session.status = 'Reconnecting microphone…';
    paintShoppingVoice();
    session.restart = setTimeout(start, 300);
  };
  recognizer.onerror = (e) => {
    if (!active() || e.error === 'no-speech') return;
    stopShoppingVoice(
      e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'Microphone permission was blocked. You can still tap the checkboxes.'
        : 'Mic stopped. Tap to try again or use the checkboxes.',
    );
  };
  session.idleSince = Date.now();
  paintShoppingVoice();
  watch(15000);
  start();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopShoppingVoice();
});
window.addEventListener('pagehide', () => stopShoppingVoice());
function renderShoppingList() {
  const entries = currentShoppingItems(),
    pending = entries.filter((item) => !item.done),
    bought = entries.filter((item) => item.done);
  // Keep voice checks in the original list order, even after reopening.
  const hideBought=state.settings.shoppingHideBought===true;
  const checklist = entries.filter(item=>!item.done||!hideBought);
  const foldedBought = hideBought?bought:[];
  const pantry=pantryItems(state),pantryCount=entries.filter(item=>inPantry(item.title,pantry)).length;
  const grouped = state.settings.shoppingByAisle !== false;
  const stores = getShoppingStores(),
    store = stores.find((store) => store.id === state.settings.shoppingStoreId),
    planned = shoppingDate(),
    isToday = planned === dateKey(new Date()),
    showPlanned = !isToday && (currentShoppingRecord()?.shoppingSource==='meal'?entry(mealShoppingHiddenKey(currentShoppingRecord().shoppingMealDay))!=='true':currentShoppingRecord()?!currentShoppingRecord().shoppingHidden:state.settings.shoppingCalendarHidden!==true);
  const voice = shoppingVoiceResult?.key === KEY ? shoppingVoiceResult : null;
  const photo = shoppingCoverPhoto(),
    undo = shoppingUndo?.key === KEY&&shoppingUndo.listId===currentShoppingId() ? shoppingUndo : null;
  const progress = entries.length ? Math.round((100 * bought.length) / entries.length) : 0;
  const row = (item) =>
    `<li class="shopping-item ${item.done ? 'shopping-item-done' : ''}"><label><input type="checkbox" ${item.done ? 'checked' : ''} data-shopping-check="${esc(item.id)}" aria-label="${esc(item.title + (item.shoppingQuantity ? ' · ' + item.shoppingQuantity : ''))}"><span>${esc(item.title)}${inPantry(item.title,pantry)?'<small class="shopping-pantry-tag">In Pantry</small>':''}</span>${item.shoppingQuantity ? `<small class="shopping-qty">${esc(item.shoppingQuantity)}</small>` : ''}</label><button type="button" class="shopping-item-more" data-shopping-edit="${esc(item.id)}" aria-label="Edit ${esc(item.title)}" title="Edit ${esc(item.title)}">${shoppingDots()}</button></li>`;
  const rows = (items) => `<ul class="shopping-items">${items.map(row).join('')}</ul>`;
  const checklistRows = grouped
    ? groupShoppingItems(checklist, store || {})
        .map(
          (group) =>
            `<div class="shopping-aisle" data-shopping-aisle="${group.key}"><h3>${group.aisleNumber ? `<span class="shopping-aisle-number">Aisle ${group.aisleNumber}</span> ` : ''}${esc(group.label)} <small>${group.items.filter((item) => !item.done).length}</small></h3>${rows(group.items)}</div>`,
        )
        .join('')
    : rows(checklist);
  const empty = pending.length
    ? ''
    : `<p class="shopping-empty">${bought.length ? 'Everything’s ticked off.' : 'Nothing to buy yet. Add items here or from Quick Notes.'}</p>`;
  const addOpen = shoppingFolds.add === true;
  return `<section class="shopping-sheet" aria-labelledby="shopping-list-title">
 <header class="shopping-sheet-head"><div class="shopping-heading"><button type="button" class="shopping-medallion" data-shopping-directory aria-label="Choose shopping list" title="All shopping lists">${shoppingIcon()}</button><h1 id="shopping-list-title" tabindex="-1"><button type="button" class="shopping-list-switch-title" data-shopping-directory aria-label="Shopping Lists" title="Choose shopping list">${esc(currentShoppingName())}<span aria-hidden="true">⌄</span></button></h1><button type="button" data-shopping-clear-list class="shopping-clear-list" aria-label="Clear list" title="Delete all items in this list" ${entries.length ? '' : 'disabled'}>${shoppingTrashGlyph()}</button><button type="button" class="shopping-back notebook-back" data-shopping-back aria-label="${shoppingFromCalendar ? (isToday ? 'Back to Today' : 'Back to Calendar') : 'Back to Planning Tools'}"><span>${shoppingFromCalendar ? (isToday ? 'Today' : 'Calendar') : 'Back to Planning Tools'}</span></button></div>
 ${shoppingCoverMarkup(photo)}
 <div class="shopping-header-controls"><div class="shopping-progress-line"><span class="shopping-progress" aria-hidden="true"><i style="--shopping-progress:${progress}%"></i></span><span class="shopping-count" role="status">${pending.length} to buy <span aria-hidden="true">·</span> ${bought.length} bought</span></div>
 <div class="shopping-quick-options"><button type="button" data-shopping-cover>${shoppingPhotoGlyph()}${photo ? 'Change cover photo' : 'Add cover photo'}</button>
  <div class="shopping-list-actions" role="group" aria-label="Checklist controls">
  <button type="button" data-shopping-untick aria-label="Untick all" title="Untick all" ${bought.length ? '' : 'disabled'}>${shoppingResetGlyph()}</button>
  <button type="button" data-shopping-undo aria-label="Undo" title="Undo last checklist change" ${undo?.direction === 'undo' ? '' : 'disabled'}>${shoppingGlyph('M9 6 4 11l5 5m-5-5h10a5 5 0 0 1 0 10')}</button>
  <button type="button" data-shopping-redo aria-label="Redo" title="Redo last checklist change" ${undo?.direction === 'redo' ? '' : 'disabled'}>${shoppingGlyph('m15 6 5 5-5 5m5-5H10a5 5 0 0 0 0 10')}</button></div></div></div>${showPlanned || (grouped && store) || currentShoppingRecord() ? `<p class="shopping-context">${currentShoppingRecord()?.shoppingSource==='meal'?'From recipes'+(showPlanned||grouped&&store?' · ':''):''}${showPlanned ? esc(formatDate(planned, { weekday: 'short', day: 'numeric', month: 'short' })) : ''}${showPlanned && grouped && store ? ' · ' : ''}${grouped && store ? esc(store.name) : ''}</p>` : ''}</header>
 <div class="shopping-toolbar">
  <details class="shopping-add-panel" data-shopping-fold="add" ${addOpen ? 'open' : ''}><summary>${shoppingGlyph('M12 5v14M5 12h14')}<span>Add items</span></summary>
   <form id="shopping-add" class="shopping-add"><div class="shopping-write-methods" role="group" aria-label="How to add items"><button type="button" class="quiet-button" data-shopping-write="type">${shoppingGlyph('M3 6h18v12H3zm4 4h1m3 0h1m3 0h1m-8 4h8')} Type</button><button type="button" class="quiet-button" data-shopping-write="dictate" aria-pressed="false">${shoppingMic()} Dictate</button><button type="button" class="quiet-button" data-shopping-write="handwrite">${shoppingGlyph('m4 20 4-1 12-12-3-3L5 16zM14 7l3 3')} Handwrite</button><span role="status" data-shopping-add-status></span></div><label><span>What do you need?</span><textarea name="items" required rows="2" maxlength="8000" data-no-writing-tools placeholder="Apples, pasta, milk">${shoppingDraft.key === KEY ? esc(shoppingDraft.text) : ''}</textarea><small>Type or dictate several items. Try “buy strawberries and get chicken”.</small></label><button type="submit" class="primary">Add to list</button></form></details>
  <button type="button" class="shopping-share-button" data-shopping-share-note ${pending.length||state.entries['shopping:share-link:'+(currentShoppingId()||'main')] ? '' : 'disabled'}>${shoppingShareGlyph()}<span>Share list</span></button>
  <div class="shopping-voice-dock"><p class="shopping-voice-status" role="status" data-shopping-voice-status></p><button type="button" class="shopping-voice-button" data-shopping-voice aria-label="Voice tick-off" aria-pressed="false" ${pending.length ? '' : 'disabled'}>${shoppingMic()}<span>Voice tick-off</span></button></div>
  <details class="shopping-options" data-shopping-fold="options" ${shoppingFolds.options ? 'open' : ''}><summary>${shoppingDots()}<span>List options</span></summary>
   <div class="shopping-options-body"><label><input type="checkbox" data-shopping-group ${grouped ? 'checked' : ''}> Group by aisle</label><label><input type="checkbox" data-shopping-hide-bought ${hideBought?'checked':''}> Hide completed items</label><button type="button" class="shopping-option-copy" data-shopping-move>${shoppingDateGlyph()} Schedule a day</button><button type="button" class="shopping-option-copy" data-shopping-save-later ${entries.length ? '' : 'disabled'}>${shoppingBookGlyph()} Save for next time</button><button type="button" class="shopping-option-copy" data-shopping-saved>${shoppingBookGlyph()} Shop from favourites</button><label class="shopping-store-picker">Shop<select data-shopping-store aria-label="Shop"><option value="">No saved shop</option>${stores.map((option) => `<option value="${esc(option.id)}" ${option.id === store?.id ? 'selected' : ''}>${esc(option.name)}</option>`).join('')}</select></label><div class="shopping-store-actions"><button type="button" class="quiet-button" data-shopping-store-edit="">Add shop</button>${store ? `<button type="button" class="quiet-button" data-shopping-store-edit="${esc(store.id)}">Edit aisles</button>` : ''}</div><button type="button" class="shopping-option-copy" data-shopping-copy ${pending.length ? '' : 'disabled'}>${shoppingGlyph('M9 9h11v12H9zM16 9V3H4v13h5')} Copy items to buy</button><hr></div></details>
 </div>
 ${voice ? `<p class="shopping-feedback" role="status">${esc(voice.message)} ${voice.ids.length ? '<button type="button" class="text-action" data-shopping-voice-undo>Undo voice tick-off</button>' : ''}</p>` : ''}

 ${pantryCount?`<button type="button" class="shopping-pantry-remove" data-shopping-remove-pantry>Remove Pantry items <small>${pantryCount}</small></button>`:''}
 <section class="shopping-to-buy" aria-label="Shopping checklist">${empty}${checklist.length ? checklistRows : ''}</section>
 ${
   bought.length
     ? `<details class="shopping-bought" data-shopping-fold="bought" ${shoppingFolds.bought ? 'open' : ''}><summary>${shoppingGlyph('m5 12 4 4L19 6')}<span>Bought <small>${bought.length}</small></span><span class="shopping-caret" aria-hidden="true">⌄</span></summary>
 <div class="shopping-bought-head"><small>${foldedBought.length === bought.length ? 'Untick an item to put it back on the list.' : foldedBought.length ? 'Voice-ticked items are crossed out above.' : 'Your checked items are crossed out above.'}</small><button type="button" class="quiet-button" data-shopping-clear>Clear bought</button></div>${foldedBought.length ? rows(foldedBought) : ''}</details>`
     : ''
 }</section>`;
}
function shoppingEdit(id) {
  const item = currentShoppingItems().find((item) => item.id === id);
  if (!item) return;
  const proposed = captureItems(item.title, 'shopping');
  const canClean = proposed.length > 0 && (proposed.length > 1 || proposed[0] !== item.title);
  const aisles = Object.entries(shoppingAisles)
    .map(
      ([key, label]) =>
        `<option value="${key}" ${key === item.shoppingAisle ? 'selected' : ''}>${esc(label)}</option>`,
    )
    .join('');
  openModal(
    'Edit shopping item',
    `<form id="shopping-edit-form" data-id="${esc(item.id)}"><label>Item<input name="title" required maxlength="200" value="${esc(item.title)}"></label><label>Quantity · optional<input name="quantity" maxlength="60" placeholder="e.g. 2 packs" value="${esc(item.shoppingQuantity || '')}"></label><label>Aisle · optional<select name="aisle"><option value="">Suggest automatically</option>${aisles}</select></label><div class="modal-footer">${canClean ? `<button type="button" class="quiet-button" data-shopping-clean="${esc(item.id)}">${proposed.length > 1 ? 'Split into items' : 'Clean up wording'}</button>` : ''}<button type="button" class="quiet-button" data-shopping-remove="${esc(item.id)}">Remove item</button><button type="submit" class="primary">Save item</button></div></form>`,
  );
}
function shoppingClean(id) {
  const item = currentShoppingItems().find((item) => item.id === id);
  if (!item) return;
  const preview = captureItems(item.title, 'shopping').join('\n');
  openModal(
    'Review shopping items',
    `<form id="shopping-split-form" data-id="${esc(item.id)}" data-original="${esc(item.title)}"><label>Items · one per line<textarea name="items" rows="5" maxlength="8000" required>${esc(preview)}</textarea></label><p>Only this entry changes. Review the item names before saving.</p><div class="modal-footer"><button type="button" class="notebook-back" data-shopping-edit="${esc(item.id)}">Back to item</button><button type="submit" class="primary">Save item names</button></div></form>`,
  );
}
async function copyShoppingList() {
  const text = copyShoppingText(currentShoppingItems());
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast('Items to buy copied.');
  } catch {
    openModal(
      'Copy items to buy',
      `<label>Shopping List<textarea id="shopping-copy-text" data-no-writing-tools readonly rows="6">${esc(text)}</textarea></label><p class="shopping-copy-help">Select and copy the text to paste it elsewhere.</p>`,
    );
    document.querySelector('#shopping-copy-text')?.select();
  }
}
function shoppingClick(d, button) {
  if (d.shoppingOpen) {
    openShoppingList(d.shoppingOpen,d.shoppingListId||'');
    return true;
  }
  if ('shoppingMove' in d) {
    if (!accountLocked && !storageCorrupt && !externalChange) shoppingMove(Object.hasOwn(d,'shoppingListId')?d.shoppingListId:section==='calendar'?'':currentShoppingId());
    return true;
  }
  if(d.shoppingListHide){
    const record=shoppingRecord(state,d.shoppingListHide);if(!record||record.shoppingSource==='meal'||accountLocked||storageCorrupt||externalChange)return true;
    record.shoppingHidden=true;save({skipGoogleTaskSync:true});render();toast('Removed from Calendar. Your shopping list is still saved.');return true;
  }
  if ('shoppingCalendarRemove' in d) {
    if (accountLocked || storageCorrupt || externalChange) return true;
    if(button)button.disabled=true;
    const notebook=state,scope=KEY;
    void saveNotebookPatch({}, {shoppingCalendarHidden:true,shoppingCalendarHiddenDay:date}).then(saved=>{
      if(KEY!==scope||state!==notebook)return;
      if(saved){render();toast('Removed from Calendar. Your Shopping List is still in Cooking & Food.');}
      else{if(button?.isConnected)button.disabled=false;toast('Calendar removal could not be saved.');}
    });
    return true;
  }
  if ('shoppingDirectory' in d){shoppingDirectory();return true;}
  if('sharedShoppingDirectory' in d){getSharedNotes().openShoppingDirectory();return true;}
  if('shoppingOpenPantry' in d){closeModal();plannerMode='meals';section='goals';void mealPlanner.handle({mpView:'kitchen'});return true;}
  if(d.shoppingSelect!==undefined){openCentralList(d.shoppingSelect);return true;}
  if('shoppingNewList' in d){openModal('New shopping list','<form id="shopping-new-list"><label>List name<input name="name" maxlength="80" required></label><button type="submit" class="primary">Create list</button></form>');return true;}
  if('shoppingRemovePantry' in d){
    if(accountLocked||storageCorrupt||externalChange)return true;
    const pantry=pantryItems(state),matches=currentShoppingItems().filter(item=>inPantry(item.title,pantry));
    if(!matches.length)return true;
    shoppingClearOffer={key:KEY,listId:currentShoppingId(),ids:new Set(matches.map(item=>item.id)),pantry:true};
    openModal('Remove Pantry items?', '<p>Remove '+matches.length+' '+(matches.length===1?'item':'items')+' already in your Pantry?</p><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="button" class="primary" data-shopping-confirm-pantry>Remove Pantry items</button></div>');
    return true;
  }
  if('shoppingConfirmPantry' in d){
    const offer=shoppingClearOffer;shoppingClearOffer=null;
    if(accountLocked||storageCorrupt||externalChange||!modal.open||offer?.key!==KEY||offer.listId!==currentShoppingId()||!offer.pantry)return true;
    const pantry=pantryItems(state),ids=new Set(currentShoppingItems().filter(item=>offer.ids.has(item.id)&&inPantry(item.title,pantry)).map(item=>item.id));
    closeModal();changeShoppingChecklist('clear',ids);return true;
  }
  if ('shoppingFollowToday' in d) {
    if (!accountLocked && !storageCorrupt && !externalChange) saveShoppingDate('',modal.querySelector('#shopping-date-form')?.dataset.id??currentShoppingId());
    return true;
  }
  if ('shoppingStoreEdit' in d) {
    shoppingStoreEditor(d.shoppingStoreEdit);
    return true;
  }
  if (d.shoppingWrite) {
    const field = document.querySelector('#shopping-add textarea');
    if (!field) return true;
    stopShoppingVoice();
    if (d.shoppingWrite === 'dictate') {
      field.blur();
      dictation.start(field, button, {
        focusField: false,
        continuous: true,
        onStateChange: (status) => {
          const label = document.querySelector('[data-shopping-add-status]');
          if (label)
            label.textContent =
              status === 'listening'
                ? 'Listening…'
                : status === 'starting'
                  ? 'Starting…'
                  : status === 'processing'
                    ? 'Finishing last phrase…'
                    : status === 'preparing'
                      ? 'Preparing recognition…'
                      : status === 'reconnecting'
                    ? 'Reconnecting…'
                    : status === 'native'
                      ? keyboardDictationHint
                      : status === 'error'
                      ? 'Use the keyboard microphone or tap Dictate to retry.'
                      : '';
        },
      });
    } else {
      dictation.dismiss();
      field.focus({ preventScroll: true });
      if (d.shoppingWrite === 'handwrite') {
        showMobileWritingKeyboard(field);
        toast('Use your keyboard’s handwriting mode or your device’s pen.');
      }
    }
    return true;
  }
  if ('shoppingVoice' in d) {
    if (!accountLocked && !storageCorrupt && !externalChange) shoppingVoice(button);
    return true;
  }
  if ('shoppingVoiceUndo' in d) {
    if (accountLocked || storageCorrupt || externalChange) return true;
    const undone = new Set(shoppingVoiceResult?.key === KEY ? shoppingVoiceResult.ids : []);
    for (const item of currentShoppingItems())
      if (undone.has(item.id)) {
        item.done = false;
        delete item.shoppingVoiceChecked;
      }
    shoppingVoiceResult = null;
    save({ skipGoogleTaskSync: true });
    render();
    return true;
  }
  if ('shoppingBack' in d) {
    if (shoppingFromCalendar) {
      section = 'calendar';
      view = 'day';
      date = shoppingFromCalendar;
      plannerMode = null;
    } else if(shoppingSelection.fromMeal){plannerMode='meals';section='goals';}
    else {
      plannerMode = 'forms';
      plannerCategory = null;
      plannerSearch = '';
    }
    render();
    return true;
  }
  if (d.shoppingEdit) {
    shoppingEdit(d.shoppingEdit);
    return true;
  }
  if (d.shoppingClean) {
    shoppingClean(d.shoppingClean);
    return true;
  }
  if ('shoppingSaveLater' in d) {
    if (!accountLocked && !storageCorrupt && !externalChange) shoppingSaveForLater();
    return true;
  }
  if ('shoppingSaved' in d) {
    shoppingSavedLists();
    return true;
  }
  if ('shoppingRetailer' in d) {
    shoppingRetailerPicker(d.shoppingRetailer);
    return true;
  }
  if ('shoppingRetailCopy' in d) {
    void shoppingRetailerCopy(button);
    return true;
  }
  if(d.shoppingPickFavourite){
    const list=savedShoppingLists(state.entries).find(x=>x.id===d.shoppingPickFavourite);if(!list)return true;
    openModal('Shop from '+esc(list.name),'<form id="shopping-favourite-select" data-id="'+esc(list.id)+'"><div class="shopping-favourite-items">'+list.items.map((x,i)=>'<label><input type="checkbox" name="item-'+i+'" checked><span>'+esc(x.title)+(x.shoppingQuantity?' · '+esc(x.shoppingQuantity):'')+'</span></label>').join('')+'</div><button type="submit" class="primary">Add selected items</button></form>');return true;
  }
  if (d.shoppingReuse || d.shoppingForget || d.shoppingConfirmForget) {
    if (accountLocked || storageCorrupt || externalChange) return true;
    const list = savedShoppingLists(state.entries).find(
      (x) => x.id === (d.shoppingReuse || d.shoppingForget || d.shoppingConfirmForget),
    );
    if (!list) return true;
    if (d.shoppingForget) {
      openModal(
        'Delete saved list?',
        `<p>Delete the saved copy of “${esc(list.name)}”? Your current checklist and Calendar stay as they are.</p><div class="modal-footer"><button type="button" class="secondary" data-shopping-saved>Cancel</button><button type="button" class="danger" data-shopping-confirm-forget="${esc(list.id)}">Delete saved list</button></div>`,
      );
      return true;
    }
    if (d.shoppingConfirmForget) {
      delete state.entries[list.key];
      save({ skipGoogleTaskSync: true });
      shoppingSavedLists();
      return true;
    }
    const old = state.settings.shoppingCalendarDate;
    const finishedPastTrip =
      validShoppingDate(old) &&
      old < dateKey(new Date()) &&
      !currentShoppingItems().some((item) => !item.done);
    const added = restoreShoppingList(state, list, id,currentShoppingId());
    if (!currentShoppingId()&&added && finishedPastTrip && state.settings.shoppingCalendarHidden !== true) {
      state.settings.shoppingCalendarHidden = false;
      delete state.settings.shoppingCalendarDate;
    }
    if (added) save({ skipGoogleTaskSync: true });
    shoppingFolds.options = false;
    closeModal();
    render();
    toast(
      added
        ? `Added ${added} ${added === 1 ? 'item' : 'items'} to Shopping List.`
        : 'These items are already on your list.',
    );
    return true;
  }
  if ('shoppingShareNote' in d) {
    if(!accountLocked&&!storageCorrupt&&!externalChange){
      const scope=KEY,listId=currentShoppingId(),key='shopping:share-link:'+(listId||'main'),linked=state.entries[key];
      if(linked){getSharedNotes().openShoppingShare(linked);return true;}
      getSharedNotes().openChecklist(currentShoppingName(),currentShoppingItems().filter(item=>!item.done).map(item=>item.shoppingQuantity?item.title+' · '+item.shoppingQuantity:item.title),{coverPhoto:shoppingCoverPhoto(),day:shoppingDate(),recipes:currentShoppingRecord()?.shoppingSource==='meal'?currentMealShoppingRecipes():[],onCreated:noteId=>{if(scope===KEY&&!accountLocked){state.entries[key]=noteId;save({skipGoogleTaskSync:true});}}});
    }
    return true;
  }
  if ('shoppingCopy' in d) {
    void copyShoppingList();
    return true;
  }
  if (
    ![
      'shoppingRemove',
      'shoppingClear',
      'shoppingUndo',
      'shoppingRedo',
      'shoppingUntick',
      'shoppingClearList',
      'shoppingClearConfirm',
      'shoppingCover',
      'shoppingCoverRemove',
      'shoppingCoverAi',
    ].some((a) => Object.hasOwn(d, a))
  )
    return false;
  if (accountLocked || storageCorrupt || externalChange) return true;
  if ('shoppingCover' in d) {
    editShoppingCover();
    return true;
  }
  if ('shoppingCoverAi' in d) {
    const root = button.closest('[data-shopping-cover-editor]'),
      key = KEY;
    openAIPhotoSource({
      title: 'Create a Shopping List cover',
      isActive: () => !!root?.isConnected && modal.open && KEY === key && !accountLocked,
      onPhoto: ({ jpeg }) => saveShoppingCover(root, null, jpeg),
    });
    return true;
  }
  if ('shoppingCoverRemove' in d) {
    void saveShoppingCover(button.closest('[data-shopping-cover-editor]'));
    return true;
  }
  if ('shoppingUntick' in d) {
    changeShoppingChecklist('untick');
    return true;
  }
  if ('shoppingClearList' in d) {
    const ids = new Set(currentShoppingItems().map((item) => item.id)),
      count = ids.size;
    shoppingClearOffer = count ? { key: KEY,listId:currentShoppingId(), ids } : null;
    if (count)
      openModal(
        'Clear the whole shopping list?',
        `<p>Remove all ${count} ${count === 1 ? 'item' : 'items'} from this checklist, including anything still to buy. Your saved lists, cover photo and planned date stay as they are.</p><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="button" class="primary danger" data-shopping-clear-confirm>Clear list</button></div>`,
      );
    return true;
  }
  if ('shoppingClearConfirm' in d) {
    const offer = shoppingClearOffer;
    shoppingClearOffer = null;
    if (button.closest('dialog') !== modal || !modal.open || offer?.key !== KEY||offer.listId!==currentShoppingId()) return true;
    closeModal();
    changeShoppingChecklist('clear', offer.ids);
    return true;
  }
  if (d.shoppingRemove) {
    const item = currentShoppingItems().find((item) => item.id === d.shoppingRemove);
    if (item) {
      closeModal();
      if(item.shoppingOriginKey){changeShoppingChecklist('clear',new Set([item.id]));}else removeItem('tasks', item);
    }
    return true;
  }
  if ('shoppingClear' in d) changeShoppingChecklist('bought');
  else if ('shoppingUndo' in d) replayShoppingChecklist('undo');
  else if ('shoppingRedo' in d) replayShoppingChecklist('redo');
  return true;
}
document.addEventListener('click',event=>{
  const add=event.target.closest?.('.shopping-add-panel summary');
  if(add&&!add.parentElement.open){const options=document.querySelector('.shopping-options');if(options?.open){options.open=false;shoppingFolds.options=false;}}
});
document.addEventListener('input', (event) => {
  if (event.target.matches('#shopping-add textarea'))
    shoppingDraft = { key: KEY, text: event.target.value };
});
document.addEventListener(
  'toggle',
  (event) => {
    const details = event.target,
      key = details.dataset?.shoppingFold;
    if (key && details.isConnected && Object.hasOwn(shoppingFolds, key))shoppingFolds[key] = details.open;
  },
  true,
);
document.addEventListener('change', (event) => {
  const el = event.target;
  if (el.matches('[data-shopping-cover-file]')) {
    const file = el.files?.[0];
    el.value = '';
    if (file) void saveShoppingCover(el.closest('[data-shopping-cover-editor]'), file);
    return;
  }
  if (
    !el.matches('[data-shopping-check],[data-shopping-group],[data-shopping-store],[data-shopping-hide-bought]') ||
    accountLocked ||
    storageCorrupt ||
    externalChange
  )
    return;
  if(el.matches('[data-shopping-hide-bought]')){state.settings.shoppingHideBought=el.checked;shoppingFolds.options=true;save();render();return;}
  if (el.matches('[data-shopping-store]')) {
    const selected = getShoppingStores().find((store) => store.id === el.value);
    state.settings.shoppingStoreId = selected?.id || '';
    if (selected) state.settings.shoppingByAisle = true;
    shoppingFolds.options = true;
    save();
    render();
    document.querySelector('[data-shopping-store]')?.focus({ preventScroll: true });
    return;
  }
  if (el.matches('[data-shopping-group]')) {
    shoppingFolds.options = true;
    state.settings.shoppingByAisle = el.checked;
    save();
    render();
    document.querySelector('[data-shopping-group]')?.focus({ preventScroll: true });
    return;
  }
  const item = currentShoppingItems().find((item) => item.id === el.dataset.shoppingCheck);
  if (!item) return;
  const wasInList = !item.done;
  const order = [...document.querySelectorAll('.shopping-to-buy [data-shopping-check]')].map(
    (input) => input.dataset.shoppingCheck,
  );
  const pos = order.indexOf(item.id),
    next = order[pos + 1] || order[pos - 1];
  if (shoppingVoiceResult?.key === KEY)
    shoppingVoiceResult.ids = shoppingVoiceResult.ids.filter((id) => id !== item.id);
  const before = structuredClone(item);
  item.done = el.checked;
  delete item.shoppingVoiceChecked;
  recordShoppingEdit('tick', [{ id: item.id, before, after: structuredClone(item) }]);
  save();
  render();
  const toFocus = wasInList && item.done ? next : item.id;
  const wanted = [...document.querySelectorAll('[data-shopping-check]')].find(
    (input) => input.dataset.shoppingCheck === toFocus,
  );
  if (wanted && (!wanted.closest('details') || wanted.closest('details').open))
    wanted.focus({ preventScroll: true });
  else
    document
      .querySelector('.shopping-bought summary,.shopping-add-panel summary')
      ?.focus({ preventScroll: true });
});
function notebookReminder(title, date, time, extra = {}) {
  const zone=extra.reminderTimeZone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  const instant=reminderInstant(date,time,zone);
  const start = new Date(instant??NaN);
  if (!title || title.length > 200) throw Error('Enter a reminder of up to 200 characters.');
  if (
    !(start > new Date())
  )
    throw Error('Choose a date and time in the future.');
  const end = new Date(Date.parse(date+'T'+time+':00Z')+5*60_000),
    endDate = end.toISOString().slice(0,10),
    endTime = end.toISOString().slice(11,16);
  return {
    id: id(),
    title,
    date,
    endDate,
    lastDate: endTime === '00:00' ? date : endDate,
    time,
    endTime,
    notes: '',
    category: 'personal',
    repeat: 'none',
    reminder: '0',
    source: 'notebook-reminder',
    reminderTimeZone:zone,reminderEnabled:true,
    ...extra,
  };
}
const savingsScheduleKinds = Object.freeze({
  application: 'Application deadline',
  expiry: 'Offer expiry',
  renewal: 'Renewal',
  custom: 'Follow up',
});
let savingsScheduleDraft = null;
function openSavingsSchedule(card) {
  if (accountLocked || storageCorrupt || externalChange) {
    toast('Reload or recover the notebook before scheduling.');
    return;
  }
  if (!card || !/^[a-z0-9_-]{1,120}$/i.test(card.id)) return;
  const today = dateKey(new Date()),
    hasExpiry = validShoppingDate(card.expiry) && card.expiry >= today;
  const kind = hasExpiry ? 'expiry' : 'custom';
  savingsScheduleDraft = {
    id: card.id,
    title: String(card.title || 'Savings opportunity').slice(0, 170),
    account: KEY,
    state,
  };
  openModal(
    'Schedule opportunity',
    `<form id="savings-schedule-form"><div class="form-grid">
 <label class="wide">Title<input name="title" required maxlength="200" value="${esc(savingsScheduleKinds[kind] + ': ' + savingsScheduleDraft.title)}"></label>
 <label>Purpose<select name="kind">${Object.entries(savingsScheduleKinds)
   .map(([k, label]) => `<option value="${k}" ${k === kind ? 'selected' : ''}>${label}</option>`)
   .join('')}</select></label>
 <label>Add to<select name="destination"><option value="task">To-Do and Calendar</option><option value="reminder">Calendar reminder</option></select></label>
 <label>Date<input name="date" type="date" required min="${today}" value="${hasExpiry ? card.expiry : today}"></label>
 <label data-savings-schedule-time hidden>Time<input name="time" type="time" value="09:00" disabled></label></div>
 <p class="scratch-note">Calendar reminders alert while Ringbound is open.</p><div id="form-error" class="error-text" role="alert"></div>
 <div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Schedule</button></div></form>`,
  );
  const form = document.querySelector('#savings-schedule-form');
  let suggested = form.elements.title.value;
  form.elements.kind.addEventListener('change', () => {
    const next = (
      savingsScheduleKinds[form.elements.kind.value] +
      ': ' +
      savingsScheduleDraft.title
    ).slice(0, 200);
    if (form.elements.title.value === suggested) form.elements.title.value = next;
    suggested = next;
  });
  form.elements.destination.addEventListener('change', () => {
    const reminder = form.elements.destination.value === 'reminder';
    form.querySelector('[data-savings-schedule-time]').hidden = !reminder;
    form.elements.time.disabled = !reminder;
    form.elements.time.required = reminder;
  });
}
async function submitSavingsSchedule(form, data) {
  const draft = savingsScheduleDraft;
  if (
    !draft ||
    draft.account !== KEY ||
    draft.state !== state ||
    accountLocked ||
    externalChange ||
    storageCorrupt ||
    pendingNotebookPatch
  )
    throw Error('Reload or recover the notebook before scheduling.');
  const title = data.title?.trim();
  if (!title || title.length > 200 || !Object.hasOwn(savingsScheduleKinds, data.kind))
    throw Error('Enter a title and purpose.');
  if (!validShoppingDate(data.date) || data.date < dateKey(new Date()))
    throw Error('Choose today or a future date.');
  if (!['task', 'reminder'].includes(data.destination))
    throw Error('Choose where to schedule this.');
  const recordId = `savings-${draft.id}-${data.date}-${data.kind}`;
  const same = (entry) =>
    entry.id === recordId ||
    (entry.savingsSchedule?.id === draft.id &&
      entry.savingsSchedule?.kind === data.kind &&
      entry.date === data.date);
  if ([...state.tasks, ...state.events].some((entry) => !entry.deleted && same(entry)))
    throw Error('This opportunity is already scheduled for that date and purpose.');
  const collection = data.destination === 'task' ? 'tasks' : 'events';
  const metadata = { savingsSchedule: { id: draft.id, kind: data.kind } };
  const record =
    collection === 'tasks'
      ? {
          id: recordId,
          title,
          date: data.date,
          listId: 'local',
          done: false,
          priority: 'important',
          notes: '',
          ...metadata,
        }
      : notebookReminder(title, data.date, data.time, { id: recordId, ...metadata });
  const button = form.querySelector('[type=submit]');
  if (button.disabled) return;
  button.disabled = true;
  const notebook = state;
  // Edit/restore a previously deleted deterministic ID in place, never append a duplicate.
  const previous = notebook[collection].find((item) => item.id === recordId);
  notebook[collection] = notebook[collection].filter((item) => item.id !== recordId);
  notebook[collection].push(record);
  try {
    save({ skipGoogleTaskSync: true });
    await mirrorQueue;
    if (storageError && state === notebook)
      throw Error('Could not confirm the save. Your draft is still here.');
    if (state !== notebook || KEY !== draft.account || !form.isConnected) return;
    savingsScheduleDraft = null;
    closeModal();
    render();
    toast(collection === 'tasks' ? 'Added to To-Do and Calendar.' : 'Reminder set in Calendar.');
  } catch (err) {
    notebook[collection] = notebook[collection].filter((item) => item !== record);
    if (previous && !notebook[collection].some((item) => item.id === recordId))
      notebook[collection].push(previous);
    throw err;
  } finally {
    button.disabled = false;
  }
}
function reminderQuickForm(title = '', selectedDay = dateKey(new Date()), existing = null, postpone = false) {
  const today = dateKey(new Date()),zone=existing?.reminderTimeZone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
  const occurrence=selectedDay, status=existing?entry(reminderOccurrenceKey(existing.id,occurrence)):'';
  const shownDate=postpone?addDays(occurrence>=today?occurrence:today,1):existing?.date||selectedDay;
  const selectedLink=existing?.reminderLinkedId&&existing?.reminderLinkedType?existing.reminderLinkedType+':'+existing.reminderLinkedId:'';
  const links=[...tasksFor(occurrence).map(t=>({key:'task:'+t.id,label:'Task · '+t.title})),...ritualsFor(occurrence).map(r=>({key:'ritual:'+r.id,label:'Habit · '+r.title})),...eventsFor(occurrence).filter(e=>!isNotebookReminder(e)).map(e=>({key:(e.mealPlannerRecipeId?'meal:':'appointment:')+e.id,label:(e.mealPlannerRecipeId?'Meal · ':'Appointment · ')+e.title}))];
  if(selectedLink&&!links.some(l=>l.key===selectedLink))links.push({key:selectedLink,label:'Existing linked item'});
  const repeat=existing?.repeat||'none',repeatOptions=[['none','Does not repeat'],['daily','Every day'],['weekly','Every week'],['monthly','Every month'],['yearly','Every year']];
  const clockIcon='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/></svg>';
  const dateLabel=postpone?'Move to':'When';
  openModal(
    postpone?'Postpone reminder':existing?'Edit reminder':'Set a reminder',
    `<form id="task-reminder-form" class="reminder-editor" data-id="${esc(existing?.id||'')}" data-occurrence="${esc(occurrence)}" data-zone="${esc(zone)}" data-postpone="${postpone?'yes':'no'}">
      <div class="reminder-editor-content">
        <section class="reminder-editor-card reminder-editor-title"><span class="reminder-editor-badge">${eventIcons('bell')}</span><label><strong>What would you like to remember?</strong><input type="text" name="title" required maxlength="200" placeholder="Something to remember…" value="${esc(existing?.title||title)}"></label></section>
        <section class="reminder-editor-card reminder-editor-when"><h3>${eventIcons('date')} ${dateLabel}</h3>
          <div class="reminder-editor-grid"><label><span>Date</span><input name="date" type="date" required ${existing&&!postpone?'':'min="'+today+'"'} value="${esc(shownDate)}"></label><label><span>${clockIcon} Time</span><input name="time" type="time" required value="${esc(existing?.time||'')}"></label></div>
          <div class="reminder-date-choices" aria-label="Reminder date shortcuts"><button type="button" data-reminder-day="${today}" aria-pressed="${shownDate===today}">Today</button><button type="button" data-reminder-day="${addDays(today,1)}" aria-pressed="${shownDate===addDays(today,1)}">Tomorrow</button></div>
        </section>
        ${postpone?'':`<section class="reminder-editor-card reminder-editor-repeat"><h3>${eventIcons('repeat')} Repeat</h3><label class="reminder-repeat-choice"><span class="sr-only">Repeat frequency</span><select name="repeat">${repeatOptions.map(([v,l])=>`<option value="${v}" ${v===repeat?'selected':''}>${l}</option>`).join('')}</select></label><label class="reminder-until" ${repeat==='none'?'hidden':''}><span>Repeat until <small>optional</small></span><input type="date" name="until" min="${esc(shownDate)}" value="${esc(existing?.until||'')}"></label>${existing&&repeat!=='none'?'<small>Editing changes the repeating series.</small>':''}</section>
        <details class="reminder-editor-extra"><summary>${eventIcons('description')} More options</summary><div class="reminder-editor-grid"><label><span>Notifications</span><select name="reminderEnabled"><option value="on" ${existing?.reminderEnabled!==false?'selected':''}>Notify me</option><option value="off" ${existing?.reminderEnabled===false?'selected':''}>Do not notify</option></select></label><label><span>Category</span><select name="category">${['personal','work','family'].map(c=>`<option value="${c}" ${c===(existing?.category||'personal')?'selected':''}>${c[0].toUpperCase()+c.slice(1)}</option>`).join('')}</select></label><label class="wide"><span>Link to Day item · optional</span><select name="linkedItem"><option value="">None</option>${links.map(l=>`<option value="${esc(l.key)}" ${l.key===selectedLink?'selected':''}>${esc(l.label)}</option>`).join('')}</select></label></div></details>`}
        <p class="reminder-editor-status">${eventIcons('bell')} <span>${reminderPush?.state().active?'Notifications enabled on this device.':'Alerts appear while Ringbound is open.'}<small>${esc(zone)}</small></span></p>
        ${existing&&!postpone?`<div class="reminder-edit-actions"><button type="button" class="secondary" data-reminder-status="${status?'pending':'completed'}" data-id="${esc(existing.id)}" data-event-day="${esc(occurrence)}">${status?'Mark pending':'Mark done'}</button>${status?'':`<button type="button" class="secondary" data-reminder-status="dismissed" data-id="${esc(existing.id)}" data-event-day="${esc(occurrence)}">Dismiss</button>`}<button type="button" class="secondary" data-postpone-reminder="${esc(existing.id)}" data-event-day="${esc(occurrence)}">Postpone</button><button type="button" class="secondary danger" data-delete-event="${esc(existing.id)}" data-event-day="${esc(occurrence)}">Delete</button></div>`:''}
      </div><div id="form-error" class="error-text" role="alert"></div><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">${eventIcons('bell')} ${postpone?'Move reminder':existing?'Save reminder':'Set reminder'}</button></div>
    </form>`,
  );
}
document.addEventListener('click', (event) => {
  const button = event.target.closest?.('#task-reminder-form [data-reminder-day]');
  if (!button) return;
  const form = button.closest('form');
  form.elements.date.value = button.dataset.reminderDay;
  form.elements.date.dispatchEvent(new Event('change', { bubbles: true }));
});
document.addEventListener('change',event=>{
 const input=event.target,form=input.closest?.('#task-reminder-form');if(!form)return;
 if(input.name==='date'){
  form.querySelectorAll('[data-reminder-day]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.reminderDay===input.value)));
  if(form.elements.until)form.elements.until.min=input.value;
 }
 if(input.name==='repeat'){const end=form.querySelector('.reminder-until');if(end)end.hidden=input.value==='none';}
});
function showQuickCapture(shared = null) {
  if (accountLocked || externalChange || storageCorrupt) {
    toast('Notebook needs recovery before a new capture can be saved.');
    return;
  }
  openModal(
    shared?.fromShare ? 'Quick Preview' : 'Quick Notes',
    '<div id="quick-capture-root"></div>',
  );
  const root = document.querySelector('#quick-capture-root');
  const readingDraft=shared?.fromShare?sharedReadingDraft(shared.url,shared.title):null,readingScope=KEY;
  // The explicit handoff only needs the public book link, not a network
  // metadata lookup or any provider credentials.
  const previewPromise = shared?.url&&!readingDraft ? fetchLinkPreview(shared.url) : Promise.resolve(null);
  quickCaptureController = mountQuickCapture({
    root,
    shared,
    scope:KEY,
    standalone: launchQuickCapture,
    dictation,
    toast,
    previewPromise,
    readingDraft,
    onViewReadingRoom:readingDraft?()=>{
      if(KEY!==readingScope||accountLocked||externalChange||storageCorrupt){toast('Notebook changed. Share the book again.');return;}
      launchQuickCapture=false;
      try{sessionStorage.removeItem(shareSessionKey);const u=new URL(location.href);for(const k of ['saveToIdeas','quickCapture','title','text','url','shareIntakeError'])u.searchParams.delete(k);history.replaceState(null,'',u);}catch{}
      openReadingRoom({action:'shared-book',draft:readingDraft,scope:readingScope});
    }:null,
    onViewShopping: () => {
      closeModal();
      openShoppingList();
    },
    onViewNotes: () => {
      closeModal();
      openQuickNotes();
    },
    onClose: () => {
      if (shared?.fromShare) {
        try {
          sessionStorage.removeItem(shareSessionKey);
        } catch {}
        history.replaceState(null, '', location.pathname + location.hash);
      }
      closeModal();
      if (launchQuickCapture) {
        document.body.classList.add('quick-capture-launch');
        document.title = 'Quick Notes closed · Ringbound';
        document.body.insertAdjacentHTML(
          'beforeend',
          '<main class="quick-capture-closed" role="status"><h1>Quick Notes closed</h1><p>You can close this window, or open Ringbound when you are ready.</p><a class="secondary" href="./">Open Ringbound</a></main>',
        );
        window.close();
      } else render();
    },
    onSave: async (capture) => {
      if (accountLocked || externalChange || storageCorrupt)
        throw Error('Notebook changed or needs recovery. Your draft is still here.');
      const noteKey = capture.captureId;
      const safeUrl = normaliseShareUrl(capture.sharedUrl);
      const note = saveCaptureIdea({
        notes: state.notes,
        entries: state.entries,
        capture,
        makeId: id,
        now: new Date().toISOString(),
      });
      state.entries[paperEntry(note.id, 'mode')] = 'text';
      save();
      await mirrorQueue;
      if (safeUrl && previewPromise) {
        previewPromise
          .then((metadata) => {
            if (!metadata) return;
            const saved = state.notes.find((item) => item.id === note.id);
            if (!saved) return;
            saved.previewMetadata = { ...metadata };
            saved.contentType = metadata.contentType;
            saved.source = metadata.source;
            saved.sharedTitle = metadata.title || saved.sharedTitle;
            saved.title = saved.title || saved.sharedTitle;
            save();
          })
          .catch(() => {});
      }
      if (storageError)
        throw Error(
          'The device could not confirm a safe save. Keep this window open and try again.',
        );
      if (capture.image) {
        const file = new File([capture.image], 'Quick note image.jpg', {
          type: 'image/jpeg',
          lastModified: Date.now(),
        });
        await noteMedia.addTo(note.id, file, noteKey, KEY);
        await mirrorQueue;
        if (storageError)
          throw Error(
            'The photo could not be safely saved. Your text and draft are preserved; try again.',
          );
      }
      const target = capture.target;
      if (target && !note.quickCaptureDestination) {
        if (accountLocked || externalChange || storageCorrupt || !state.notes.includes(note))
          throw Error('Notebook changed. Your draft is still here.');
        if (target.kind === 'reminder') {
          state.events.push(
            notebookReminder(target.titles[0], target.date, target.time, { ideaId: note.id }),
          );
        } else if (target.kind === 'shopping') {
          addToShoppingList(target.titles, note.id);
        } else {
          for (const title of target.titles)
            state.tasks.push({
              id: id(),
              title,
              listId: 'local',
              notes: '',
              done: false,
              date: target.date,
              time: target.time,
              priority: 'time',
              ideaId: note.id,
            });
        }
        note.quickCaptureDestination = target.kind;
        save();
        await mirrorQueue;
        if (storageError)
          throw Error('Could not confirm a safe save. Keep this window open and try again.');
      }
      if (target?.kind === 'shopping' && note.quickCaptureDestination === 'shopping')
        return { listId: '1', listTitle: 'Shopping List' };
    },
  });
}
document.addEventListener('click', (event) => {
  const button = event.target.closest(
    '[data-action="quick-capture"],[data-action="quick-capture-organise"],[data-action="idea-organise"],[data-action="idea-add-trip"],[data-action="idea-collection-create"],[data-action="idea-collection-rename"],[data-action="idea-collection-delete"],[data-idea-filter]',
  );
  if (!button) return;
  if (button.dataset.ideaFilter) {
    event.preventDefault();
    event.stopImmediatePropagation();
    ideaCollectionFilter = button.dataset.ideaFilter;
    ideaInboxOpen = true;
    render();
    return;
  }
  if (button.dataset.action === 'idea-add-trip') {
    event.preventDefault();
    event.stopImmediatePropagation();
    getTravelPlanner()
      .addIdea(button.dataset.noteId)
      .catch((err) => toast(err.message));
    return;
  }
  if (
    button.dataset.action === 'idea-organise' ||
    button.dataset.action === 'quick-capture-organise'
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
    const item = state.notes.find((note) => note.id === button.dataset.noteId);
    if (!item) return;
    const options = `<option value="inbox">Quick Notes</option>${(state.collections || []).map((collection) => `<option value="${esc(collection.id)}" ${item.collectionId === collection.id ? 'selected' : ''}>${esc(collection.name)}</option>`).join('')}<option value="new">+ Create a collection</option>`;
    openModal(
      'Organise saved item',
      `<form id="idea-organise" data-note-id="${esc(item.id)}"><label>Move to<select name="collectionId">${options}</select></label><label class="idea-new-collection-name" hidden>Collection name<input name="collectionName" maxlength="60" placeholder="e.g. Japan Holiday"></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save</button></div></form>`,
    );
    const select = document.querySelector('#idea-organise [name=collectionId]'),
      name = document.querySelector('.idea-new-collection-name');
    select.addEventListener('change', () => (name.hidden = select.value !== 'new'));
    return;
  }
  if (button.dataset.action === 'idea-collection-create') {
    event.preventDefault();
    event.stopImmediatePropagation();
    openModal(
      'Create collection',
      `<form id="idea-collection-create"><label>Collection name<input name="name" maxlength="60" required placeholder="e.g. Holiday Ideas"></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Create</button></div></form>`,
    );
    return;
  }
  if (button.dataset.action === 'idea-collection-rename') {
    event.preventDefault();
    event.stopImmediatePropagation();
    const collection = state.collections.find((item) => item.id === button.dataset.collectionId);
    if (!collection) return;
    openModal(
      'Rename collection',
      `<form id="idea-collection-rename" data-collection-id="${esc(collection.id)}"><label>Collection name<input name="name" maxlength="60" required value="${esc(collection.name)}"></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save name</button></div></form>`,
    );
    return;
  }
  if (button.dataset.action === 'idea-collection-delete') {
    event.preventDefault();
    event.stopImmediatePropagation();
    const collection = state.collections.find((item) => item.id === button.dataset.collectionId);
    if (!collection) return;
    confirmAction(
      'Delete collection?',
      `Delete “${collection.name}”? Its items will return to Quick Notes.`,
      () => {
        state.notes
          .filter((item) => item.collectionId === collection.id)
          .forEach((item) => {
            delete item.collectionId;
            item.quickCapture = true;
            item.quickCaptureInbox = true;
          });
        state.collections = state.collections.filter((item) => item.id !== collection.id);
        ideaCollectionFilter = 'inbox';
        save();
        render();
        toast('Collection deleted. Its items are in Quick Notes.');
      },
    );
    return;
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  if (button.dataset.action === 'quick-capture') {
    showQuickCapture();
    return;
  }
  const note = state.notes.find((item) => item.id === button.dataset.noteId);
  if (!note) return;
  note.quickCaptureInbox = false;
  save();
  render();
  toast('Moved to Saved Ideas.');
});
function coverStyle(c = state.settings.cover) {
  const design = coverById(c);
  if (design)
    return `background-image:url('${design.file}');background-size:100% 100%;background-position:center;`;
  if (c !== 'custom' && Number(c) <= 20)
    return `background-image:url('assets/cover-${String(c).padStart(2, '0')}-premium-v3.webp');background-size:cover;background-position:center;`;
  if (c === 'custom')
    return `background-image:url('${state.settings.customCover}');background-size:cover;background-position:${state.settings.coverPosition ?? 50}% center;`;
  if (Number(c) >= 20)
    return `background-image:url('assets/${coverFiles[Number(c) - 20]}.webp');background-size:100% 100%;background-position:center;`;
  const index = Number(c) % 10;
  return `${Number(c) >= 10 ? "--atlas:url('assets/cover-atlas-classic-realistic-v2.webp');background-image:url('assets/cover-atlas-classic-realistic-v2.webp');" : ''}--cover-position:${index % 2 ? 100 : 0}% ${Math.floor(index / 2) * 25}%;`;
}
function coverMaterial(c = state.settings.cover) {
  if (coverById(c)) return coverById(c).material;
  const n = Number(c);
  if ([0, 1, 11, 12, 20, 21, 22, 23, 24, 25, 26, 32, 33, 34, 35, 36, 37, 39].includes(n))
    return 'leather';
  if ([5, 8, 10, 13, 14, 19, 28, 31].includes(n)) return 'cloth';
  if ([16, 18].includes(n)) return 'foil';
  if ([3, 4, 7, 9, 27, 30, 38].includes(n)) return 'gloss';
  if ([2, 6, 15, 29].includes(n)) return 'relief';
  return 'printed';
}
function applyTheme() {
  document.documentElement.style.setProperty('--ink', state.settings.ink);
  document.documentElement.style.setProperty(
    '--hand',
    `'${state.settings.font}', 'Segoe Print', 'Bradley Hand', cursive`,
  );
}
let verdantCalendarDays = new Map();
let calendarTasksPainted = null,
  calendarTaskRepaintPending = false, calendarEventRepaintPending = false, taskInkRepaintPending = false;
function compactWeekTitle(day) {
  const start=monday(day),end=addDays(start,6);
  const sameMonth=start.slice(0,7)===end.slice(0,7);
  const sameYear=start.slice(0,4)===end.slice(0,4);
  const first=sameMonth?formatDate(start,{day:'numeric'}):formatDate(start,{day:'numeric',month:'short',...(!sameYear?{year:'numeric'}:{})});
  return first+(sameMonth?'–':' – ')+formatDate(end,{day:'numeric',month:'short',year:'numeric'});
}
const dayFeatureHelp=installFeatureHelp();
let diaryWasVisible=false,diaryMarkerScope='',diaryMarkerDays=new Set();
function diaryMarker(day){
 if(!(diaryMarkerScope===KEY&&diaryMarkerDays.has(day)))return '';
 return `<button type="button" class="rb-diary-marker" data-action="open-diary-date" data-diary-date="${esc(day)}" aria-label="Open private diary for ${esc(day)}" title="Diary entry">▣</button>`;
}
function loadDiaryMarkers(){
 const owner=KEY;if(diaryMarkerScope===owner)return;diaryMarkerScope=owner;diaryMarkerDays=new Set();
 void import('./diary-vault.js?v=0.4.547').then(({createVaultStorage})=>createVaultStorage(owner).get('calendar-days')).then(days=>{
  if(KEY!==owner||diaryMarkerScope!==owner||!Array.isArray(days))return;
  diaryMarkerDays=new Set(days.filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d)));
  if(!closed&&section==='calendar'&&diaryMarkerDays.size&&!document.activeElement?.matches?.('textarea,input,select'))render();
 }).catch(()=>{});
}
// Full notebook repaints replace the active control. Keep keyboard focus on
// its equivalent, or on the page title after a navigation removes that control.
function keyboardRepaintFocus() {
  const old = document.activeElement;
  if (modal.open || !app.contains(old) || !old.matches('button:focus-visible')) return () => {};
  const keys = ['data-nav-tab-id','data-section','data-mobile-view','data-view','data-month','data-date','data-library-open','data-planner-category','data-action'];
  const key = keys.find(k => old.hasAttribute(k));
  const value = key && old.getAttribute(key);
  return () => {
    if (old.isConnected || modal.open || document.activeElement !== document.body) return;
    const candidates = key ? [...app.querySelectorAll('button['+key+'="'+CSS.escape(value)+'"]')].filter(el=>!el.disabled && el.getClientRects().length && getComputedStyle(el).visibility!=='hidden') : [];
    const target = candidates.length===1 ? candidates[0] : app.querySelector('#notebook-content');
    target?.focus({preventScroll:true});
  };
}
function render() {
 const restoreKeyboardFocus=keyboardRepaintFocus();
 if(!closed||accountLocked||externalChange)ownerProgress.hide();
 const meditationVisible=!closed&&section==='goals'&&plannerMode==='meditation';
 meditationInstance?.setContext(KEY,meditationVisible,!accountLocked&&!externalChange&&!storageCorrupt);
 const readingVisible=!closed&&section==='goals'&&plannerMode==='reading-room';
 readingRoomInstance?.setContext(KEY,readingVisible,!accountLocked&&!externalChange&&!storageCorrupt);
 const nightfallVisible=!closed&&section==='goals'&&plannerMode==='nightfall';
 nightfallInstance?.setContext(KEY,nightfallVisible,!accountLocked&&!externalChange&&!storageCorrupt);
 const diaryVisible=!closed&&section==='goals'&&plannerMode==='diary';
 if(diaryWasVisible&&!diaryVisible&&diaryOwner===KEY)diaryInstance?.leave?.();
 diaryWasVisible=diaryVisible;
 if(!closed&&section==='calendar')loadDiaryMarkers();
  if (closed || section !== 'launchpad') ideaInboxOpen = false;
  dayFeatureHelp.closePage();
  document
    .querySelectorAll('body > .weather-scrim,body > .weather-popover')
    .forEach((el) => el.remove());
  document.body.classList.add('app-ready');
  ideaSizeAbort?.abort();
  clearIdeaSizeTimer();
  ideaSizeDragging = false;
  document.querySelectorAll('[data-idea-size-popover]').forEach((el) => el.remove());
  if (section === 'habits') {
    section = 'calendar';
    view = 'day';
  }
  verdantCalendarDays = !closed && section === 'calendar' ? projectVerdantCalendar(state.entries, dateKey(new Date())) : new Map();
  const openingCalendar = !closed && section === 'calendar' && calendarTasksPainted === null;
  calendarTasksPainted = !closed && section === 'calendar' ? calendarTaskSignature() : null;
  calendarTaskRepaintPending = false;
  calendarEventRepaintPending = false;taskInkRepaintPending = false;
  if (openingCalendar) queueMicrotask(refreshTaskViews);
  if(!closed&&section==='calendar'&&microsoftCalendar.status().connected&&navigator.onLine)queueMicrotask(()=>microsoftCalendar.refresh(year()));
  publishDeskState();
  if (
    shoppingVoiceSession &&
    (!shoppingVoiceAvailable() ||
      shoppingVoiceSession.key !== KEY ||
      !currentShoppingItems().some((item) => !item.done))
  )
    stopShoppingVoice();
  // The notebook can repaint in the background without replacing the open
  // modal field. Keep its recording attached to that same editor.
  if (!modal.open) dictation.dismiss();
  else dictation.dismissWithin(app);
  taskView.capture();
  setupInk.finish?.();
  setupInk.pointerAbort?.abort();
  flushIdeaSave();
  ideaLayerCache.reset();
  inkHold?.cancel();
  inkHold = null;
  if (inkDrawing) {
    saveIdeaInk();
    inkDrawing = null;
  }
  customBuilder.finishDrawing?.();
  for (const finish of simpleInkCleanups.splice(0)) finish();
  const oldPage = document.querySelector('.page-content'),
    oldScroll = oldPage?.scrollTop || 0,
    oldWindow = window.scrollY;
  const sectionScroll = document.querySelector('.section-tabs')?.scrollLeft || 0;
  calendarHighlightCleanup();
  applyTheme();
  if (closed) {
    previousView = '';
    renderCover();
    renderRibbons();
    updateSaveStatus();
    if (hasSharedInvite()) getSharedNotes().openInvite();
    restoreKeyboardFocus();
    return;
  }
  const plannerNavigation =
    section === 'goals'
      ? plannerMode === 'travel'
        ? `travel:${getTravelPlanner().screenKey()}`
        : plannerMode || 'root'
      : '';
  const navigationKey =
    section +
    ':' +
    view +
    ':' +
    date +
    ':' +
    (['notes', 'launchpad'].includes(section) ? noteId : '') +
    ':' +
    plannerNavigation;
  const turn = previousView && previousView !== navigationKey;
  const oldDate = previousView.split(':')[2];
  const backwards = oldDate && date < oldDate;
  const departing = turn ? capturePage(document.querySelector('.book')) : null;
  const titles = {
    calendar:
      view === 'year'
        ? `${year()} at a glance`
        : view === 'month'
          ? `${months[month()]} ${year()}`
          : view === 'week'
            ? `${compactWeekTitle(date)}`
            : formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' }),
    goals: plannerTitle(),
    tasks: 'To do',
    notes: 'Notes & ideas',
    habits: `${months[month()]} habits`,
    reflection: `${months[month()]} reflection`,
    launchpad: 'Notes & Ideas',
  };
  const budgetPage =
    section === 'goals' && plannerPage && entry(`form:${plannerPage}:type`) === 'household-budget';
  const mobileViews = `<nav class="mobile-view-switch" aria-label="Mobile calendar view">${['day', 'week', 'month', 'year'].map((v) => `<button data-mobile-view="${v}" aria-pressed="${section === 'calendar' && view === v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</nav>`;
  const navTabs = navigationTabRecords(),
    selectedCustomTab =
      navTabs.some(
        (tab) =>
          (tab.kind === 'form' && tab.formKey === plannerPage) ||
          (tab.kind === 'tool' && isCurrentToolTab(tab.tool)),
      ) && section === 'goals';
  const orderedTabsMarkup =
    navTabs
      .map((tab) =>
        tab.kind === 'survey'
          ? `<button type="button" class="section-tab mobile-pinned-tab" data-nav-tab-id="${SURVEY_NAV_ID}" data-action="open-survey-studio" data-tab-tone="copper" draggable="true" aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight"><span class="pinned-tab-icon" aria-hidden="true">✓</span><span class="pinned-tab-title">Surveys</span>${navigationTabGrip()}</button>`
          : tab.kind === 'tool'
            ? `<button type="button" class="section-tab mobile-pinned-tab" data-nav-tab-id="${tab.id}" data-planner-choice="${tab.tool}" data-tab-tone="${tab.tone}" draggable="true" aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight" aria-current="${isCurrentToolTab(tab.tool) ? 'page' : 'false'}">${pinnedTabCaption(tab)}${navigationTabGrip()}</button>`
            : tab.kind === 'builtin'
              ? `<button class="section-tab" data-nav-tab-id="${esc(tab.id)}" data-section="${esc(tab.id)}" draggable="true" aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight" aria-current="${section === tab.id && !(tab.id === 'goals' && (plannerPinned || selectedCustomTab)) ? 'page' : 'false'}">${esc(tab.label)}${navigationTabGrip()}</button>`
              : `<button class="section-tab mobile-pinned-tab" data-nav-tab-id="${esc(tab.id)}" data-planner-open="${esc(tab.formKey)}" draggable="true" aria-keyshortcuts="Alt+Shift+ArrowLeft Alt+Shift+ArrowRight" ${tab.tone ? `data-tab-tone="${esc(tab.tone)}"` : ''} aria-current="${section === 'goals' && plannerPage === tab.formKey ? 'page' : 'false'}">${pinnedTabCaption(tab)}${navigationTabGrip()}</button>`,
      )
      .join('') +
    `<button type="button" class="section-tab section-tab-manage" data-action="manage-tabs" aria-label="Manage notebook tabs" title="Add, arrange or hide notebook tabs">${managerIcon('manageTabs')}</button>`;

  app.innerHTML = `<div class="book-shell"><nav class="section-tabs" aria-label="Notebook sections">${orderedTabsMarkup}</nav><button class="bookmark-today" data-action="today" title="Go to today" aria-label="Go to today">TODAY</button><div class="book section-${section} view-${view} ${section==='calendar'&&view==='day'&&!state.ink[dayHighlightLayoutKey()]?.length?'day-compact-mobile':''} ${section === 'goals' && plannerMode ? `planner-mode-${plannerMode}` : ''} ${turn ? 'turning' : ''}" ${section === 'calendar' && view === 'day' ? 'data-day-swipe="true"' : ''}>${section === 'calendar' ? mobileViews : ''}<div class="book-head ${budgetPage ? 'budget-duplicate-heading' : ''} ${section === 'calendar' ? `calendar-page-head calendar-page-head-${view} month-tone-${month() + 1}` : ''}"><div><div class="eyebrow">${section === 'calendar' && view === 'week' ? `Week ${isoWeek(date).week} · ` : ''}Ringbound</div><h1 ${section==='tasks'?'':'id="notebook-content" tabindex="-1"'}>${titles[section]}</h1></div>${section === 'goals' && !budgetPage ? plannerHeaderPin() : ''}${section === 'calendar' ? '<div class="calendar-header-art" aria-hidden="true"><i></i><i></i><i></i></div>' : ''}<div class="date-controls" ${!['calendar', 'habits', 'reflection'].includes(section) ? 'hidden' : ''}><button class="round-button" data-action="prev" aria-label="Previous ${view}">‹</button><select id="year-select" aria-label="Planner year">${Array.from(
    { length: 21 },
    (_, i) => year() - 10 + i,
  )
    .map((y) => `<option ${y === year() ? 'selected' : ''}>${y}</option>`)
    .join(
      '',
    )}</select><button class="round-button" data-action="next" aria-label="Next ${view}">›</button>${section === 'calendar' && view === 'day' ? weatherMarkup() : `<button class="today-button" data-action="today">Today</button>${section === 'calendar' ? (view === 'week' ? weekWeatherMarkup() : '<button class="primary" data-action="add-event">+ Event</button>') : ''}`}</div></div><div class="page-content">${section === 'calendar' && view === 'day' ? dayRitualControls()+(preserveDayInkDisclosure()?verdantCalendarDay(date):'')+(legacyDayHighlightLayout()?ritualSectionMarkup():'') : ''}${section === 'calendar' && view !== 'day' ? (view==='week'?weekHighlightModeMarkup(monday(date)):'')+(view==='week'&&weekHasOriginalHighlights(monday(date))&&!showOriginalWeekHighlights(monday(date))?'':calendarHighlightMarkup()) : ''}${section === 'calendar' ? '<div class="calendar-highlight-surface">' : ''}${renderSection()}${section === 'calendar' ? '<canvas id="calendar-highlight-canvas" aria-label="Calendar highlighter overlay"></canvas></div>' : ''}</div><footer class="page-footer">${section === 'calendar' ? `<div class="view-switch" aria-label="Calendar view">${['year', 'month', 'week', 'day'].map((v) => `<button data-view="${v}" class="${v === view ? 'active' : ''}" aria-pressed="${v === view}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div>` : ''}</footer></div><nav class="month-tabs" aria-label="Months">${months.map((m, i) => `<button class="month-tab ${i === month() ? 'active' : ''}" data-month="${i}" aria-label="${m}">${m.slice(0, 3).toUpperCase()}</button>`).join('')}</nav></div>`;
  const planningHeading=app.querySelector('.planning-guide-heading>h1');
  if(planningHeading){app.querySelector('.book-head h1')?.removeAttribute('id');planningHeading.id='notebook-content';}
  previousView = navigationKey;
  getSharedNotes().afterRender();
  if (shoppingVoiceSession) paintShoppingVoice();
  if (weatherOpen) {
    const weatherButton = document.querySelector('.day-weather');
    const weatherPopover = document.querySelector('.weather-popover');
    const weatherScrim = document.querySelector('.weather-scrim');
    if (weatherScrim) document.body.appendChild(weatherScrim);
    if (weatherPopover) {
      document.body.appendChild(weatherPopover);
      const rect = weatherButton?.getBoundingClientRect();
      if (rect) {
        const width = weatherPopover.getBoundingClientRect().width;
        const height = weatherPopover.getBoundingClientRect().height;
        const left = Math.max(10, Math.min(rect.right - width, window.innerWidth - width - 10));
        const below = rect.bottom + 8;
        weatherPopover.style.left = left + 'px';
        weatherPopover.style.top =
          (below + height <= window.innerHeight - 10
            ? below
            : Math.max(10, rect.top - height - 8)) + 'px';
      }
    }
  }
  if (!turn) {
    const nextPage = document.querySelector('.page-content');
    if (nextPage) nextPage.scrollTop = oldScroll;
    window.scrollTo({ top: oldWindow, behavior: 'instant' });
  }

  if (departing && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    animatePageTurn(document.querySelector('.book'), departing, backwards, swipeTurnProgress);
  swipeTurnProgress = 0;

  document.querySelector('.book-shell')?.insertAdjacentHTML('beforeend', taskWidget.html());
  if (section === 'calendar') setupCalendarHighlight();
  if (section === 'calendar' && view === 'day') setupDayInk();
  if (section === 'tasks') setupTaskNoteInk();
  if (section === 'notes' || section === 'launchpad') setupInk();
  if (
    section === 'goals' &&
    plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'custom'
  )
    customBuilder.mount();
  attachWritingTools(app);
  if(gardenCanRun()){void hydrateGarden();queueGardenSync();}
  const tabs = document.querySelector('.section-tabs');
  if (tabs) tabs.scrollLeft = sectionScroll;
  attachQuickDelete(app);
  fitPriorityFields(app);
  if (section === 'goals' && plannerMode === 'diary' && diaryOwner===KEY) diaryInstance?.bind(app.querySelector('[data-diary]'));
  if(readingVisible){readingRoomInstance?.bind(app.querySelector('[data-reading-room]'));readingPendingAction();}
  if(nightfallVisible)nightfallInstance?.bind(app.querySelector('[data-nightfall]'));
  if(meditationVisible)meditationInstance?.bind(app.querySelector('[data-meditation]'));
  if (section === 'tasks') taskView.restore();
  plannerFilterSaved();
  renderRibbons();
  updateSaveStatus();
  rememberPage();
  restoreKeyboardFocus();
  if(section==='calendar'&&['day','week'].includes(view)){
    const today=dateKey(new Date()),forecastDay=view==='week'&&weatherWeekDays(date).includes(today)?today:date;
    queueMicrotask(()=>{if(!closed&&section==='calendar'&&['day','week'].includes(view))ensureWeatherForDay(forecastDay);});
  }
}
let calendarHighlightEnabled = false,
  calendarHighlightColour = '#f4d36c',
  calendarHighlightCleanup = () => {};
function calendarHighlightMarkup() {
  return `<div class="calendar-highlight-tools"><button type="button" data-action="highlight-toggle" aria-pressed="${calendarHighlightEnabled}" aria-expanded="false" aria-controls="calendar-highlight-picker">${calendarHighlightEnabled ? '✓ Done' : '✎ Highlight'}</button><div id="calendar-highlight-picker" class="calendar-highlight-picker" role="group" aria-label="Highlight options" hidden><div class="highlight-colours">${[
    ['Gold', '#f4d36c'],
    ['Sage', '#91a58f'],
    ['Blue', '#9bb3c9'],
    ['Lavender', '#b5a7c6'],
    ['Rose', '#bf9ba5'],
    ['Tan', '#bea185'],
  ]
    .map(
      ([name, colour]) =>
        `<button type="button" data-highlight-swatch="${colour}" aria-label="${name} highlight" title="${name}" style="--swatch:${colour}"><span aria-hidden="true"></span>${name}</button>`,
    )
    .join(
      '',
    )}</div><div class="highlight-picker-actions"><label>Custom colour <input type="color" data-highlight-colour value="${calendarHighlightColour}" aria-label="Highlight colour"></label><button type="button" data-action="highlight-undo">Undo</button><button type="button" data-action="highlight-redo">Redo</button><button type="button" data-action="highlight-clear">Erase highlights</button></div></div></div>`;
}


const simpleInkCleanups = [];
let inkHold = null;
// Drawing modes are explicit; do not suppress touch or Scribble on text fields.
function inkTouchGuard(canvas, enabled) {
  const guard = event => { if (enabled() && event.cancelable) event.preventDefault(); };
  canvas.addEventListener?.('touchstart', guard, {passive:false});
  canvas.addEventListener?.('touchmove', guard, {passive:false});
}
function fingerDrawingAllowed() {
  if(typeof state.settings.fingerDrawing==='boolean')return state.settings.fingerDrawing;
  // Phones retain their finger-input workflow; tablets default to palm rejection.
  return navigator.maxTouchPoints<=1 || (typeof innerWidth==='number'&&typeof innerHeight==='number'&&Math.min(innerWidth,innerHeight)<600);
}
function acceptsInkPointer(event) {
  if (event.button > 0 || accountLocked || externalChange || storageCorrupt) return false;
  if (event.pointerType === 'pen' || event.pointerType === 'mouse') return true;
  // Explicitly enabled finger drawing remains available; pen-only mode ignores palms.
  return event.pointerType === 'touch' && fingerDrawingAllowed();
}
function mountSimpleInk({canvas,surface,key,getPaths,enabled,newStroke,drawPath=drawInkStroke,getSize=()=>surface.getBoundingClientRect(),onDraw=()=>{},hold=false}) {
  let pointer = null, pointerType=null, active = null, straightener = null, frame = 0, disposed = false;
  let metrics = {width:1,height:1,dpr:1};
  const draw = () => {
    if (disposed || !canvas.isConnected) return;
    const {width,height,dpr} = metrics, ctx=canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    getPaths().forEach(path=>drawPath(ctx,path,width,height));
    onDraw();
  };
  const schedule = () => { if (!frame) frame=requestAnimationFrame(()=>{frame=0;draw();}); };
  const resize = () => {
    const size=getSize(), width=Math.max(1,size.width), height=Math.max(1,size.height), dpr=devicePixelRatio||1;
    const w=Math.max(1,Math.round(width*dpr)), h=Math.max(1,Math.round(height*dpr));
    if (canvas.width!==w) canvas.width=w;
    if (canvas.height!==h) canvas.height=h;
    metrics={width,height,dpr};
    schedule();
  };
  const checkpoint=()=>protectInk(key,getPaths());
  const onSnap=kind=>{canvas.dataset.inkSnapped=kind;toast(kind==='line'?'Line straightened · drag to adjust':'Shape straightened');};
  const samples = e => {
    const rect=canvas.getBoundingClientRect();
    if(straightener?.snapped) straightener.update(eventToInkPoint(e,rect));
    else straightener?.update(appendPointerSamples(active.points,e,rect));
    if(!straightener)appendPointerSamples(active.points,e,rect);
  };
  const finish = (event) => {
    if (pointer===null || (event && event.pointerId!==pointer)) return;
    if(event?.type==='lostpointercapture'&&canvas.hasPointerCapture(pointer))return;
    if (event?.type==='pointerup' && active) samples(event);
    straightener?.cancel();straightener=null;delete canvas.dataset.inkSnapped;
    const id=pointer;pointer=null;pointerType=null;active=null;drawingPointers.delete(id);
    if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    commitProtectedInk(key,getPaths());schedule();
  };
  const observer=new ResizeObserver(resize);
  observer.observe(surface);resize();
  inkTouchGuard(canvas,enabled);
  canvas.onpointerdown = e => {
    if (!enabled() || !acceptsInkPointer(e)) return;
    const point=eventToInkPoint(e,canvas.getBoundingClientRect());if(!point)return;
    if(pointer!==null&&e.pointerType==='pen'&&pointerType==='pen'&&(e.pointerId===pointer||!canvas.hasPointerCapture(pointer)))finish({type:'pointercancel',pointerId:pointer});
    if(pointer!==null){
      // A real pen wins over a tentative finger/palm contact on the same surface.
      if(e.pointerType!=='pen'||pointerType!=='touch')return;
      straightener?.cancel();straightener=null;
      if(getPaths().at(-1)===active)getPaths().pop();
      const previous=pointer;pointer=null;active=null;drawingPointers.delete(previous);
      if(canvas.hasPointerCapture(previous))canvas.releasePointerCapture(previous);
    }
    e.preventDefault();e.stopPropagation();
    pointer=e.pointerId;pointerType=e.pointerType;try{canvas.setPointerCapture(pointer);}catch{}
    active=newStroke(point);
    getPaths().push(active);checkpoint();schedule();
    if(hold){
      const startStroke=active;
      straightener=createHoldStraightener({stroke:startStroke,getSize:()=>metrics,isCurrent:()=>!disposed&&canvas.isConnected&&active===startStroke&&enabled()&&!accountLocked&&!externalChange&&!storageCorrupt,onChange:()=>{checkpoint();schedule();},onSnap});
      straightener.update(active.points[0]);
    }
  };
  canvas.onpointermove = e => {
    if (pointer!==e.pointerId || !active) return;
    e.preventDefault();samples(e);checkpoint();schedule();
  };
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=finish;
  const cleanup=()=>{
    finish();disposed=true;observer.disconnect();
    if(frame)cancelAnimationFrame(frame);frame=0;
    canvas.onpointerdown=canvas.onpointermove=canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=null;
  };
  return {draw:schedule,finish,cleanup};
}

function setupCalendarHighlight() {
  calendarHighlightCleanup();
  const canvas = document.querySelector('#calendar-highlight-canvas'),
    page = canvas?.closest('.calendar-highlight-surface');
  if (!canvas || !page) return;
  if(view==='week'&&weekHasOriginalHighlights(monday(date))&&!showOriginalWeekHighlights(monday(date))){
    canvas.hidden=true;calendarHighlightEnabled=false;setupCalendarHighlight.setEnabled=()=>{};return;
  }
  const key =
    'calendar-highlight:' +
    view +
    ':' +
    (view === 'year'
      ? year()
      : view === 'month'
        ? date.slice(0, 7)
        : view === 'week'
          ? monday(date)
          : date) + (view==='day' && state.settings.dayScheduleMode==='timeline' ? ':timeline' : '');
  let strokes = structuredClone(state.ink[key] || []), redo = [];
  const toolbar=page.parentElement.querySelector('.calendar-highlight-tools');
  if(!toolbar)calendarHighlightEnabled=false;
  const newDayLayout=view==='day'&&!legacyDayHighlightLayout();
  const listeners = new AbortController();
  const drawing=mountSimpleInk({
    canvas,surface:page,key,getPaths:()=>strokes,enabled:()=>Boolean(toolbar)&&calendarHighlightEnabled,
    newStroke:p=>{redo=[];if(newDayLayout&&!legacyDayTasksLayout())state.entries['layout:'+key]='tasks-above';if(view==='week'&&!showOriginalWeekHighlights(monday(date)))state.entries['layout:'+key]='chronological-collapsed-tasks';return {tool:'highlighter',color:calendarHighlightColour,size:17,opacity:.34,points:[p]};},
    // Adapt older calendar {color,points} strokes for display without changing saved records.
    drawPath:(ctx,stroke,width,height)=>drawInkStroke(ctx,{...stroke,tool:'highlighter',opacity:.34,size:17},width,height),
    hold:true
  });
  calendarHighlightCleanup=()=>{drawing.cleanup();listeners.abort();};
  canvas.style.pointerEvents = calendarHighlightEnabled ? 'auto' : 'none';
  canvas.style.touchAction = calendarHighlightEnabled ? 'none' : 'auto';
  // Older day highlights remain visible, without exposing a new drawing control.
  if(!toolbar){setupCalendarHighlight.setEnabled=()=>{};return;}
  const toggle = toolbar.querySelector('[data-action="highlight-toggle"]'),
    picker = toolbar.querySelector('#calendar-highlight-picker');
  const closePicker = () => {
    picker.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  };
  const setEnabled = (enabled) => {
    if (enabled && document.body.classList.contains('day-pencil-mode')) {document.body.classList.remove('day-pencil-mode');setupDayInk.update?.();}
    if (!enabled) drawing.finish();
    calendarHighlightEnabled = enabled;
    canvas.style.pointerEvents = enabled ? 'auto' : 'none';
    canvas.style.touchAction = enabled ? 'none' : 'auto';
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? '✓ Done' : '✎ Highlight';
    closePicker();
  };
  setupCalendarHighlight.setEnabled=setEnabled;
  toolbar.querySelector('[data-action="highlight-undo"]').addEventListener('click', () => {
    drawing.finish();if(!strokes.length)return;
    redo.push(strokes.pop());commitProtectedInk(key,strokes);drawing.draw();
  }, {signal:listeners.signal});
  toolbar.querySelector('[data-action="highlight-redo"]').addEventListener('click', () => {
    drawing.finish();if(!redo.length)return;
    strokes.push(redo.pop());commitProtectedInk(key,strokes);drawing.draw();
  }, {signal:listeners.signal});
  toolbar.querySelector('[data-action="highlight-clear"]').addEventListener('click', () => {
    drawing.finish();if(!strokes.length)return;
    confirmAction('Clear highlights?', 'Remove the highlights on this calendar page? Your calendar entries and notes will be kept.', ()=>{
      snapshot();strokes=[];redo=[];commitProtectedInk(key,strokes);drawing.draw();
    });
  }, {signal:listeners.signal});
  const chooseColour = (colour) => {
    calendarHighlightColour = colour;
    toolbar.querySelector('[data-highlight-colour]').value = colour;
    setEnabled(true);
    toggle.focus({ preventScroll: true });
  };
  toolbar
    .querySelectorAll('[data-highlight-swatch]')
    .forEach((button) =>
      button.addEventListener('click', () => chooseColour(button.dataset.highlightSwatch)),
    );
  toolbar
    .querySelector('[data-highlight-colour]')
    .addEventListener('change', (e) => chooseColour(e.target.value));
  toggle.addEventListener('click', () => {
    if (calendarHighlightEnabled) {
      setEnabled(false);
      return;
    }
    const open = picker.hidden;
    picker.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener(
    'click',
    (e) => {
      if (!toolbar.contains(e.target)) closePicker();
    },
    { signal: listeners.signal },
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !picker.hidden) {
        closePicker();
        toggle.focus({ preventScroll: true });
      }
    },
    { signal: listeners.signal },
  );
}

function setupDayInk() {
  const canvas = document.querySelector('#day-ink-canvas'),
    surface = canvas?.parentElement;
  if (!canvas || !surface) return;
  const key = `day:${date}:ink`, paths=(state.ink[key]||[]).map(normaliseStroke);
  const clearButton=surface.querySelector('[data-clear-day-ink]');
  const toggleButton=surface.querySelector('[data-toggle-day-ink]');
  const enabled=()=>document.body.classList.contains('day-pencil-mode');
  const drawing=mountSimpleInk({canvas,surface,key,getPaths:()=>paths,enabled,
    newStroke:p=>normaliseStroke({tool:'pen',color:state.settings.noteColour||state.settings.ink||'#313a41',size:state.settings.noteSize||3,points:[p]}),
    onDraw:()=>{if(clearButton)clearButton.disabled=!paths.length;},hold:true
  });
  const update=()=>{
    const active=enabled();if(!active)drawing.finish();
    canvas.style.pointerEvents=active?'auto':'none';
    canvas.style.touchAction=active?'none':'auto';
    toggleButton?.setAttribute('aria-pressed',String(active));
  };
  toggleButton?.addEventListener('click',e=>{
    e.preventDefault();e.stopPropagation();
    document.body.classList.toggle('day-pencil-mode');
    if(enabled() && calendarHighlightEnabled)setupCalendarHighlight.setEnabled?.(false);
    update();
    toast(enabled()?'Draw directly on this notes page. Tap the pen again to type.':'Freehand drawing off.');
  });
  simpleInkCleanups.push(drawing.cleanup);update();setupDayInk.update=update;

}

document.addEventListener(
  'click',
  (e) => {
    const button = e.target.closest('[data-action="pencil"]');
    if (
      !button ||
      !/Android/i.test(navigator.userAgent || '') ||
      section !== 'calendar' ||
      view !== 'day'
    )
      return;
    e.preventDefault();
    e.stopImmediatePropagation();
    document.body.classList.toggle('day-pencil-mode');
    if(document.body.classList.contains('day-pencil-mode') && calendarHighlightEnabled)setupCalendarHighlight.setEnabled?.(false);
    setupDayInk.update?.();
    document
      .querySelectorAll('[data-action="pencil"]')
      .forEach((x) =>
        x.setAttribute('aria-pressed', String(document.body.classList.contains('day-pencil-mode'))),
      );
    toast(
      document.body.classList.contains('day-pencil-mode')
        ? 'S Pen handwriting enabled on today’s notes page.'
        : 'S Pen handwriting off.',
    );
  },
  { capture: true },
);
function coverYear() {
  return Number(state.settings.coverYear) || new Date().getFullYear();
}
let ownerTaskSyncResult=null;
const ownerProgress=createOwnerProgressView({
 request:Google.readOwnerProgress,
 active:()=>location.origin===ownerProgressOrigin&&closed&&!accountLocked&&!externalChange&&navigator.onLine?Google.calendarIdentity():'',
 findButton:()=>document.querySelector('[data-owner-progress-open]'),
 isOpen:()=>modal.open&&!!modal.querySelector('[data-owner-progress-content]'),
 localSync:()=>{
  const records=[{time:accountManager?.lastConfirmedSync?.(),source:'Ringbound notebook'},
   {time:state.googleCacheAccount===Google.calendarIdentity()?state.googleUpdatedAt:null,source:'Google Calendar'},
   {time:ownerTaskSyncResult?.identity===Google.taskIdentity()?ownerTaskSyncResult?.time:null,source:'Google Tasks'}];
  return records.filter(r=>r.time&&Number.isFinite(Date.parse(r.time))).sort((a,b)=>Date.parse(b.time)-Date.parse(a.time))[0]||null;
 },
 localAttention:()=>{
  const issues=[];
  if(calendarRefreshFailed)issues.push({id:'local-calendar-sync',title:'Calendar refresh needs attention',service:'google',severity:'warning',explanation:'The most recent Calendar refresh on this device failed.',action:'Check the Google connection in Settings.'});
  if(ownerTaskSyncResult?.identity===Google.taskIdentity()&&ownerTaskSyncResult.failed)issues.push({id:'local-tasks-sync',title:'Google Tasks needs attention',service:'google',severity:'warning',explanation:'The most recent task synchronisation requires review on this device.',action:'Open To-Do or check the Google connection.'});
  const cloud=accountManager?.cloudStatus();
  if(cloud==='Saved locally · cloud retry needed'||cloud==='Saving failed – retry required')issues.push({id:'local-cloud-sync',title:'Notebook cloud retry needed',service:'supabase',severity:'warning',explanation:'Ringbound has saved locally but the notebook cloud check needs to retry.',action:'Review My Account when convenient.'});
  return issues;
 },
 open:()=>openModal('Ringbound Admin','<div class="owner-progress" data-owner-progress-content>Loading your private dashboard…</div>'),
 close:()=>{const root=modal.querySelector('[data-owner-progress-content]');if(root)root.replaceChildren();closeModal();}
});
modal.addEventListener('close',()=>modal.querySelector('[data-owner-progress-content]')?.replaceChildren());
function renderCover() {
  if (!startupReady) return;
  const c = state.settings.cover,artStyle=coverStyle();
  // A tiny public-asset hint allows the next visit to preload the last
  // rendered cover, without reading a large notebook at startup or exposing
  // an uploaded cover. The actual account state always determines the cover.
  try{
    const art=artStyle.match(/url\('(assets\/(?:collection\/)?[a-z0-9-]+\.webp(?:\?v=4)?)'\)/)?.[1];
    if(art){if(localStorage.getItem('unbound-active-cover-art-v1')!==art)localStorage.setItem('unbound-active-cover-art-v1',art);}
    else localStorage.removeItem('unbound-active-cover-art-v1');
  }catch{}
  app.innerHTML = `<div class="cover-scene"><div class="cover-controls"><button class="quiet-button backup-reminder-control" data-action="export-backup" data-backup-reminder hidden title="No cloud backup connected. Export a safety copy of your notebook.">Backup due · Export</button><button type="button" class="owner-progress-control" data-owner-progress-open hidden title="Ringbound Admin" aria-label="Ringbound Admin">${ownerProgressIcon}</button><button class="quiet-button" data-action="gallery">Personalise cover</button></div><div data-material="${coverMaterial()}" data-cover="${c}" ${coverAttributes(readCoverOptions(state.entries))} class="cover-book ${lightCovers.includes(Number(c)) || coverById(c)?.light || c === 'custom' ? 'light' : ''}" ${state.settings.coverInk ? `style="--cover-ink:${state.settings.coverInk}"` : ''}><div class="cover-art" style="${artStyle}"></div><div class="book-binding" aria-hidden="true"><div class="binding-rear"></div><div class="binding-round"></div></div><div class="page-block" aria-hidden="true"></div><div class="cover-light" aria-hidden="true"></div><div class="spine"></div><button id="notebook-content" class="cover-open" data-action="open" aria-label="Open ${coverYear()} planner">${coverInscription({ id: c, owner: state.settings.owner || '', title: state.settings.title || '', year: coverYear(), ink: state.settings.coverInk || '', escape: esc })}</button>${ornaments()}<button class="cover-tab" data-section="calendar">Calendar</button><button class="cover-tab" data-section="goals">Planning Tools</button><button class="cover-tab" data-section="tasks">To-Do List</button><button class="cover-tab cover-tab-quick-notes" data-action="quick-capture">Quick Notes</button><button class="ribbon" data-action="today" aria-label="Open today"><span>Today</span></button></div></div>`;
  if(location.origin===ownerProgressOrigin){app.querySelector("[data-owner-progress-open]")?.addEventListener("click",()=>ownerProgress.show());void ownerProgress.check();}
}
function eventColourStyle(e) {
  return `--event-background:${eventColour(e.title, state.entries)}`;
}
function eventsFor(d) {
  return [
    ...state.events,
    ...state.cachedGoogle.filter((e) =>
      state.settings.selectedCalendars.includes(e.google.calendar),
    ),
    ...projectTripCalendarEvents(state.travel,state.cachedGoogle,state.settings.selectedCalendars),
    ...microsoftCalendar.events(),
  ]
    .filter((e) => eventOnDate(e, d))
    .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
}
function ruled(key, placeholder = 'Write here…', extra = '') {
  return `<textarea class="ruled" data-entry="${esc(key)}" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" ${extra}>${esc(entry(key))}</textarea>`;
}
function tools() {
  return `<div class="write-tools"><button data-action="pencil" title="Write with Apple Pencil or S Pen" aria-label="Pen"><span aria-hidden="true">✎</span><span class="writing-tool-label">Pen</span></button><button data-action="dictate" aria-label="Dictate"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg><span class="writing-tool-label">Dictate</span></button><button data-action="keyboard" aria-label="Type" title="Type"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M5 9h2m3 0h2m3 0h3M5 12h2m3 0h2m3 0h3M6 16h12"/></svg><span class="writing-tool-label">Type</span></button></div>`;
}
function tasksFor(d) {
  return state.tasks.filter((t) => t.date === d && !t.deleted && !t.archived);
}
function ritualsFor(d) {
  return activeRituals(state.habits).filter((r) => isScheduled(r, d));
}
const isNotebookReminder = (e) => e.source === 'notebook-reminder';
const birthdayIcon = () =>
  `<svg class="birthday-cake" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path class="birthday-flame" d="M12 1c-1.6 1.8-2.1 3-.8 4.5 1.1 1 2.7.2 2.8-1.1.1-1.1-.8-2.4-2-3.4Z" fill="#db9b44"/><path d="M12 6v4M4 14v-3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3" stroke="#986341" stroke-width="1.5" fill="#fff4d5" stroke-linecap="round"/><rect x="3" y="14" width="18" height="7" rx="1.7" fill="#d7a399" stroke="#986341" stroke-width="1.4"/><path d="M4 16q3 3 5 0 3 3 6 0 3 3 5 0" fill="none" stroke="#fff4e6" stroke-width="1.3" stroke-linecap="round"/></svg>`;
function birthdayEntryMarkup(e, d) {
  if(e.source==='microsoft-calendar')return '<span class="calendar-outlook-mark" aria-label="Microsoft Calendar">M</span>'+esc(e.title);
  if (!isBirthdayEvent(e) && eventBirthYear(e, state.entries) === null) return esc(e.title);
  const age = birthdayAge(e, d, state.entries);
  return `<span class="birthday-entry">${birthdayIcon()}${age === null ? '' : `<span class="birthday-age" aria-label="Turns ${age}">${age}</span>`}<span class="birthday-title">${esc(e.title)}</span></span>`;
}
function calendarEventAction(e,d){
  if(e.source==='reading-room'&&e.readingBookId)return `data-open-reading-event="${esc(e.id)}" data-event-day="${esc(d)}"`;
  if(e.source==='meditation'&&e.meditationSessionId)return `data-open-meditation-event="${esc(e.id)}" data-event-day="${esc(d)}"`;
  if(e.source==='microsoft-calendar')return `data-open-microsoft-event="${esc(e.id)}" data-event-day="${esc(d)}"`;
  return e.source==='travel-planner'&&e.tripId
    ? `data-open-trip-event="${esc(e.tripId)}" data-event-day="${esc(d)}"`
    : `data-edit-event="${esc(e.id)}" data-event-day="${esc(d)}"`;
}
function calendarChip(e, d, separator = ' ') {
  const label = esc(calendarEventLabel(e, d, state.entries));
  const reminder = isNotebookReminder(e);
  return `<button type="button" class="entry-chip title-coloured ${reminder ? 'calendar-reminder-chip' : ''}" style="${eventColourStyle(e)}" ${calendarEventAction(e,d)} title="${reminder ? 'Reminder: ' : ''}${label}">${reminder ? eventIcons('bell') : ''}${e.time ? esc(e.time) + separator : ''}${birthdayEntryMarkup(e, d)}</button>`;
}
// Day/Week/Month show plants, not a separate full card for every care check.
function verdantCalendarGroups(day) {
  const groups=new Map();
  for(const task of verdantCalendarDays.get(day)||[]){
    if(!groups.has(task.plantId))groups.set(task.plantId,[]);
    groups.get(task.plantId).push(task);
  }
  return [...groups.values()];
}
function verdantCalendarChip(day) {
  const groups=verdantCalendarGroups(day);
  if(!groups.length)return '';
  const label=groups.length+' plant'+(groups.length===1?'':'s')+' to check';
  return `<button type="button" class="entry-chip calendar-verdant-chip" data-date="${day}" aria-label="${esc(label+' on '+formatDate(day,{day:'numeric',month:'long'}))}" title="${esc(groups.map(g=>g[0].plantName+' · '+g.map(t=>t.label).join(', ')).join('; '))}"><span aria-hidden="true">🌿</span> ${label}</button>`;
}
// Render today's projected care checks as native-looking task rows without
// creating task records. Completion and history stay in Plant by Plant.
let verdantTaskGroupScope='',verdantTaskGroupDay='';
function verdantTaskRows(day){
  const checks=verdantCalendarDays.get(day)||[];
  const actionable=day===dateKey(new Date()),allowed=!accountLocked&&!externalChange&&!storageCorrupt;
  if(!checks.length)return '';
  // Only retain a deliberate expansion while reviewing this notebook/day.
  // Navigating to another day, switching accounts or reloading starts folded.
  const prior=document.querySelector('[data-verdant-task-group]');
  const expanded=verdantTaskGroupScope===KEY&&verdantTaskGroupDay===day&&prior?.open;
  verdantTaskGroupScope=KEY;verdantTaskGroupDay=day;
  const rows=checks.map(t=>{
    const attrs=`data-verdant-plant="${esc(t.plantId)}" data-verdant-kind="${esc(t.kind)}" data-verdant-due="${esc(t.due)}"`;
    const label=t.label+' · '+t.plantName;
    const when=t.overdue?'Overdue':actionable?'Today':formatDate(day,{day:'numeric',month:'short'});
    return `<article class="calendar-plant-task" data-verdant-task-row ${attrs}>
      <div class="calendar-plant-task-main">
        <button type="button" class="calendar-plant-task-check" role="checkbox" aria-checked="false" aria-label="Complete care check: ${esc(label)}" title="Mark check completed; no care action recorded" data-verdant-care-action="checked" ${attrs} ${allowed&&actionable?'':'disabled'}></button>
        <button type="button" class="calendar-plant-task-open" data-planner-choice="verdant" data-verdant-open="${esc(t.plantId)}" aria-label="Open plant details: ${esc(label)}"><span aria-hidden="true" class="calendar-plant-task-leaf">🌿</span><span class="calendar-plant-task-title">${esc(label)}</span></button>
        <small class="calendar-plant-task-date">${esc(when)}${t.reminderTime?` <span title="Reminder: ${esc(t.reminderTime)}" aria-label="Reminder: ${esc(t.reminderTime)}">${esc(t.reminderTime)} ${eventIcons('bell')}</span>`:''}</small>
      </div>
      <details class="calendar-plant-task-menu"><summary aria-label="Care options: ${esc(label)}" title="Care options">···</summary><div class="calendar-plant-task-options"><p>${esc(t.tip||'Review this care check.')}</p>${allowed?`<div class="calendar-verdant-actions">${actionable?`<button type="button" data-verdant-care-action="${t.kind==='water'?'watered':'done'}" ${attrs}>${t.kind==='water'?'Watered':'Completed'}</button><button type="button" data-verdant-care-action="checked" ${attrs}>Checked · no action</button><button type="button" data-verdant-care-action="snooze" ${attrs}>Later · 2 days</button><button type="button" data-verdant-care-action="skip" ${attrs}>Skip</button>`:''}<button type="button" data-verdant-care-action="reschedule" ${attrs}>Change date</button></div>`:''}</div></details>
    </article>`;
  }).join('');
  return `<details class="calendar-plant-task-group" data-verdant-task-group ${expanded?'open':''}><summary><span aria-hidden="true" class="calendar-plant-group-leaf">🌿</span><span class="calendar-plant-group-title">Plant care</span>${featureHelpIcon('plant-care')}<small class="calendar-plant-group-count">${checks.length} ${actionable?'due':'planned'}</small><span aria-hidden="true" class="calendar-plant-group-chevron">›</span></summary><div class="calendar-plant-task-rows">${rows}</div></details>`;
}
function verdantCalendarDay(day){
  const groups=verdantCalendarGroups(day);
  if(!groups.length)return '';
  const actionable=day===dateKey(new Date()),allowed=!accountLocked&&!externalChange&&!storageCorrupt;
  let open=false;try{open=localStorage.getItem(KEY+'-plant-care-day-expanded')==='true';}catch{}
  // Keep the plant being reviewed open after a care action saves and rerenders.
  const previous=document.querySelector('[data-garden-calendar-panel]');
  const opened=new Set(previous?.dataset.gardenCalendarDay===day?[...previous.querySelectorAll('[data-verdant-plant-review][open]')].map(el=>el.dataset.verdantPlantReview):[]);
  return `<details class="calendar-verdant-day" data-garden-calendar-panel data-garden-calendar-day="${esc(day)}" ${open?'open':''}><summary><span aria-hidden="true">🌿</span> Plant care ${featureHelpIcon('plant-care')}<small>${groups.length} plant${groups.length===1?'':'s'}</small></summary><div class="calendar-verdant-checks">${groups.map(group=>{
    const plant=group[0],count=group.length,short=group.slice(0,2).map(t=>t.label).join(' · ')+(count>2?' · +'+(count-2):'');
    return `<article class="calendar-verdant-plant"><details data-verdant-plant-review="${esc(plant.plantId)}" ${opened.has(plant.plantId)?'open':''}><summary class="calendar-plant-summary"><span class="calendar-plant-thumb">${gardenPhotoMarkup(plant.photoId,plant.scientific,esc,true)}</span><span class="calendar-plant-caption"><strong>${esc(plant.plantName)}</strong><small>${esc(short)}</small></span><span class="calendar-plant-count">${count} check${count===1?'':'s'}</span><span class="calendar-plant-chevron" aria-hidden="true">›</span></summary><div class="calendar-plant-review"><button type="button" class="calendar-plant-open text-action" data-planner-choice="verdant" data-verdant-open="${esc(plant.plantId)}">Open plant details ↗</button>${group.map(t=>{
      const attrs=`data-verdant-plant="${esc(t.plantId)}" data-verdant-kind="${esc(t.kind)}" data-verdant-due="${esc(t.due)}"`;
      const action=allowed?`<div class="calendar-verdant-actions">${actionable?`<button type="button" data-verdant-care-action="${t.kind==='water'?'watered':'done'}" ${attrs}>${t.kind==='water'?'Watered':'Completed'}</button><button type="button" data-verdant-care-action="checked" ${attrs}>Checked · no action</button><button type="button" data-verdant-care-action="snooze" ${attrs}>Later · 2 days</button><button type="button" data-verdant-care-action="skip" ${attrs}>Skip</button>`:''}<button type="button" data-verdant-care-action="reschedule" ${attrs}>Change date</button></div>`:'';
      return `<details class="calendar-plant-check"><summary>${esc(t.label)}${t.overdue?'<small>Overdue</small>':''}<span aria-hidden="true">›</span></summary><p>${esc(t.tip||'Review this care check.')}</p>${action}</details>`;
    }).join('')}</div></details></article>`;
  }).join('')}</div></details>`;
}
async function completeVerdantCalendarCare(data,button){
  const today=dateKey(new Date());
  if(section!=='calendar'||view!=='day'||(date!==today&&data.verdantCareAction!=='reschedule')||accountLocked||externalChange||storageCorrupt)return;
  const key='verdant:plant:'+data.verdantPlant, scope=KEY;
  const task=(projectVerdantCalendar(state.entries,today).get(date)||[]).find(t=>t.plantId===data.verdantPlant&&t.kind===data.verdantKind&&t.due===data.verdantDue);
  if(!task){toast('This care check has changed.');render();return;}
  const previous=state.entries[key], plant=JSON.parse(previous);
  let nextDate;if(data.verdantCareAction==='reschedule'){nextDate=prompt('Next check date (YYYY-MM-DD)',task.due);if(!nextDate)return;}
  const updated=applyVerdantCareAction(plant,data.verdantKind,data.verdantCareAction,today,{expectedDue:task.due,nextDate});
  if(updated===plant||KEY!==scope||state.entries[key]!==previous){toast('This check has changed or the date is not valid.');return;}
  button.disabled=true;
  try{
    const saved=await saveNotebookPatch({[key]:JSON.stringify(updated)},{},{mirrorFirst:true});
    if(KEY!==scope)return;
    if(saved){queueGardenSync(true);toast('Plant care saved.');render();}
    else toast('Could not confirm the care check was saved.');
  }finally{if(button.isConnected)button.disabled=false;}
}
function calendarMonthRitual(d, rituals) {
  if (!rituals.length) return '';
  const count = `${rituals.length} habit${rituals.length === 1 ? '' : 's'}`;
  return `<button type="button" class="entry-chip calendar-ritual-chip" data-date="${d}" aria-label="${count} on ${esc(formatDate(d, { day: 'numeric', month: 'long' }))}" title="${esc(rituals.map((r) => r.title).join(', '))}"><span aria-hidden="true">🌱</span> ${count}</button>`;
}
function ritualTick(r,d,slot=1) {
  const checked=isOccurrenceComplete(r,d,slot),target=ritualDailyTarget(r,d);
  return `<button type="button" class="ritual-check ${checked?'checked':''}" data-ritual-complete="${esc(r.id)}" data-ritual-day="${d}" data-ritual-slot="${slot}" aria-pressed="${checked}" aria-label="${checked?'Uncheck':'Complete'} ${esc(r.title)} for ${d}${target>1?' · '+slot+' of '+target:''}">${checked?'✓':''}</button>`;
}
function ritualTickList(r,d){
  const target=ritualDailyTarget(r,d);
  return `<div class="ritual-tick-list" role="group" aria-label="${esc(r.title)} repetitions"><small>${ritualCompletedCount(r,d)}/${target} done</small><div class="ritual-tick-grid">${Array.from({length:target},(_,i)=>ritualTick(r,d,i+1)).join('')}</div></div>`;
}
function calendarDisplayPreference(name,value){
  try{
    const key=KEY+'-calendar-display-'+name;
    if(value===undefined)return localStorage.getItem(key)==='1';
    if(value)localStorage.setItem(key,'1');else localStorage.removeItem(key);
  }catch{}
  return false;
}
function calendarWeekTasks(d, original=false) {
  const tasks=tasksFor(d);
  if(!tasks.length)return '';
  const rows=tasks.map(taskRow).join('');
  if(original)return rows;
  const label=esc(formatDate(d,{day:'numeric',month:'long'}));
  return `<details class="week-task-disclosure" data-week-tasks="${esc(d)}" ${calendarDisplayPreference('week-tasks:'+d)?'open':''}><summary aria-label="Tasks on ${label}"><span>Tasks</span><span class="week-task-count">${tasks.length}</span></summary><div class="week-task-items">${rows}</div></details>`;
}
function calendarWeekRituals(d, original=false) {
  const rituals = ritualsFor(d);
  if (!rituals.length) return '';
  const label=esc(formatDate(d,{day:'numeric',month:'long'}));
  const rows=rituals.map(r=>{
     const multiple=ritualDailyTarget(r,d)>1;
     return `<div class="week-ritual-row ${multiple?'multi-ritual':''}">${multiple?'':ritualTick(r,d)}<button type="button" class="ritual-title" data-edit-ritual="${esc(r.id)}">${esc(r.title)}</button>${multiple?ritualTickList(r,d):''}</div>`;
  }).join('');
  // Retain the original geometry when explicitly reviewing historical ink.
  if(original)return `<div class="week-rituals" aria-label="Habits on ${label}">${rows}</div>`;
  return `<details class="week-rituals week-ritual-disclosure" data-week-rituals="${esc(d)}" ${calendarDisplayPreference('week-rituals:'+d)?'open':''}><summary aria-label="Habits on ${label}"><span>Habits</span><span class="week-ritual-count">${rituals.length}</span></summary><div class="week-ritual-items">${rows}</div></details>`;
}
async function showCalendarTaskSyncCheck() {
  const day = date,
    account = Accounts.user?.id,
    notebook = state;
  const version =
    new URL(document.querySelector('script[src*="app.js"]')?.src || location.href).searchParams.get(
      'v',
    ) || 'unknown';
  const count = (tasks) => {
    const visible = tasks.filter((t) => t?.date === day && !t.deleted && !t.archived);
    const google = visible.filter((t) => t.googleTask?.id).length;
    return `${visible.length} (${google} Google-linked, ${visible.length - google} notebook)`;
  };
  openModal(
    'Calendar task sync check',
    `<p class="scratch-note">Read-only check for ${esc(formatDate(day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}. The report contains counts, not task names, notes or email addresses.</p><textarea id="calendar-task-sync-report" rows="11" readonly data-no-writing-tools aria-label="Calendar task sync report"></textarea><p id="calendar-task-sync-copy-status" role="status"></p><div class="modal-footer"><button type="button" class="secondary" data-action="open-account-settings">Back to My Account</button><button type="button" class="secondary" data-action="close-modal">Close</button><button type="button" class="primary" id="calendar-task-sync-copy" disabled>Copy report</button></div>`,
  );
  const report = document.querySelector('#calendar-task-sync-report'),
    copy = document.querySelector('#calendar-task-sync-copy'),
    notice = document.querySelector('#calendar-task-sync-copy-status');
  report.value = 'Checking…';
  let accountCode = account ? 'Unavailable' : 'Not signed in',
    cloudRevision = '—',
    cloudCount = 'Not checked',
    cloudBlocked = false;
  if (account && Accounts.client && !accountLocked) {
    try {
      const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode('unbound-task-sync:' + account),
      );
      accountCode = Array.from(new Uint8Array(digest).slice(0, 4), (n) =>
        n.toString(16).padStart(2, '0'),
      ).join('');
    } catch {}
    if (navigator.onLine) {
      try {
        const rows = await Accounts.result(
          Accounts.client.from('notebooks').select('revision,tasks:data->tasks').limit(1),
        );
        if (!rows?.[0]) cloudCount = 'No cloud notebook found';
        else if (Array.isArray(rows[0].tasks)) {
          cloudCount = count(rows[0].tasks);
          cloudRevision = Number(rows[0].revision) || '—';
        } else cloudCount = 'Cloud task count unavailable';
      } catch {
        cloudCount = 'Cloud read failed';
        cloudBlocked = true;
      }
    } else cloudCount = 'Offline; not checked';
  }
  if (
    !report.isConnected ||
    !modal.open ||
    account !== Accounts.user?.id ||
    notebook !== state ||
    accountLocked
  )
    return;
  const status = storageCorrupt
    ? 'Notebook recovery needed'
    : storageError
      ? 'Device save failed'
      : externalChange
        ? 'Different tab updated the notebook'
        : !navigator.onLine
          ? 'Offline'
          : account
            ? accountManager?.cloudStatus() || 'Checking cloud'
            : 'Device-only notebook';
  report.value = [
    `Calendar task sync · ${day}`,
    `Site: ${location.host} · app ${version}`,
    `Notebook account code: ${accountCode}`,
    `This device: ${count(notebook.tasks)} · revision ${notebook._cloud?.revision || '—'}`,
    `Cloud notebook: ${cloudCount} · revision ${cloudRevision}`,
    `Notebook sync: ${status}`,
    `Cookbook recipes: device ${mealPlanner.recipeCount()} · last confirmed ${mealPlanner.confirmedRecipeCount(notebook._cloud)}`,
    `Notebook sync stage: ${accountManager?.syncStage() || 'not checked'}`,
    `Google Tasks: ${Google.tasksConnected() ? (taskSyncStatus === 'Google Tasks synchronised' ? 'Connected and checked' : 'Connected; check not confirmed') : 'Not connected on this device'}`,
  ].join('\n');
  if (cloudBlocked)
    notice.textContent = 'Cloud could not be checked; the device counts are still useful.';
  copy.disabled = false;
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(report.value);
      notice.textContent = 'Report copied.';
    } catch {
      report.focus();
      report.select();
      notice.textContent = 'Select and copy the report manually.';
    }
  };
}
function taskRow(t) {
 const children=state.tasks.filter(c=>!c.deleted&&(c.parentId===t.id||t.googleTask?.id&&c.parentId===t.googleTask.id)&&(c.listId||'local')===(t.listId||'local'));
 return `<div class="task-row unified-day-task-row ${t.done?'done':''}"><input type="checkbox" data-task-check="${esc(t.id)}" aria-label="Complete ${esc(t.title)}" ${t.done?'checked':''}><button class="task-name" data-edit-task="${esc(t.id)}">${t.parentId?'<span class="task-structure-mark" aria-label="Subtask">↳</span> ':''}${esc(t.title)}</button>${t.time?`<span class="task-meta task-clock-meta" title="Task time">${eventIcons('clock')} ${esc(t.time)}</span>`:''}${children.length?`<span class="task-structure-mark" title="${children.length} subtasks">↳${children.length}</span>`:''}${t.taskRepeat&&!t.done?`<span class="task-structure-mark" title="Repeating task" aria-label="Repeating task">↻</span>`:''}${taskReminderValue(t)!==null&&!t.done&&t.date&&t.time?`<span class="task-bell-mark" title="Reminder set" aria-label="Reminder set">${eventIcons('bell')}</span>`:''}<button class="move-task" data-move-task="${esc(t.id)}" aria-label="Reschedule ${esc(t.title)}" title="Move to another date">↗</button></div>`;
}
function legacyReminderTaskRow(e,day){
 const status=entry(reminderOccurrenceKey(e.id,day)),completed=status==='completed',handled=completed||status==='dismissed';
 const action=handled?'pending':'completed',label=handled?'Mark pending':'Mark done';
 return `<div class="task-row unified-day-task-row calendar-reminder-row legacy-reminder-task ${handled?'done':''}" data-legacy-reminder-row="${esc(e.id)}"><button type="button" class="legacy-reminder-check" data-reminder-status="${action}" data-id="${esc(e.id)}" data-event-day="${esc(day)}" aria-pressed="${handled}" aria-label="${esc(label+' '+e.title)}">${handled?'✓':''}</button><button class="task-name" ${calendarEventAction(e,day)} title="${esc(e.title)}">${esc(e.title)}</button>${e.time?`<span class="task-meta task-clock-meta">${eventIcons('clock')} ${esc(e.time)}</span>`:''}${status?`<small class="reminder-occurrence-status">${completed?'Done':'Dismissed'}</small>`:e.reminderEnabled===false?'<small class="reminder-occurrence-status">Notifications off</small>':`<span class="task-bell-mark" aria-label="Reminder set" title="Reminder set">${eventIcons('bell')}</span>`}</div>`;
}
function miniMonth(y, m) {
  return `<section class="mini-month month-tone-${m + 1}" aria-label="${months[m]} ${y}"><h2><button data-month="${m}" aria-label="Open ${months[m]} ${y}">${months[m]}</button></h2><table><thead><tr>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => `<th class="${i > 4 ? 'weekend' : ''}">${d}</th>`).join('')}</tr></thead><tbody>${Array.from(
    { length: 6 },
    (_, w) =>
      `<tr>${monthCells(y, m)
        .slice(w * 7, w * 7 + 7)
        .map((d) => {
          if (parseDate(d).getMonth() !== m) return '<td></td>';
          const dayEvents = eventsFor(d),
            birthdays = dayEvents.filter(isBirthdayEvent),
            hasEvent = dayEvents.length > 0,
            hasTask = tasksFor(d).some((t) => !t.done),
            hasPlantCare = verdantCalendarDays.has(d);
          return `<td><button data-date="${d}" class="${d === TODAY ? 'today' : ''} ${hasEvent ? 'has-event' : ''} ${hasTask || hasPlantCare ? 'has-task' : ''}" aria-label="${formatDate(d, { day: 'numeric', month: 'long', year: 'numeric' })}${hasEvent ? ', event' : ''}${hasTask ? ', task' : ''}${hasPlantCare ? ', plant care' : ''}${birthdays.length ? ', ' + esc(birthdays.map((b) => calendarEventLabel(b, d, state.entries)).join(', ')) : ''}">${parseDate(d).getDate()}${birthdays.length ? birthdayIcon() : ''}</button></td>`;
        })
        .join('')}</tr>`,
  ).join('')}</tbody></table></section>`;
}
const googleTaskSync = createTaskSync({
  api: Google.tasksApi,
  identity: Google.taskIdentity,
  getState: () => state,
  active: () => !accountLocked && !externalChange && !storageCorrupt && Google.tasksConnected(),
  persist: async () => {
    taskSyncSaving = true;
    try {
      save();
      await mirrorQueue;
      if (storageError) throw Error('Save a recovery copy before syncing Google Tasks.');
    } finally {
      taskSyncSaving = false;
    }
  },
  status: (message) => {
    taskSyncStatus = message;
    const identity=Google.taskIdentity();
    if(identity&&message==='Google Tasks synchronised')ownerTaskSyncResult={identity,time:new Date().toISOString(),failed:false};
    else if(identity&&message!=='Checking Google Tasks…')ownerTaskSyncResult={identity,time:ownerTaskSyncResult?.identity===identity?ownerTaskSyncResult.time:null,failed:true};
  },
  device: () => deviceId,
});
// Calendar shares the notebook task records, not a separate copy of Google events.
function calendarTaskSignature() {
  const first =
    view === 'day'
      ? date
      : view === 'week'
        ? monday(date)
        : view === 'month'
          ? monthCells(year(), month())[0]
          : date.slice(0, 4) + '-01-01';
  const last =
    view === 'day'
      ? date
      : view === 'week'
        ? addDays(first, 6)
        : view === 'month'
          ? monthCells(year(), month()).at(-1)
          : date.slice(0, 4) + '-12-31';
  return JSON.stringify(
    state.tasks
      .filter((t) => !t.deleted && t.date >= first && t.date <= last)
      .map((t) => [t.id, t.date, t.title, Boolean(t.done)]),
  );
}
function repaintCalendarTasks() {
  if (
    !startupReady ||
    closed ||
    !['calendar','tasks'].includes(section) ||
    accountLocked ||
    externalChange ||
    storageCorrupt ||
    modal.open ||
    inkDrawing ||
    drawingPointers.size ||
    document.activeElement?.matches(
      'input:not([type=checkbox]),textarea,select,[contenteditable=true]',
    )
  )
    return;
  if(section==='tasks'){if(taskInkRepaintPending){taskInkRepaintPending=false;render();}return;}
  const needsEvents=calendarEventRepaintPending;
  calendarTaskRepaintPending = false;calendarEventRepaintPending = false;
  if (needsEvents || calendarTasksPainted !== calendarTaskSignature()) render();
}
let calendarTaskPaintTimer;
function queueCalendarTaskRepaint() {
  if (!calendarTaskRepaintPending&&!calendarEventRepaintPending&&!taskInkRepaintPending) return;
  clearTimeout(calendarTaskPaintTimer);
  calendarTaskPaintTimer = setTimeout(repaintCalendarTasks, 0);
}
document.addEventListener('focusout', queueCalendarTaskRepaint);
document.addEventListener('pointerup', queueCalendarTaskRepaint);
document.addEventListener('pointercancel', queueCalendarTaskRepaint);
document.addEventListener('lostpointercapture', queueCalendarTaskRepaint);
modal.addEventListener('close', queueCalendarTaskRepaint);
async function syncTasks() {
  if (googleTaskSync.busy) return;
  if (!Google.tasksConnected()) throw Error('Reconnect Google in Settings and allow Tasks access.');
  try {
    await googleTaskSync.sync();
  } finally {
    if (accountManager?.cloudStatus() === 'Changes waiting for editor') accountManager.check();
    if (!closed && section === 'calendar') {
      calendarTaskRepaintPending = true;
      queueCalendarTaskRepaint();
    }
  }
  taskWidget.refresh();
  if (
    section === 'tasks' &&
    !modal.open &&
    !document.activeElement?.matches('input,textarea,select,[contenteditable=true]') &&
    !document.querySelector('.task-ribbon-scroll:active')
  ) {
    if(drawingPointers.size){taskInkRepaintPending=true;queueCalendarTaskRepaint();}
    else render();
  }
}
function refreshTaskViews() {
  if (!navigator.onLine || accountLocked) return;
  if (Accounts.user) accountManager?.check();
  if (Google.tasksConnected())
    syncTasks().catch((e) => {
      taskSyncStatus = e.message;
    });
  else if (Accounts.user) restoreAccountGoogle();
}
const taskWidget = createTaskWidget({
  getState: () => state,
  save,
  render,
  esc,
  today: () => dateKey(new Date()),
  openTasks: () => {
    section = 'tasks';
    taskView.enter();
    render();
    refreshTaskViews();
  },
});
const taskView = createTaskView({
  getState: () => state,
  save,
  render,
  esc,
  today: () => dateKey(new Date()),
  addDays,
  openModal,
  closeModal,
  taskForm,
  tools,
  toast,
  connection: () =>
    Google.tasksConnected() ? taskSyncStatus : 'Reconnect Google in Settings to synchronise Tasks',
  syncTasks,
  recheckHidden: (ids) => googleTaskSync.recheckHidden(ids),
  identity: Google.taskIdentity,
  notebookIdentity: () => KEY,
  blocked: () => accountLocked || externalChange || storageCorrupt,
  device: () => deviceId,
});
function narratedPageShell(kind,title,content){
 return `<section class="todo-guide-sheet page-guide-sheet ${kind}-guide-sheet" data-${kind}-guide-sheet><div class="todo-guide-heading ${kind}-guide-heading">${kind==='planning'?`<h1 tabindex="-1">${title}</h1>`:`<strong>${title}</strong>`}${featureHelpIcon(kind+'-guide','todo-guide-link page-guide-link',{inline:true,label:'Guide & narration'})}</div><div class="todo-guide-help-slot" data-${kind}-help-slot hidden></div>${content}</section>`;
}
function renderSection() {
  if (section === 'calendar') {
    if (view === 'year')
      return `<section class="year-overview" aria-label="${year()} calendar"><div class="year-grid">${months.map((_, m) => miniMonth(year(), m)).join('')}</div></section>`;
    if (view === 'month') return renderMonth();
    if (view === 'week') return renderWeek();
    return renderDay();
  }
  if (section === 'tasks') return `<section class="todo-guide-sheet" data-todo-guide-sheet><div class="todo-guide-heading"><h1 id="notebook-content" tabindex="-1">To-Do List</h1>${featureHelpIcon('todo-guide','todo-guide-link',{inline:true,label:'Guide & narration'})}</div><div class="todo-guide-help-slot" data-todo-help-slot hidden></div>${taskView.html()}</section>`;
  if (section === 'goals') {const content=renderPlanner();return content.startsWith('<div class="planner-hub planner-explore planner-library">')?narratedPageShell('planning','Planning Tools',content):content;}
  if (section === 'notes') {
    section = 'launchpad';
    return narratedPageShell('notes','Capture a thought',renderLaunchpad());
  }
  if (section === 'launchpad') return narratedPageShell('notes','Capture a thought',renderLaunchpad());
  return `<div style="display:flex;justify-content:flex-end;margin-bottom:15px">${tools()}</div><div class="reflection-grid">${[
    ['personal', 'Personal goals'],
    ['work', 'Work & study goals'],
    ['well', 'What went well?'],
    ['improve', 'What could I improve?'],
    ['learn', 'What did I learn?'],
    ['grateful', 'What am I grateful for?'],
  ]
    .map(
      ([k, t]) =>
        `<section><h2>${t}</h2>${ruled(`reflection:${year()}:${month()}:${k}`, t)}</section>`,
    )
    .join('')}</div>`;
}
function renderMonth() {
  const cells = monthCells(year(), month()),showRituals=calendarDisplayPreference('month-rituals');
  return `<section class="month-overview month-tone-${month() + 1}"><div class="month-display-controls"><div class="month-sync" data-calendar-freshness>${esc(calendarFreshness()||'Google Calendar · set up in Settings')}</div><label class="month-ritual-toggle"><input type="checkbox" data-month-rituals ${showRituals?'checked':''}> Show habits</label></div><div class="month-calendar-wrap"><table class="calendar-table"><thead><tr><th class="week-number"></th>${['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => `<th class="${i > 4 ? 'weekend' : ''}">${d.slice(0, 3).toUpperCase()}</th>`).join('')}</tr></thead><tbody>${Array.from(
    { length: 6 },
    (_, w) =>
      `<tr><td class="week-number"><button data-week="${cells[w * 7]}" aria-label="Open week ${isoWeek(cells[w * 7]).week}">${isoWeek(cells[w * 7]).week}</button></td>${cells
        .slice(w * 7, w * 7 + 7)
        .map((d) => {
          const e = eventsFor(d),
            t = tasksFor(d).filter((t) => !t.done),
            r = showRituals?ritualsFor(d):[],
            outside = parseDate(d).getMonth() !== month();
          return `<td><div class="day-cell ${outside ? 'outside' : ''} ${d === TODAY ? 'is-today' : ''}" data-day-cell="${d}" role="button" tabindex="0" aria-label="Open ${formatDate(d, { day: 'numeric', month: 'long' })}"><span class="day-number"><span>${parseDate(d).getDate()}</span>${diaryMarker(d)}</span>${shoppingCalendarChips(d)}${e
            .slice(0, 2)
            .map((e) => calendarChip(e, d))
            .join('')}${t
            .slice(0, 1)
            .map(
              (t) =>
                `<button class="entry-chip task" data-edit-task="${t.id}">□ ${esc(t.title)}</button>`,
            )
            .join(
              '',
            )}${calendarMonthRitual(d, r)}${verdantCalendarChip(d)}${e.length + t.length > Math.min(e.length, 2) + Math.min(t.length, 1) ? `<span class="more-count">+${e.length + t.length - Math.min(e.length, 2) - Math.min(t.length, 1)} more</span>` : ''}</div></td>`;
        })
        .join('')}</tr>`,
  ).join('')}</tbody></table></div></section>`;
}
// Annotations written on the old column-first arrangement cannot safely
// be overlaid on reordered dates. Keep their original geometry available
// without changing the date-bound ink data or deleting a single stroke.
const originalWeekHighlights=new Set();
function weekHasOriginalHighlights(start){
 const key='calendar-highlight:week:'+start;
 return Boolean(state.ink[key]?.length&&entry('layout:'+key)!=='chronological-collapsed-tasks');
}
const showOriginalWeekHighlights=start=>weekHasOriginalHighlights(start)&&originalWeekHighlights.has(KEY+':'+start);
function legacyWeekHighlightLayout(start){
 return showOriginalWeekHighlights(start)&&!['compact-events','chronological-events'].includes(entry('layout:calendar-highlight:week:'+start));
}
function weekHighlightModeMarkup(start){
 if(!weekHasOriginalHighlights(start))return '';
 const original=showOriginalWeekHighlights(start);
 return `<div class="week-highlight-mode"><button type="button" class="text-action" data-action="toggle-week-highlight-layout">${original?'Monday–Sunday layout':'Show original highlights'}</button><small>${original?'Original layout keeps your saved marks aligned.':'Your previous highlights are kept in the original layout.'}</small></div>`;
}
function renderWeek() {
  const start = monday(date),
    end = addDays(start, 6),
    days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const original=showOriginalWeekHighlights(start),originalColumnOrder=original&&entry('layout:calendar-highlight:week:'+start)!=='chronological-events',ordering=originalColumnOrder?[0,3,1,4,2,5,6]:[0,1,2,3,4,5,6];
  return `<section class="calendar-period week-period month-tone-${month() + 1}"><div class="weekly-grid ${originalColumnOrder?'original-week-order':'chronological-week-order'}">${ordering
    .map((i) => {
      const d = days[i],
        events = eventsFor(d);
      return `<section class="week-day ${d === TODAY ? 'is-current-day' : ''}"><div class="week-day-title ${d === TODAY ? 'is-today' : ''}"><button data-date="${d}">${formatDate(d, { weekday: 'long' })}</button><span class="day-count">${parseDate(d).getDate()} ${parseDate(d).getMonth() !== month() ? months[parseDate(d).getMonth()].slice(0, 3) : ''}${diaryMarker(d)}</span></div>${shoppingCalendarChips(d)}${events.map((e) => legacyWeekHighlightLayout(start) ? calendarChip(e,d,' · ') : '<div class="week-event-row">'+calendarChip(e,d,' · ')+'</div>').join('')}${calendarWeekTasks(d,original)}${calendarWeekRituals(d,originalColumnOrder)}${verdantCalendarChip(d)}${ruled(`day:${d}:notes`, `Notes for ${formatDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}`)}</section>`;
    })
    .join(
      '',
    )}<section class="week-day week-notes"><h2 class="small-heading">This week</h2>${ruled(`week:${start}:notes`, 'A thought for the week')}</section></div></section>`;
}
const dayHighlightLayoutKey=()=> 'calendar-highlight:day:'+date+(state.settings.dayScheduleMode==='timeline'?':timeline':'');
const legacyDayTasksLayout=()=>Boolean(state.ink[dayHighlightLayoutKey()]?.length&&entry('layout:'+dayHighlightLayoutKey())!=='tasks-above');
const legacyDayHighlightLayout=()=>Boolean(state.ink[dayHighlightLayoutKey()]?.length&&!['rituals-above','tasks-above'].includes(entry('layout:'+dayHighlightLayoutKey())));
function legacyRitualGeometry(){
 if(!legacyDayHighlightLayout())return '';
 return ritualSectionMarkup().replace('<section class="','<section inert aria-hidden="true" style="visibility:hidden;pointer-events:none" class="legacy-ritual-geometry ');
}
function ritualSectionMarkup() {
  const rituals = activeRituals(state.habits),
    scheduled = ritualsFor(date),
    done = scheduled.reduce((n,r)=>n+ritualCompletedCount(r,date),0),
    target = scheduled.reduce((n,r)=>n+ritualDailyTarget(r,date),0),
    collapsed = autoDaySectionCollapsed('rituals',scheduled.length,!!state.settings.ritualsCollapsed);
  if (!rituals.length) {
    if (state.settings.ritualEmptyHidden) return `<section class="daily-rituals empty-rituals"><header class="day-action-heading"><div class="day-action-heading-main"><span class="ritual-plant">🌱</span><strong>Daily Habits</strong><span class="ritual-count"></span></div><button type="button" class="day-add-action day-add-ritual" data-action="add-ritual" aria-label="Add a Habit">+ Habit</button></header></section>`;
    return `<section class="daily-rituals empty-rituals${collapsed?' is-collapsed':''}"><header class="day-action-heading" data-day-section-header><div class="day-action-heading-main">${dayCollapseButton('toggle-rituals','Daily Habits',collapsed,'day-empty-ritual-add')}<span class="ritual-plant">🌱</span><strong>Daily Habits</strong>${featureHelpIcon('rituals')}<span class="ritual-count"></span><button class="ritual-hide" data-action="hide-ritual-empty" aria-label="Hide Daily Habits introduction">×</button></div><button id="day-empty-ritual-add" type="button" class="day-add-action day-add-ritual" data-action="add-ritual" aria-label="Add a Habit">+ Habit</button></header></section>`;
  }
  return `<section class="daily-rituals ${collapsed ? 'is-collapsed' : ''}"><header class="day-action-heading" data-day-section-header><div class="day-action-heading-main"><button class="ritual-collapse" data-day-section-toggle data-action="toggle-rituals" aria-expanded="${!collapsed}" aria-label="${collapsed ? 'Expand' : 'Collapse'} Daily Habits">${collapsed ? '›' : '⌄'}</button><span class="ritual-plant">🌱</span><strong>Daily Habits</strong>${featureHelpIcon('rituals')}<span class="ritual-header-status"><span class="ritual-count">${done} of ${target}</span><button type="button" class="ritual-insights-button" data-ritual-progress="all" aria-label="View habit progress" title="See weekly, monthly and long-term progress"><span aria-hidden="true">▥</span></button></span></div><button type="button" class="day-add-action day-add-ritual" data-action="add-ritual" aria-label="Add a Habit" title="Add a Habit">+ Habit</button></header>${
    collapsed
      ? ''
      : `<div class="ritual-list">${
          scheduled
            .map((r) => {
              const multiple = ritualDailyTarget(r,date)>1,
                weekStart = monday(date),
                week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
                prog = ritualProgress(r, week[0], week[6]);
              return `<article class="ritual-row ${multiple?'multi-ritual':''}">${multiple?'':ritualTick(r,date)}<button class="ritual-title" data-edit-ritual="${esc(r.id)}">${esc(r.title)}${r.reminderTime&&!isComplete(r,date)&&!preserveDayInkDisclosure()?` <span class="ritual-reminder-mark" title="Reminder at ${esc(r.reminderTime)}" aria-label="Reminder at ${esc(r.reminderTime)}">🔔</span>`:''}${relatedRitualSchedules(state.habits,r.id).length&&ritualActivityGroup(state.habits,r.id).length>ritualGroup(state.habits,r.id).length?' <span title="Choose the schedule in Edit Habit" aria-label="Multiple saved schedules">⚙</span>':''}</button><div class="ritual-week" aria-label="This week ${prog.completed} of ${prog.scheduled} scheduled completions">${week
                .map((d, i) => {
                  const active = isScheduled(r, d),
                    complete = active && isComplete(r, d);
                  return `<span class="ritual-day ${complete ? 'complete' : ''} ${active ? 'scheduled' : 'unscheduled'}" title="${weekdayLabels[i]} ${d}${active ? (complete ? ' · complete' : ' · scheduled') : ' · not scheduled'}">${weekdayLabels[i][0]}</span>`;
                })
                .join(
                  '',
                )}</div><button class="ritual-progress-link" data-ritual-progress="${esc(r.id)}" aria-label="View progress for ${esc(r.title)}" title="Tap for your habit progress">▥ ${prog.completed}/${prog.scheduled} · ${prog.percent}% ›</button>${multiple?ritualTickList(r,date):''}</article>`;
            })
            .join('') || '<p class="ritual-no-today">No habits scheduled for today.</p>'
        }</div>`
  }</section>`;
}
const mealShoppingHiddenKey=day=>`meal-shopping-hidden:${day}`;
const mealShoppingDatePrefix='meal-shopping-date:';
const mealShoppingDateKey=day=>mealShoppingDatePrefix+day;
function mealShoppingDate(day){
  const scheduled=entry(mealShoppingDateKey(day));
  return validShoppingDate(scheduled)?scheduled:day;
}
function mealShoppingSources(day,events=eventsFor(day)){
  const sources=new Set([day]);
  for(const l of privateLists(state))if(l.shoppingMealDay&&mealShoppingDate(l.shoppingMealDay)===day)sources.add(l.shoppingMealDay);
  for(const [key,target] of Object.entries(state.entries)){
    if(target===day&&key.startsWith(mealShoppingDatePrefix)){
      const source=key.slice(mealShoppingDatePrefix.length);
      if(validShoppingDate(source))sources.add(source);
    }
  }
  return [...sources].sort().map(source=>({source,events:source===day?events:eventsFor(source)})).filter(({source,events})=>{
    if(mealShoppingDate(source)!==day||entry(mealShoppingHiddenKey(source))==='true')return false;

    return mealPlanner.dayShoppingRows(events,source).length>0||!!shoppingRecord(state,mealListId(source));
  });
}
function dailyShoppingHub(day,events){
  const planned=mealShoppingSources(day,events),personal=shoppingTodayLink(day,false,planned.length>0);
  const extra=privateLists(state).filter(l=>l.shoppingSource!=='meal'&&!l.shoppingHidden&&shoppingDate(l.id)===day&&listItems(state,l.id).length);
  const local=!!(personal||planned.length||extra.length);
  return `<section class="daily-shopping-hub" aria-label="Shopping lists" data-shopping-day-hub="${esc(day)}" data-local-shopping="${local}" ${local?'':'hidden'}>
  ${personal}
  ${extra.map(l=>`<div class="shopping-day-entry"><button type="button" class="shopping-today-link" data-shopping-open="${day}" data-shopping-list-id="${esc(l.id)}">${shoppingIcon()}<span class="shopping-day-label"><strong class="small-heading">${esc(l.title)}</strong></span><span aria-hidden="true">›</span></button><button type="button" class="shopping-day-action" data-shopping-move data-shopping-list-id="${esc(l.id)}" aria-label="Move shopping list">${shoppingDateGlyph()}</button><button type="button" class="shopping-day-action" data-shopping-list-hide="${esc(l.id)}" aria-label="Remove shopping list from Calendar">${shoppingGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13')}</button></div>`).join('')}
  ${planned.map(({source,events})=>`<div class="daily-meal-shopping-row">${mealShoppingButton(source,events,day)}<button type="button" class="shopping-day-action" data-meal-shopping-move="${esc(source)}" aria-label="Move meal shopping to another date" title="Move shopping day">${shoppingDateGlyph()}</button><button type="button" class="shopping-day-action" data-meal-shopping-hide="${esc(source)}" aria-label="Remove planned meal shopping from Calendar" title="Remove from Calendar">${shoppingGlyph('M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13')}</button></div>`).join('')}
  <div data-shared-shopping-day="${esc(day)}" hidden></div></section>`;
}
function mealShoppingButton(source, events, shopDay) {
  if (!mealPlanner.dayShoppingRows(events,source).length&&!shoppingRecord(state,mealListId(source))) return '';
  return `<button type="button" class="daily-meal-shopping-open" data-meal-day-shopping="${esc(source)}" aria-label="Meal shopping list" title="Meal shopping list">${shoppingIcon()}<span class="shopping-day-label"><strong class="small-heading">Shopping List</strong>${source!==shopDay?`<small class="shopping-source-date" title="Meals on ${esc(formatDate(source,{weekday:'short',day:'numeric',month:'short'}))}">${esc(formatDate(source,{day:'numeric',month:'short'}))}</small>`:''}</span><span aria-hidden="true">›</span></button>`;
}
function scheduleMealShopping(source){
  if(!validShoppingDate(source)||section!=='calendar'||accountLocked||storageCorrupt||externalChange||(!mealPlanner.dayShoppingRows(eventsFor(source),source).length&&!shoppingRecord(state,mealListId(source))))return;
  if(source!==date&&mealShoppingDate(source)!==date)return;
  openModal('Shopping day',`<form id="meal-shopping-date-form" data-id="${esc(source)}"><p>Choose when to shop for your meals on <strong>${esc(formatDate(source,{weekday:'long',day:'numeric',month:'long'}))}</strong>. The meals and your checklist stay unchanged.</p><label>Shopping day<input name="date" type="date" required value="${esc(mealShoppingDate(source))}"></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save shopping day</button></div></form>`);
}
function mealShoppingScheduleShortcut(source,events){
  if(!mealPlanner.dayShoppingRows(events,source).length||mealShoppingSources(source,events).some(x=>x.source===source))return '';
  const target=mealShoppingDate(source),hidden=entry(mealShoppingHiddenKey(source))==='true';
  return `<button type="button" class="day-meal-shopping-schedule text-action" data-meal-shopping-move="${esc(source)}">${shoppingDateGlyph()}<span>${target!==source&&!hidden?'Shopping: '+esc(formatDate(target,{weekday:'short',day:'numeric',month:'short'})):'Add shopping list'}</span></button>`;
}
function materializeShoppingDay(day){
  if(accountLocked||storageCorrupt||externalChange||!validShoppingDate(day))return '';
  const result=materializeMealList(state,day,mealPlanner.shoppingDataForDay(day,eventsFor(day),shoppingRecord(state,mealListId(day))?.shoppingRecipeSelections||[]),mealPlanner.shoppingLegacy().shoppingChecked||{},'Meals · '+formatDate(day,{weekday:'short',day:'numeric',month:'short'}));
  if(result.changed)save({skipGoogleTaskSync:true});
  return result.listId;
}
function openMealShopping(day) {
  if (!validShoppingDate(day) || section !== 'calendar' || !mealShoppingSources(date).some(x=>x.source===day)) return;
  const shopDay=date,listId=materializeShoppingDay(day);
  if(listId)openShoppingList(shopDay,listId);
}
function openCentralList(listId){
 const fromMeal=shoppingSelection.fromMeal,calendar=shoppingFromCalendar;
 if(listId.startsWith('meal:'))listId=materializeShoppingDay(listId.slice(5));
 else if(shoppingRecord(state,listId)?.shoppingMealDay)listId=materializeShoppingDay(shoppingRecord(state,listId).shoppingMealDay);
 closeModal();openShoppingList(calendar,listId,fromMeal);
}
function shoppingDirectory(){
 const days=new Set([...mealPlanner.shoppingDays(),...state.events.filter(e=>!e.deleted&&e.mealPlannerRecipeId).map(e=>e.date)]);
 const choices=[{id:'',title:'My Shopping List',source:'From Planning Tools',count:shoppingItems(state).length,completed:shoppingItems(state).length>0&&shoppingItems(state).every(x=>x.done)}];
 for(const record of privateLists(state)) {
   choices.push({id:record.id,title:record.title,source:record.shoppingSource==='meal'?'From planned meals':'From Planning Tools',count:listItems(state,record.id).length,completed:listItems(state,record.id).length>0&&listItems(state,record.id).every(x=>x.done)});
   if(record.shoppingMealDay)days.delete(record.shoppingMealDay);
 }
 for(const day of [...days].filter(validShoppingDate).sort()){
   const rows=mealPlanner.shoppingDataForDay(day,eventsFor(day));
   if(rows.length)choices.push({id:'meal:'+day,title:'Meals · '+formatDate(day,{weekday:'short',day:'numeric',month:'short'}),source:'From planned meals',count:rows.length});
 }
 openModal('Shopping Lists',`<div class="shopping-directory">${choices.map(c=>`<button type="button" data-shopping-select="${esc(c.id)}"><span><strong>${esc(c.title)}</strong><small>${esc(c.source)} · ${c.count} items${c.completed?' · Completed':''}</small></span><span aria-hidden="true">›</span></button>`).join('')}<button type="button" data-shopping-new-list>+ New shopping list</button><button type="button" data-shopping-saved>Shop from favourites</button><button type="button" data-shopping-open-pantry>Pantry</button><button type="button" data-shared-shopping-directory>Shared shopping lists</button></div>`);
}
const mealShoppingTickKey = (day, row) =>
  `meal-shopping:${day}:${row.toLowerCase().replace(/\s+/gu, ' ')}`;

let dayRitualSession=null;
function dayRitualControls() {
  const keys=dayRitualKeys(date);
  const sun='<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 21h22M7 17a7 7 0 0 1 14 0M14 3v4M5 8l3 3M23 8l-3 3M3 24h22"/></svg>';
  const moon='<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" aria-hidden="true"><path d="M24 17.5A10 10 0 0 1 10.5 4 10 10 0 1 0 24 17.5ZM20 3v5m-2.5-2.5h5"/></svg>';
  const arrow='<span class="day-ritual-arrow" aria-hidden="true">›</span>';
  const opened=entry(keys?.opened)==='true',finished=entry(keys?.closed)==='true';
  const card=(mode,icon,title,sub,done)=>`<div class="day-ritual-card-wrap"><button type="button" class="day-ritual-card ${mode==='open'?'morning':'evening'}" data-action="${mode==='open'?'open-day-ritual':'close-day-ritual'}"><span class="day-ritual-emblem">${icon}</span><span class="day-ritual-card-copy"><strong>${title}</strong><small>${sub}</small></span>${done?'<span class="day-ritual-state" aria-label="Completed" title="Completed">✓</span>':arrow}</button>${featureHelpIcon(mode==='open'?'open-summary':'close-summary')}</div>`;
  return `<nav class="day-ritual-strip day-ritual-centrepiece" aria-label="Daily routines">${card('open',sun,'Open the day',opened?'Plan reviewed':'Look ahead · plan',opened)}${card('close',moon,'Close the day',finished?'Day reviewed':'Reflect · prepare',finished)}</nav><div data-day-countdowns>${countdownCards()}</div>`;
}
const linkedPriority=key=>priorityTaskFor(state.tasks,state.entries,key);
const priorityValue=key=>linkedPriority(key)?.title||entry(key);
const priorityComplete=key=>linkedPriority(key)?!!linkedPriority(key).done:entry(key+':done')==='true';
function priorityReturnControl(key,visible=true){
 const icon='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M8 5 3 10l5 5M3 10h11a6 6 0 0 1 6 6v3"/></svg>';
 return `<button type="button" class="priority-return" data-return-priority="${esc(key)}" aria-label="Return priority to To-Do" title="Return to To-Do" ${visible?'':'disabled aria-hidden="true" tabindex="-1" style="visibility:hidden"'}>${icon}</button>`;
}
async function returnPriority(key,button){
 if(!isPrioritySlot(key)||!entry(key+':taskId'))return;
 const session=dayRitualSession,scope=KEY;
 button.disabled=true;
 if(!await saveNotebookPatch({[key]:undefined,[key+':done']:undefined,[key+':taskId']:undefined})){
  if(button.isConnected)button.disabled=false;toast('Could not return the task. Please try again.');return;
 }
 if(KEY!==scope||accountLocked)return;
 if(session&&dayRitualSession===session)openDayRitual(session.mode,true);
 else render();
 toast('Priority returned to To-Do.');
}
function priorityAddControl(day,ritual=false){
 if(prioritySlotCount(day,state.entries)>=MAX_PRIORITY_SLOTS)return '';
 const tasks=tasksFor(day).filter(t=>!t.done&&!t.deleted&&!priorityTaskSlot(t,state.entries)&&ritualPriorityPatch(t,day,state.entries));
 return `<div class="priority-add-actions"><button type="button" class="text-action priority-add" data-action="add-priority-slot">+ Priority</button>${!ritual&&tasks.length?'<button type="button" class="text-action priority-from-tasks" data-action="choose-priority-task">From tasks</button>':''}</div>`;
}
async function addPrioritySlot(button){
 if(accountLocked||storageCorrupt||externalChange)return;
 const session=dayRitualSession,day=session?.day||date,scope=KEY,count=prioritySlotCount(day,state.entries)+1;
 if(count>MAX_PRIORITY_SLOTS)return;
 button.disabled=true;
 if(!await saveNotebookPatch({[priorityCountKey(day)]:String(count)})){if(button.isConnected)button.disabled=false;toast('Could not save the extra priority.');return;}
 if(KEY!==scope||accountLocked||date!==day)return;
 if(session&&dayRitualSession===session)openDayRitual(session.mode,true);else render();
 const root=session&&dayRitualSession===session?modal:app,field=root.querySelector(`[data-entry="day:${day}:priority:${count}"]`);
 field?.focus({preventScroll:true});field?.scrollIntoView({block:'nearest'});if(field)fitPriorityText(field);
}
function choosePriorityTask(){
 const day=date,available=tasksFor(day).filter(t=>!priorityTaskSlot(t,state.entries)&&ritualPriorityPatch(t,day,state.entries));
 openModal('Choose a priority',`<p class="scratch-note">Move a task into your priorities without making a duplicate.</p><div class="priority-task-picker">${available.map(t=>`<button type="button" class="secondary" data-action="prioritise-calendar-task" data-day-ritual-task="${esc(t.id)}" data-priority-day="${day}">${esc(t.title)}</button>`).join('')||'<p>All of today’s tasks are already prioritised.</p>'}</div>`);
}
async function prioritiseCalendarTask(taskId,day,button){
 if(accountLocked||storageCorrupt||externalChange||day!==date)return;
 const scope=KEY,patch=ritualPriorityPatch(state.tasks.find(t=>t.id===taskId),day,state.entries);
 if(!patch){toast('This task is already a priority or is no longer available.');return;}
 button.disabled=true;
 if(!await saveNotebookPatch(patch)){if(button.isConnected)button.disabled=false;toast('Could not save the priority.');return;}
 if(scope!==KEY||date!==day)return;
 closeModal();render();toast('Moved to your priorities.');
}
// Textareas are naturally wrapping fields; their content height follows both
// typing/dictation and width changes (including rotating or opening sections).
function fitPriorityText(field){
 if(!field?.isConnected||!field.clientWidth)return;
 field.style.height='0px';const style=getComputedStyle(field);
 field.style.height=Math.ceil(field.scrollHeight+parseFloat(style.borderTopWidth||0)+parseFloat(style.borderBottomWidth||0))+'px';
}
const priorityObservers=new WeakMap();
function fitPriorityFields(root){
 priorityObservers.get(root)?.disconnect();
 const widths=new WeakMap(),observer=new ResizeObserver(records=>{for(const {target} of records){
  if(widths.get(target)===target.clientWidth)continue;
  widths.set(target,target.clientWidth);fitPriorityText(target);
 }});
 priorityObservers.set(root,observer);
 root.querySelectorAll('textarea.priority-text').forEach(field=>{fitPriorityText(field);widths.set(field,field.clientWidth);observer.observe(field);});
}
function dayAgendaModeControl() {
  const timeline=state.settings.dayScheduleMode==='timeline';
  return `<div class="day-agenda-mode" role="group" aria-label="Day schedule view"><button type="button" data-day-schedule-mode="list" aria-pressed="${!timeline}" title="List view, with its own highlights">☷ List</button><button type="button" data-day-schedule-mode="timeline" aria-pressed="${timeline}" title="Time-based agenda, with its own highlights">▥ Timeline</button></div>`;
}
function dayRitualTaskRows(tasks, mode, session){
  const pending=tasks.filter(t=>!session.dismissed.has(t.id));
  if(!pending.length)return '<p class="ritual-complete">Nothing to carry forward.</p>';
  return pending.map(t=>`<div class="ritual-task-line"><span>${esc(t.title)}</span><div class="ritual-task-actions"><button type="button" data-action="ritual-move-task" data-day-ritual-task="${esc(t.id)}">${mode==='open'?(session.day===dateKey(new Date())?'Bring to today':'Bring to this day'):(session.day===dateKey(new Date())?'Move to tomorrow':'Move to next day')}</button><button type="button" data-action="ritual-keep-task" data-day-ritual-task="${esc(t.id)}">${mode==='open'?'Keep for later':'Leave on list'}</button>${mode==='close'&&ritualWeekday(session.day)===5?`<button type="button" class="ritual-monday-action" data-action="ritual-move-task" data-ritual-destination="monday" data-day-ritual-task="${esc(t.id)}" aria-label="Move ${esc(t.title)} to Monday">Move to Monday</button>`:''}</div></div>`).join('');
}
// The evening review includes written priorities, even when they do not
// belong to a task list. Linked priorities appear here exactly once.
function closeRitualPending(day,tasks,session){
 const priorities=unfinishedRitualPriorities(day,state.tasks,state.entries);
 const linked=new Set(priorities.map(p=>p.task?.id).filter(Boolean));
 const regular=tasks.filter(t=>!linked.has(t.id)&&!session.dismissed.has(t.id));
 const tomorrow=addDays(day,1);
 const row=(title,task,key='')=>{
  const identity=key?`data-ritual-priority="${esc(key)}"`:`data-day-ritual-task="${esc(task.id)}"`;
  const attrs=`data-action="ritual-resolve-unfinished" ${identity}`;
  return `<div class="ritual-task-line ritual-evening-pending"><span>${esc(title)}</span><div class="ritual-task-actions"><button type="button" ${attrs} data-ritual-resolution="tomorrow">${day===dateKey(new Date())?'Move to tomorrow':'Move to next day'}</button><details class="ritual-pending-option"><summary>Another day</summary><label>Move to date<input type="date" data-no-writing-tools min="${tomorrow}" value="${tomorrow}"></label><button type="button" ${attrs} data-ritual-resolution="custom">Move</button>${ritualWeekday(day)===5?`<button type="button" ${attrs} data-ritual-resolution="monday">Move to Monday</button>`:''}</details><details class="ritual-pending-option"><summary>Retire</summary><p>${task?.googleTask?'Archive in Ringbound without deleting or marking the Google task complete.':'Put this task to rest without marking it complete.'}</p><button type="button" ${attrs} data-ritual-resolution="retire">Confirm retire</button></details></div></div>`;
 };
 if(!priorities.length&&!regular.length)return '<p class="ritual-complete">Nothing to carry forward.</p>';
 return (priorities.length?'<h4>Unfinished priorities</h4>'+priorities.map(p=>row(p.title,p.task,p.key)).join(''):'')+(regular.length?'<h4>Other unfinished tasks</h4>'+regular.map(t=>row(t.title,t)).join(''):'');
}

const countdownPinIcon=()=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 8 0-1 6 3 4H6l3-4-1-6M12 13v8"/></svg>';
function countdownCalendarEvents(){return [...state.events,...state.cachedGoogle.filter(e=>state.settings.selectedCalendars.includes(e.google?.calendar)),...projectTripCalendarEvents(state.travel,state.cachedGoogle,state.settings.selectedCalendars),...microsoftCalendar.events()];}
function countdownRecords(day=date){
 const pins=countdownPins(state.entries);if(!pins.length)return [];
 const events=countdownCalendarEvents();
 return pins.map(pin=>resolveCountdownPin(pin,events,day,Boolean(pin.calendar&&Google.connected()&&state.settings.selectedCalendars.includes(pin.calendar)&&Number(pin.date.slice(0,4))===state.googleFetchedYear&&calendarFreshness()==='Google Calendar up to date'))).sort((a,b)=>(a.days??Infinity)-(b.days??Infinity)||a.title.localeCompare(b.title));
}
function countdownCard(pin){
 const days=pin.days===0?(pin.date===dateKey(new Date())?'Today':'On this day'):pin.days+' day'+(pin.days===1?'':'s');
 const fullDate=formatDate(pin.date,{day:'numeric',month:'short',year:'numeric'});
 return `<article class="day-countdown-card"><span class="countdown-number">${esc(days)}</span><div class="countdown-label"><strong>${esc(pin.title)}</strong><time datetime="${esc(pin.date)}" title="${esc(fullDate)}" aria-label="${esc(fullDate)}">${esc(formatDate(pin.date,{day:'numeric',month:'short'}))}</time></div><button type="button" class="countdown-unpin" data-countdown-remove="${esc(pin.key)}" aria-label="Unpin ${esc(pin.title)}" title="Remove countdown">×</button></article>`;
}
// Presentation preference is device-local: collapsing never edits the notebook or schedules a cloud write.
const daySectionCollapsedByScope=new Map();
function daySectionCollapsed(name,defaultCollapsed=false){
 const key=KEY+'-'+name+'-collapsed';
 if(daySectionCollapsedByScope.has(key))return daySectionCollapsedByScope.get(key);
 let collapsed=defaultCollapsed;
 try{const saved=localStorage.getItem(key);if(saved!==null)collapsed=saved==='1';}catch{/* keep usable if browser storage is unavailable */}
 daySectionCollapsedByScope.set(key,collapsed);
 return collapsed;
}
function rememberDaySectionCollapsed(name,collapsed){
 if(daySectionCollapsed(name)===collapsed)return;
 const key=KEY+'-'+name+'-collapsed';
 daySectionCollapsedByScope.set(key,collapsed);
 try{localStorage.setItem(key,collapsed?'1':'0');}catch{/* in-memory preference still works */}
}
// Keep historic full-page ink coordinates at their previous paper geometry.
const autoDayDisclosure=createDayDisclosurePreferences();
const preserveDayInkDisclosure=()=>Boolean(state.ink[dayHighlightLayoutKey()]?.length);
function autoDaySectionCollapsed(name,hasItems,legacyCollapsed=false){
 return preserveDayInkDisclosure()?legacyCollapsed:autoDayDisclosure.collapsed(KEY,date,name,hasItems);
}
function dayAutoHasItems(name){
 switch(name){
  case 'day-priorities':return dayRitualKeys(date,state.entries).priorities.some(key=>String(priorityValue(key)||'').trim());
  case 'day-tasks':return tasksFor(date).some(t=>!priorityTaskSlot(t,state.entries))||(!preserveDayInkDisclosure()&&((verdantCalendarDays.get(date)||[]).length>0||eventsFor(date).some(isNotebookReminder)));
  case 'rituals':return ritualsFor(date).length>0;
  case 'day-reminders':return eventsFor(date).some(isNotebookReminder);
  case 'day-agenda':return eventsFor(date).some(e=>preserveDayInkDisclosure()||(!isNotebookReminder(e)&&!e.mealPlannerRecipeId));
  default:return false;
 }
}
function rememberAutoDayCollapsed(name,collapsed){
 autoDayDisclosure.remember(KEY,date,name,dayAutoHasItems(name),collapsed);
}
function toggleAutoDaySection(name){
 const hasItems=dayAutoHasItems(name);
 autoDayDisclosure.remember(KEY,date,name,hasItems,!autoDayDisclosure.collapsed(KEY,date,name,hasItems));
 render();const action=name==='rituals'?'toggle-rituals':'toggle-'+name;
 document.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});
}
// New pages start with a compact countdown; historic marked-up pages keep their original geometry.
const countdownPreference=()=>preserveDayInkDisclosure()?'countdowns':'countdowns-compact';
const countdownCollapsed=()=>daySectionCollapsed(countdownPreference(),!preserveDayInkDisclosure());
const rememberCountdownCollapsed=collapsed=>{const name=countdownPreference();daySectionCollapsed(name,!preserveDayInkDisclosure());rememberDaySectionCollapsed(name,collapsed);};
function dayCollapseButton(action,label,collapsed,controls){
 return `<button type="button" class="day-task-collapse" data-action="${action}" data-day-section-toggle aria-expanded="${!collapsed}" aria-controls="${controls}" aria-label="${collapsed?'Expand':'Collapse'} ${label}">${collapsed?'›':'⌄'}</button>`;
}
function countdownCards(){
 const pins=countdownRecords().filter(p=>!p.unavailable&&p.days!==null&&p.days>=0);
 if(!pins.length)return '';
 return `<details class="day-countdown-strip" aria-label="Counting down" ${countdownCollapsed()?'':'open'}><summary><span class="countdown-chevron" aria-hidden="true">›</span><span class="countdown-clock" aria-hidden="true">◷</span><strong>Counting down</strong>${featureHelpIcon('countdowns')}<span class="countdown-count" aria-label="${pins.length} pinned countdown${pins.length===1?'':'s'}">${pins.length}</span></summary><div class="day-countdown-grid">${pins.map(countdownCard).join('')}</div></details>`;
}
let countdownPaintedDay='';
function paintCountdowns(force=false){
 const node=document.querySelector('[data-day-countdowns]'),dayKey=date+'|'+dateKey(new Date());
 if(!node||(!force&&countdownPaintedDay===dayKey))return;
 countdownPaintedDay=dayKey;node.innerHTML=countdownCards();
}
function lookaheadItems(session){
 const extra=[...session.lookahead.extra.values()].flat().filter(e=>state.settings.selectedCalendars.includes(e.google?.calendar));
 const all=[...countdownCalendarEvents(),...extra];
 return appointmentLookaheadItems(session.lookahead.range,d=>all.filter(e=>eventOnDate(e,d)));
}
function lookaheadGoogleYears(session){
 const range=session.lookahead.range;
 if(!range)return [];
 return [...new Set([Number(range.start.slice(0,4)),Number(range.end.slice(0,4))])].filter(y=>y>=1900&&y<=2200&&y!==state.googleFetchedYear&&!session.lookahead.extra.has(y));
}
function lookaheadGoogleStatus(session){
 if(!state.settings.selectedCalendars?.length&&!state.cachedGoogle.length)return '';
 if(session.lookahead.loading)return 'Loading additional Google appointments…';
 if(session.lookahead.failed)return 'Some Google appointments could not be loaded. Showing available entries.';
 if(lookaheadGoogleYears(session).length)return 'Some dates are outside the loaded Google Calendar year.';
 if(!Google.connected()||!navigator.onLine||calendarFreshness().startsWith('Cached'))return 'Showing cached Google appointments. They may not be up to date.';
 return '';
}
function renderLookaheadResults(session){
 const rows=lookaheadItems(session),day=session.day,pinned=new Set(countdownPins(state.entries).map(p=>p.key));
 const range=session.lookahead.range,mode=range.mode;
 const label=mode==='week'?(ritualWeekday(session.day)===1?'This week':'Next 7 days'):mode==='month'?'Next 30 days':'Selected dates';
 const summary=`${label} · ${rows.length} appointment${rows.length===1?'':'s'}`;
 const status=lookaheadGoogleStatus(session);
 const past=countdownRecords(day).filter(p=>p.unavailable||p.days===null||p.days<0);
 const list=rows.length?`<ul class="lookahead-list">${rows.map(item=>{
  const isPinned=pinned.has(item.key),past=item.date<day;
  return `<li><div><b>${esc(formatDate(item.date,{weekday:'short',day:'numeric',month:'short'}))}${item.time?' · '+esc(item.time):''}</b><span>${esc(item.title)}</span></div>${past&&!isPinned?'':`<button type="button" class="lookahead-pin" data-countdown-pin="${esc(item.key)}" aria-pressed="${isPinned}" aria-label="${isPinned?'Unpin':'Pin'} ${esc(item.title)} as countdown" title="${isPinned?'Remove countdown':'Pin countdown'}">${countdownPinIcon()}<span>${isPinned?'Pinned':'Pin'}</span></button>`}</li>`;
 }).join('')}</ul>`:'<p class="lookahead-empty">No appointments found in the available calendar entries.</p>';
 return {summary,markup:`${status?`<p class="lookahead-status" role="status">${esc(status)} ${!session.lookahead.loading&&Google.connected()&&(lookaheadGoogleYears(session).length||session.lookahead.failed)?'<button type="button" data-action="lookahead-load">Load Google dates</button>':''}</p>`:''}${list}${past.length?`<details class="lookahead-past"><summary>Past or unavailable countdowns · ${past.length}</summary>${past.map(p=>`<div><span>${esc(p.title)} · ${esc(formatDate(p.date,{day:'numeric',month:'short',year:'numeric'}))}</span><button type="button" data-countdown-remove="${esc(p.key)}" aria-label="Unpin ${esc(p.title)}">Remove</button></div>`).join('')}</details>`:''}`};
}
function renderRitualWeekGlance(day){
 const session=dayRitualSession;if(!session||session.day!==day)return '';
 const range=session.lookahead.range,results=renderLookaheadResults(session),mode=range.mode;
 return `<details class="ritual-week-glance appointment-lookahead" ${session.lookahead.open?'open':''}><summary><span class="lookahead-summary-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" focusable="false"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h8m-3-3 3 3-3 3"/></svg></span><span class="lookahead-copy"><strong>Look ahead</strong><span class="ritual-week-count" data-lookahead-summary>${esc(results.summary)}</span><small>Choose dates · Pin countdowns</small></span><span class="lookahead-chevron" aria-hidden="true">⌄</span></summary><div class="lookahead-body"><div class="lookahead-modes" role="group" aria-label="Appointment range">${[['week','Week'],['month','Month'],['custom','Custom']].map(([v,l])=>`<button type="button" data-lookahead-mode="${v}" aria-pressed="${v===mode}">${l}</button>`).join('')}</div><div class="lookahead-range" data-lookahead-range ${mode==='custom'?'':'hidden'}><label>From<input type="date" data-lookahead-from value="${range.start}" aria-label="Look ahead from"></label><label>To<input type="date" data-lookahead-to value="${range.end}" aria-label="Look ahead to"></label><button type="button" class="secondary" data-action="lookahead-apply">Show</button></div><p class="lookahead-instruction">Tap Pin beside an appointment to count down to it on your day page.</p><div data-lookahead-results>${results.markup}</div></div></details>`;
}
function paintLookahead(session,syncRange=true){
 if(dayRitualSession!==session||session.scope!==KEY)return;
 const box=modal.querySelector('.appointment-lookahead');if(!box)return;
 const results=renderLookaheadResults(session),range=session.lookahead.range;
 box.querySelector('[data-lookahead-summary]').textContent=results.summary;
 box.querySelector('[data-lookahead-results]').innerHTML=results.markup;
 box.querySelectorAll('[data-lookahead-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lookaheadMode===range.mode)));
 box.querySelector('[data-lookahead-range]').hidden=range.mode!=='custom';
 if(syncRange){box.querySelector('[data-lookahead-from]').value=range.start;box.querySelector('[data-lookahead-to]').value=range.end;}
}
async function loadLookaheadGoogle(session){
 if(!session||session.scope!==KEY||dayRitualSession!==session||session.lookahead.loading||!Google.connected()||!navigator.onLine)return;
 const years=lookaheadGoogleYears(session),calendars=[...(state.settings.selectedCalendars||[])];
 if(!years.length||!calendars.length)return;
 const identity=Google.calendarIdentity(),notebook=state;
 session.lookahead.loading=true;session.lookahead.failed=false;paintLookahead(session,false);
 try{
  for(const year of years){
   const results=await Promise.all(calendars.map(async calendar=>(await Google.listEvents(calendar,year)).map(e=>Google.fromGoogle(e,calendar))));
   if(dayRitualSession!==session||session.scope!==KEY||state!==notebook||Google.calendarIdentity()!==identity||!sameNotebookValue(calendars,state.settings.selectedCalendars))return;
   session.lookahead.extra.set(year,results.flat());
  }
 }catch{session.lookahead.failed=true;}
 finally{session.lookahead.loading=false;paintLookahead(session,false);}
}
async function setLookaheadMode(mode){
 const session=dayRitualSession;if(!session||session.mode!=='open'||session.scope!==KEY)return;
 const old=session.lookahead.range;
 const next=appointmentLookahead(session.day,mode,old.start,old.end);
 if(!next)return;
 session.lookahead.range=next;session.lookahead.open=true;paintLookahead(session);
 if(mode!=='custom')await loadLookaheadGoogle(session);
}
async function applyLookaheadRange(){
 const session=dayRitualSession,box=modal.querySelector('.appointment-lookahead');if(!session||session.scope!==KEY||!box)return;
 const next=appointmentLookahead(session.day,'custom',box.querySelector('[data-lookahead-from]').value,box.querySelector('[data-lookahead-to]').value);
 if(!next){toast('Choose a valid date range of up to 366 days.');return;}
 session.lookahead.range=next;paintLookahead(session);await loadLookaheadGoogle(session);
}
async function changeCountdown(key,button,fromList=false){
 const scope=KEY,session=dayRitualSession,pin=countdownPins(state.entries).find(p=>p.key===key);
 let value;
 if(!pin){
  if(!fromList||!session||session.mode!=='open'||session.scope!==scope)return;
  const item=lookaheadItems(session).find(p=>p.key===key);
  if(!item||countdownDays(item.date,session.day)<0)return;
  value=JSON.stringify({id:item.id,date:item.date,title:item.title,recurring:item.recurring,external:item.external,calendar:item.calendar,birthday:item.birthday});
 }
 button.disabled=true;
 if(!await saveNotebookPatch({[key]:value})){if(button.isConnected)button.disabled=false;toast('Could not save this countdown. Please try again.');return;}
 if(KEY!==scope)return;
 paintCountdowns(true);if(session&&dayRitualSession===session)paintLookahead(session,false);if(button.isConnected)button.disabled=false;
 toast(pin?'Countdown removed.':'Countdown pinned to your day page.');
}
function ritualMealStrip(day){
 const dinner=eventsFor(day).filter(e=>e.mealPlannerRecipeId&&(e.mealPlannerSlot||'Dinner')==='Dinner');
 return dinner.length?`<div class="ritual-extra-strip"><span aria-hidden="true">🍽</span><strong>Meal tonight</strong><span>${dinner.map(e=>esc(e.title)).join(' · ')}</span></div>`:'';
}
function ritualHabitStrip(day,detailed=false){
 const scheduled=ritualsFor(day);if(!scheduled.length)return '';
 const completed=scheduled.reduce((n,r)=>n+ritualCompletedCount(r,day),0),target=scheduled.reduce((n,r)=>n+ritualDailyTarget(r,day),0);
 if(detailed){
  const rows=scheduled.map(r=>`<li><span>${esc(r.title)}</span> <span class="ritual-preview-progress">${ritualCompletedCount(r,day)}/${ritualDailyTarget(r,day)}</span></li>`).join('');
  return `<div class="ritual-extra-strip ritual-today-tasks ritual-today-habits" data-ritual-guide-target="rituals"><span aria-hidden="true">🌱</span><strong>Daily Habits</strong><div class="ritual-task-preview"><small>${completed} of ${target} complete</small><ul>${rows}</ul></div></div>`;
 }
 return `<div class="ritual-extra-strip"><span aria-hidden="true">🌱</span><strong>Habits</strong><span>${completed} of ${target} complete</span></div>`;
}
function ritualTomorrowStrip(day){
 const next=addDays(day,1),events=eventsFor(next).filter(e=>!isNotebookReminder(e)&&!e.mealPlannerRecipeId),tasks=dayRitualTasks(state.tasks,next).unfinished;
 return `<div class="ritual-extra-strip"><span aria-hidden="true">☀</span><strong>Tomorrow</strong><span>${events.length} appointment${events.length===1?'':'s'} · ${tasks.length} task${tasks.length===1?'':'s'}${events[0]?' · '+esc(events[0].title):''}</span></div>`;
}
function openDayRitual(mode, keepSession=false) {
  if(section!=='calendar'||view!=='day')return;
  const keys=dayRitualKeys(date,state.entries);if(!keys)return;
  if(!keepSession||!dayRitualSession||dayRitualSession.day!==date||dayRitualSession.mode!==mode)
    dayRitualSession={mode,day:date,scope:KEY,dismissed:new Set(),motion:state.settings.dayRitualStrips?.[mode]?.motion!==false,lookahead:{range:appointmentLookahead(date),open:mode==='open'&&state.settings.dayRitualStrips?.open?.weeklyExpanded===true,extra:new Map(),loading:false,failed:false}};
  const previousScroll=keepSession?modal.scrollTop:0;
  const session=dayRitualSession,tasks=dayRitualTasks(state.tasks,date),events=eventsFor(date);
  const morning=mode==='open',isToday=date===dateKey(new Date()),label=formatDate(date,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  const friday=!morning&&ritualWeekday(date)===5,prefs=ritualStripPrefs(mode,state.settings.dayRitualStrips);
  const strip=(key,markup)=>`<div data-ritual-strip="${key}" ${key==='weekly'?'data-ritual-guide-target="lookahead"':''} ${!markup?'data-ritual-strip-empty="true"':''} ${!markup||!prefs[key]?'hidden':''}>${markup}</div>`;
  const oldReminders=events.filter(isNotebookReminder),appointments=events.filter(e=>!isNotebookReminder(e)),appointmentCount=appointments.length;
  const legacyDone=oldReminders.filter(e=>['completed','dismissed'].includes(entry(reminderOccurrenceKey(e.id,date)))).length;
  const agenda=appointments.map(e=>`<div class="ritual-agenda-line"><time>${esc(e.time||'All day')}</time><span>${birthdayEntryMarkup(e,date)}</span></div>`).join('')||'<p class="ritual-complete">A day with room to breathe.</p>';
  const scheduledTasks=tasksFor(date),scheduledDone=scheduledTasks.filter(t=>t.done).length,scheduledPriorityCount=scheduledTasks.filter(t=>priorityTaskSlot(t,state.entries)).length;
  const taskSummary=scheduledTasks.length+oldReminders.length?`${scheduledTasks.length-scheduledDone+oldReminders.length-legacyDone} to do · ${scheduledDone+legacyDone} complete${scheduledPriorityCount?` · ${scheduledPriorityCount} in priorities`:''}`:'No tasks scheduled';
  const taskPreview=scheduledTasks.filter(t=>!priorityTaskSlot(t,state.entries)).map(t=>`<li class="${t.done?'completed':''}"><span aria-label="${t.done?'Completed':'To do'}">${t.done?'✓':'○'}</span> ${esc(t.title)}${!t.done&&taskReminderValue(t)!==null&&t.date&&t.time?` <span class="task-bell-mark" aria-label="Reminder set">${eventIcons('bell')}</span>`:''}</li>`).join('')+oldReminders.map(e=>{const done=['completed','dismissed'].includes(entry(reminderOccurrenceKey(e.id,date)));return `<li class="${done?'completed':''}"><span aria-label="${done?'Completed':'To do'}">${done?'✓':'○'}</span> ${esc(e.title)} <span class="task-bell-mark" aria-label="Reminder set">${eventIcons('bell')}</span></li>`;}).join('');
  const todayTaskStrip=`<div class="ritual-extra-strip ritual-today-tasks" data-ritual-guide-target="tasks"><span aria-hidden="true">☑</span><strong>${isToday?"Today's tasks":"Tasks for this day"}</strong><div class="ritual-task-preview"><small>${taskSummary}</small>${taskPreview?`<ul>${taskPreview}</ul>`:''}</div></div>`;
  const priorities=keys.priorities.map((k,i)=>`<div class="ritual-priority"><span>${i+1}.</span><textarea rows="1" class="priority-text" data-entry="${esc(k)}" aria-label="Priority ${i+1}" placeholder="One thing that matters" ${linkedPriority(k)?'readonly data-no-writing-tools data-no-quick-delete':''}>${esc(priorityValue(k))}</textarea>${priorityReturnControl(k,!!entry(k+':taskId'))}</div>`).join('');
  const remaining=tasks.unfinished.filter(t=>!priorityTaskSlot(t,state.entries)).map(t=>`<div class="ritual-task-line ritual-planning-task"><span>${esc(t.title)}</span><div class="ritual-task-actions"><button type="button" data-action="ritual-prioritise-task" data-day-ritual-task="${esc(t.id)}" aria-label="Make ${esc(t.title)} a priority" ${ritualPriorityPatch(t,date,state.entries)?'':'disabled'}><span aria-hidden="true">◎</span> Prioritise</button></div></div>`).join('')||'<p class="ritual-complete">No unfinished tasks scheduled for this day.</p>';
  const completedPriorityKeys=keys.priorities.filter(k=>priorityValue(k).trim()&&priorityComplete(k)),completedPriorities=completedPriorityKeys.length;
  const otherCompleted=tasks.completed.filter(t=>!completedPriorityKeys.some(k=>linkedPriority(k)?.id===t.id));
  const doneTasks=otherCompleted.length?otherCompleted.map(t=>`<div class="ritual-done-row"><span aria-hidden="true">✓</span><span>${esc(t.title)}</span></div>`).join(''):(completedPriorities?'':'<p class="ritual-complete">No tasks ticked on this page yet.</p>');
  const done=doneTasks+(completedPriorities?`<h4>Priorities ticked</h4>${completedPriorityKeys.map(k=>`<div class="ritual-done-row"><span aria-hidden="true">✓</span><span>${esc(priorityValue(k))}</span></div>`).join('')}`:'');
  const step=(n,title,body,sub='',optional='')=>`<section class="ritual-step ritual-step-${n}" data-ritual-guide-target="${morning?['today','yesterday','plan'][n-1]:['accomplished','unfinished','reflection'][n-1]}" ${optional?`data-ritual-strip="${optional}" ${!prefs[optional]?'hidden':''}`:''}><div class="ritual-step-head"><span class="ritual-step-number" aria-label="Step ${n}">${n}</span><div class="ritual-step-text"><h3>${title}</h3>${sub?`<p class="ritual-step-description">${sub}</p>`:''}</div><span class="ritual-step-icon">${dayRitualStepIcon(mode,n)}</span></div><div class="ritual-step-body">${body}</div></section>`;
  const greeting=isToday?(morning?'A fresh page':'Take a breath'):(morning?'Plan this day':'Review this day');
  const summary=morning?`<div class="ritual-summary"><span>${appointmentCount} appointment${appointmentCount===1?'':'s'}</span><span>${tasks.unfinished.length+oldReminders.length-legacyDone} task${tasks.unfinished.length+oldReminders.length-legacyDone===1?'':'s'} to do</span></div>`:`<div class="ritual-summary"><span>${tasks.completed.length} task${tasks.completed.length===1?'':'s'} ticked off</span><span>${completedPriorities}/${keys.priorities.length} priorities ticked</span></div>`;
  openModal(morning?'Open the day':'Close the day',`<div class="day-ritual-sheet ${morning?'morning-sheet':'evening-sheet'}" data-day-ritual-sheet data-ritual-motion-enabled="${session.motion!==false}" data-ritual-date="${esc(date)}"><header class="ritual-paper-cover" data-ritual-guide-target="intro"><div class="ritual-hero-art">${dayRitualArt(mode,date)}</div><div class="ritual-hero-top"><div class="ritual-hero-copy"><p class="ritual-kicker">${morning?'Morning pages':'Evening pages'}</p><p class="ritual-date">${esc(label)}</p><h2>${greeting}</h2></div></div><p class="ritual-intro">${esc(dayRitualLine(date,mode))}</p>${summary}</header><div class="ritual-guide-link">${featureHelpIcon(morning?'open':'close','',{inline:true,label:'Guide & narration'})}</div><aside class="ritual-help-slot" data-ritual-help-slot hidden></aside><div class="ritual-main-content">${morning?strip('weekly',renderRitualWeekGlance(date)):''}
    ${morning?step(1,isToday?"What's on today":"What's on this day",agenda+todayTaskStrip+strip('habits',ritualHabitStrip(date,true))+strip('meal',ritualMealStrip(date)),'Appointments, tasks and daily habits.')+
      step(2,'From yesterday',dayRitualTaskRows(tasks.yesterday,mode,session),'Carry over unfinished tasks if needed.')+
      step(3,'Make a plan',`<div class="ritual-plan-tasks">${remaining}</div><h4 data-ritual-guide-target="priorities">${keys.priorities.length===3?'Your three priorities':'Your priorities'}</h4>${priorities}${priorityAddControl(date,true)}<label data-ritual-guide-target="intention">Intention (optional)${ruled(keys.intention,'How would you like this day to feel?')}</label>`,'Choose priorities from your tasks or add your own.')
      :step(1,'What you accomplished',done+strip('habits',ritualHabitStrip(date))+strip('meal',ritualMealStrip(date)),'Take a moment to notice what you did.')+
      step(2,'Anything unfinished?',(friday?'<p class="ritual-friday-note">Anything that can wait? Park work for Monday, and enjoy your weekend.</p>':'')+closeRitualPending(date,tasks.unfinished,session)+strip('tomorrow',ritualTomorrowStrip(date)),'Move what matters to another day, or put it to rest.')+
      step(3,'A line to remember',`<label>Evening note (optional)${ruled(keys.evening,'What went well? What will you take from today?')}</label>`,'A small reflection is enough.','reflection')}
    <div class="ritual-footer" ${morning?'data-ritual-guide-target="finish"':''}><button type="button" class="secondary ritual-back" data-action="close-modal">Back to calendar</button>${morning?'<button type="button" class="primary" data-action="ritual-finish">Begin my day</button>':'<button type="button" class="primary" data-action="ritual-finish">Finish my day</button>'}</div>
    ${!morning?'<aside class="ritual-nightfall-entry" data-ritual-guide-target="bedtime"><strong>☾ Start bedtime</strong><p>Close your day and choose one of your saved Nightfall favourites.</p><div data-nightfall-bedtime role="group" aria-label="Start bedtime"><small>Preparing bedtime choices…</small></div><button type="button" data-action="open-nightfall" data-nightfall-setup="true" class="ritual-nightfall-settings">Nightfall settings &amp; library →</button></aside>':''}</div></div>`);
  modal.classList.add('day-ritual-modal');
  modal.scrollTop=previousScroll;
  const currentSheet=modal.querySelector('[data-day-ritual-sheet]');
  if(!morning){
    const bedtime=currentSheet?.querySelector('[data-nightfall-bedtime]');
    if(bedtime){
      const bind=()=>{if(!bedtime.isConnected||dayRitualSession!==session||session.scope!==KEY||!modal.open)return;
        if(nightfallInstance)nightfallInstance.bindBedtime(bedtime,async button=>{
          if(dayRitualSession!==session||session.scope!==KEY||accountLocked||externalChange||storageCorrupt)return false;
          return finishDayRitual(true,button);
        });
        else bedtime.textContent='Bedtime choices could not load. Open the Nightfall library to retry.';
      };
      if(nightfallInstance)bind();else void loadNightfall().then(bind);
    }
  }
  const lookahead=currentSheet?.querySelector('.appointment-lookahead');
  lookahead?.addEventListener('toggle',()=>{if(dayRitualSession===session){session.lookahead.open=lookahead.open;if(lookahead.open&&!lookahead.closest('[hidden]'))loadLookaheadGoogle(session);}});
  if(lookahead?.open&&!lookahead.closest('[hidden]'))loadLookaheadGoogle(session);
  if(morning)modal.querySelector('[data-day-ritual-sheet]')?.addEventListener('input',()=>queueMicrotask(()=>{
    if(dayRitualSession!==session)return;
    modal.querySelectorAll('[data-action="ritual-prioritise-task"]').forEach(button=>{
      button.disabled=!ritualPriorityPatch(state.tasks.find(t=>t.id===button.dataset.dayRitualTask),session.day,state.entries);
    });
  }));
}
async function prioritiseDayRitualTask(taskId,button) {
  const session=dayRitualSession;
  if(!session||session.mode!=='open'||session.scope!==KEY||accountLocked||externalChange||storageCorrupt)return;
  const patch=ritualPriorityPatch(state.tasks.find(t=>t.id===taskId),session.day,state.entries);
  if(!patch){toast('This task is already a priority or no more priority slots are available.');return;}
  if(button)button.disabled=true;
  if(!await saveNotebookPatch(patch)){if(button?.isConnected)button.disabled=false;toast('Could not save the priority. Please try again.');return;}
  if(dayRitualSession!==session||KEY!==session.scope||accountLocked)return;
  openDayRitual(session.mode,true);toast('Moved to your priorities.');
}
// Closing is a visual cue after the notebook save has succeeded. The
// actual existing cover is the destination, not a separate screen or copy.
function animateEveningBookClose(){
 const cover=app.querySelector('.cover-book'),scene=cover?.closest('.cover-scene');
 if(!cover||!scene)return;
 cover.querySelector('.cover-open')?.focus({preventScroll:true});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||typeof cover.animate!=='function')return;
 const restingOrigin=getComputedStyle(cover).transformOrigin;
 const paper=document.createElement('div');
 paper.className='ritual-closing-paper';paper.setAttribute('aria-hidden','true');
 Object.assign(paper.style,{left:cover.offsetLeft+'px',top:cover.offsetTop+'px',width:cover.offsetWidth+'px',height:cover.offsetHeight+'px'});
 scene.insertBefore(paper,cover);
 cover.classList.add('ritual-closing-cover');
 const cleanup=()=>{paper.remove();cover.classList.remove('ritual-closing-cover');};
 try{
  // Individual rotation composes with the cover's existing transform,
  // including the intentionally flat mobile cover (!important transform).
  const frames=globalThis.CSS?.supports('rotate','y 30deg')?[
    {rotate:'y -58deg',transformOrigin:'left center'},
    {rotate:'y 0deg',transformOrigin:restingOrigin}
  ]:[
    {opacity:.72,transformOrigin:'left center'},
    {opacity:1,transformOrigin:restingOrigin}
  ];
  const movement=cover.animate(frames,{duration:640,easing:'cubic-bezier(.18,.68,.26,1)',fill:'none'});
  paper.animate([{opacity:1},{opacity:1,offset:.45},{opacity:0}],{duration:640,easing:'ease-out',fill:'forwards'});
  movement.finished.then(cleanup,cleanup);
  setTimeout(cleanup,900);
 }catch{cleanup();}
}
async function finishDayRitual(closeBook=false,button=null) {
  const session=dayRitualSession;
  if(!session||session.scope!==KEY||accountLocked||externalChange||storageCorrupt)return false;
  const keys=dayRitualKeys(session.day),key=session.mode==='open'?keys.opened:keys.closed;
  if(button)button.disabled=true;
  if(!await saveNotebookPatch({[key]:'true'})){if(button?.isConnected)button.disabled=false;toast('Could not save your day review. Please try again.');return false;}
  if(dayRitualSession!==session||KEY!==session.scope||accountLocked)return false;
  if(closeBook)closed=true;
  closeModal();
  if(closeBook)animateEveningBookClose();
  toast(closeBook?(session.day===dateKey(new Date())?'Day saved. Good night.':'Day reviewed. Book closed.'):session.mode==='open'?'Your day is ready.':'Your day is reviewed.');
  return true;
}
async function moveDayRitualTask(taskId,destination='next') {
  const session=dayRitualSession;if(!session||session.scope!==KEY||accountLocked||externalChange||storageCorrupt)return;
  const task=state.tasks.find(t=>t.id===taskId),target=ritualTaskDate(task,session.day,session.mode,destination);
  if(!target){toast('This task has already changed.');openDayRitual(session.mode,true);return;}
  const previousSlot=priorityTaskSlot(task,state.entries);
  if(previousSlot){delete state.entries[previousSlot];delete state.entries[previousSlot+':taskId'];delete state.entries[previousSlot+':done'];}
  task.date=target;
  // Move the same task, preserving list, title, time and Google association.
  save();await mirrorQueue;
  if(dayRitualSession!==session||KEY!==session.scope||accountLocked)return;
  if(storageError){toast('The move has not been confirmed. Export or retry to protect your writing.');return;}
  openDayRitual(session.mode,true);toast('Task moved to '+formatDate(target,{weekday:'long',day:'numeric',month:'short'}));
}

async function resolveCloseRitualTask(button){
 const session=dayRitualSession,day=session?.day;
 if(!session||session.mode!=='close'||session.scope!==KEY||accountLocked||externalChange||storageCorrupt||pendingNotebookPatch)return;
 const key=button.dataset.ritualPriority;
 const priority=key?unfinishedRitualPriorities(day,state.tasks,state.entries).find(p=>p.key===key):null;
 const task=key?priority?.task:state.tasks.find(t=>t.id===button.dataset.dayRitualTask);
 if((key&&!priority)||(!key&&!ritualTaskDate(task,day,'close'))){toast('This task has already changed.');openDayRitual('close',true);return;}
 const action=button.dataset.ritualResolution;
 const target=action==='custom'?button.closest('details')?.querySelector('input[type=date]')?.value:addDays(day,action==='monday'?3:1);
 if(action!=='retire'&&(!target||target<=day||countdownDays(target,day)===null)){toast('Choose a date after this day.');return;}
 let patch={};
 if(action==='retire'){
  if(key){patch={[key]:undefined,[key+':done']:undefined,[key+':taskId']:undefined};}
  // Match the existing local archive mechanism: never send a Google
  // deletion/completion merely because someone retired a notebook task.
  if(task)task.archived=true;
  else state.tasks.push({id:id(),title:priority.title,date:day,done:false,archived:true,listId:'local',notes:''});
 }else if(key){
  const plan=ritualPriorityMovePatch(key,day,target,state.tasks,state.entries);
  if(!plan){toast('There is no room for another priority on that day.');return;}
  patch=plan.patch;
  if(task)task.date=target;
 }else task.date=target;
 applyNotebookPatch(state.entries,patch);
 button.disabled=true;
 save();await mirrorQueue;
 if(dayRitualSession!==session||KEY!==session.scope||accountLocked)return;
 if(storageError){toast('This change has not been confirmed. Export your notebook to protect your writing.');return;}
 openDayRitual('close',true);
 toast(action==='retire'?'Task retired.':('Moved to '+formatDate(target,{weekday:'long',day:'numeric',month:'short'})));
}

function renderDay() {
  const events = eventsFor(date);
  const sectionIcon = (name, color, path) =>
    `<span class="day-heading-icon ${color}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span>`;
  const heading = (title, name, color, path) =>
    `<h2 class="small-heading day-section-heading">${sectionIcon(name, color, path)}${title}</h2>`;
  const tasks=tasksFor(date).filter(t=>!priorityTaskSlot(t,state.entries));
  const projectedCareCount=preserveDayInkDisclosure()?0:(verdantCalendarDays.get(date)||[]).length;
  const reminders=events.filter(isNotebookReminder),remindersCollapsed=autoDaySectionCollapsed('day-reminders',reminders.length,daySectionCollapsed('day-reminders'));
  const inlineReminders=preserveDayInkDisclosure()?[]:reminders,inlineReminderDone=inlineReminders.filter(e=>['completed','dismissed'].includes(entry(reminderOccurrenceKey(e.id,date)))).length;
  const tasksCollapsed=autoDaySectionCollapsed('day-tasks',tasks.length+projectedCareCount+inlineReminders.length,state.settings.dayTasksCollapsed===true);
  const agendaEvents=events.filter(e=>!isNotebookReminder(e)&&!e.mealPlannerRecipeId);
  const priorityKeys=dayRitualKeys(date,state.entries).priorities,prioritiesCollapsed=autoDaySectionCollapsed('day-priorities',priorityKeys.some(key=>String(priorityValue(key)||'').trim()),state.settings.dayPrioritiesCollapsed===true);
  const priorityHeading=priorityKeys.length===3?"Today's three priorities":"Today's priorities";
  const agendaCollapsed=autoDaySectionCollapsed('day-agenda',dayAutoHasItems('day-agenda'),daySectionCollapsed('day-agenda')),notesCollapsed=daySectionCollapsed('day-notes');
  const dayReflections=dailyDiarySections(date,state.entries).filter(piece=>piece.label!=='Notes');
  const dayReflectionCards=dayReflections.length?`<div class="day-linked-reflections" ${notesCollapsed?'hidden':''}>${dayReflections.map(piece=>`<article class="day-linked-reflection ${piece.label==='Morning intention'?'morning':'evening'}"><strong>${esc(piece.label)}</strong><p>${esc(piece.text)}</p><button class="text-action" data-action="${piece.label==='Morning intention'?'open-day-ritual':'close-day-ritual'}" aria-label="Edit ${esc(piece.label)}">Edit</button></article>`).join('')}</div>`:'';
  // Existing highlights use the full page's normalised coordinates. Keep
  // their historic paper geometry rather than shifting old marks to new rows.
  const preserveMealInkGeometry=Boolean(state.ink[dayHighlightLayoutKey()]?.length);
  const mealCollapsed=daySectionCollapsed('day-meals'),mealSlotOrder=['Breakfast','Lunch','Dinner','Snack','Dessert','Other'],mealSlotRank=e=>{const rank=mealSlotOrder.indexOf(e.mealPlannerSlot);return rank<0?mealSlotOrder.length:rank;},plannedMeals=events.filter(e=>e.mealPlannerRecipeId).sort((a,b)=>mealSlotRank(a)-mealSlotRank(b)||(a.time||'').localeCompare(b.time||''));
  const mealSection=`<section class="side-section day-meal-section${mealCollapsed?' is-collapsed':''}" aria-label="Plan a meal"><div class="day-meal-heading" data-day-section-header><div class="day-heading-help">${dayCollapseButton('toggle-day-meals','Plan a meal',mealCollapsed,'day-meal-content')}${heading('Plan a meal','meal','terracotta','M5 3v5a3 3 0 0 0 6 0V3M8 3v18m11 0V3c-3 0-4 4-4 7v3h4')}${featureHelpIcon('meal-summary')}</div>${mealCollapsed?`<span class="day-task-count">${plannedMeals.length} planned</span>`:''}<button type="button" class="day-meal-plan-button" data-action="add-calendar-meal" aria-label="Plan a meal">+ Meal</button></div><div id="day-meal-content" ${mealCollapsed?'hidden':''}>${plannedMeals.length?plannedMeals.map(e=>`<button type="button" class="day-planned-meal" ${calendarEventAction(e,date)} data-quick-delete-attached="true" aria-label="Open planned meal: ${esc(e.title)}"><span class="day-planned-meal-slot">${esc(e.mealPlannerSlot||'Meal')}${e.time?' · '+esc(e.time):''}</span><strong>${esc(e.title)}</strong><span aria-hidden="true">›</span></button>`).join(''):'<p class="empty-note">Choose a saved recipe or create a meal.</p>'}${mealShoppingScheduleShortcut(date,events)}</div></section>`;
  const legacyMealLaunch=`<div class="event-meal-actions"><button type="button" class="event-meal-launch" data-action="add-calendar-meal">${mealPlanner.calendarIcon()}<span>Plan a meal</span></button> ${featureHelpIcon('meal-summary')}</div>`;
  const taskSection=`<section class="side-section day-task-section${tasksCollapsed?' is-collapsed':''}"><div class="day-task-heading day-action-heading" data-day-section-header><div class="day-action-heading-main"><button type="button" class="day-task-collapse" data-day-section-toggle data-action="toggle-day-tasks" aria-expanded="${!tasksCollapsed}" aria-controls="day-task-list" aria-label="${tasksCollapsed?'Expand':'Collapse'} Things to do">${tasksCollapsed?'›':'⌄'}</button>${heading('Things to do','tasks','blue','M5 4h14v16H5zM8 9l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3')}${featureHelpIcon('tasks')}<span class="day-task-count" ${!preserveDayInkDisclosure()&&!tasks.length&&!inlineReminders.length?'hidden':''}>${tasks.filter(t=>t.done).length+inlineReminderDone}/${tasks.length+inlineReminders.length}</span></div><button class="text-action day-add-action" data-action="add-task">+ Task</button></div><div id="day-task-list" ${tasksCollapsed?'hidden':''}>${(tasks.map(taskRow).join('')+inlineReminders.map(e=>legacyReminderTaskRow(e,date)).join('')+(projectedCareCount?verdantTaskRows(date):''))||'<div class="empty-note">What would you like to get done?</div>'}</div></section>`;
  const reminderSection=`<section class="side-section day-reminder-section${remindersCollapsed?' is-collapsed':''}" aria-label="Reminders"><div class="day-reminder-heading day-action-heading" data-day-section-header><div class="day-action-heading-main">${dayCollapseButton('toggle-day-reminders','Reminders',remindersCollapsed,'day-reminder-list')}${heading('Reminders','reminders','ochre','M18 8a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 20h4')}${featureHelpIcon('reminders')}<span class="day-task-count">${reminders.length}</span></div>${preserveMealInkGeometry?'<span class="day-add-action day-add-reminder" aria-hidden="true" style="visibility:hidden">+ Reminder</span>':''}</div><div id="day-reminder-list" ${remindersCollapsed?'hidden':''}>${reminders.map(e=>`<div class="agenda-item calendar-reminder-row" style="${eventColourStyle(e)}"><span class="agenda-time">${esc(e.time||'All day')}</span><div><button ${calendarEventAction(e,date)} title="${esc(e.title)}">${esc(e.title)}</button>${entry(reminderOccurrenceKey(e.id,date))?`<small class="reminder-occurrence-status">${entry(reminderOccurrenceKey(e.id,date))==='completed'?'Done':'Dismissed'}</small>`:e.reminderEnabled===false?'<small class="reminder-occurrence-status">Notifications off</small>':''}</div></div>`).join('')||'<p class="empty-note">Anything you need to remember?</p>'}</div></section>`;
  const prioritySection=`<section class="priorities${prioritiesCollapsed?' is-collapsed':''}"><div class="day-writing-head" data-day-section-header><h2 class="small-heading day-section-heading"><button type="button" class="day-task-collapse" data-day-section-toggle data-action="toggle-day-priorities" aria-expanded="${!prioritiesCollapsed}" aria-controls="day-priority-list" aria-label="${prioritiesCollapsed?'Expand':'Collapse'} ${esc(priorityHeading)}">${prioritiesCollapsed?'›':'⌄'}</button>${sectionIcon('target', 'terracotta', 'M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5M12 11v2l4 2')}${priorityHeading}</h2><div class="day-tool-help" ${prioritiesCollapsed?'hidden':''}>${tools()}</div></div><div id="day-priority-list" ${prioritiesCollapsed?'hidden':''}>${priorityKeys
    .map((key,i) => {
      const n=i+1,
        value = priorityValue(key),
        done = priorityComplete(key),linked=linkedPriority(key);
      return `<div class="priority-input ${done ? 'is-done' : ''}" data-priority-colour="${i%3}"><span>${n}</span><textarea rows="1" data-entry="${key}" aria-label="Priority ${n}" class="priority-text ${done ? 'priority-completed' : ''}" ${linked?'readonly data-no-writing-tools data-no-quick-delete':''}>${esc(value)}</textarea><button type="button" class="priority-done" data-priority-done="${key}:done" aria-pressed="${done}" aria-label="${done ? 'Mark incomplete' : 'Mark complete'} priority ${n}" ${value.trim() ? '' : 'hidden'}>${done ? 'Done ✓' : 'Done'}</button>${priorityReturnControl(key,!!entry(key+':taskId'))}</div>`;
    })
    .join(
      '',
     )}${priorityAddControl(date)}</div></section>`;
  const agendaCount=(preserveMealInkGeometry?events:agendaEvents).length;
  const agendaSection=`<section class="day-agenda-section${agendaCollapsed?' is-collapsed':''}"><div class="day-agenda-header" data-day-section-header><div class="day-heading-help">${dayCollapseButton('toggle-day-agenda','On the agenda',agendaCollapsed,'day-agenda-content')}${heading('On the agenda', 'calendar', 'blue', 'M3 5h18M6 3v4m12-4v4M4 9h16v12H4z')}${featureHelpIcon('agenda')}</div>${agendaCollapsed?`<span class="day-task-count">${agendaCount} ${agendaCount===1?'entry':'entries'}</span>`:dayAgendaModeControl()}</div><div id="day-agenda-content" ${agendaCollapsed?'hidden':''}><small class="scratch-note" data-calendar-freshness ${calendarFreshness().startsWith('Cached')?'':'hidden'}>${esc(calendarFreshness())}</small>${state.settings.dayScheduleMode==='timeline'?renderDayTimeline(preserveMealInkGeometry?events:agendaEvents,date,{eventLabel:birthdayEntryMarkup,eventStyle:eventColourStyle,eventAttributes:calendarEventAction}):(preserveMealInkGeometry?events:agendaEvents).map((e) => `<div class="agenda-item title-coloured ${calendarEventLabel(e,date,state.entries).length>27?'agenda-long-title':''} ${isNotebookReminder(e) ? 'calendar-reminder-row' : ''}" style="${eventColourStyle(e)}"><span class="agenda-time">${e.time || 'All day'}</span><div><button ${calendarEventAction(e,date)} title="${isNotebookReminder(e) ? 'Reminder: ' : ''}${esc(calendarEventLabel(e, date, state.entries))}">${isNotebookReminder(e) ? eventIcons('bell') : ''}${birthdayEntryMarkup(e, date)}</button>${e.location && !e.mealPlannerRecipeId ? `<a class="agenda-meta agenda-location" href="${esc(eventMapsUrl(e.location))}" target="_blank" rel="noopener noreferrer" aria-label="Open ${esc(e.location)} in Google Maps">${eventIcons('pin')}${esc(e.location)}</a>` : ''}</div></div>`).join('') || '<div class="empty-note">A day with room to breathe.</div>'}<div class="calendar-agenda-actions"><button class="text-action" data-action="add-event">Add an appointment</button>${preserveMealInkGeometry?legacyMealLaunch:''}</div></div></section>`;
  const notesSection=`<section class="side-section day-ink-section${notesCollapsed?' is-collapsed':''}"><div class="day-heading-help" data-day-section-header>${dayCollapseButton('toggle-day-notes','Notes',notesCollapsed,'day-notes-content')}${heading('Notes', 'notes', 'ochre', 'M5 3h14v18H5zM8 7h8M8 11h8M8 15h6')}<button type="button" class="day-diary-copy" data-action="copy-day-to-diary" aria-label="Copy today's notes to Diary" title="Copy notes, intention and reflection to your diary">Copy to Diary</button>${diaryMarker(date)}</div>${dayReflectionCards}<div id="day-notes-content" class="day-ink-surface" ${notesCollapsed?'hidden':''}><canvas id="day-ink-canvas" aria-label="Handwriting canvas for today"></canvas><button class="day-ink-clear day-ink-toggle" type="button" data-toggle-day-ink aria-label="Toggle freehand drawing" aria-pressed="false" title="Freehand drawing"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 20l4-1 12-12-3-3L5 16l-1 4zM14 7l3 3"/></svg></button><button class="day-ink-clear" type="button" data-clear-day-ink="day:${date}:ink" aria-label="Clear handwritten notes" title="Clear handwriting" disabled><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button>${ruled(`day:${date}:notes`, 'Notes for today', 'style="min-height:240px"')}</div></section>`;
  const shopping=dailyShoppingHub(date,events),shared=sharedNotesDay(date);
  // Historic full-page highlights are tied to the previous geometry.
  // Keep those pages exactly as they were; all other days use the same logical
  // order on phone, tablet and desktop (including keyboard and screen readers).
  const spread=preserveMealInkGeometry?
    `${shopping}${shared}<div class="day-spread"><div>${prioritySection}${legacyDayHighlightLayout()?'':ritualSectionMarkup()}${legacyDayTasksLayout()?'':taskSection}${agendaSection}${legacyRitualGeometry()}</div><div>${legacyDayTasksLayout()?taskSection:''}${notesSection}${reminderSection}</div></div>`:
    `<div class="day-spread"><div>${prioritySection}${agendaSection}${taskSection}${ritualSectionMarkup()}${mealSection}</div><div>${notesSection}</div></div>${shopping}${shared}`;
  return `<section class="calendar-period day-period month-tone-${month() + 1}">${spread}</section>`;
}

function captureIdea() {
  openModal(
    'Capture an idea',
    `<form id="idea-capture" autocomplete="off"><label>Idea<input id="ringbound-capture-idea-title" name="title" autocomplete="off" type="text" required maxlength="200" autofocus placeholder="A thought worth keeping…"></label><label>Notes · optional<textarea name="body" placeholder="Let it out. No deadline needed."></textarea></label><p class="scratch-note">This stays parked in Bright Ideas until you choose to ignite it.</p><div class="modal-footer"><button class="secondary" type="button" data-action="close-modal">Cancel</button><button class="primary" type="submit">Park idea</button></div></form>`,
  );
}
const noteIcons = {
  paper:
    '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  pen: '<path d="m12 3 8 8-6 9-4 1-7-7 1-4Z M3 21l8-8"/><circle cx="12" cy="12" r="2"/>',
  pencil: '<path d="m15 5 4 4M4 20l4-1L21 6l-3-3L5 16Z"/>',
  highlighter: '<path d="m5 13 11-11 6 6-11 11zM5 13l-3 7 7-3M3 22h16"/>',
  colour:
    '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="9" r="1"/><circle cx="14" cy="7" r="1"/><circle cx="17" cy="13" r="1"/><path d="M8 19c-2-6 5-6 6 1"/>',
  lasso: '<path stroke-dasharray="3 2.5" d="M6 17C1 14 2 7 7 4c5-4 14-1 14 5 0 5-5 8-10 8"/><path d="M6 17c-3-1-4 3-1 4 3 1 5-2 6-4l2 4"/>',
  eraser: '<path d="m4 14 9-10 8 7-9 10H7Z M9 10l8 7M12 21h9"/>',
  attach: '<path d="m8 12 7-7a4 4 0 0 1 6 6L10 22a6 6 0 0 1-8-8L13 3M5 16 16 5"/>',
  undo: '<path d="M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12"/>',
  redo: '<path d="m15 5 5 5-5 5M20 10H10a6 6 0 0 0 0 12"/>',
  voice:
    '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',
};
const noteIcon = (name) =>
  `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${noteIcons[name] || noteIcons.paper}</svg>`;
const noteMedia = createNoteMedia({
  notebookId: () => KEY,
  entries: () => state.entries,
  current: () => noteId,
  save,
  render,
  esc,
  toast,
  blocked: () => accountLocked || externalChange || storageCorrupt,
  privateDrive: {
    exists: (note) => state.notes.some(n=>n.id===note),
    upload: Google.uploadPrivateNoteAttachment,
    download: Google.downloadPrivateNoteAttachment,
    save: (changes) => saveNotebookPatch(changes, {}, {mirrorFirst:true}),
    confirm: confirmAction,
  },
});
// The slider previews immediately; durable geometry is committed on release,
// focused-control exit or browser suspension, never on every pointer tick.
document.addEventListener('pointerdown',event=>noteMedia.geometryStart(event),true);
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,event=>noteMedia.geometryEnd(event),true);
document.addEventListener('focusout',event=>noteMedia.geometryChange(event.target),true);
window.addEventListener('pagehide',()=>noteMedia.flushGeometry());
document.addEventListener('visibilitychange',()=>{if(document.hidden)noteMedia.flushGeometry();});
const paperPresets = [['blank','Plain'],['lined','Ruled'],['grid','Squared'],['checklist','Tick List'],['dots','Dotted']];
function showPaperLibrary() {
  if (!noteId || !state.notes.some(n=>n.id===noteId)) return;
  const current = entry(paperEntry(noteId)) || 'blank', selected=entry(paperEntry(noteId,'library'));
  const prefix=paperEntry('paper-library','');
  const items=Object.keys(state.entries).filter(k=>k.startsWith(prefix)&&k.endsWith(':image'))
    .map(k=>({id:k.slice(prefix.length,-6),image:entry(k)}))
    .filter(item=>/^[-a-zA-Z0-9]+$/.test(item.id)&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.image));
  openModal('Paper library',`<p class="scratch-note">Choose a paper for this page. Your handwriting stays in place.</p><div class="idea-paper-library">${paperPresets.map(([key,label])=>`<button type="button" data-paper-choice="${key}" aria-pressed="${current===key}"><span class="paper-swatch idea-paper-${key}"></span><strong>${label}</strong></button>`).join('')}${entry(paperEntry(noteId,'custom'))?`<button type="button" data-paper-choice="custom" aria-pressed="${current==='custom'&&!selected}"><span class="paper-swatch paper-file-swatch">▧</span><strong>Imported paper</strong></button>`:''}${items.map(item=>`<button type="button" data-paper-library-id="${esc(item.id)}" aria-pressed="${current==='custom'&&selected===item.id}"><img class="paper-swatch" src="${esc(item.image)}" alt="" loading="lazy"><strong>${esc(entry(paperEntry('paper-library',item.id+':title'))||'AI paper')}</strong></button>`).join('')}</div><div class="paper-library-actions">${aiPhotoButton('data-ai-notebook-paper','Create paper with AI')}<button type="button" class="secondary" data-action="idea-custom-paper">Import paper</button></div><p class="scratch-note">AI paper is saved in your library for use on other pages. Ask for a clean background with room to write.</p>`);
}
async function chooseIdeaPaper(paper,library='') {
  const note=noteId;
  if(!note||!state.notes.some(n=>n.id===note))return;
  if(await saveNotebookPatch({[paperEntry(note)]:paper,[paperEntry(note,'library')]:library||undefined},{},{mirrorFirst:true})){
    closeModal();render();
  }else toast('Paper could not be saved. Please try again.');
}
function deleteAllQuickNotes(){
  if(ideaCollectionFilter!=='inbox')return;
  const roots=new Set(state.notes.filter(n=>!n.parentIdeaId&&!n.collectionId&&n.quickCapture&&n.quickCaptureInbox!==false).map(n=>n.id));
  if(!roots.size)return;
  const count=state.notes.filter(n=>roots.has(n.id)||roots.has(n.parentIdeaId)).length,key=KEY;
  confirmAction('Delete all Quick Notes?',`${roots.size} quick notes (${count} pages) will move to Recently deleted. Collections and saved notebook pages stay unchanged.`,async()=>{
    if(KEY!==key||accountLocked||storageCorrupt||externalChange)throw Error('Notebook changed. Reopen Quick Notes and try again.');
    const eligible=new Set(state.notes.filter(n=>roots.has(n.id)&&!n.parentIdeaId&&!n.collectionId&&n.quickCapture&&n.quickCaptureInbox!==false).map(n=>n.id));
    const pages=state.notes.filter(n=>eligible.has(n.id)||eligible.has(n.parentIdeaId));
    if(!pages.length)return;
    snapshot();
    const oldNotes=state.notes,oldTrash=state.trash,oldNote=noteId;
    const ids=new Set(pages.map(n=>n.id)),time=new Date().toISOString();
    state.trash=[...pages.map(item=>({id:id(),collection:'notes',item:structuredClone(item),time,bulkQuickNote:true})),...state.trash];
    state.notes=state.notes.filter(n=>!ids.has(n.id));
    if(ids.has(noteId))noteId=null;
    const saved=save();
    if(!saved){await mirrorQueue;if(storageError){state.notes=oldNotes;state.trash=oldTrash;noteId=oldNote;throw Error('Could not save the deletion. Your notes are still here.');}}
    render();
  },'Delete all Quick Notes');
}
function notebookPhotoFromAI(button) {
  const key = KEY,
    note = noteId,
    paper = Object.hasOwn(button.dataset, 'aiNotebookPaper');
  const active = () =>
    button.isConnected &&
    key === KEY &&
    noteId === note &&
    !!state.notes.find((n) => n.id === note) &&
    !accountLocked &&
    !storageCorrupt &&
    !externalChange;
  if (!active()) return;
  openAIPhotoSource({
    title: paper ? 'Create paper with AI' : 'Create an image for this page',
    paper,
    isActive: active,
    onPhoto: async ({ file, dataURL }) => {
      if (paper) {
        const libraryId=id();
        const saved = await saveNotebookPatch({
          [paperEntry('paper-library',libraryId+':image')]: dataURL,
          [paperEntry('paper-library',libraryId+':title')]: 'AI paper · '+new Date().toLocaleDateString('en-GB'),
          [paperEntry(note,'library')]:libraryId,
          [paperEntry(note)]: 'custom',
        },{},{mirrorFirst:true});
        if (saved && active()) {closeModal();render();}
        return saved;
      }
      const added = await noteMedia.addTo(note, file, null, key, active);
      if (added && active()) render();
      return added;
    },
  });
}
document.addEventListener('click', (event) => {
  const choice=event.target.closest?.('[data-paper-choice],[data-paper-library-id]');
  if(choice){if(choice.dataset.paperLibraryId)chooseIdeaPaper('custom',choice.dataset.paperLibraryId);else chooseIdeaPaper(choice.dataset.paperChoice);return;}
  const button = event.target.closest?.('[data-ai-notebook-image],[data-ai-notebook-paper]');
  if (button) notebookPhotoFromAI(button);
});
function renderLaunchpad() {
  const ideas = state.notes;
  let n = ideas.find((idea) => idea.id === noteId);
  if (!n) {
    n =
      ideas.find((idea) => !idea.parentIdeaId && idea.ideaStatus !== 'ignited') ||
      ideas.find((idea) => !idea.parentIdeaId) ||
      ideas[0];
    noteId = n?.id || null;
  }
  const idea = n?.parentIdeaId
    ? ideas.find((candidate) => candidate.id === n.parentIdeaId) || n
    : n;
  const pages = idea
    ? [idea, ...ideas.filter((candidate) => candidate.parentIdeaId === idea.id)]
    : [];
  state.collections = Array.isArray(state.collections) ? state.collections : [];
  const selectedCollection = state.collections.find(
    (collection) => collection.id === ideaCollectionFilter,
  );
  const inboxItems = (
    selectedCollection
      ? ideas.filter((item) => item.collectionId === selectedCollection.id)
      : ideas.filter(
          (item) => !item.collectionId && item.quickCapture && item.quickCaptureInbox !== false,
        )
  )
    .filter((item) => !item.parentIdeaId)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const collectionNav = `<nav class="idea-inbox-nav" aria-label="Quick Notes and collections"><button type="button" data-idea-filter="inbox" aria-pressed="${ideaCollectionFilter === 'inbox'}">Quick Notes <small>${ideas.filter((item) => item.quickCapture && item.quickCaptureInbox !== false && !item.collectionId && !item.parentIdeaId).length}</small></button>${state.collections.map((collection) => `<button type="button" data-idea-filter="${esc(collection.id)}" aria-pressed="${ideaCollectionFilter === collection.id}">${esc(collection.name)} <small>${ideas.filter((item) => item.collectionId === collection.id && !item.parentIdeaId).length}</small></button>`).join('')}<button type="button" data-action="idea-collection-create">+ Collection</button></nav>${selectedCollection ? `<div class="idea-collection-manage"><button type="button" data-action="idea-collection-rename" data-collection-id="${esc(selectedCollection.id)}">Rename</button><button type="button" data-action="idea-collection-delete" data-collection-id="${esc(selectedCollection.id)}">Delete collection</button></div>` : ''}`;
  const inboxList = `<div class="idea-inbox-title"><h2 class="small-heading">${selectedCollection ? esc(selectedCollection.name) : 'Quick Notes'} · ${inboxItems.length}</h2>${!selectedCollection && inboxItems.length ? '<button type="button" class="text-action danger" data-action="quick-notes-delete-all">Delete all</button>' : ''}</div>${
    inboxItems
      .map((item) => {
        const safe = normaliseShareUrl(item.sharedUrl),
          title =
            item.previewMetadata?.title ||
            item.sharedTitle ||
            item.title ||
            entry('note:' + item.id)
              .trim()
              .split('\\n')[0]
              .slice(0, 50) ||
            'Quick note',
          meta = item.previewMetadata || {},
          thumb = normaliseShareUrl(meta.thumbnailUrl),
          favicon = normaliseShareUrl(meta.faviconUrl),
          description = meta.description || '',
          video = (item.contentType || meta.contentType) === 'video';
        const organise = `<div class="idea-link-card-actions"><button type="button" data-action="idea-organise" data-note-id="${esc(item.id)}">${item.collectionId ? 'Move' : 'Organise'}</button><button type="button" data-delete-note="${esc(item.id)}">Delete</button></div>`;
        return safe
          ? `<article class="idea-inbox-card ${item.id === idea?.id ? 'active' : ''} ${video ? 'is-video' : ''}">${thumb ? `<a class="idea-preview-image" href="${esc(safe)}" target="_blank" rel="noopener noreferrer" aria-label="${video ? 'Watch' : 'Open'} ${esc(title)}"><img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.idea-preview-image').hidden=true">${video ? '<span class="idea-preview-play" aria-hidden="true">▶</span>' : ''}</a>` : ''}<div class="idea-preview-copy"><button data-note="${esc(item.id)}">${esc(title)}</button><small>${favicon ? `<img class="idea-favicon" src="${esc(favicon)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}${video ? 'Video · ' : ''}${esc(item.source || shareSource(safe))}${item.capturedAt ? ` · Saved ${esc(new Date(item.capturedAt).toLocaleDateString('en-GB'))}` : ''}</small>${description ? `<p>${esc(description)}</p>` : ''}${
              entry('note:' + item.id).trim()
                ? `<p class="idea-preview-note">${esc(
                    entry('note:' + item.id)
                      .trim()
                      .slice(0, 140),
                  )}</p>`
                : ''
            }<a class="idea-preview-open" href="${esc(safe)}" target="_blank" rel="noopener noreferrer">${video ? 'Watch video' : 'Open website'} ↗</a>${organise}</div></article>`
          : `<article class="idea-inbox-card idea-note-card"><button data-note="${esc(item.id)}">${esc(title)}</button>${organise}</article>`;
      })
      .join('') ||
    '<p class="empty-note">Nothing here yet. Captures and shared links will appear in Quick Notes.</p>'
  }`;
  const savedList = ['parked', 'ignited']
    .map(
      (status) =>
        `<h2 class="small-heading">${status === 'parked' ? 'Notebook Pages' : 'Ideas turned into plans'}</h2>${ideas
          .filter(
            (item) =>
              !item.parentIdeaId &&
              (!item.quickCapture || item.quickCaptureInbox === false) &&
              !item.collectionId &&
              (item.ideaStatus === 'ignited' ? 'ignited' : 'parked') === status,
          )
          .map(
            (item) =>
              `<button class="${item.id === idea?.id ? 'active' : ''}" data-note="${item.id}">${esc(
                item.title ||
                  entry('note:' + item.id)
                    .trim()
                    .split('\\n')[0]
                    .slice(0, 50) ||
                  'New idea',
              )}</button>`,
          )
          .join('')}`,
    )
    .join('');
  const list = collectionNav + inboxList + savedList;
  if (!n)
    return `<div class="launchpad-layout bright-ideas-enhanced"><section class="launchpad-empty"><p class="empty-note">Start with a blank page for your next thought.</p><div class="launchpad-empty-actions"><button class="primary" data-action="quick-capture">+ Quick Notes</button><button class="secondary" data-action="idea-page">New idea</button><button class="secondary" data-action="idea-collections" aria-expanded="${ideaInboxOpen}" aria-label="Open Quick Notes &amp; Collections">▤ Quick Notes &amp; Collections</button></div></section><aside class="idea-collection-popover" ${ideaInboxOpen ? '' : 'hidden'}><div class="idea-collection-head"><strong>Quick Notes &amp; Collections</strong><button type="button" class="idea-mini-close" data-action="idea-collections" aria-label="Close Quick Notes">×</button></div>${collectionNav}<button class="primary" data-action="quick-capture">+ New quick note</button>${inboxList}</aside></div>`;
  const paper = entry(paperEntry(n.id)) || 'blank',
    custom = entry(paperEntry(n.id, 'library')) ? entry(paperEntry('paper-library',entry(paperEntry(n.id,'library'))+':image')) || entry(paperEntry(n.id,'custom')) : entry(paperEntry(n.id, 'custom')),
    customType = entry(paperEntry(n.id,'library')) && entry(paperEntry('paper-library',entry(paperEntry(n.id,'library'))+':image')) ? 'image/jpeg' : entry(paperEntry(n.id, 'custom-type')) || 'image/jpeg',
    converted = entry(paperEntry(n.id, 'mode')) === 'text';
  const background =
    paper === 'custom' && custom
      ? customType === 'application/pdf'
        ? `<object class="idea-custom-paper" data="${esc(custom)}" type="application/pdf" aria-label="Imported PDF background"></object>`
        : `<div class="idea-custom-paper" style="background-image:url('${esc(custom)}')" aria-hidden="true"></div>`
      : '';
  const tool = (icon, label, attrs) =>
    `<button type="button" class="idea-tool" ${attrs} aria-label="${label}" title="${label}">${noteIcon(icon)}</button>`;
  const toolbar = `<div class="idea-native-toolbar" role="toolbar" aria-label="Handwriting tools">
  <button type="button" class="idea-tool idea-tool-captioned paper-picker" data-action="idea-paper-library" aria-label="Paper library"><span>${noteIcon('paper')}</span><small>Paper</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-ink-tool="pen" aria-label="Pen"><span>${noteIcon('pen')}</span><small>Pen</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-ink-tool="pencil" aria-label="Pencil"><span>${noteIcon('pencil')}</span><small>Pencil</small></button>
  <button type="button" class="idea-tool idea-tool-captioned idea-highlight-tool" data-ink-tool="highlighter" aria-label="Highlighter" title="Highlight directly on the note or imported paper" ${converted?'disabled':''}><span>${noteIcon('highlighter')}</span><small>Highlight</small></button>
  <label class="idea-tool-control idea-colour" title="Choose Colour">${noteIcon('colour')}<span class="idea-tool-caption">Colour</span><input type="color" data-ink-colour value="${esc(noteDrawingColour(state.settings.noteTool||inkTool))}" aria-label="Choose colour"></label>
  <button type="button" class="idea-tool idea-tool-captioned" data-ink-tool="eraser" aria-label="Eraser" title="Tap again to return to the previous drawing tool"><span>${noteIcon('eraser')}</span><small>Eraser</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-ink-tool="lasso" aria-label="Lasso" title="Circle handwriting, then drag to move it" ${converted?'disabled':''}><span>${noteIcon('lasso')}</span><small>Lasso</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-note-attach aria-label="Add attachment"><span>${noteIcon('attach')}</span><small>Attach</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-action="undo-ink" aria-label="Undo"><span>${noteIcon('undo')}</span><small>Undo</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-action="redo-ink" aria-label="Redo"><span>${noteIcon('redo')}</span><small>Redo</small></button>
  <button type="button" class="idea-tool idea-tool-captioned" data-note-record aria-label="Voice memo"><span>${noteIcon('voice')}</span><small>Voice</small></button>
  <div class="idea-size-popover" data-idea-size-popover hidden role="group" aria-label="Stroke size"><label><span class="idea-size-label">Pen size</span><input type="range" min="1" max="40" step="1" value="${state.settings.notePenSize || state.settings.noteSize || ideaInkSize}" data-ink-size aria-label="Pen stroke thickness"><span class="idea-size-preview" aria-hidden="true"><i></i></span></label></div>
</div>

<div class="note-mode-switch" role="group" aria-label="Idea actions"><button type="button" data-action="idea-page" aria-label="New Idea"><span class="idea-action-icon" aria-hidden="true">💡</span><small>New Idea</small></button><button type="button" data-action="idea-add-page" aria-label="Add Page"><span class="idea-action-icon" aria-hidden="true">▧</span><small>Add Page</small></button><button type="button" data-note-mode="ink" aria-pressed="${!converted}"><span class="idea-action-icon" aria-hidden="true">✎</span><small>Draw</small></button><button type="button" data-note-mode="text" aria-pressed="${converted}"><span class="idea-action-icon" aria-hidden="true">⌨</span><small>Type / Scribble</small></button><button type="button" data-action="idea-collections" aria-expanded="${ideaInboxOpen}" aria-label="Open Quick Notes &amp; Collections"><span class="idea-action-icon" aria-hidden="true">▤</span><small>Quick Notes &amp; Collections</small></button></div><input type="file" id="note-attachment-file" accept="image/*,audio/*,.pdf,.txt,.doc,.docx" hidden>`;

  const pageTabs =
    pages.length > 1
      ? `<nav class="idea-page-tabs" aria-label="Pages">${pages.map((item, index) => `<button type="button" class="${item.id === n.id ? 'active' : ''}" data-note="${item.id}" aria-current="${item.id === n.id ? 'page' : 'false'}">Page ${index + 1}</button>`).join('')}</nav>`
      : '';
  const safeSharedUrl = normaliseShareUrl(n.sharedUrl);
  const linkPreview = safeSharedUrl
    ? (() => {
        const meta = n.previewMetadata || {},
          thumb = normaliseShareUrl(meta.thumbnailUrl),
          favicon = normaliseShareUrl(meta.faviconUrl),
          video = (n.contentType || meta.contentType) === 'video';
        return `<article class="quick-capture-link saved-link ${video ? 'is-video' : ''}">${thumb ? `<a class="saved-link-image" href="${esc(safeSharedUrl)}" target="_blank" rel="noopener noreferrer" aria-label="${video ? 'Watch' : 'Open'} ${esc(meta.title || n.sharedTitle || 'saved link')}"><img src="${esc(thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.saved-link-image').hidden=true">${video ? '<span class="idea-preview-play" aria-hidden="true">▶</span>' : ''}</a>` : ''}<small>${favicon ? `<img class="idea-favicon" src="${esc(favicon)}" alt="" referrerpolicy="no-referrer">` : ''}${video ? 'Video · ' : ''}${esc(n.source || shareSource(safeSharedUrl))}</small><strong>${esc(meta.title || n.sharedTitle || 'Saved page')}</strong>${meta.description ? `<p>${esc(meta.description)}</p>` : ''}<a href="${esc(safeSharedUrl)}" target="_blank" rel="noopener noreferrer">${video ? 'Open original video' : 'Open original website'} ↗</a>${n.capturedAt ? `<time datetime="${esc(n.capturedAt)}">Saved ${esc(new Date(n.capturedAt).toLocaleDateString('en-GB'))}</time>` : ''}</article>`;
      })()
    : '';
  const page = converted
    ? `<div class="idea-converted-wrap">${linkPreview}<textarea class="idea-converted-editor" data-entry="note:${n.id}" aria-label="Converted note text" placeholder="Your note">${esc(entry('note:' + n.id))}</textarea><button class="secondary" data-action="idea-restore-ink">Return to handwriting</button></div>`
    : `<div class="idea-page-surface idea-paper-${paper}">${background}<canvas class="ink-canvas idea-native-canvas" id="ink-canvas" aria-label="Handwriting and sketch canvas" aria-describedby="idea-lasso-status"></canvas></div>`;
  return `<div class="launchpad-layout bright-ideas-enhanced"><section class="note-editor">${toolbar}<div class="idea-editor-head"><div class="idea-title-field"><input type="text" id="ringbound-note-title-${esc(idea.id)}" name="ringbound-note-title-${esc(idea.id)}" autocomplete="off" data-note-title="${esc(idea.id)}" aria-label="Idea title" placeholder="Title · optional" maxlength="120" value="${esc(idea.title)}"><button type="button" class="idea-title-clear" data-clear-note-title="${esc(idea.id)}" aria-label="Clear idea title" title="Clear title"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg></button></div><div class="idea-page-actions"><button class="text-action danger" data-delete-note="${n.id}">${n.parentIdeaId ? 'Delete page' : 'Delete idea'}</button></div></div>${pageTabs}<div id="idea-lasso-status" class="idea-selection-status" aria-live="polite" hidden></div>${page}${noteMedia.html(n.id)}</section><aside class="idea-collection-popover" ${ideaInboxOpen ? '' : 'hidden'}><div class="idea-collection-head"><strong>Quick Notes &amp; Collections</strong><button type="button" class="idea-mini-close" data-action="idea-collections" aria-label="Close Quick Notes">×</button></div><button class="primary" data-action="quick-capture">+ New quick note</button><div class="note-list">${list}</div></aside></div>`;
}
function igniteIdea(k) {
  const n = state.notes.find((n) => n.id === k);
  if (!n?.idea || n.ideaStatus === 'ignited') return;
  openModal(
    'Ignite an idea',
    `<form id="idea-ignite" data-id="${esc(k)}"><p>Choose one concrete next step. Your original idea and sketches stay safe in Bright Ideas.</p><div class="form-grid"><label class="wide">Next step<input name="title" type="text" value="${esc(n.title)}" maxlength="200" required></label><label>Place it in<select name="destination" id="ignite-destination"><option value="matrix">Weekly Focus Engine</option><option value="calendar">Calendar time block</option></select></label><label>Planning date<input name="date" type="date" value="${date}" required></label><div class="wide form-grid" id="ignite-matrix-fields"><label>Effort<select name="effort"><option value="low">Low</option><option value="high">High</option></select></label><label>Importance<select name="importance"><option value="high">High</option><option value="low">Low</option></select></label></div><div class="wide form-grid" id="ignite-calendar-fields" hidden><label>Start<input name="time" type="time" value="09:00"></label><label>End<input name="endTime" type="time" value="09:30"></label></div></div><p class="scratch-note">Matrix tasks go into the week containing your planning date. An extra Strategic Anchor waits if one is already active.</p><div class="modal-footer"><button class="secondary" type="button" data-action="close-modal">Keep parked</button><button class="primary" type="submit">Ignite next step</button></div></form>`,
  );
  document.querySelector('#ignite-destination').onchange = (e) => {
    const calendar = e.target.value === 'calendar';
    document.querySelector('#ignite-calendar-fields').hidden = !calendar;
    document.querySelector('#ignite-matrix-fields').hidden = calendar;
  };
}

function renderNotes() {
  let n = state.notes.find((n) => n.id === noteId && !n.idea);
  if (!n) {
    n = state.notes.find((n) => !n.idea);
    noteId = n?.id || null;
  }
  return `<div class="notes-layout"><aside><button class="primary" data-action="add-note" style="width:100%;margin-bottom:16px">+ New page</button><div class="note-list">${state.notes
    .filter((n) => !n.idea)
    .map(
      (n) =>
        `<button class="${n.id === noteId ? 'active' : ''}" data-note="${n.id}">${esc(n.title || 'Untitled page')}</button>`,
    )
    .join(
      '',
    )}</div></aside><section class="note-editor">${n ? `<input type="text" id="ringbound-note-title-${esc(n.id)}" name="ringbound-note-title-${esc(n.id)}" autocomplete="off" data-note-title="${esc(n.id)}" aria-label="Note title" placeholder="Give this page a title" value="${esc(n.title)}"><div class="note-controls">${tools()}<button class="text-action danger" data-delete-note="${n.id}">Delete page</button></div>${ruled(`note:${n.id}`, 'Your thoughts, in your own words')}<div class="unbound-ai-photo-actions"><button class="quiet-button" type="button" data-note-attach>Add attachment</button>${aiPhotoButton('data-ai-notebook-image')}</div><input type="file" id="note-attachment-file" accept="image/*,.pdf,.txt,.doc,.docx" hidden>${noteMedia.html(n.id)}<details><summary class="scratch-note">Sketch & original handwriting</summary><p class="scratch-note">Pen strokes stay as ink. For text in the handwriting font, use Scribble in the writing area above.</p><div class="ink-toolbar"><button data-ink-tool="pen" class="active">Pen</button><button data-ink-tool="highlighter">Highlight</button><button data-ink-tool="eraser">Erase strokes</button><button data-ink-tool="lasso" title="Circle handwriting, then drag to move it">Lasso</button><button data-action="undo-ink">Undo</button><button data-action="redo-ink">Redo</button><button data-action="clear-ink">Erase sketch</button></div><div id="idea-lasso-status" class="idea-selection-status" aria-live="polite" hidden></div><canvas class="ink-canvas" id="ink-canvas" aria-label="Handwriting and sketch area" aria-describedby="idea-lasso-status"></canvas></details>` : '<p class="empty-note">A fresh page for whatever comes to mind.</p>'}</section></div>`;
}

const appointmentIcons = {
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  date: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  pin: '<path d="M20 10c0 6-8 10-8 10S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bell: '<path d="M5 16h14l-2-3v-3a5 5 0 0 0-10 0v3l-2 3Zm5 3a2 2 0 0 0 4 0Z"/>',
  description: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8m-8 4h8m-8 4h5"/>',
  repeat: '<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15m-14 8-4 4 4 4m14-9v2a3 3 0 0 1-3 3H3"/>',
  mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-3 0h6"/>',
  count: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m6 13 2 2 4-5m3 1h3m-3 4h3"/>',
  sliders: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/>',
  share:
    '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L4 20l1.1-4.2a8.5 8.5 0 1 1 15.9-4.3Z"/><path d="M8 10h8m-8 4h5"/>',
};
function eventIcons(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${appointmentIcons[name]}</svg>`;
}
const reminderTimes = [
  ['0', 'At the time'],
  ['5', '5 minutes before'],
  ['10', '10 minutes before'],
  ['15', '15 minutes before'],
  ['30', '30 minutes before'],
  ['60', '1 hour before'],
  ['120', '2 hours before'],
  ['1440', '1 day before'],
  ['10080', '1 week before'],
];
function eventForm(
  eventId = null,
  { localByDefault = false, mealByDefault = false, occurrence = null, mealSlot = null } = {},
) {
  const e = findEvent(eventId) || {
    date,
    time: '',
    endTime: '',
    title: '',
    category: 'personal',
    repeat: 'none',
    notes: '',
    location: '',
    reminder: '',
  };
  const isMealEvent = mealByDefault || !!e.mealPlannerRecipeId;
  const birthdayDay = occurrence || (eventOnDate(e, date) ? date : e.date);
  const birthYear = eventBirthYear(e, state.entries),
    age = birthdayAge(e, birthdayDay, state.entries);
  const birthday = isBirthdayEvent(e) || birthYear !== null;
  const linked = !!e.google,
    calendarOptions = state.googleCalendars.filter((c) =>
      ['owner', 'writer'].includes(c.accessRole),
    );
  const reminderValue = linked ? 'keep' : String(e.reminder ?? '');
  const extraReminder =
    /^\d+$/.test(reminderValue) &&
    Number(reminderValue) <= 10080 &&
    !reminderTimes.some(([v]) => v === reminderValue)
      ? [[reminderValue, reminderValue + ' minutes before']]
      : [];
  const knownGoogle = e.googleReminders;
  const googleSummary = knownGoogle?.useDefault
    ? 'Uses Google Calendar defaults.'
    : knownGoogle?.overrides?.length
      ? knownGoogle.overrides
          .map(
            ({ method, minutes }) =>
              `${method === 'email' ? 'Email' : 'Calendar notification'} · ${minutes === 0 ? 'at the time' : minutes + ' min before'}`,
          )
          .join('; ') + '.'
      : knownGoogle?.useDefault === false
        ? 'No reminders are currently set.'
        : 'Your existing Google reminders will be kept.';
  openModal(
    isMealEvent
      ? 'Meal Planner'
      : birthday
        ? age === null
          ? 'Birthday'
          : `Birthday · turns ${age}`
        : eventId
          ? 'Appointment'
          : 'New appointment',
    `
 ${isMealEvent?`<div class="meal-guide-heading">${featureHelpIcon('meal-guide','meal-guide-link',{inline:true,label:'Guide & narration'})}</div><div class="meal-guide-help-slot" data-meal-help-slot hidden></div>`:''}
 <form id="event-form" data-id="${esc(eventId || '')}" data-google-linked="${linked}" data-google-etag="${esc(e.google?.etag || '')}" data-operation-id="${id()}"${isMealEvent?' class="meal-event-form"':''}>
  ${linked ? `<div class="event-editor-source">${eventIcons('date')}<span>Google Calendar${e.google.recurring ? ' · Changes apply to this occurrence only.' : '.'}</span></div>` : ''}
  <div class="event-editor-source event-connection-recovery" data-event-connection hidden><span data-event-connection-status role="status">Google Calendar needs to reconnect before you can save.</span><button type="button" class="secondary" data-event-reconnect>Reconnect Google Calendar</button><button type="button" class="secondary" data-event-direct>Connect directly (this session)</button></div>
  <div class="form-grid event-editor-grid">
   ${!isMealEvent ? `<label class="wide event-editor-title">Title<input name="title" type="text" required maxlength="200" value="${esc(e.title)}" placeholder="What’s happening?" autofocus></label>` : ''}
   ${isMealEvent?'<div class="wide mp-planned-today" data-meal-day-summary></div>':''}
   ${isMealEvent ? mealPlanner.calendarFields(mealSlot&&!eventId?{...e,mealPlannerSlot:mealSlot}:e, { recipeRequired: mealByDefault && !eventId }) : ''}
   <fieldset class="wide event-editor-card event-editor-when">
    <legend>${eventIcons('date')} When</legend>
    <div class="form-grid">
     <label ${isMealEvent ? 'class="wide"' : ''}>${isMealEvent ? 'Date' : 'Start date'}<input name="date" type="date" required value="${esc(e.date)}"></label>

     ${isMealEvent ? '<div class="wide mp-serve-time"><div class="form-grid">' : ''}
     <label ${isMealEvent?'hidden':''}>End date<input name="endDate" type="date" required value="${esc(e.endDate || e.lastDate || e.date)}"></label>
     <div class="wide event-quick-time">
      <div class="event-quick-time-heading"><span>Time <small>24-hour · type 4 digits</small></span><button type="button" class="event-all-day" data-event-all-day aria-pressed="${!e.time}">All day</button></div>
      <div class="event-time-fields">
       <label>${isMealEvent?'Serve at (optional)':'Start time'}<input name="time" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" maxlength="8" pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?" title="Type four digits, for example 0830 for 08:30" placeholder="HH:MM" data-no-writing-tools data-no-quick-delete value="${esc(e.time || '')}"></label>
       <span aria-hidden="true" class="event-time-arrow">→</span>
       <label>End time<input name="endTime" type="text" inputmode="numeric" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" maxlength="8" pattern="(?:[01][0-9]|2[0-3]):[0-5][0-9](?::[0-5][0-9])?" title="Type four digits, for example 0930 for 09:30" placeholder="HH:MM" data-no-writing-tools data-no-quick-delete value="${esc(e.endTime || '')}"></label>
      </div>
      <div class="event-duration-line"><span>Duration</span><div class="event-duration-options" role="group" aria-label="Set appointment duration">${[[15,'15 min'],[30,'30 min'],[60,'1 hr'],[90,'1½ hr'],[120,'2 hr']].map(([minutes,label])=>`<button type="button" data-event-duration="${minutes}">${label}</button>`).join('')}</div></div>
     </div>
     ${isMealEvent ? '</div></div>' : ''}
    </div>
   </fieldset>
   ${isMealEvent ? `<div class="wide" hidden><div class="form-grid"><label class="wide event-editor-title">Calendar title<input name="title" type="text" maxlength="200" value="${esc(e.title)}" placeholder="Uses the recipe name"></label>` : ''}
   ${
     !isMealEvent
       ? `<fieldset class="wide event-editor-card">
    <legend>${eventIcons('pin')} Where &amp; what</legend>
    <div class="form-grid">
     <div class="wide event-editor-location">
      <label><span class="event-label-icon terracotta">${eventIcons('pin')} Location</span><input name="location" type="text" value="${esc(e.location)}" maxlength="200" placeholder="Place, address or Maps link"></label>
      <a class="event-editor-link" data-event-map target="_blank" rel="noopener noreferrer" hidden>${eventIcons('pin')} Google Maps</a>
     </div>
     <label class="wide"><span class="event-label-icon petrol">${eventIcons('description')} Description</span><textarea name="notes" rows="2" placeholder="Add any useful details">${esc(e.notes)}</textarea></label>
    </div>
   </fieldset>`
       : ''
   }
   <fieldset class="wide event-editor-card">
    <legend>${eventIcons('bell')} Reminders &amp; repetition</legend>
    <div class="form-grid">
     <label>Save to<select name="destination" ${linked ? 'disabled' : ''}><option value="local">This notebook</option>${calendarOptions.map((c) => `<option value="${esc(c.id)}" ${e.google?.calendar === c.id || (!eventId && !localByDefault && Google.connected() && state.settings.defaultCalendar === c.id) ? 'selected' : ''}>Google · ${esc(c.summary)}</option>`).join('')}${linked && !calendarOptions.some((c) => c.id === e.google.calendar) ? `<option value="${esc(e.google.calendar)}" selected>Google Calendar</option>` : ''}</select></label>
     <label><span class="event-label-icon sage">${eventIcons('repeat')} Repeat</span><select name="repeat" ${linked ? 'disabled' : ''}>${[
       ['none', 'Does not repeat'],
       ['daily', 'Every day'],
       ['weekly', 'Every week'],
       ['monthly', 'Every month'],
       ['yearly', 'Every year'],
     ]
       .map(([v, t]) => `<option value="${v}" ${e.repeat === v ? 'selected' : ''}>${t}</option>`)
       .join('')}</select></label>
     <label><span class="event-label-icon gold">${eventIcons('bell')} Reminder</span><select name="reminder">
      ${linked ? '<option value="keep" selected>Keep current Google settings</option>' : ''}
      <option value="">No reminder</option><option value="off">No reminder</option>
      ${[...reminderTimes, ...extraReminder].map(([v, t]) => `<option value="${v}" ${reminderValue === v ? 'selected' : ''}>${t}</option>`).join('')}
     </select></label>
     <label>Remind me via<select name="reminderChannel"><option value="calendar">Calendar</option><option value="email">Email via Google Calendar</option><option value="both">Calendar and email</option></select></label>
     <p class="wide event-editor-hint" data-event-reminder-hint data-google-reminder-summary="${esc(googleSummary)}"></p>
     ${
       !isMealEvent
         ? `<div class="wide event-editor-sharing">
      <a class="event-editor-link" data-event-whatsapp target="_blank" rel="noopener noreferrer" aria-describedby="event-whatsapp-help" hidden>${eventIcons('share')} Share on WhatsApp</a>
      <small id="event-whatsapp-help" hidden>Opens a draft with the title and time. You choose who to send it to. No scheduled sending.</small>
     </div>`
         : ''
     }
    </div>
   </fieldset>
   ${
     !isMealEvent
       ? `<details class="wide event-editor-organise"><summary>Category &amp; colour</summary>
    <div class="form-grid">
     <label>Category<select name="category">${['personal', 'work', 'family'].map((c) => `<option value="${c}" ${e.category === c ? 'selected' : ''}>${c[0].toUpperCase() + c.slice(1)}</option>`).join('')}</select></label>
     <label>Colour for matching titles<select name="titleColour"><option value="">Automatic</option>${EVENT_PALETTE.map((c, i) => `<option value="${c}" ${state.entries[colourKeyForEditor(e.title)] === c ? 'selected' : ''}>${['Amber', 'Blue', 'Green', 'Purple', 'Pink', 'Teal', 'Sand', 'Olive', 'Lavender', 'Peach', 'Sage', 'Stone'][i]}</option>`).join('')}</select><small>Applies to every entry with this title.</small></label>
    </div>
   </details>`
       : ''
   }
   ${isMealEvent ? '</div></div>' : ''}
   ${
     !isMealEvent
       ? `<details class="wide event-editor-organise" ${birthday ? 'open' : ''}><summary>Birthday${age !== null ? ` · turns ${age}` : ''}</summary>
    <label>Birth year<input name="birthYear" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="e.g. 1985" value="${birthYear ?? ''}"></label>
    <p class="event-editor-hint">Enter it once and Ringbound shows the age in each year. Leave it blank if unknown.</p>
    ${eventId ? `<button type="button" class="secondary" data-save-birth-year="${esc(eventId)}" data-birthday-day="${esc(birthdayDay)}">Save birth year</button> <small>Only changes the display in Ringbound.</small>` : ''}
   </details>`
       : ''
   }
  </div>
  <div id="form-error" class="error-text" role="alert"></div>
  <div class="modal-footer">${eventId ? `<button type="button" class="secondary danger" data-delete-event="${esc(eventId)}" data-event-day="${esc(birthdayDay)}">Delete</button>` : ''}${isMealEvent ? '' : tools()}<button type="button" class="secondary" data-action="close-modal">${isMealEvent && eventId ? 'Close' : 'Cancel'}</button><button type="submit" class="primary">${isMealEvent ? 'Save meal' : 'Save appointment'}</button>${isMealEvent&&!eventId?'<button type="submit" data-meal-add-another class="secondary mp-add-another">Save &amp; add another</button>':''}</div>
 </form>${e.ideaId && state.notes.some((note) => note.id === e.ideaId && note.quickCapture) ? `<button type="button" class="quiet-button" data-result-type="note" data-result-id="${esc(e.ideaId)}">View original Quick Note</button>` : ''}`,
  );
  const form = document.querySelector('#event-form'),
    fields = form.elements;
  const timeFields=[fields.time,fields.endTime],allDay=form.querySelector('[data-event-all-day]'),durations=[...form.querySelectorAll('[data-event-duration]')];
  const updateTimeControls=()=>{
    allDay.setAttribute('aria-pressed',String(!fields.time.value&&!fields.endTime.value));
    for(const button of durations){
      const target=appointmentEndForDuration(fields.date.value,fields.time.value,Number(button.dataset.eventDuration));
      button.disabled=!target;
      button.setAttribute('aria-pressed',String(!!target&&target.endDate===fields.endDate.value&&target.endTime===fields.endTime.value));
    }
  };
  for(const field of timeFields) {
    field.addEventListener('input',()=>{
      const normalized=normalizeAppointmentTime(field.value);
      if(normalized!==field.value)field.value=normalized;
      field.setCustomValidity(field.value&&!validAppointmentTime(field.value)?'Enter a 24-hour time, for example 0830 or 08:30.':'');
      updateTimeControls();
    });
    field.addEventListener('focus',()=>field.select());
  }
  fields.time.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&validAppointmentTime(fields.time.value)){event.preventDefault();fields.endTime.focus();}
  });
  const timeChanged=()=>{for(const field of timeFields)field.setCustomValidity('');form.dispatchEvent(new Event('input',{bubbles:true}));form.dispatchEvent(new Event('change',{bubbles:true}));};
  allDay.addEventListener('click',()=>{fields.time.value='';fields.endTime.value='';timeChanged();});
  for(const button of durations)button.addEventListener('click',()=>{
    const target=appointmentEndForDuration(fields.date.value,fields.time.value,Number(button.dataset.eventDuration));
    if(!target)return;
    fields.endDate.value=target.endDate;fields.endTime.value=target.endTime;timeChanged();
  });
  form.addEventListener('change',updateTimeControls);
  form.addEventListener('input',updateTimeControls);
  updateTimeControls();
  if (isMealEvent) {
    // Calendar events are single-day meals by default; keep an explicitly chosen range.
    const daySummary=()=>{
      const planned=eventsFor(fields.date.value).filter(ev=>ev.mealPlannerRecipeId&&ev.id!==eventId);
      const target=form.querySelector('[data-meal-day-summary]');
      target.innerHTML=planned.length?'<strong>Already planned</strong>'+planned.map(ev=>'<span>'+esc(ev.mealPlannerSlot||'Meal')+' · '+esc(ev.title)+'</span>').join(''):'';
      target.hidden=!planned.length;
    };
    daySummary();fields.date.addEventListener('change',daySummary);
    let start = fields.date.value;
    fields.date.addEventListener('change', () => {
      if (fields.endDate.value === start || fields.endDate.value < fields.date.value)
        fields.endDate.value = fields.date.value;
      start = fields.date.value;
    });
    // A serving time is optional; preserve an unchanged existing event interval.
    const existingTime=fields.time.value;
    fields.time.addEventListener('input',()=>{
      if(fields.time.value===existingTime){fields.endTime.value=e.endTime||'';return;}
      if(!fields.time.value){fields.endTime.value='';fields.endDate.value=fields.date.value;}
      else if(validAppointmentTime(fields.time.value)){
        const target=appointmentEndForDuration(fields.date.value,fields.time.value,30);
        if(target){fields.endDate.value=target.endDate;fields.endTime.value=target.endTime;}
      }
    });
    mealPlanner.updateCalendarPreview(form);
  }
  const update = () => {
    const google = linked || fields.destination.value !== 'local',
      minutes = fields.reminder,
      channel = fields.reminderChannel;
    minutes.querySelector('option[value=""]').textContent = google
      ? 'Use Google Calendar defaults'
      : 'No reminder';
    minutes.querySelector('option[value="off"]').hidden = !google;
    if (!google && minutes.value === 'off') minutes.value = '';
    channel.querySelector('option[value="email"]').disabled = !google;
    channel.querySelector('option[value="both"]').disabled = !google;
    if (!google) channel.value = 'calendar';
    channel.disabled = !/^\d+$/.test(minutes.value);
    const hint = form.querySelector('[data-event-reminder-hint]');
    hint.textContent = google
      ? minutes.value === 'keep'
        ? hint.dataset.googleReminderSummary
        : 'Google Calendar delivers the reminder for your connected account.'
      : 'Notebook alerts appear while Ringbound is open and need a start time. To use email reminders, save to Google Calendar.';
    for (const [selector, href] of [
      ['[data-event-map]', eventMapsUrl(fields.location?.value)],
      ['[data-event-whatsapp]', eventWhatsAppUrl(Object.fromEntries(new FormData(form)))],
    ]) {
      const link = form.querySelector(selector);
      if (!link) continue;
      if (href) link.href = href;
      else link.removeAttribute('href');
      link.hidden = !href;
      if (selector === '[data-event-whatsapp]')
        form.querySelector('#event-whatsapp-help').hidden = !href;
    }
  };
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  form.querySelector('[data-event-reconnect]').addEventListener('click', () => reconnectEventEditor(form));
  form.querySelector('[data-event-direct]')?.addEventListener('click', () => reconnectEventDirect(form));
  form.addEventListener('change', () => showEventConnection(form));
  update();
  showEventConnection(form);
  if (Accounts.user && !Google.connected() && navigator.onLine && (form.dataset.googleLinked === 'true' || form.elements.destination?.value !== 'local')) {
    Google.restoreConnection().then(ready => {
      if (ready && form.isConnected) showEventConnection(form);
    }).catch(() => {/* A failed save keeps the draft and reports the problem. */});
  }
}
const eventReconnectFields = ['title','date','endDate','time','endTime','location','notes','destination','repeat','reminder','reminderChannel','category','titleColour','birthYear','mealRecipeId','mealSlot','mealPortions'];
const pendingGoogleEvents=createGoogleEventDrafts({read:readMirror,write:writeMirror,scope:()=>KEY,active:()=>!accountLocked&&!storageCorrupt&&!externalChange});
function makePendingGoogleDraft(form,destination){
 const values=Object.fromEntries(eventReconnectFields.filter(k=>form.elements[k]&&!form.elements[k].disabled).map(k=>[k,String(form.elements[k].value)]));
 return {id:form.dataset.operationId,eventId:form.dataset.id||'',etag:form.dataset.googleEtag||'',expected:expectedGoogleIdentity()||Google.calendarIdentity(),destination,values,planningSource:form.dataset.planningSource||'',meal:!!form.elements.mealRecipeId};
}
let pendingGoogleSelection=[];
async function showPendingGoogleEvents(){
 pendingGoogleSelection=await pendingGoogleEvents.list();
 openModal('Pending Google appointments','<p>These saved drafts stay on this device until you review and retry them. An uncertain Google write is never replayed automatically.</p><div class="backup-list">'+(pendingGoogleSelection.map((d,i)=>'<div class="hub-actions"><button type="button" data-google-draft="'+i+'" class="secondary">'+esc(d.values.title||'Appointment')+' · '+esc(d.values.date||'')+'</button><button type="button" data-discard-google-draft="'+i+'" class="text-action">Discard draft</button></div>').join('')||'<p>No pending Google appointment drafts.</p>')+'</div><div class="hub-actions"><button type="button" data-action="google-export-drafts" class="secondary">Export pending drafts</button></div>');
}
async function reviewPendingGoogleEvent(index){
 const d=pendingGoogleSelection[index];if(!d||accountLocked)return;
 const expected=expectedGoogleIdentity()||Google.calendarIdentity();
 if(d.expected&&expected!==d.expected)throw Error('Reconnect the original Google account before reviewing this draft.');
 const old=d.eventId?findEvent(d.eventId):null;
 if(d.eventId&&!old)throw Error('The original event is not loaded. Refresh Google Calendar first.');
 if(old?.google&&d.etag&&old.google.etag!==d.etag)throw Error('Google changed the original appointment. Review the current event before editing or discarding this draft.');
 if(/^\d{4}-\d{2}-\d{2}$/.test(d.values.date||''))date=d.values.date;
 closed=false;section='calendar';view='day';render();eventForm(d.eventId||null,{mealByDefault:d.meal});
 const form=document.querySelector('#event-form');
 form.dataset.operationId=d.id;form.dataset.draftDestination=d.destination;form.dataset.draftKept='true';
 if(d.planningSource)form.dataset.planningSource=d.planningSource;
 for(const [name,value] of Object.entries(d.values)){const f=form.elements[name];if(f&&!f.disabled&&typeof value==='string')f.value=value;}
 form.dispatchEvent(new Event('change',{bubbles:true}));formDirty=true;updateSaveStatus();
 form.querySelector('#form-error').textContent='Saved local draft. Review and save when the correct Google account is connected.';
}
const eventReconnectDraftKey = KEY + '-event-reconnect-draft';
function showEventConnection(form, force = false, message = '') {
  const panel = form.querySelector('[data-event-connection]');
  if (!panel) return;
  const google = form.dataset.googleLinked === 'true' || form.elements.destination?.value !== 'local';
  panel.hidden = !google || (!force && Google.connected());
  if(force){const direct=form.querySelector('[data-event-direct]');if(direct)direct.hidden=false;}
  if (message) panel.querySelector('[data-event-connection-status]').textContent = message;
}
// Google grants are independent of notebook cloud availability. Direct mode
// is explicit and memory-only. Bind to the previously linked Google identity,
// not the Ringbound account ID (which is a different identifier).
function expectedGoogleIdentity(){
 const cached=String(state.googleCacheAccount||'');
 const login=Accounts.user?.identities?.find(i=>i.provider==='google')?.identity_data?.sub||'';
 const linked=[...new Set((state.settings.taskLists||[]).map(l=>l.googleList?.account).filter(Boolean))];
 if(cached&&login&&cached!==login)throw Error('The cached calendar and account have different Google identities. Review the existing connection before connecting directly.');
 if(cached)return cached;
 if(login)return login;
 if(linked.length===1)return linked[0];
 if(linked.length>1)throw Error('More than one Google identity is linked. Review the existing connection before connecting directly.');
 return '';
}
const independentGoogle=createIndependentGoogle({scope:()=>KEY,active:()=>!accountLocked&&!storageCorrupt&&!externalChange,expected:expectedGoogleIdentity});
async function connectDirectGoogle({backup=false,active=()=>true}={}){
 if(accountLocked||storageCorrupt||externalChange||!navigator.onLine)throw Error('Reconnect to the internet or recover this notebook before connecting Google.');
 const notebook=state,account=Accounts.user?.id,expected=expectedGoogleIdentity();
 const current=()=>active()&&state===notebook&&Accounts.user?.id===account&&!accountLocked&&!externalChange&&!storageCorrupt;
 if(!expected&&!confirm('Connect the Google account you choose to this notebook for this browser session? No notebook cloud account will be changed.'))return false;
 await Google.connect(state.settings.googleClientId||cloudConfig.googleClientId,backup,{expectedAccount:expected,active:current});
 if(!current())throw Error('Notebook changed; Google connection cancelled.');
 googleRestoreError='';googleRestoreNotified=false;
 if(location.origin===ownerProgressOrigin&&closed)void ownerProgress.check({force:true});
 // Do not wait on Supabase or a notebook backup before exposing Calendar.
 return true;
}
async function reconnectEventDirect(form){
 if(!form.isConnected)return;
 const button=form.querySelector('[data-event-direct]'),status=form.querySelector('[data-event-connection-status]');
 if(button.disabled)return;button.disabled=true;
 try{
  status.textContent='Connecting directly to Google…';
  if(!await connectDirectGoogle({active:()=>form.isConnected}))return;
  if(form.isConnected){status.textContent='Connected directly to Google. Save your appointment when ready.';form.querySelector('#form-error').textContent='';form.querySelector('[data-event-reconnect]').hidden=true;button.hidden=true;}
  // Keep the open appointment editor intact while remote data is refreshed.
  void Promise.allSettled([refreshGoogle(),Google.tasksConnected()?syncTasks():Promise.resolve()]);
 }catch(error){status.textContent=error.message;}finally{button.disabled=false;}
}
async function reconnectEventEditor(form) {
  if (!form.isConnected || accountLocked || storageCorrupt || externalChange) return;
  const button = form.querySelector('[data-event-reconnect]'), status = form.querySelector('[data-event-connection-status]');
  if (button.disabled) return;
  button.disabled = true;
  status.textContent = 'Checking your Google connection…';
  try {
    if (!navigator.onLine) throw Error('You are offline. Connect to the internet and try again; your edits are still here.');
    if (Google.directConnection()) {
      if(await connectDirectGoogle({active:()=>form.isConnected})){status.textContent='Connected directly to Google. Save your appointment when ready.';form.querySelector('#form-error').textContent='';button.hidden=true;}
      return;
    }
    if (Accounts.user && Accounts.client) {
      if (await Google.restoreConnection(true)) {
        if (form.isConnected) {
          status.textContent = 'Google Calendar is connected. Choose Save appointment to save your changes.';
          button.hidden = true;
          form.querySelector('#form-error').textContent = '';
        }
        return;
      }
      if (!form.isConnected || accountLocked || externalChange) return;
      // OAuth navigation must not discard the appointment. Keep only form
      // values in the same tab, scoped to this notebook account, never tokens.
      const values = Object.fromEntries(eventReconnectFields.filter(k => form.elements[k] && !form.elements[k].disabled).map(k => [k,String(form.elements[k].value)]));
      const draft = {account:Accounts.user.id,at:Date.now(),id:form.dataset.id || '',etag:form.dataset.googleEtag || '',values,planningSource:form.dataset.planningSource || '',meal:!!form.elements.mealRecipeId,operationId:form.dataset.operationId};
      try { sessionStorage.setItem(eventReconnectDraftKey,JSON.stringify(draft)); }
      catch { throw Error('Could not protect this draft before sign-in. Keep this editor open and try again.'); }
      status.textContent = 'Your draft is protected in this tab. Reconnect to Google, then review and save it.';
      try { await Accounts.signInGoogle(true); }
      catch (error) { sessionStorage.removeItem(eventReconnectDraftKey); throw error; }
    } else if (!Accounts.client) {
      await Google.connect(state.settings.googleClientId || cloudConfig.googleClientId, state.settings.backupProvider === 'google');
      status.textContent = 'Google Calendar is connected. Choose Save appointment to save your changes.';
      button.hidden = true;
      form.querySelector('#form-error').textContent = '';
    } else {
      throw Error('Sign in to your Ringbound account first. Your current edits have not been saved.');
    }
  } catch (error) {
    status.textContent = error.message;
    button.hidden = false;
  } finally { button.disabled = false; }
}
function recoverEventAfterGoogleReconnect() {
  if (!Accounts.user || accountLocked || storageCorrupt || externalChange || modal.open) return;
  let draft;
  try {
    draft = JSON.parse(sessionStorage.getItem(eventReconnectDraftKey) || 'null');
    if (!draft || draft.account !== Accounts.user.id || !Number.isFinite(draft.at) || Date.now()-draft.at > 30*60000 || !draft.values || typeof draft.values !== 'object') {
      if(draft)sessionStorage.removeItem(eventReconnectDraftKey);
      return;
    }
  } catch { return; }
  const old = draft.id ? findEvent(draft.id) : null;
  // Never recreate a Google appointment as a new local event if the source
  // is missing; leave the protected draft for the post-refresh recovery.
  if (draft.id && !old) return;
  if (draft.values.date && /^\d{4}-\d{2}-\d{2}$/.test(draft.values.date)) date = draft.values.date;
  closed = false; section = 'calendar'; view = 'day'; render();
  eventForm(draft.id || null,{mealByDefault:!!draft.meal});
  const form = document.querySelector('#event-form');
  if (!form) return;
  if(draft.planningSource) form.dataset.planningSource = draft.planningSource;
  for(const name of eventReconnectFields) {
    const field=form.elements[name], value=draft.values[name];
    if(field && !field.disabled && typeof value==='string') field.value=value;
  }
  form.dispatchEvent(new Event('change',{bubbles:true}));
  formDirty=true; updateSaveStatus();
  showEventConnection(form,!Google.connected());
  form.querySelector('#form-error').textContent = old?.google?.etag && draft.etag && old.google.etag!==draft.etag
    ? 'The original appointment changed in Google. Review the recovered draft carefully before saving.'
    : 'Your appointment draft has been recovered. Review the times and choose Save appointment.';
  try { sessionStorage.removeItem(eventReconnectDraftKey); } catch {}
}

function taskForm(taskId = null, prefill = '', {localByDefault=false, calendarDate='', listId='', initialDate, reminderByDefault=false}={}) {
  const t=state.tasks.find(t=>t.id===taskId&&!t.deleted)||{
    title:prefill,date:initialDate??(calendarDate||dateKey(new Date())),notes:'',listId:listId||(localByDefault?'local':taskView.selectedList()),
  };
  const scope=KEY,notebook=state,minutes=taskReminderValue(t);
  const deviceZone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC',originalZone=taskScheduleZone(t,deviceZone);
  let zone=originalZone;
  const todayInZone=()=>reminderLocalParts(Date.now(),zone).date;
  const today=todayInZone();
  const zoneLabel=()=>zone.replaceAll('_',' ');
  const currentReminder=minutes===null?(reminderByDefault?'0':''):taskReminderChoices.some(([v])=>v===String(minutes))?String(minutes):'custom';
  const lists=taskLists(state);
  const parents=(list)=>'<option value="">No parent</option>'+state.tasks.filter(p=>!p.deleted&&!p.archived&&!p.parentId&&p.id!==taskId&&(p.listId||'local')===list).map(p=>'<option value="'+esc(p.googleTask?.id||p.id)+'" '+((t.parentId||'')===(p.googleTask?.id||p.id)?'selected':'')+'>'+esc(p.title)+'</option>').join('');
  const children=taskId?state.tasks.filter(p=>!p.deleted&&(p.parentId===t.id||t.googleTask?.id&&p.parentId===t.googleTask.id)&&(p.listId||'local')===(t.listId||'local')):[];
  openModal(taskId?'Edit task':'New task',`<form id="task-form" class="unified-task-form" autocomplete="off" data-id="${esc(taskId||'')}" ${calendarDate?'data-calendar-task':''}>
    <label class="unified-task-title">Task<input id="ringbound-calendar-task-title" name="title" autocomplete="off" required maxlength="200" autofocus placeholder="What would you like to do?" value="${esc(t.title||'')}"></label>
    <section class="unified-task-when"><div class="unified-task-when-head"><span class="unified-task-section-label">${eventIcons('date')} When</span><button type="button" class="task-voice-trigger" data-task-voice="when" aria-label="Dictate date and time">${eventIcons('mic')} Dictate</button></div><div class="unified-task-quick-dates">${[['today','Today'],['tomorrow','Tomorrow'],['next','Next week'],['someday','Someday']].map(([key,label])=>`<button type="button" data-unified-task-date="${key}" aria-pressed="false" ${key==='next'?`title="Monday, ${esc(formatDate(taskQuickDate('next',today),{day:'numeric',month:'long'}))}"`:''}>${label}</button>`).join('')}</div>
      <div class="unified-task-when-fields"><input type="date" name="date" hidden data-no-writing-tools value="${esc(t.date||'')}"><input type="time" name="time" hidden data-no-writing-tools value="${esc(t.time||'')}"><button type="button" data-unified-calendar aria-label="Choose task date" title="Choose task date">${eventIcons('date')}</button><span data-unified-when-summary aria-live="polite"></span><button type="button" data-unified-clock aria-label="Choose task time" title="Choose task time">${eventIcons('clock')}</button><button type="button" data-unified-clear-time aria-label="Remove task time" title="Remove task time" hidden>×</button></div>
      ${originalZone!==deviceZone?`<div class="task-zone-choice"><label>Time zone<select name="taskScheduleZone" data-no-writing-tools><option value="${esc(originalZone)}">${esc(originalZone.replaceAll('_',' '))} (saved)</option><option value="${esc(deviceZone)}">${esc(deviceZone.replaceAll('_',' '))} (device)</option></select></label><small>Changing zone keeps the displayed clock time.</small></div>`:''}
    </section>
    <section class="unified-task-when unified-reminder-repeat"><div class="unified-task-when-head"><span class="unified-task-section-label">Reminder &amp; repeat</span><div class="unified-task-icon-row"><button type="button" class="unified-reminder-bell" data-unified-reminder-toggle aria-label="Set reminder" aria-expanded="${!!reminderByDefault}" aria-controls="unified-task-reminder-panel" title="Set reminder">${eventIcons('bell')}<span>Reminder</span></button><button type="button" class="unified-reminder-bell" data-task-repeat-toggle aria-label="Set repeat" aria-expanded="false" aria-controls="unified-task-repeat-panel" title="Set repeat">${eventIcons('repeat')}<span>Repeat</span></button></div></div>
      <div id="unified-task-reminder-panel" class="unified-reminder-panel" ${reminderByDefault?'':'hidden'}>
        <div class="unified-reminder-panel-head"><strong>Remind me</strong><button type="button" class="task-voice-trigger" data-task-voice="reminder" aria-label="Dictate reminder">${eventIcons('mic')} Dictate</button>${featureHelpIcon('todo-reminder')}</div>
        <select name="taskReminderChoice" hidden data-no-writing-tools>${taskReminderChoices.map(([value,label])=>`<option value="${value}" ${currentReminder===value?'selected':''}>${label}</option>`).join('')}</select>
        <div class="unified-reminder-choices" role="group" aria-label="Reminder timing">${taskReminderChoices.map(([value,label])=>`<button type="button" data-unified-reminder-choice="${value}" aria-pressed="${currentReminder===value}">${label}</button>`).join('')}</div>
        <div data-unified-custom-reminder ${currentReminder==='custom'?'':'hidden'}><label>Minutes before task<input name="taskReminderCustom" type="number" data-no-writing-tools min="0" max="10080" step="1" value="${minutes??15}"></label><button type="button" class="quiet-button" data-unified-reminder-done>Done</button></div>
        <small data-unified-reminder-hint hidden>Choose a task date and time for your reminder.</small>
      </div>
      <input type="hidden" name="taskRepeatRule" value="${esc(t.taskRepeat?JSON.stringify(t.taskRepeat):'')}">
      <div class="unified-reminder-panel" id="unified-task-repeat-panel" hidden>
        <div class="unified-reminder-panel-head"><strong>Repeat</strong><button type="button" class="task-voice-trigger" data-task-voice="repeat" aria-label="Dictate repeat">${eventIcons('mic')} Dictate</button></div>
        <div class="unified-reminder-choices" role="group" aria-label="Repeat timing">${['none','hour','day','week','month','year','custom'].map(unit=>`<button type="button" data-task-repeat-choice="${unit}" aria-pressed="false">${unit==='none'?'None':unit==='custom'?'Custom':'Every '+unit}</button>`).join('')}</div>
        <div class="task-repeat-custom" data-task-repeat-custom hidden><label>Every <input type="number" data-no-writing-tools data-repeat-interval min="1" max="365" value="1" disabled></label><label>Unit<select data-repeat-unit disabled><option value="hour">Hour(s)</option><option value="day">Day(s)</option><option value="week">Week(s)</option><option value="month">Month(s)</option><option value="year">Year(s)</option></select></label><label data-repeat-weekday-wrap hidden>Weekday<select data-repeat-weekday disabled><option value="">Task day</option>${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((day,i)=>`<option value="${i}">${day}</option>`).join('')}</select></label><label data-repeat-monthday-wrap hidden>Day of month<input type="number" min="1" max="31" data-no-writing-tools data-repeat-monthday placeholder="Task day" disabled></label><button type="button" data-repeat-done>Done</button></div>
        <small>Next occurrence appears when you complete this one.</small>
      </div>
    </section>
    <details class="unified-task-details"><summary><span>${eventIcons('sliders')} Details</span><small>Optional</small></summary>
      <label>Notes<textarea name="notes" rows="3">${esc(t.notes||'')}</textarea></label>
      <label>List<select name="listId">${lists.map(l=>`<option value="${esc(l.id)}" ${(t.listId||'local')===l.id?'selected':''}>${esc(l.title)}</option>`).join('')}</select></label>
      <label>Parent task<select name="parentId">${parents(t.listId||'local')}</select></label>
      ${children.length?`<div class="unified-task-children"><span>Existing subtasks</span>${children.map(child=>`<button type="button" class="quiet-button" data-edit-task="${esc(child.id)}">${child.done?'✓':'↳'} ${esc(child.title)}</button>`).join('')}</div>`:''}
      <label>New subtasks<textarea name="newSubtasks" rows="2" placeholder="One subtask per line"></textarea></label>
    </details>
    <div class="task-final-summary" aria-label="Task summary" aria-live="polite"><strong data-task-summary-title></strong><span data-task-summary-when></span><span data-task-summary-reminder></span><span data-task-summary-repeat></span><button type="button" class="quiet-button" data-task-summary-edit>Edit</button></div>
    <div id="form-error" class="error-text" role="alert"></div><div class="modal-footer unified-task-footer">${taskId?`<button type="button" class="secondary danger" data-delete-task="${esc(taskId)}">Delete</button>`:''}<button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary" type="submit">Save task</button></div></form>${t.ideaId&&state.notes.some(note=>note.id===t.ideaId&&note.quickCapture)?`<button type="button" class="quiet-button" data-result-type="note" data-result-id="${esc(t.ideaId)}">View original Quick Note</button>`:''}`);
  const form=modal.querySelector('#task-form'),when=form.elements.date,clock=form.elements.time,choice=form.elements.taskReminderChoice;
  form.dataset.taskScheduleZone=zone;
  const paintDate=()=>{const currentToday=todayInZone(),buttons=[...form.querySelectorAll('[data-unified-task-date]')],matching=buttons.filter(b=>taskQuickDate(b.dataset.unifiedTaskDate,currentToday)===when.value);buttons.forEach(b=>{b.setAttribute('aria-pressed',String(b===matching[0]));if(b.dataset.unifiedTaskDate==='next')b.title='Monday, '+formatDate(taskQuickDate('next',currentToday),{day:'numeric',month:'long'});});form.querySelector('[data-unified-when-summary]').textContent=(when.value?formatDate(when.value,{weekday:'short',day:'numeric',month:'short'}):'Someday')+(clock.value?' · '+clock.value:'')+(when.value&&originalZone!==deviceZone?' · '+zoneLabel():'');form.querySelector('[data-unified-clear-time]').hidden=!clock.value;};
  form.elements.taskScheduleZone?.addEventListener('change',()=>{zone=form.elements.taskScheduleZone.value;form.dataset.taskScheduleZone=zone;paintDate();});
  const reminderToggle=form.querySelector('[data-unified-reminder-toggle]'),reminderPanel=form.querySelector('#unified-task-reminder-panel'),customReminder=form.elements.taskReminderCustom;
  const showReminder=open=>{reminderPanel.hidden=!open;reminderToggle.setAttribute('aria-expanded',String(open));};
  const paintReminder=()=>{
    const label=choice.value==='custom'?customReminder.value+' minutes before':choice.options[choice.selectedIndex]?.text||'No reminder';
    form.querySelector('[data-unified-custom-reminder]').hidden=choice.value!=='custom';
    customReminder.disabled=choice.value!=='custom';customReminder.required=choice.value==='custom';
    reminderToggle.dataset.active=String(!!choice.value);reminderToggle.title=choice.value?label:'Set reminder';
    reminderToggle.setAttribute('aria-label',choice.value?'Edit reminder: '+label:'Set reminder');
    form.querySelectorAll('[data-unified-reminder-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.unifiedReminderChoice===choice.value)));
    form.querySelector('[data-unified-reminder-hint]').hidden=!choice.value||!!(when.value&&clock.value);
  };
  reminderToggle.addEventListener('click',()=>{if(!reminderPanel.hidden&&choice.value==='custom'&&!customReminder.reportValidity())return;if(reminderPanel.hidden)showRepeat(false);showReminder(reminderPanel.hidden);});
  reminderPanel.querySelectorAll('[data-unified-reminder-choice]').forEach(b=>b.addEventListener('click',()=>{
    choice.value=b.dataset.unifiedReminderChoice;choice.dispatchEvent(new Event('change',{bubbles:true}));
    if(choice.value!=='custom'){showReminder(false);reminderToggle.focus({preventScroll:true});}
  }));
  reminderPanel.querySelector('[data-unified-reminder-done]').addEventListener('click',()=>{if(customReminder.reportValidity()){showReminder(false);reminderToggle.focus({preventScroll:true});}});
  customReminder.addEventListener('input',paintReminder);
  form.querySelectorAll('[data-unified-task-date]').forEach(b=>b.addEventListener('click',()=>{when.value=taskQuickDate(b.dataset.unifiedTaskDate,todayInZone());when.dispatchEvent(new Event('change',{bubbles:true}));paintDate();}));
  when.addEventListener('change',()=>{paintDate();paintReminder();});clock.addEventListener('change',()=>{paintDate();paintReminder();});choice.addEventListener('change',paintReminder);
  form.querySelector('[data-unified-calendar]').addEventListener('click',async()=>{const value=await pickTaskDate({value:when.value,today:todayInZone()});if(value!==null&&form.isConnected&&KEY===scope&&state===notebook&&!accountLocked){when.value=value;when.dispatchEvent(new Event('change',{bubbles:true}));}});
  form.querySelector('[data-unified-clear-time]').addEventListener('click',()=>{clock.value='';clock.dispatchEvent(new Event('change',{bubbles:true}));});
  form.elements.listId.addEventListener('change',()=>{form.elements.parentId.innerHTML=parents(form.elements.listId.value);});
  form.querySelector('[data-unified-clock]').addEventListener('click',async()=>{const value=await pickTaskTime({value:clock.value});if(value!==null&&form.isConnected&&KEY===scope&&state===notebook&&!accountLocked){clock.value=value;clock.dispatchEvent(new Event('change',{bubbles:true}));}});
  const repeatField=form.elements.taskRepeatRule,repeatToggle=form.querySelector('[data-task-repeat-toggle]'),repeatPanel=form.querySelector('#unified-task-repeat-panel'),repeatCustom=form.querySelector('[data-task-repeat-custom]');
  let rule=t.taskRepeat||null;
  const current=()=>form.isConnected&&KEY===scope&&state===notebook&&!accountLocked;
  const paintSummary=()=>{
    form.querySelector('[data-task-summary-title]').textContent=form.elements.title.value.trim();
    form.querySelector('[data-task-summary-when]').textContent=form.querySelector('[data-unified-when-summary]').textContent;
    form.querySelector('[data-task-summary-reminder]').textContent='Reminder: '+reminderLabel(choice.value==='custom'?Number(customReminder.value):choice.value===''?null:Number(choice.value));
    form.querySelector('[data-task-summary-repeat]').textContent='Repeat: '+repeatLabel(rule);
  };
  const showRepeatCustom=open=>{repeatCustom.hidden=!open;repeatCustom.querySelectorAll('input,select').forEach(el=>el.disabled=!open);if(open)showRepeatAnchors();};
  const showRepeat=open=>{repeatPanel.hidden=!open;repeatToggle.setAttribute('aria-expanded',String(open));if(!open)showRepeatCustom(false);};
  const paintRepeat=()=>{
    repeatField.value=rule?JSON.stringify(rule):'';
    const active=rule?(rule.interval===1&&rule.weekday===undefined&&rule.dayOfMonth===undefined?rule.unit:'custom'):'none';
    repeatToggle.dataset.active=String(!!rule);repeatToggle.title=rule?repeatLabel(rule):'Set repeat';repeatToggle.setAttribute('aria-label',rule?'Edit repeat: '+repeatLabel(rule):'Set repeat');
    repeatPanel.querySelectorAll('[data-task-repeat-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.taskRepeatChoice===active)));
    paintSummary();
  };
  repeatToggle.addEventListener('click',()=>{if(repeatPanel.hidden){if(!reminderPanel.hidden&&choice.value==='custom'&&!customReminder.reportValidity())return;showReminder(false);}showRepeat(repeatPanel.hidden);if(!repeatPanel.hidden)showRepeatCustom(false);});
  repeatPanel.querySelectorAll('[data-task-repeat-choice]').forEach(b=>b.addEventListener('click',()=>{
    const unit=b.dataset.taskRepeatChoice;if(unit==='custom'){showRepeatCustom(true);repeatCustom.querySelector('[data-repeat-interval]').value=rule?.interval||1;repeatCustom.querySelector('[data-repeat-unit]').value=rule?.unit||'day';repeatCustom.querySelector('[data-repeat-weekday]').value=rule?.weekday??'';repeatCustom.querySelector('[data-repeat-monthday]').value=rule?.dayOfMonth??'';showRepeatAnchors();return;}
    rule=unit==='none'?null:{unit,interval:1};paintRepeat();showRepeat(false);
  }));
  const showRepeatAnchors=()=>{const unit=repeatCustom.querySelector('[data-repeat-unit]').value;repeatCustom.querySelector('[data-repeat-weekday-wrap]').hidden=unit!=='week';repeatCustom.querySelector('[data-repeat-monthday-wrap]').hidden=unit!=='month';repeatCustom.querySelector('[data-repeat-weekday]').disabled=repeatCustom.hidden||unit!=='week';repeatCustom.querySelector('[data-repeat-monthday]').disabled=repeatCustom.hidden||unit!=='month';};
  repeatCustom.querySelector('[data-repeat-unit]').addEventListener('change',showRepeatAnchors);
  repeatCustom.querySelector('[data-repeat-done]').addEventListener('click',()=>{const interval=repeatCustom.querySelector('[data-repeat-interval]');if(!interval.value||!interval.reportValidity())return;const unit=repeatCustom.querySelector('[data-repeat-unit]').value,weekday=repeatCustom.querySelector('[data-repeat-weekday]').value,monthday=repeatCustom.querySelector('[data-repeat-monthday]');if(unit==='month'&&monthday.value&&!monthday.reportValidity())return;rule={unit,interval:Number(interval.value),...(unit==='week'&&weekday!==''?{weekday:Number(weekday)}:{}),...(unit==='month'&&monthday.value?{dayOfMonth:Number(monthday.value)}:{})};paintRepeat();showRepeat(false);});
  const voiceConfig={
    when:{title:'Dictate date and time',example:'For example: Tomorrow at 3 pm',parse:text=>parseTaskWhen(text,{now:new Date(),zone}),describe:r=>(r.date?formatDate(r.date,{weekday:'long',day:'numeric',month:'short'}):'Someday')+(r.time?' · '+r.time:'')+(r.date&&originalZone!==deviceZone?' · '+zoneLabel():''),onConfirm:r=>{when.value=r.date;clock.value=r.time;when.dispatchEvent(new Event('change',{bubbles:true}));clock.dispatchEvent(new Event('change',{bubbles:true}));},onManual:()=>form.querySelector('[data-unified-calendar]').focus()},
    reminder:{title:'Dictate reminder',example:'For example: Remind me two days before',parse:parseTaskReminder,describe:r=>reminderLabel(r.minutes),onConfirm:r=>{choice.value=r.minutes===null?'':taskReminderChoices.some(([v])=>v===String(r.minutes))?String(r.minutes):'custom';if(choice.value==='custom')customReminder.value=String(r.minutes);choice.dispatchEvent(new Event('change',{bubbles:true}));showReminder(false);},onManual:()=>showReminder(true)},
    repeat:{title:'Dictate repeat',example:'For example: Repeat every Monday',parse:parseTaskRepeat,describe:r=>repeatLabel(r.rule),onConfirm:r=>{rule=r.rule;paintRepeat();showRepeat(false);},onManual:()=>showRepeat(true)}
  };
  form.querySelectorAll('[data-task-voice]').forEach(b=>b.addEventListener('click',()=>openTaskVoiceDialog({...voiceConfig[b.dataset.taskVoice],dictation,isCurrent:current})));
  form.addEventListener('input',paintSummary);form.addEventListener('change',paintSummary);
  form.querySelector('[data-task-summary-edit]').addEventListener('click',()=>{form.elements.title.focus({preventScroll:true});});
  paintDate();paintReminder();paintRepeat();
}
const coverGallery = createCoverGallery({
  getState: () => state,
  names: coverNames,
  style: coverStyle,
  material: coverMaterial,
  openModal,
  save,
  render,
  year: coverYear,
  escape: esc,
});
function gallery() {
  coverGallery.show(true);
}
function personalize() {
  openModal(
    'Make it yours',
    `<form id="personalize-form"><div class="form-grid"><label class="wide">Your name · optional<input name="owner" type="text" value="${esc(state.settings.owner)}" maxlength="80"></label><label class="wide">Cover title · optional<input name="title" type="text" value="${esc(state.settings.title)}" maxlength="80" placeholder="Just the year looks beautiful, too"></label><label>Cover year<input name="coverYear" type="number" min="2000" max="2100" value="${coverYear()}"></label><label>Lettering colour<select name="coverInk"><option value="">Match the cover</option><option value="#e4c18c" ${state.settings.coverInk === '#e4c18c' ? 'selected' : ''}>Gold</option><option value="#fff9ec" ${state.settings.coverInk === '#fff9ec' ? 'selected' : ''}>White</option><option value="#273238" ${state.settings.coverInk === '#273238' ? 'selected' : ''}>Black</option></select></label><label>Ink colour<select name="ink">${[
      ['#313a41', 'Charcoal'],
      ['#263f66', 'Blue ink'],
      ['#763b43', 'Burgundy'],
      ['#3f6548', 'Forest green'],
    ]
      .map(
        ([v, n]) =>
          `<option value="${v}" ${state.settings.ink === v ? 'selected' : ''}>${n}</option>`,
      )
      .join(
        '',
      )}</select></label></div><div class="modal-footer"><button type="submit" class="primary">Save preferences</button></div></form>`,
  );
}
// Static, concise guidance only. No private writing is ever narrated.
const notebookGuideSections=[
 {tone:'sunrise',title:'Open the Day',glyph:'M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8',lines:[calendarDayHelp.open.text],audio:calendarDayHelp.open.audio,transcript:calendarDayHelp.open.transcript},
 {tone:'evening',title:'Close the Day',glyph:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z M16 3v4m-2-2h4M20 8v3m-1.5-1.5h3',lines:[calendarDayHelp.close.text],audio:calendarDayHelp.close.audio,bullets:calendarDayHelp.close.bullets,ending:calendarDayHelp.close.ending,compactAudio:true},
 {tone:'blue',title:'Calendar & appointments',glyph:'M4 6h16v15H4zM8 3v6M16 3v6M4 11h16M8 15h3m2 0h3m-8 3h3',lines:[
  'Use Today to return to the current date. Change between Day, Week, Month and Year, or move through dates with the arrows.',
  'Tap Add an appointment to enter a time, location, reminder and repeat options. Tap an existing appointment to edit or delete it; repeating appointments may offer a choice of occurrence or series.',
  'Choose List or Timeline on the Day page. Connect Google Calendar in Settings if you want to see and edit your Google appointments.']},
 {tone:'sage',title:'Tasks & habits',glyph:'M5 4h14v16H5zM8 9l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3',lines:[
  'Use a task for something to complete and a habit for something you want to do regularly. Choose a date, optional time and optional reminder within the task composer.',
  'Dated tasks appear under Things to do; tap a checkbox to complete them. Expand Plant Care inside Things to do to see and finish individual plant checks.',
  'Choose how often your habits repeat, and tick each repetition. Tap Progress in Daily Habits to review your achievements.']},
 {tone:'violet',title:'Write, draw or dictate',glyph:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',lines:[
  'Tap a text field to bring Pen, Dictate and Type directly beside it. Type uses your normal keyboard. Pen uses your device’s handwriting input; use the sketch canvas for freehand drawings.',
  'On iPad, enable Scribble in Apple Pencil settings. Tap Dictate to record directly into the selected field. On Apple touch devices, the private speech model may take a while to prepare on first use. Tap Stop to transcribe. Type and the keyboard microphone remain optional.',
  'On other supported browsers, Dictate starts the browser microphone. Pause naturally, then tap Stop. If unavailable, use your device’s keyboard microphone.']},
 {tone:'terracotta',title:'Notes, lists & planning tools',glyph:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',lines:[
  'Notes & Ideas: make a new idea, choose paper or type a note. Quick Notes and Collections help you organise writing. Use the drawing tools for sketches and highlights.',
  'Planning Tools opens the illustrated library. Search or filter by category, star favourites and tap a picture to open a tool. Recipes, shopping, budget, study, travel and home tools are organised there.',
  'Shared Notes & Lists: create a checklist and use Share to send its link. In the Meal & Recipe Planner, turn ingredients into a shopping list or plan a saved recipe from the calendar. Where available, the AI tools let you use your own AI service and paste results back.']},
 {tone:'gold',title:'Make it your notebook',glyph:'M12 3C6 3 3 7 3 12s4 9 9 9c2 0 3-1 3-2 0-2-2-2-2-4 0-1 1-2 3-2h3c1 0 2-1 2-2 0-5-4-8-9-8Zm-5 7h.01M10 7h.01M15 7h.01M6 14h.01',lines:[
  'Tap Home or the Ringbound name to close the notebook. Choose and personalise the cover and desk background on the front page.',
  'The tab-and-plus icon at the end of the notebook tabs lets you choose, arrange or hide tabs. Swipe the tab strip to reach it on a phone.',
  'Use Search to find your writing and the Settings gear to control your notebook preferences.']},
 {tone:'slate',title:'Saving, syncing & getting started on another device',glyph:'M3 10a9 9 0 0 1 15-5l2 3M20 3v5h-5M21 14a9 9 0 0 1-15 5l-2-3M4 21v-5h5',lines:[
  'Writing is saved on this device first. In Settings, open Notebook saving status to see the current state, or use My Account for sync checks.',
  'Connect the same notebook account on each device for cross-device sync. Google Calendar and Tasks can connect separately; personal cloud backup is an additional recovery copy, not the same as live notebook synchronisation.',
  'Use Settings → Manage connections to choose supported services. Export a backup before clearing browser data or changing the web address. If cloud sync is temporarily unavailable, changes may stay on this device until it returns.',
  'To install on iPhone or iPad, open Ringbound in Safari, then choose Share → Add to Home Screen. On another browser, look for its install or Add to Home Screen option.']},
];
function howToUse() {
  const icon=path=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  openModal('How to use Ringbound',`<div class="notebook-guide">
   <header class="guide-hero"><span class="guide-hero-icon">${icon('M12 5C9 3 5 3 3 5v14c2-2 6-2 9 0 3-2 7-2 9 0V5c-2-2-6-2-9 0Zm0 0v14')}</span><div><p class="guide-kicker">YOUR NOTEBOOK · YOUR WAY</p><h2>Start here</h2><p>Ringbound brings your calendar, tasks, ideas and planning tools into one notebook.</p></div></header>
   <ol class="guide-steps"><li><span>1</span><strong>Open the day</strong><small>See what is ahead.</small></li><li><span>2</span><strong>Make a plan</strong><small>Choose what matters.</small></li><li><span>3</span><strong>Close the day</strong><small>Notice what you achieved.</small></li></ol>
   <p class="guide-intro">Choose a topic to read or listen to a short explanation.</p>
   <div class="guide-sections">${notebookGuideSections.map((part,i)=>`<details class="guide-card guide-${part.tone}" ${i===0?'open':''}><summary><span class="guide-card-icon">${icon(part.glyph)}</span><strong>${esc(part.title)}</strong><span class="guide-chevron" aria-hidden="true">›</span></summary><div class="guide-card-body">${part.bullets?`<p class="guide-overview">${esc(part.lines[0])}</p>${helpCompactSummaryMarkup(part)}`:part.transcript?`<p class="guide-overview">${esc(part.lines[0])}</p>`:`<ul>${part.lines.map(line=>`<li>${esc(line)}</li>`).join('')}</ul>`}${part.compactAudio?narrationToggleMarkup('data-guide-listen="'+i+'"',part.title):`<button type="button" class="secondary guide-listen" data-guide-listen="${i}" aria-pressed="false">Listen</button>`}<small class="guide-audio-status" data-guide-audio-status="${i}" role="status"></small>${part.transcript?helpTranscriptMarkup(part.transcript):''}</div></details>`).join('')}</div>
   <div class="modal-footer"><button type="button" class="primary" data-action="close-modal">Back to my notebook</button></div>
  </div>`);
  const guide=modal.querySelector('.notebook-guide');let active=-1;
  const buttons=[...guide.querySelectorAll('[data-guide-listen]')];
  const narrator=createHelpNarrator(window,status=>{
    buttons.forEach((button,i)=>{const playing=i===active&&['playing','loading'].includes(status);if(notebookGuideSections[i].compactAudio)updateNarrationToggle(button,playing,notebookGuideSections[i].title);else{button.textContent=playing?'Stop listening':'Listen';button.setAttribute('aria-pressed',String(playing));}const message=guide.querySelector('[data-guide-audio-status="'+i+'"]');message.textContent=i===active&&status==='unavailable'?'Audio unavailable; you can still read the guide.':playing?(status==='loading'?'Loading…':'Playing…'):'';});
  });
  buttons.forEach((button,i)=>{button.hidden=!narrator.supports(notebookGuideSections[i].audio);});
  howToUse.stop=()=>{narrator.stop();active=-1;howToUse.stop=null;};
  guide.addEventListener('click',event=>{const b=event.target.closest('[data-guide-listen]');if(!b)return;const next=Number(b.dataset.guideListen);if(active===next&&narrator.isPlaying){narrator.stop();active=-1;return;}narrator.stop();active=next;const part=notebookGuideSections[next];narrator.play([part.title,...part.lines].join('. '),part.audio);});
  guide.addEventListener('toggle',event=>{if(active>=0&&event.target.matches('.guide-card')&&!event.target.open&&event.target.contains(buttons[active])){narrator.stop();active=-1;}},true);
}
modal.addEventListener('close',()=>howToUse.stop?.());
function birthdayYearsForm() {
  openModal(
    'Birthday ages',
    `<form id="birthday-years-form"><p>Import confirmed dates of birth to display the age on existing calendar entries. No new events are created.</p><label>Names and dates of birth<textarea name="birthdays" rows="7" placeholder="Name&#9;YYYY-MM-DD" spellcheck="false"></textarea></label><p class="empty-note">One person per line, with a tab before the date (YYYY-MM-DD). Existing birth years will not be overwritten if they differ.</p><div id="form-error" role="alert"></div><div class="modal-footer"><button type="button" class="secondary" data-action="settings">Back to settings</button><button type="submit" class="primary">Save birth years</button></div></form>`,
  );
}
let birthdayImportStatus='',birthdayImportBusy=false;
const birthdayImportPending='unbound-birthday-import-pending';
async function importContactBirthdayYears({refresh=true}={}){
  if(birthdayImportBusy||accountLocked)return;
  birthdayImportBusy=true;
  const notebook=state,owner=Accounts.user?.id;
  const showStatus=message=>{birthdayImportStatus=message;const el=document.querySelector('[data-birthday-import-status]');if(el)el.textContent=message;};
  showStatus('Checking confirmed birth years in Google Contacts…');
  const control=document.querySelector('[data-action="birthday-connect"]');if(control)control.disabled=true;
  try{
    if(!Google.birthdayContactsConnected()&&Accounts.client)await Google.restoreConnection();
    if(!Google.birthdayContactsConnected()){
      if(!Accounts.client)throw Error('Connect your Google account first.');
      try{sessionStorage.setItem(birthdayImportPending,owner||'');}catch{}
      await Accounts.signInGoogle(true,true);
      return;
    }
    if(refresh&&Google.connected()&&!googleBusy)await refreshGoogle({force:true,skipBirthdayContacts:true});
    const people=await Google.readBirthdayContacts();
    if(notebook!==state||owner!==Accounts.user?.id||accountLocked)return;
    const result=Google.contactBirthdayChanges([...state.events,...state.cachedGoogle],people,state.entries);
    if(Object.keys(result.changes).length&&!(await saveNotebookPatch(result.changes)))throw Error('Birth years could not be saved on this device. Please review notebook recovery or sync.');
    if(notebook!==state||owner!==Accounts.user?.id||accountLocked)return;
    const message=`${result.matched} new birth years matched; ${result.alreadyKnown} already known. ${result.unmatched} missing or unmatched${result.conflicts?'; '+result.conflicts+' conflicting, left unchanged':''}.`;
    showStatus(message);render();toast(message);
  }catch(error){
    if(notebook!==state||owner!==Accounts.user?.id||accountLocked)return;
    const message=String(error?.message||'').includes('could not be saved on this device')?error.message:Google.birthdayContactError(error);
    showStatus(message);toast(message);
  }finally{birthdayImportBusy=false;if(control?.isConnected)control.disabled=false;}
}
function calendarProviderCards(){
 const ms=microsoftCalendar.status();
 return `<section class="hub-card hub-blue hub-wide" id="microsoft-calendar-settings"><h3><span class="calendar-provider-logo microsoft-logo" aria-hidden="true">▦</span> Microsoft Calendar</h3><p class="hub-connection ${ms.connected?'is-connected':''}">${ms.connected?'● Connected · View only':'○ Not connected'}</p><p class="hub-hint">Outlook.com and compatible Microsoft 365 calendars. View appointments alongside your Google calendar; edit them in Outlook.</p><div class="hub-actions"><button type="button" class="primary" data-action="microsoft-connect">${ms.connected?'Reconnect Microsoft':'Connect Microsoft Calendar'}</button>${ms.connected?'<button type="button" class="secondary" data-action="microsoft-refresh">Refresh events</button><button type="button" class="text-action hub-danger" data-action="microsoft-disconnect">Disconnect</button>':''}</div>${!ms.configured?'<p class="hub-hint">One-time developer registration required before Microsoft sign-in is available.</p>':''}${ms.connected&&ms.calendars.length?`<details class="hub-details"><summary>Choose Microsoft calendars</summary>${ms.calendars.map(c=>`<div class="calendar-option"><label><input type="checkbox" data-ms-calendar-toggle="${esc(c.id)}" ${ms.selected.includes(c.id)?'checked':''}>${esc(c.name)}</label></div>`).join('')}</details>`:''}<p class="hub-hint" data-microsoft-status role="status">${esc(ms.error)}</p><details class="hub-details"><summary>Connection details</summary><p class="hub-hint">Only calendar basics are read. Microsoft events are not copied into your notebook or Google, and your Microsoft sign-in is kept in this browser tab. You may need to reconnect after it expires.</p><button type="button" class="text-action" data-action="microsoft-setup">Developer setup</button></details></section>
 <section class="hub-card hub-teal hub-wide" id="samsung-calendar-settings"><h3><span class="calendar-provider-logo samsung-logo" aria-hidden="true">▣</span> Samsung Calendar</h3><p class="hub-hint">Use the Google or Outlook calendar already displayed in Samsung Calendar. No duplicate calendar connection is needed.</p><div class="hub-actions"><button type="button" class="secondary" data-action="samsung-calendar-help">Use Samsung Calendar</button></div></section>`;
}
function microsoftSetup(){
 openModal('Microsoft Calendar setup',`<section class="settings-section"><p>To offer Microsoft sign-in, register Ringbound in Microsoft Entra ID as a single-page application supporting personal Microsoft accounts and, where permitted, work or school accounts. No secret or paid API is required for this browser-based viewer.</p><label>Redirect address (SPA)<input readonly data-no-writing-tools value="${esc(microsoftCalendar.redirectURI())}"></label><p class="hub-hint">Add delegated Microsoft Graph permission Calendars.ReadBasic. This allows viewing dates and titles, not editing or deleting appointments.</p><label>Registered application (client) ID<input id="microsoft-client-id" data-no-writing-tools value="${esc(microsoftCalendar.configuredClient())}" placeholder="00000000-0000-0000-0000-000000000000" autocomplete="off"></label><p class="error-text" data-microsoft-setup-error role="alert"></p><a href="https://learn.microsoft.com/en-us/graph/auth-register-app-v2" rel="noopener noreferrer" target="_blank">Microsoft registration instructions</a><div class="modal-footer"><button type="button" class="secondary" data-action="settings">Back to Settings</button><button type="button" class="primary" data-action="microsoft-save-client">Save application ID</button></div></section>`);
}
function samsungCalendarHelp(){
 openModal('Use Samsung Calendar',`<section class="settings-section"><h3>One calendar, two apps</h3><p>On your Galaxy device, open Samsung Calendar → Menu → Manage calendars. Enable the Google or Microsoft account you already use. Connect that same account to Ringbound using Settings.</p><p>When creating an appointment in Samsung Calendar, choose that Google or Microsoft calendar rather than My phone or a Samsung-only calendar. You will then see the same appointments, without copying them.</p><p class="hub-hint">This web app cannot directly access Samsung-only or phone-only calendar data. No events will be moved or deleted by Ringbound. Microsoft support currently displays appointments; edits are made in Outlook.</p><a href="https://www.samsung.com/uk/support/mobile-devices/how-to-sync-your-google-calendar-on-your-samsung-galaxy-device/" rel="noopener noreferrer" target="_blank">Samsung's Google Calendar guide</a><p><a href="https://www.samsung.com/us/support/troubleshoot/TSG10003872/" rel="noopener noreferrer" target="_blank">Samsung’s Outlook Calendar guide</a></p><div class="modal-footer"><button type="button" class="secondary" data-action="settings">Back to calendar connections</button></div></section>`);
}
function showMicrosoftAppointment(id){
 const e=microsoftCalendar.events().find(row=>row.id===id);
 if(!e){toast('This Microsoft appointment is no longer available. Refresh in Settings.');return;}
 const when=`${formatDate(e.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}${e.time?' · '+e.time:' · All day'}${e.endDate>e.date?' to '+formatDate(e.endDate,{day:'numeric',month:'long',year:'numeric'}):''}${e.endTime?' '+e.endTime:''}`;
 openModal('Microsoft Calendar appointment',`<section class="settings-section"><h3>${esc(e.title)}</h3><p>${esc(when)}</p>${e.location?'<p>'+esc(e.location)+'</p>':''}<p class="hub-hint">${esc(e.microsoft.calendarName)} · View only. To change or delete this appointment, use Outlook.</p><a class="secondary" href="${esc(e.microsoft.url||'https://outlook.live.com/calendar/')}" target="_blank" rel="noopener noreferrer">Open Outlook Calendar</a></section>`);
}
function paintMicrosoftCard(){
 const card=document.querySelector('#microsoft-calendar-settings');if(!modal.open||!card||formDirty)return;
 const expanded=card.querySelector('.hub-details')?.open;
 const temp=document.createElement('div');temp.innerHTML=calendarProviderCards();
 const newCard=temp.firstElementChild;if(expanded&&newCard?.querySelector('.hub-details'))newCard.querySelector('.hub-details').open=true;
 card.replaceWith(newCard);
}
async function refreshMicrosoftVisible(force=false){
 if(!navigator.onLine||accountLocked||(!force&&!microsoftCalendar.status().connected))return;
 await microsoftCalendar.refresh(year(),{force});
 paintMicrosoftCard();
}
window.addEventListener('online',()=>{if(!closed&&section==='calendar')refreshMicrosoftVisible();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!closed&&section==='calendar')refreshMicrosoftVisible();});
setInterval(()=>{if(!document.hidden&&!closed&&section==='calendar')refreshMicrosoftVisible();},300000);

// Set-up is deliberately optional. No permission request or provider change
// happens until the owner taps a specific connection button.
function connectedServicesSetup(message='') {
  rememberConnections(KEY,localStorage);
  openModal('Make Ringbound yours',connectionSetupMarkup({
    calendar:Google.connected(),tasks:Google.tasksConnected(),drive:Google.backupConnected(),
    independent:Google.independentConnection(),dropbox:Dropbox.connected(),
    oneDrive:OneDrive.connected(KEY),oneDriveAvailable:OneDrive.configured(),
    backupProvider:state.settings.backupProvider,message,escape:esc,
  }));
}
function offerNewAccountConnections(){
  if(modal.open||hasSharedInvite()||launchQuickCapture||captureQuery.has('shopping')||captureQuery.has('quickNotes')||captureQuery.has('planning'))return;
  if(shouldOfferConnections({user:Accounts.user,scope:KEY,storage:localStorage,blocked:accountLocked||storageCorrupt||externalChange||Accounts.recovery||Accounts.localOnlyAuth||!navigator.onLine}))
    connectedServicesSetup();
}
const connectionReturnKey=()=>KEY+'-connections-return-v1';
async function startSetupGoogle(button,drive){
  if(!navigator.onLine||accountLocked||storageCorrupt||externalChange)throw Error('Reconnect to the internet or recover your notebook before connecting Google.');
  // The broker validates both the selected Google account and notebook scope.
  if(!expectedGoogleIdentity()&&!confirm('Connect the Google account you choose to this notebook?'))return;
  button.disabled=true;
  const status=document.querySelector('[data-connection-setup-status]');
  if(status)status.textContent='Opening secure Google approval…';
  try{
    sessionStorage.setItem(connectionReturnKey(),String(Date.now()));
    await independentGoogle.start({drive});
  }catch(error){
    try{sessionStorage.removeItem(connectionReturnKey());}catch{}
    if(status)status.textContent=error.message;else toast(error.message);
    button.disabled=false;
  }
}
function takeSetupReturn(){
  try{const key=connectionReturnKey(),at=Number(sessionStorage.getItem(key));sessionStorage.removeItem(key);return at>0&&Date.now()-at>=0&&Date.now()-at<600000;}catch{return false;}
}

function aboutRingbound(){
  openModal('About Ringbound',`<div class="ringbound-about">
    <header class="about-ringbound-heading">
      <span class="about-ringbound-mark" aria-hidden="true"><svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="4" width="23" height="28" rx="3"/><path d="M13 4v28M5 10h7M5 18h7M5 26h7M18 12h8M18 17h6M18 25h5v7l-2.5-2-2.5 2z"/></svg></span>
      <div><p>Ringbound</p><small>A place for everything.</small></div>
    </header>
    <section class="about-founder">
      <figure class="about-founder-photo"><img src="./assets/ringbound-founder.webp" width="600" height="800" alt="Founder’s portrait" decoding="async"><figcaption>Volker Krause<br><small>Creator of Ringbound</small></figcaption></figure>
      <article class="about-founder-note"><p class="about-kicker">A PERSONAL NOTE</p><h2>Why I created Ringbound</h2>
      <p>I have always liked the idea of a notebook. There is something wonderful about opening a fresh page. Nothing has been decided yet, and everything is possible.</p>
      <p>Ringbound was born from that idea.</p>
      <p>I wanted to bring together the simplicity and familiarity of a traditional notebook with the possibilities of the digital world. A personal place for our plans, thoughts, ambitions, memories, curiosities and everyday discoveries.</p>
      <p>But Ringbound is more than a planner. It is an invitation to become a little more conscious of how we spend our time and what we make of it.</p>
      <p>Some pages will be full of achievements. Others will be quiet. Some will be messy, and some will hold moments we never want to forget.</p>
      <p>They all belong.</p>
      <p>After all, the most important thing is not how much we write on each page, but the story we create along the way.</p>
      <p>And that story is yours.</p>
      <p class="about-signoff"><span>— Volker</span></p></article>
    </section>
    <footer class="about-footer"><small>Designed for everyday life. <a href="./third-party-notices.txt" target="_blank" rel="noopener noreferrer">Third-party notices</a><br>British English spelling: SCOWL © Kevin Atkinson 2000–2018; UKACD © J Ross Beresford 1993–1999.</small><button type="button" class="secondary" data-action="settings">Back to settings</button></footer>
  </div>`);
}
function settings() {
  if(microsoftCalendar.status().connected&&!microsoftCalendar.status().calendars.length&&navigator.onLine)queueMicrotask(()=>microsoftCalendar.refresh(year()).then(paintMicrosoftCard));
  const notifications=(reminderPush?liveBackgroundReminderMarkup(reminderPush.state(),esc):renderBackgroundReminderSettings(state.settings,esc))
    .replace('<section class="settings-section"','<section class="hub-card hub-slate"')
    .replace('<h3>Background notifications</h3>',settingsHeading('settings-notifications','Notifications','bell'));
  openModal(
    'Your notebook settings',
    `<div class="settings-hub notebook-settings-hub">
    <section class="hub-card hub-blue hub-wide"><h3>Connected services &amp; your storage</h3><p class="hub-hint">Set up Google and your own storage in one place.</p><button class="primary" data-action="connections-setup">Manage connections</button><details class="hub-details notebook-status-details"><summary>Notebook saving status</summary><p class="hub-hint" data-saving-status role="status"></p></details></section>
    <section class="hub-card hub-green">${settingsHeading('settings-handwriting','Handwriting','pen')}
      <div class="hub-actions"><button type="button" class="secondary" data-action="toggle-finger-drawing" aria-pressed="${fingerDrawingAllowed()}">${fingerDrawingAllowed()?'✓ Finger drawing on':'Allow finger drawing'}</button></div>
      <p class="hub-hint">Turn off for stylus palm rejection.</p>
    </section>
    <section class="hub-card hub-violet">${settingsHeading('settings-ai','My AI','ai')}
      <div class="hub-actions"><button type="button" class="secondary" data-action="personal-ai">Choose default AI</button></div>
    </section>
    <section class="hub-card hub-teal">${settingsHeading('settings-tasks','Tasks','tasks')}
      <label class="hub-select">Opening view <select data-task-opening><option value="last" ${state.settings.taskView?.opening !== 'today' ? 'selected' : ''}>Last-used list</option><option value="today" ${state.settings.taskView?.opening === 'today' ? 'selected' : ''}>Today across all lists</option></select></label>
      <div class="hub-actions"><button class="secondary" data-action="tasks-sync">Sync Google Tasks</button><button type="button" class="secondary" data-task-action="sync-details">Task sync details</button></div>
    </section>
    <section class="hub-card hub-green"><details class="hub-details" data-daily-page-settings><summary>Open &amp; Close the Day</summary>${['open','close'].map(mode=>`<fieldset class="daily-page-options"><legend>${mode==='open'?'Open the Day':'Close the Day'}</legend>${Object.entries({...ritualStripChoices(mode),motion:'Animate landscape',...(mode==='open'?{weeklyExpanded:'Open Look ahead by default'}:{})}).map(([key,label])=>`<label class="check-label"><input type="checkbox" data-day-page-mode="${mode}" data-day-page-key="${key}" ${(key==='weeklyExpanded'?state.settings.dayRitualStrips?.open?.weeklyExpanded===true:state.settings.dayRitualStrips?.[mode]?.[key]!==false)?'checked':''}> ${label}</label>`).join('')}</fieldset>`).join('')}</details></section>
    <section class="hub-card hub-rose">${settingsHeading('settings-birthdays','Birthdays','birthday')}
      <div class="hub-actions"><button class="secondary" data-action="birthday-years">Import birth years</button>${Accounts.client ? `<button class="secondary" data-action="birthday-connect">${Google.birthdayContactsConnected() ? 'Refresh contact birth years' : 'Use birth years from Google Contacts'}</button>` : ''}</div>
      ${Accounts.client?'<p class="hub-hint">Matches contact names and dates, without creating events.</p>':''}<p class="hub-hint" data-birthday-import-status role="status">${esc(birthdayImportStatus)}</p>
    </section>
    <section class="hub-card hub-blue hub-wide">${settingsHeading('settings-google','Google Calendar, Tasks & Drive','google')}
      <p class="hub-connection ${Google.connected()?'is-connected':''}">${Google.connected()?(Google.directConnection()?'● Connected directly for this session':Google.independentConnection()?'● Connected independently':'● Connected'):'○ Not connected'}</p>
      ${Accounts.client ? '' : `<label class="scratch-note" for="google-client">Google OAuth client ID</label><input type="text" id="google-client" data-no-writing-tools value="${esc(state.settings.googleClientId)}" placeholder="…apps.googleusercontent.com" autocomplete="off">`}
      <div class="hub-actions"><button class="primary" data-action="google-connect" ${googleBusy ? 'disabled' : ''}>${Google.connected() ? 'Reconnect Google' : 'Connect Google Calendar, Tasks & Drive'}</button><button class="secondary" data-action="google-refresh" ${!Google.connected() || googleBusy ? 'disabled' : ''}>Refresh events</button></div>
      <label class="check-label"><input type="checkbox" id="google-backup" checked> Automatically back up my whole notebook to my Google account</label>
      <details class="hub-details" ${Google.directConnection()?'open':''}><summary>Google without notebook cloud</summary><p class="hub-hint">If notebook cloud sync is unavailable, connect directly to Google. Calendar and Tasks can sync independently for this browser session. Reconnect after the short-lived Google grant expires; your existing connection is not removed. Automatic independent renewal requires a configured Google OAuth broker.</p><div class="hub-actions"><button class="secondary" data-action="google-direct-connect">${Google.directConnection()?'Renew direct connection':'Connect directly to Google'}</button>${Google.directConnection()?'<button class="secondary" data-action="google-direct-stop">End direct session</button>':''}<button class="secondary" data-action="google-independent-start">Set up automatic independent renewal</button><button class="secondary" data-action="google-independent-stop">Clear independent session</button></div></details>
      <div id="google-error" class="error-text" role="alert">${esc(googleRestoreError)}</div>
      ${state.googleCalendars.length?`<details class="hub-details"><summary>Calendars & default calendar</summary><div>${state.googleCalendars.map((c) => `<div class="calendar-option"><label><input type="checkbox" data-calendar-toggle="${esc(c.id)}" ${state.settings.selectedCalendars.includes(c.id) ? 'checked' : ''}>${esc(c.summary)}</label><small>${c.accessRole === 'reader' ? 'Read only' : ''}</small></div>`).join('')}</div><label class="check-label">Default calendar <select id="default-calendar">${state.googleCalendars.filter((c) => ['owner', 'writer'].includes(c.accessRole)).map((c)=>`<option value="${esc(c.id)}" ${state.settings.defaultCalendar === c.id ? 'selected' : ''}>${esc(c.summary)}</option>`).join('')}</select></label></details>`:''}
      <details class="hub-details sync-diagnostics"><summary>Google sync diagnostics</summary><button type="button" class="secondary" data-action="google-pending-events">Pending appointment drafts</button><pre>${esc(Google.syncDiagnostics() ? JSON.stringify(Google.syncDiagnostics(), null, 2) : 'No Google request errors this session.')}</pre>${Google.connected()?'<button class="text-action hub-danger" data-action="google-disconnect">Disconnect &amp; clear cached events</button>':''}</details>
    </section>
    ${calendarProviderCards()}
    <section class="hub-card hub-gold hub-wide">${settingsHeading('settings-backup','Backup & device continuity','backup')}
      <p id="backup-status" class="backup-status" role="status">Notebook backup: ${esc(legacyReviewPending()?'Reconciling saved backups automatically':cloudConnected() ? cloudStatus : 'Disconnected — choose a backup account')}</p>
      <div class="backup-review-notice" data-backup-review ${legacyReviewPending()?'':'hidden'}><strong>Reconciling saved backups automatically</strong><p>Keep using your notebook. Ringbound retains alternative versions for recovery if an older backup disagrees.</p></div>
      <p class="backup-status" data-backup-reminder hidden>No connected cloud backup. It has been over two weeks without a recent export. <button type="button" class="text-action" data-action="export-backup">Export backup now</button></p>
      ${Accounts.user && accountManager ? `<p id="account-backup-status" class="backup-status" role="status">Account sync: ${esc(accountManager.cloudStatus())}</p>` : ''}
      <div class="hub-actions"><button class="secondary" data-action="backup-setup">Set up backup</button><button class="secondary" data-action="sync-now">Check other devices</button><button class="secondary" data-action="cloud-backup" ${!cloudConnected() ? 'disabled' : ''}>Back up now</button><button class="secondary" data-action="cloud-copies" ${!cloudConnected() ? 'disabled' : ''}>Cloud saved copies</button><button class="secondary" data-action="export-backup">Export notebook</button><button class="secondary" data-action="import-backup">Restore from file</button></div>
      <details class="hub-details"><summary>Personal storage · private backup</summary><p class="hub-hint">Save verified, separate notebook copies to your own cloud without waiting for Ringbound account sync. Your existing backup provider stays unchanged. Copies are manual, not live cross-device sync. Private photos stored outside the notebook and linked attachments need separate backup.</p><div class="hub-actions"><button class="secondary" data-action="private-save-google" ${Google.backupConnected()?'':'disabled'}>Save to Google Drive</button><button class="secondary" data-action="private-list-google" ${Google.backupConnected()?'':'disabled'}>Drive copies</button><button class="secondary" data-action="private-connect-dropbox">${Dropbox.connected()?'Reconnect Dropbox':'Connect Dropbox'}</button><button class="secondary" data-action="private-save-dropbox" ${Dropbox.connected()?'':'disabled'}>Save to Dropbox</button><button class="secondary" data-action="private-list-dropbox" ${Dropbox.connected()?'':'disabled'}>Dropbox copies</button></div><div class="hub-actions"><button class="secondary" data-action="private-connect-onedrive" ${OneDrive.configured()?'':'disabled'}>${OneDrive.connected(KEY)?'Reconnect OneDrive':'Connect OneDrive'}</button><button class="secondary" data-action="private-save-onedrive" ${OneDrive.connected(KEY)?'':'disabled'}>Save to OneDrive</button><button class="secondary" data-action="private-list-onedrive" ${OneDrive.connected(KEY)?'':'disabled'}>OneDrive copies</button></div><p class="hub-hint">${OneDrive.configured()?'OneDrive uses its private app folder.':'OneDrive is prepared; Microsoft application registration is needed before connecting.'} Box requires a verified API entitlement. No automatic switch or fallback to paid storage.</p></details>
      <details class="hub-details"><summary>More recovery & export tools</summary><div class="hub-actions"><button class="secondary" data-action="export-before-restore">Download pre-restore recovery</button><button class="secondary" data-action="protect-storage">Protect device storage</button><button class="secondary" data-action="snapshots">Recent saved copies</button><button class="secondary" data-action="backup-alternatives">Saved backup alternatives</button><button class="secondary" data-action="trash">Recently deleted</button><button class="secondary" data-action="export-ics">Export calendar (.ics)</button></div></details>
    </section>
    ${notifications}
    <section class="hub-card hub-green">${settingsHeading('settings-guide','Notebook guide','guide')}
      <div class="hub-actions"><button class="secondary" data-action="how-to-use">How to Use</button><button class="secondary" data-action="ribbons">Named ribbons</button></div>
    </section><section class="hub-card hub-wide about-settings-card"><h3>About Ringbound</h3><p class="hub-hint">A personal note from the creator.</p><button type="button" class="secondary" data-action="about-ringbound">About Ringbound</button></section></div>`,
  );
  const pageSettings=modal.querySelector('[data-daily-page-settings]');
  pageSettings?.addEventListener('change',async event=>{
    const box=event.target,mode=box.dataset.dayPageMode,key=box.dataset.dayPageKey;
    if(!['open','close'].includes(mode)||!key||(!Object.hasOwn(ritualStripChoices(mode),key)&&key!=='motion'&&!(mode==='open'&&key==='weeklyExpanded')))return;
    const notebook=state,scope=KEY;
    const controls=[...pageSettings.querySelectorAll('input')];controls.forEach(x=>x.disabled=true);
    const previous=state.settings.dayRitualStrips||{},next={...previous,[mode]:{...previous[mode],[key]:box.checked}};
    const saved=await saveNotebookPatch({}, {dayRitualStrips:next});
    if(!pageSettings.isConnected||scope!==KEY||notebook!==state)return;
    controls.forEach(x=>x.disabled=false);
    if(!saved){box.checked=!box.checked;toast('Could not save the page preference. Try again.');}
  });
  updateSaveStatus();
}

let queuedGoogleRefresh=false,calendarRefreshFailed=false;
function calendarFreshness(){
 if(!state.googleCalendars.length&&!state.cachedGoogle.length)return microsoftCalendar.status().connected?'Microsoft Calendar · view only':'';
 if(!navigator.onLine||!Google.connected()||(state.googleCacheAccount&&state.googleCacheAccount!==Google.calendarIdentity())||calendarRefreshFailed||state.googleFetchedYear!==year()||!state.googleUpdatedAt||Date.now()-Date.parse(state.googleUpdatedAt)>180000)
   return 'Cached Google Calendar · awaiting refresh';
 return 'Google Calendar up to date';
}
function clearMismatchedCalendar(){
 const identity=Google.calendarIdentity();
 if(identity&&state.googleCacheAccount&&state.googleCacheAccount!==identity){
  state.cachedGoogle=[];state.googleCalendars=[];state.googleFetchedYear=null;state.googleUpdatedAt='';state.googleCacheAccount='';
  save({skipDriveBackup:true,skipAccountSync:true,skipGoogleTaskSync:true});
  if(section==='calendar'){calendarEventRepaintPending=true;queueCalendarTaskRepaint();}
 }
}
function paintCalendarFreshness(){
 document.querySelectorAll('[data-calendar-freshness]').forEach(el=>{
  const text=calendarFreshness();el.textContent=text||'Google Calendar · set up in Settings';el.hidden=el.classList.contains('month-sync')?false:!text.startsWith('Cached');
 });
}
async function refreshGoogle({force=false,skipBirthdayContacts=false}={}) {
  if (googleBusy) {queuedGoogleRefresh=true;return;}
  googleBusy = true;
  const notebook = state, account = Accounts.user?.id, targetYear=year(),
    chosen=[...(state.settings.selectedCalendars||[])], defaultBefore=state.settings.defaultCalendar;
  try {
    const before = {
      calendars: state.googleCalendars,
      selected: chosen,
      defaultCalendar: defaultBefore,
      events: state.cachedGoogle,
      year: state.googleFetchedYear,
      cacheAccount:state.googleCacheAccount||'',
    };
    const calendars = await Google.listCalendars({force});
    const googleIdentity=Google.calendarIdentity();
    clearMismatchedCalendar();
    const current=()=>state===notebook&&Accounts.user?.id===account&&!accountLocked&&Google.calendarIdentity()===googleIdentity&&googleIdentity&&targetYear===year()&&sameNotebookValue(chosen,state.settings.selectedCalendars||[])&&defaultBefore===state.settings.defaultCalendar;
    if(!current()){queuedGoogleRefresh=true;return;}
    let selected=chosen.filter(id=>calendars.some(c=>c.id===id));
    let defaultCalendar=calendars.some(c=>c.id===defaultBefore)?defaultBefore:calendars.find(c=>c.primary)?.id||calendars.find(c=>['owner','writer'].includes(c.accessRole))?.id||'primary';
    if(!selected.length){const primary=calendars.find(c=>c.primary)||calendars[0];if(primary){selected=[primary.id];defaultCalendar=primary.id;}}
    const result = await Promise.all(selected.map(async c=>(await Google.listEvents(c,targetYear,{force})).map(e=>Google.fromGoogle(e,c))));
    if(!current()){queuedGoogleRefresh=true;return;}
    const previous = new Map(state.cachedGoogle.filter(e=>e.mealPlannerRecipeId).map(e=>[e.id,e]));
    let imported=result.flat();
    if (!skipBirthdayContacts&&Google.birthdayContactsConnected()) {
      try { imported=await Google.enrichContactBirthYears(imported.filter(e=>eventBirthYear(e,state.entries)===null)).then(enriched=>{
        const byId=new Map(enriched.map(e=>[e.id,e]));return imported.map(e=>byId.get(e.id)||e);
      }); }
      catch(error){birthdayImportStatus=Google.birthdayContactError(error);const indicator=document.querySelector('[data-birthday-import-status]');if(indicator)indicator.textContent=birthdayImportStatus;}
    }
    if(!current()){queuedGoogleRefresh=true;return;}
    const years = new Map();
    const priorBirthdays=state.googleCacheAccount===googleIdentity?state.cachedGoogle:[];
    for (const event of [...priorBirthdays,...imported]) {
      const k = birthdayPersonKey(event), y = eventBirthYear(event, state.entries);
      if(k&&y!==null){if(!years.has(k))years.set(k,new Set());years.get(k).add(y);}
    }
    state.googleCalendars=calendars;
    state.settings.selectedCalendars=selected;
    state.settings.defaultCalendar=defaultCalendar;
    state.cachedGoogle = imported.map(e=>{
      const k=birthdayPersonKey(e),known=years.get(k);
      if(k&&known?.size===1&&eventBirthYear(e,state.entries)===null)e={...e,birthYear:[...known][0]};
      const old=previous.get(e.id);
      if(!e.mealPlannerRecipeId&&old)Object.assign(e,{mealPlannerRecipeId:old.mealPlannerRecipeId,mealPlannerId:old.mealPlannerId,mealPlannerSlot:old.mealPlannerSlot,mealPlannerPortions:old.mealPlannerPortions});
      return e;
    });
    state.googleFetchedYear=targetYear;
    state.googleCacheAccount=googleIdentity;
    state.googleUpdatedAt=new Date().toISOString();
    calendarRefreshFailed=false;
    const after={calendars:state.googleCalendars,selected:state.settings.selectedCalendars,defaultCalendar:state.settings.defaultCalendar,events:state.cachedGoogle,year:state.googleFetchedYear,cacheAccount:state.googleCacheAccount||''};
    if(!sameNotebookValue(before,after)){
      save({skipDriveBackup:true,skipAccountSync:true,skipGoogleTaskSync:true});
      if(section==='calendar'){calendarEventRepaintPending=true;queueCalendarTaskRepaint();}
    }
  } catch(error){calendarRefreshFailed=true;throw error;}
  finally{
    googleBusy=false;paintCalendarFreshness();
    if(queuedGoogleRefresh){queuedGoogleRefresh=false;if(Google.connected()&&!accountLocked)queueMicrotask(()=>refreshGoogle().catch(()=>{}));}
  }
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type })),
    a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function setBirthdayYear(item, y) {
  applyNotebookPatch(state.entries, birthdayYearChanges(item, y));
}
function findEvent(eventId) {
  return [...state.events, ...state.cachedGoogle].find((e) => e.id === eventId);
}
function removeItem(collection, item) {
  snapshot();
  state.trash.unshift({
    id: id(),
    collection,
    item: structuredClone(item),
    time: new Date().toISOString(),
  });
  state.trash = state.trash.filter((receipt,index)=>index<50 || receipt.bulkQuickNote);
  if (collection === 'tasks' && (item.googleTask || String(item.listId || '').startsWith('gt:'))) {
    item.deleted = true;
  } else if(collection==='events'&&item.source==='reading-room'){
    item.deleted=true;
  } else if(collection==='habits'){
    const group=ritualActivityGroup(state.habits,item.id),time=new Date().toISOString();
    for(const row of group){
      if(row.id!==item.id)state.trash.unshift({id:id(),collection,item:structuredClone(row),time});
      setRitualPresence(row,true,time,deviceId);
    }
  } else state[collection] = state[collection].filter((t) => t.id !== item.id);
  save();
  render();
}
function confirmAction(title, message, action, confirmLabel) {
  openModal(
    title,
    `<p>${esc(message)}</p><div class="modal-footer"><button class="secondary" data-action="close-modal">Cancel</button><button class="primary danger" id="confirm-action">${esc(confirmLabel || (title.startsWith('Delete') ? 'Delete entry' : title.startsWith('Clear') ? 'Clear entry' : 'Confirm'))}</button></div><p class="confirm-error error-text" role="alert" hidden></p>`,
  );
  document.querySelector('#modal-content [data-action="close-modal"].secondary')?.focus();
  document.querySelector('#confirm-action').onclick = async () => {
    const b = document.querySelector('#confirm-action');
    b.disabled = true;
    try {
      await action();
      closeModal();
    } catch (e) {
      const error = b.closest('.modal-body')?.querySelector('.confirm-error');
      if (error) {
        error.textContent = e.message;
        error.hidden = false;
      } else toast(e.message);
      b.disabled = false;
    }
  };
}
function navigate(n) {
  const d = parseDate(date);
  if (section === 'calendar' && view === 'day') date = addDays(date, n);
  else if (section === 'calendar' && view === 'week') date = addDays(date, n * 7);
  else if (section === 'goals' || (section === 'calendar' && view === 'year')) {
    d.setFullYear(d.getFullYear() + n);
    date = dateKey(d);
  } else {
    d.setDate(1);
    d.setMonth(d.getMonth() + n);
    date = dateKey(d);
  }
  render();
  if (Google.connected() && state.googleFetchedYear !== year())
    refreshGoogle().catch((e) => toast(e.message));
}
function search() {
  openModal(
    'Find a page or plan',
    `<input class="search-input" id="search-input" placeholder="Search your notebook…" aria-label="Search your notebook" autofocus><div id="search-results"><p style="margin-top:15px">Search appointments, tasks, goals and written notes.</p></div>`,
  );
  document.querySelector('#search-input').oninput = (e) => {
    const q = e.target.value.toLowerCase().trim();
    if (!q) return;
    const results = [];
    [...state.events, ...state.cachedGoogle,...microsoftCalendar.events()].forEach((e) => {
      if (`${e.title} ${e.notes} ${e.location}`.toLowerCase().includes(q))
        results.push({ type: e.source==='microsoft-calendar'?'microsoftEvent':'event', id: e.id, label: e.title, date: e.date });
    });
    state.tasks.forEach((t) => {
      if (`${t.title} ${t.notes} ${t.goal}`.toLowerCase().includes(q))
        results.push({ type: 'task', id: t.id, label: t.title, date: t.date });
    });
    state.notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q))
        results.push({ type: 'note', id: n.id, label: n.title, date: '' });
    });
    Object.entries(state.entries).forEach(([k, v]) => {
      if(k.startsWith('note:diary:'))return;
      if (typeof v==='string'&&v.toLowerCase().includes(q))
        results.push({ type: 'entry', id: k, label: v.slice(0, 100), date: k.split(':')[1] });
    });
    document.querySelector('#search-results').innerHTML =
      results
        .slice(0, 50)
        .map(
          (r) =>
            `<button class="search-result" data-result-type="${r.type}" data-result-id="${esc(r.id)}"><strong>${esc(r.label)}</strong><small>${esc(r.type === 'entry' ? 'Page' : r.type)}${r.date && /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? ' · ' + formatDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' }) : ''}</small></button>`,
        )
        .join('') || '<p style="margin-top:15px">No matches yet.</p>';
  };
}
const dictation = createDictation({ toast, identity: () => KEY });
// Warm an already-used private model out of the initial render path. Never
// request microphone permission or download a new model just on opening.
setTimeout(()=>void dictation.warmIfPreviouslyUsed(),2500);
function startDictation(field, button) {
  if(!field){toast('Tap a writing field first.');return;}
  const toolbar=button.closest('.shared-write-tools');
  if(field.isContentEditable){
    // Rich formatted notes retain their markup; the native keyboard mic
    // inserts text at the browser's current caret without replacing HTML.
    dictation.dismiss();document.body.classList.remove('pencil-mode');enableWritingKeyboard(field);showMobileWritingKeyboard(field);
    setWritingMode(toolbar,'dictate');writingModes.set(field,'dictate');
    const hint=toolbar?.querySelector('.native-dictation-hint');if(hint){hint.hidden=false;hint.textContent='Use your device’s keyboard microphone or system dictation to keep the note formatting.';}
    toast('Use your device’s keyboard microphone or system dictation for formatted notes. Your formatting is kept.');return;
  }
  document.body.classList.remove('pencil-mode');
  writingModes.set(field,'dictate');
  diaryWritingMode(field,'keyboard');
  const appleTouch=prefersKeyboardDictation(),longProse=isProofreadableField(field)&&(!!field.closest('[data-diary],[data-task-note-writing]')||field.matches('[name=notes],.idea-converted-editor,[data-task-notes],[data-entry^="note:"],[data-entry$=":notes"],[data-note-text],[data-writing-review]')),privateSpeech=field.hasAttribute('data-private-dictation')||!!field.closest('[data-diary]')||longProse;
  dictation.start(field, button, {
    continuous:true,
    enhanceLong:longProse,
    preferLocal:appleTouch||privateSpeech,
    requireLocal:appleTouch||privateSpeech,
    preferNative:false,
    singleUtterance:false,
    inactivityMs:25000,
    focusField:false,
    awaitRelease:appleTouch,
    toolbarHost:toolbar,
    focusScope:toolbar?.closest('.rb-diary-view-write')||null,
    isActive:()=>!toolbar||writingTargets.get(toolbar)===field,
    onMessage:message=>{
      if(toolbar?.classList.contains('native-dictation')){const hint=toolbar.querySelector('.native-dictation-hint');hint.textContent=message;hint.hidden=false;}
      else toast(message);
    },
    onStateChange:(status)=>{
      if(!toolbar)return;
      const recording=['starting','preparing','listening','reconnecting','processing','refining'].includes(status),native=status==='native';
      const review=toolbar.querySelector('[data-action=polish-writing]');if(review)review.disabled=recording||native;toolbar.dataset.writingBusy=String(recording||native);updateClearWritingButton(toolbar,field);
      const diaryIndicator=toolbar.closest('[data-diary-writing-row]')?.querySelector('[data-diary-control-status]');
      if(diaryIndicator){const voice=diaryIndicator.hasAttribute('data-voice-recording'),labels={starting:'Starting mic',preparing:'Preparing mic',listening:'Listening',reconnecting:'Reconnecting',processing:'Finishing',refining:'Improving text'};diaryIndicator.hidden=!recording&&!voice;diaryIndicator.textContent=recording?labels[status]:(voice?'Voice recording':'');}
      const diaryHide=toolbar.closest('[data-diary-writing-row]')?.querySelector('[data-diary-hide-writing]');if(diaryHide)diaryHide.disabled=recording||native;
      toolbar.classList.toggle('native-dictation',native);
      const hint=toolbar.querySelector('.native-dictation-hint');hint.hidden=!native;
      if(native){setWritingMode(toolbar,'dictate');writingModes.set(field,'dictate');hint.textContent=keyboardDictationHint;}
      else if(recording)setWritingMode(toolbar,'dictate');
      else if(status==='idle'||status==='error'){resetCursorField(field);setWritingMode(toolbar,'cursor');if(status==='idle')field.dispatchEvent(new Event('ringbound:composer-dictation-complete'));}
      button.setAttribute('aria-label',status==='processing'?'Dictate again':recording?'Stop dictation':'Dictate');
      button.title=status==='processing'?'Dictate again':recording?'Stop dictation':'Dictate';
      const micLabel=button.querySelector('.writing-tool-label');if(micLabel)micLabel.textContent=status==='processing'?'Dictate':recording?'Stop':'Dictate';
      if(status==='processing'||status==='preparing'){hint.hidden=false;hint.textContent=status==='processing'?'Microphone off. Finishing the last phrase; tap Dictate again to continue.':'Preparing recognition in the background. You can speak when Listening appears.';}
      if(status==='error'&&field.isConnected&&writingTargets.get(toolbar)===field)field.focus({preventScroll:true});
    }
  });
}
const drawingPointers = new Set();
document.addEventListener(
  'pointerdown',
  (e) => {
    if (e.target.matches('canvas')) drawingPointers.add(e.pointerId);
  },
  { capture: true },
);
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  window.addEventListener(type, (e) => drawingPointers.delete(e.pointerId), { capture: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) drawingPointers.clear();
});
let inkNoteKey = null,
  inkTool = 'pen',
  inkUndo = [],
  inkRedo = [],
  inkPaths = [],
  inkDrawing = null,
  inkContext = null,
  inkCanvas = null;
const ideaLayerCache=createInkLayerCache();
let pendingIdeaSave=null,ideaSaveTimer=null,lastIdeaDrawingTool='pen';
let ideaInkColour = '#313a41',
  ideaInkSize = 3,
  ideaEraserMode = 'stroke',
  ideaSelection = [],
  ideaLasso = [],
  ideaDragPoint = null,
  ideaDragPaths = null;
let ideaSizeTimer = null,
  ideaSizeAbort = null,
  ideaSizeDragging = false;
function clearIdeaSizeTimer() {
  if (typeof clearTimeout === 'function') clearTimeout(ideaSizeTimer);
  ideaSizeTimer = null;
}
let inkCheckpointAt = 0,
  inkCheckpointPending = null;
function protectInk(key, paths) {
  state.ink[key] = paths;
  const changedSurface = inkCheckpointPending?.key !== key;
  inkCheckpointPending = { key, paths };
  if (!changedSurface && Date.now() - inkCheckpointAt < 600) return;
  inkCheckpointAt = Date.now();
  try {
    localStorage.setItem(
      KEY + '-active-ink',
      JSON.stringify({ key, paths, updatedAt: Date.now() }),
    );
  } catch {
    const copy = structuredClone(state);
    mirrorQueue = mirrorQueue
      .catch(() => {})
      .then(() => writeMirror(copy, KEY))
      .catch(() => {
        storageError = true;
        updateSaveStatus();
      });
  }
}
function commitProtectedInk(key, paths) {
  if (accountLocked || externalChange || storageCorrupt) return;
  state.ink[key] = structuredClone(paths);
  const saved = save();
  if (inkCheckpointPending?.key === key) {
    inkCheckpointPending = null;
    if (saved && !storageError) {
      try { localStorage.removeItem(KEY + '-active-ink'); } catch {}
    }
  }
}
// Checkpoint each finished stroke immediately, but do not stringify an
// entire large notebook between two quick Pencil strokes. The short idle
// commit is flushed on navigation or page hide, and the existing recovery
// checkpoint covers abrupt interruption.
function flushIdeaSave(){
  if(ideaSaveTimer!==null){clearTimeout(ideaSaveTimer);ideaSaveTimer=null;}
  const pending=pendingIdeaSave;pendingIdeaSave=null;
  if(pending&&pending.notebook===state&&pending.scope===KEY)commitProtectedInk(pending.key,pending.paths);
}
function queueIdeaInkSave(){
  if(!inkNoteKey||accountLocked||externalChange||storageCorrupt)return;
  inkCheckpointAt=0;protectInk(inkNoteKey,inkPaths);
  pendingIdeaSave={notebook:state,scope:KEY,key:inkNoteKey,paths:inkPaths};
  if(ideaSaveTimer!==null)clearTimeout(ideaSaveTimer);
  const idle=()=>{if(inkDrawing){ideaSaveTimer=setTimeout(idle,200);return;}flushIdeaSave();};
  ideaSaveTimer=setTimeout(idle,220);
}
function saveIdeaInk(live = false) {
  if (live) protectInk(inkNoteKey, inkPaths);
  else {
    if(pendingIdeaSave?.key===inkNoteKey&&pendingIdeaSave.scope===KEY){clearTimeout(ideaSaveTimer);ideaSaveTimer=null;pendingIdeaSave=null;}
    else flushIdeaSave();
    commitProtectedInk(inkNoteKey, inkPaths);
  }
}
window.addEventListener('pagehide', () => {
  if(!inkDrawing)flushIdeaSave();
  if (inkCheckpointPending) {
    const { key, paths } = inkCheckpointPending;
    inkCheckpointAt = 0;
    protectInk(key, paths);
  }
});
document.addEventListener('visibilitychange', () => {
  if(document.hidden&&!inkDrawing)flushIdeaSave();
  if (document.hidden && inkCheckpointPending) {
    const { key, paths } = inkCheckpointPending;
    inkCheckpointAt = 0;
    protectInk(key, paths);
  }
});
let inkFrame = 0;
function scheduleInkDraw() {
  if (!inkFrame)
    inkFrame = requestAnimationFrame(() => {
      inkFrame = 0;
      drawInk();
    });
}

function updateIdeaSelectionStatus() {
  const status = document.querySelector('.idea-selection-status');
  if(status){
    status.hidden=inkTool!=='lasso';
    status.textContent=inkTool!=='lasso'?'':ideaSelection.length
      ? 'Selected · drag to move. Tap outside to deselect.'
      : 'Circle handwriting, then drag to move.';
  }
  if(inkCanvas)inkCanvas.style.cursor=inkTool==='lasso'&&ideaSelection.length?'move':'crosshair';
}
function setupTaskNoteInk() {
  document.querySelectorAll('[data-task-note-writing]').forEach((surface) => {
    const id = surface.dataset.taskNoteWriting,
      canvas = surface.querySelector('canvas');
    if (!id || !canvas) return;
    const key=`task:${id}:ink`, paths=(state.ink[key]||[]).map(normaliseStroke);
    const enabled=()=>surface.classList.contains('ink-active');
    const drawing=mountSimpleInk({canvas,surface,key,getPaths:()=>paths,enabled,
      getSize:()=>{
        const width=Math.max(1,surface.clientWidth),height=Math.max(38,surface.querySelector('textarea')?.offsetHeight||38);
        canvas.style.width=`${width}px`;canvas.style.height=`${height}px`;return {width,height};
      },
      newStroke:p=>normaliseStroke({tool:'pen',color:state.settings.noteColour||state.settings.ink||'#313a41',size:state.settings.noteSize||3,points:[p]}),hold:true
    });
    canvas.dataset.taskNoteInkReady='true';
    canvas.finishDrawing=drawing.finish;
    simpleInkCleanups.push(drawing.cleanup);

  });
}
function noteDrawingColour(tool){return tool==='highlighter'?(state.settings.noteHighlighterColour||'#f4d36c'):(state.settings.noteColour||state.settings.ink||'#313a41');}
function setupInk() {
  inkCanvas = document.querySelector('#ink-canvas');
  ideaLayerCache.reset();
  if (!inkCanvas) return;
  inkNoteKey = noteId;
  inkPaths = (state.ink[inkNoteKey] || []).map(normaliseStroke);
  if (setupInk.key !== KEY + ':' + noteId) {
    inkUndo = [];
    inkRedo = [];
    setupInk.key = KEY + ':' + noteId;
  }
  inkTool = state.settings.noteTool || inkTool;
  lastIdeaDrawingTool=['pen','pencil','highlighter'].includes(inkTool)?inkTool:['pen','pencil','highlighter'].includes(state.settings.previousNoteTool)?state.settings.previousNoteTool:'pen';
  const legacyInkSize = Number(state.settings.noteSize) || ideaInkSize;
  if (!Number.isFinite(Number(state.settings.notePenSize)))
    state.settings.notePenSize = legacyInkSize;
  if (!Number.isFinite(Number(state.settings.notePencilSize)))
    state.settings.notePencilSize = legacyInkSize;
  ideaInkSize =
    Number(state.settings[inkTool === 'pencil' ? 'notePencilSize' : 'notePenSize']) ||
    legacyInkSize;
  ideaSelection = [];
  ideaLasso = [];
  ideaDragPoint = null;
  ideaDragPaths = null;
  ideaInkColour = noteDrawingColour(inkTool);
  document.querySelectorAll('[data-ink-colour]').forEach(input=>input.value=ideaInkColour);
  const resize = () => {
    if (!inkCanvas?.isConnected) return;
    const bounds = inkCanvas.getBoundingClientRect();
    if (!bounds.width) return;
    const scale = devicePixelRatio || 1;
    const pixelWidth=Math.max(1,Math.round(bounds.width*scale)), pixelHeight=Math.max(1,Math.round(bounds.height*scale));
    if(inkCanvas.width!==pixelWidth)inkCanvas.width=pixelWidth;
    if(inkCanvas.height!==pixelHeight)inkCanvas.height=pixelHeight;
    inkContext = inkCanvas.getContext('2d');
    inkContext.setTransform(scale, 0, 0, scale, 0, 0);
    drawInk();
  };
  setupInk.observer?.disconnect();
  setupInk.observer = new ResizeObserver(resize);
  setupInk.observer.observe(inkCanvas);
  resize();
  ideaSizeAbort?.abort();
  clearIdeaSizeTimer();
  ideaSizeDragging = false;
  const sizePopover = document.querySelector('[data-idea-size-popover]'),
    sizeSlider = sizePopover?.querySelector('[data-ink-size]');
  if (sizePopover) {
    ideaSizeAbort = new AbortController();
    const sizeSignal = ideaSizeAbort.signal;
    document.body.append(sizePopover);
    const updateSizePopover = () => {
      if (!sizeSlider || !sizePopover) return;
      sizeSlider.value = String(ideaInkSize);
      sizeSlider.setAttribute(
        'aria-label',
        `${inkTool === 'pencil' ? 'Pencil' : 'Pen'} stroke thickness`,
      );
      const label = sizePopover.querySelector('.idea-size-label');
      if (label)
        label.textContent = `${inkTool === 'pencil' ? 'Pencil' : 'Pen'} size · ${ideaInkSize}`;
      const preview = sizePopover.querySelector('.idea-size-preview i');
      if (preview) {
        preview.style.height = `${Math.min(16, Math.max(1, ideaInkSize))}px`;
        preview.style.opacity = inkTool === 'pencil' ? '.72' : '1';
      }
    };
    const hideSizePopover = () => {
      clearIdeaSizeTimer();
      ideaSizeDragging = false;
      if (sizePopover) sizePopover.hidden = true;
    };
    const scheduleSizeHide = () => {
      clearIdeaSizeTimer();
      if (!ideaSizeDragging)
        ideaSizeTimer = setTimeout(() => {
          if (!ideaSizeDragging && sizePopover) sizePopover.hidden = true;
        }, 1000);
    };
    const showSizePopover = (button) => {
      if (!sizePopover || !button) return;
      clearIdeaSizeTimer();
      updateSizePopover();
      sizePopover.hidden = false;
      sizePopover.style.position = 'fixed';
      sizePopover.style.zIndex = '100';
      const r = button.getBoundingClientRect(),
        w = sizePopover.getBoundingClientRect(),
        pad = 10;
      let left = Math.max(pad, Math.min(innerWidth - w.width - pad, r.left));
      let top = r.bottom + 8;
      if (top + w.height > innerHeight - pad) top = Math.max(pad, r.top - w.height - 8);
      sizePopover.style.left = `${left}px`;
      sizePopover.style.top = `${top}px`;
    };
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (!sizePopover || sizePopover.hidden) return;
        if (
          sizePopover.contains(e.target) ||
          e.target.closest('[data-ink-tool="pen"],[data-ink-tool="pencil"]')
        )
          return;
        hideSizePopover();
      },
      { capture: true, signal: sizeSignal },
    );
    sizeSlider?.addEventListener(
      'input',
      () => {
        ideaInkSize = Number(sizeSlider.value);
        const setting = inkTool === 'pencil' ? 'notePencilSize' : 'notePenSize';
        state.settings[setting] = ideaInkSize;
        state.settings.noteSize = ideaInkSize;
        save();
        updateSizePopover();
        scheduleSizeHide();
      },
      { signal: sizeSignal },
    );
    sizeSlider?.addEventListener(
      'pointerdown',
      () => {
        ideaSizeDragging = true;
        clearIdeaSizeTimer();
      },
      { signal: sizeSignal },
    );
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
      sizeSlider?.addEventListener(
        type,
        () => {
          ideaSizeDragging = false;
          scheduleSizeHide();
        },
        { signal: sizeSignal },
      );
    sizeSlider?.addEventListener(
      'keydown',
      (e) => {
        if (
          [
            'ArrowLeft',
            'ArrowRight',
            'ArrowUp',
            'ArrowDown',
            'Home',
            'End',
            'PageUp',
            'PageDown',
          ].includes(e.key)
        )
          scheduleSizeHide();
      },
      { signal: sizeSignal },
    );
    document.querySelectorAll('[data-ink-tool="pen"],[data-ink-tool="pencil"]').forEach((button) =>
      button.addEventListener('click', () => setTimeout(() => showSizePopover(button), 0), {
        signal: sizeSignal,
      }),
    );
  }
  let activePointer = null,
    activePointerType = null,
    redoBeforeStroke = [];
  // Keep the existing palm-rejection preference for finger input, while always
  // allowing a real stylus (including Samsung S Pen) to draw on the canvas.
  const stylusOnly = !fingerDrawingAllowed();
  inkCanvas.style.touchAction = 'none';
  inkTouchGuard(inkCanvas,()=>inkCanvas?.isConnected);
  const point = (e) => {
    const r = inkCanvas.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
      p: e.pressure || 0.5,
    };
  };
  const remember = () => {
    inkUndo.push(inkPaths.slice());
    if (inkUndo.length > 50) inkUndo.shift();
    inkRedo = [];
  };
  const insideSelection = (p) => {
    const bounds = selectionBounds(inkPaths, ideaSelection);
    const rect=inkCanvas.getBoundingClientRect(),padX=10/rect.width,padY=10/rect.height;
    return (
      bounds &&
      p.x >= bounds.left-padX &&
      p.x <= bounds.right+padX &&
      p.y >= bounds.top-padY &&
      p.y <= bounds.bottom+padY
    );
  };
  inkCanvas.onpointerdown = (e) => {
    if (sizePopover && !sizePopover.hidden) hideSizePopover();
    const isPenInput = e.pointerType === 'pen',
      isFingerTouch = e.pointerType === 'touch';
    if (e.button > 0 || accountLocked || externalChange || storageCorrupt || (stylusOnly && isFingerTouch && !isPenInput && inkTool!=='lasso')) return;
    if (activePointer !== null && isPenInput && activePointerType === 'pen' &&
        (activePointer===e.pointerId || !inkCanvas.hasPointerCapture(activePointer))) {
      // WebKit can reuse a pen pointer ID after a lost/cancelled stream.
      // Finalise that prior stroke and start a new independent hold.
      inkCanvas.onpointercancel({type:'pointercancel',pointerId:activePointer});
    }
    if (activePointer !== null) {
      if (!(isPenInput && activePointerType === 'touch')) return;
      if(inkTool==='lasso'){
        inkCanvas.onpointercancel({type:'pointercancel',pointerId:activePointer});
      }else{
      inkHold?.cancel();inkHold=null;
      if (inkDrawing && inkPaths.at(-1) === inkDrawing) inkPaths.pop();
      else if (inkTool === 'eraser' && inkUndo.length) inkPaths = inkUndo.pop();
      inkDrawing = null;
      const previousPointer=activePointer;activePointer=null;
      drawingPointers.delete(previousPointer);
      if (inkCanvas.hasPointerCapture(previousPointer))
        inkCanvas.releasePointerCapture(previousPointer);
      activePointerType = null;
      saveIdeaInk();
      }
    }
    activePointer = e.pointerId;
    activePointerType = e.pointerType;
    redoBeforeStroke = inkRedo.slice();
    e.preventDefault();
    try{inkCanvas.setPointerCapture(e.pointerId);}catch{/* retain the active ID if WebKit refuses capture */}
    const p = point(e);
    if (inkTool === 'lasso') {
      if (ideaSelection.length && insideSelection(p)) {
        ideaDragPaths = inkPaths;
        ideaDragPoint = p;
      } else {
        ideaSelection = [];
        ideaLasso = [p];
        ideaDragPoint = null;
        ideaDragPaths = null;
      }
      drawInk();
      updateIdeaSelectionStatus();
      return;
    }
    remember();
    if (inkTool === 'eraser' && ideaEraserMode === 'stroke') {
      inkPaths = eraseWholeStrokes(inkPaths, p, Math.max(0.012, ideaInkSize / 350));
      inkDrawing = { tool: 'stroke-eraser', points: [p] };
      saveIdeaInk(true);
      scheduleInkDraw();
      return;
    }
    const opacity = inkTool === 'highlighter' ? 0.3 : inkTool === 'pencil' ? 0.72 : 1,
      size =
        inkTool === 'highlighter'
          ? Math.max(10, ideaInkSize * 1.6)
          : inkTool === 'eraser'
            ? Math.max(12, ideaInkSize * 2)
            : ideaInkSize;
    inkDrawing = normaliseStroke({
      tool: inkTool,
      color: ideaInkColour,
      size,
      opacity,
      points: [p],
    });
    inkPaths.push(inkDrawing);
    if(['pen','pencil','highlighter'].includes(inkTool)){
      const stroke=inkDrawing,canvas=inkCanvas;
      inkHold=createHoldStraightener({stroke,getSize:()=>canvas.getBoundingClientRect(),
        isCurrent:()=>canvas.isConnected&&inkCanvas===canvas&&inkDrawing===stroke&&activePointer!==null&&!accountLocked&&!externalChange&&!storageCorrupt,
        onChange:()=>{saveIdeaInk(true);scheduleInkDraw();},
        onSnap:kind=>{inkCanvas.dataset.inkSnapped=kind;toast(kind==='line'?'Line straightened · drag to adjust':'Shape straightened');}});
      inkHold.update(p);
    }
    saveIdeaInk(true);
    scheduleInkDraw();
  };
  inkCanvas.onpointermove = (e) => {
    if (e.pointerId !== activePointer) return;
    e.preventDefault();
    const p = point(e);
    if (inkTool === 'lasso') {
      if (ideaDragPoint && ideaSelection.length) {
        inkPaths = moveStrokes(
          ideaDragPaths,
          ideaSelection,
          p.x - ideaDragPoint.x,
          p.y - ideaDragPoint.y,
        );
      } else appendPointerSamples(ideaLasso,e,inkCanvas.getBoundingClientRect());
      scheduleInkDraw();
      return;
    }
    if (inkTool === 'eraser' && ideaEraserMode === 'stroke' && inkDrawing) {
      inkPaths = eraseWholeStrokes(inkPaths, p, Math.max(0.012, ideaInkSize / 350));
      saveIdeaInk(true);
      scheduleInkDraw();
      return;
    }
    if (inkDrawing) {
      const rect=inkCanvas.getBoundingClientRect();
      if(inkHold?.snapped) inkHold.update(eventToInkPoint(e,rect));
      else {
        const last=appendPointerSamples(inkDrawing.points,e,rect);
        inkHold?.update(last);
      }
      saveIdeaInk(true);
      scheduleInkDraw();
    }
  };
  inkCanvas.onpointerup =
    inkCanvas.onpointercancel =
    inkCanvas.onlostpointercapture =
      (e) => {
        if (e.pointerId !== activePointer) return;
        if(e.type==='lostpointercapture'&&inkCanvas.hasPointerCapture(e.pointerId))return;
        if (e.type === 'pointerup' && inkDrawing && inkDrawing.tool!=='stroke-eraser') {
          const rect=inkCanvas.getBoundingClientRect();
          if(inkHold?.snapped)inkHold.update(eventToInkPoint(e,rect));
          else appendPointerSamples(inkDrawing.points,e,rect);
        }
        inkHold?.cancel();inkHold=null;delete inkCanvas.dataset.inkSnapped;
        drawingPointers.delete(e.pointerId);
        activePointer = null;
        activePointerType = null;
        if (inkCanvas.hasPointerCapture(e.pointerId)) inkCanvas.releasePointerCapture(e.pointerId);
        if (inkTool === 'lasso') {
          // A selection is transient; only a completed drag changes saved ink.
          if(ideaDragPaths){
            const original=ideaDragPaths;
            if(e.type==='pointerup'){
              const p=eventToInkPoint(e,inkCanvas.getBoundingClientRect());
              if(p)inkPaths=moveStrokes(original,ideaSelection,p.x-ideaDragPoint.x,p.y-ideaDragPoint.y);
              if(inkPaths!==original){
                inkUndo.push(original);
                if(inkUndo.length>50)inkUndo.shift();
                inkRedo=[];
                queueIdeaInkSave();
              }
            }else inkPaths=original;
          }else if(e.type==='pointerup'){
            appendPointerSamples(ideaLasso,e,inkCanvas.getBoundingClientRect());
            ideaSelection=ideaLasso.length>2?selectedStrokeIndexes(inkPaths,ideaLasso):[];
          }
          ideaLasso = [];
          ideaDragPoint = null;
          ideaDragPaths = null;
          drawInk();
          updateIdeaSelectionStatus();
          return;
        }
        if (inkDrawing) {
          inkDrawing = null;
          queueIdeaInkSave();
          scheduleInkDraw();
        }
      };
  setupInk.finish=()=>{if(activePointer!==null)inkCanvas.onpointercancel({type:'pointercancel',pointerId:activePointer});};
  // Fallback for a pointer that leaves the canvas when Safari refuses capture.
  setupInk.pointerAbort?.abort();setupInk.pointerAbort=new AbortController();
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,e=>{
    if(activePointer===e.pointerId&&e.target!==inkCanvas)inkCanvas.onpointerup(e);
  },{capture:true,signal:setupInk.pointerAbort.signal});
  document.querySelectorAll('[data-ink-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.inkTool === inkTool);
    b.setAttribute('aria-pressed', String(b.dataset.inkTool === inkTool));
  });
  updateIdeaSelectionStatus();
}
function drawInk() {
  if (!inkContext || !inkCanvas) return;
  const { width, height } = inkCanvas.getBoundingClientRect();
  inkContext.clearRect(0, 0, width, height);
  inkContext.lineCap = 'round';
  inkContext.lineJoin = 'round';
  ideaLayerCache.draw(inkContext,inkPaths,inkDrawing,width,height,inkCanvas.width,inkCanvas.height);
  inkContext.globalCompositeOperation = 'source-over';
  inkContext.globalAlpha = 1;
  if (ideaLasso.length) {
    inkContext.setLineDash([6, 5]);
    inkContext.strokeStyle = '#3f6f91';
    inkContext.lineWidth = 1.5;
    inkContext.beginPath();
    ideaLasso.forEach((p, i) =>
      i
        ? inkContext.lineTo(p.x * width, p.y * height)
        : inkContext.moveTo(p.x * width, p.y * height),
    );
    inkContext.stroke();
    inkContext.setLineDash([]);
  }
  const bounds = selectionBounds(inkPaths, ideaSelection);
  if (bounds) {
    inkContext.setLineDash([5, 4]);
    inkContext.strokeStyle = '#3f6f91';
    inkContext.lineWidth = 1.5;
    inkContext.strokeRect(
      bounds.left * width - 5,
      bounds.top * height - 5,
      (bounds.right - bounds.left) * width + 10,
      (bounds.bottom - bounds.top) * height + 10,
    );
    inkContext.setLineDash([]);
  }
}
function convertIdeaToText() {
  const note = state.notes.find((item) => item.id === noteId);
  if (!note) return;
  openModal(
    'Convert handwriting to text',
    `<form id="idea-convert-form" data-id="${esc(note.id)}"><p>Review the text that will replace the handwriting canvas. On iPad, write in this box with Apple Pencil Scribble for native handwriting recognition, or use Dictate.</p><textarea name="text" class="idea-conversion-input" rows="12" aria-label="Converted note text" placeholder="Write with Scribble, type, or dictate the clean text here">${esc(entry('note:' + note.id))}</textarea><p class="scratch-note">Your original ink is retained safely and can be restored later.</p><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary" type="submit">Replace canvas with text</button></div></form>`,
  );
  document.querySelector('#idea-convert-form textarea')?.focus();
}

document.addEventListener('focusin', (e) => {
  if (
    e.target.matches('textarea,input[type=text],input[type=search],input:not([type])') &&
    !e.target.closest('[inert]')
  ) {
    focusField = e.target;
    const root = e.target.closest('#modal-content') || app;
    const select = root.querySelector('.writing-target');
    if (select) select.value = e.target.dataset.writingKey || '';
  }
});

const deliberateNoteTitleInputs=new WeakSet();
document.addEventListener('beforeinput',e=>{
  if(e.isTrusted&&e.target.matches?.('[data-note-title]')&&document.activeElement===e.target)deliberateNoteTitleInputs.add(e.target);
},{capture:true});
document.addEventListener('input', (e) => {
  const el = e.target;
  if (
    (plannerMode === 'savings' && getSavingsFinder().input(el)) ||
    coverGallery.input(el) ||
    taskView.input(el) ||
    noteMedia.input(el)
  )
    return;
  if (el.hasAttribute('data-ink-colour')) {
    ideaInkColour = el.value;
    state.settings[inkTool==='highlighter'?'noteHighlighterColour':'noteColour'] = el.value;
    save();
    return;
  }
  if (el.hasAttribute('data-ink-size')) return;
  if (
    (el.dataset.entry || el.dataset.noteTitle) &&
    !el.hasAttribute('data-preserve-case') &&
    !e.isComposing &&
    typeof el.value === 'string'
  ) {
    const original = el.value;
    const clean = original
      .trimStart()
      .replace(
        /^([^\p{L}]*)(\p{L})/u,
        (_, prefix, letter) => prefix + letter.toLocaleUpperCase('en-GB'),
      );
    if (clean !== original) {
      const start = el.selectionStart,
        end = el.selectionEnd,
        removed = original.length - clean.length;
      el.value = clean;
      if (start !== null)
        el.setSelectionRange(Math.max(0, start - removed), Math.max(0, end - removed));
    }
  }
  if (
    el.closest(
      '#event-form,#task-form,#habit-form,#personalize-form,#ribbon-form,#idea-capture,#idea-ignite',
    )
  ) {
    formDirty = true;
    updateSaveStatus();
  }
  if (el.dataset.entry) {
    if (isPrioritySlot(el.dataset.entry)) {
      if(entry(el.dataset.entry+':taskId')&&!linkedPriority(el.dataset.entry)){delete state.entries[el.dataset.entry+':taskId'];delete state.entries[el.dataset.entry+':done'];}
      const done = el.parentElement?.querySelector('.priority-done');
      if (done) done.hidden = !el.value.trim();
    }
    const match = el.dataset.entry.match(/^form:([^:]+):/);
    if (match) state.entries[`form:${match[1]}:edited`] = new Date().toISOString();
    setEntry(el.dataset.entry, el.value);
    const erase = app.querySelector('.idea-clear-writing');
    if (erase && erase.dataset.clearEntry === el.dataset.entry) erase.disabled = !el.value;
    if (!el.dataset.quickDeleteAttached && el.value) attachQuickDelete(app);
    if(el.matches('textarea.priority-text'))fitPriorityText(el);
  }
  if (el.dataset.noteTitle) {
    const selected=state.notes.find(item=>item.id===noteId);
    const n=state.notes.find(item=>item.id===el.dataset.noteTitle);
    const owner=selected?.parentIdeaId&&state.notes.find(item=>item.id===selected.parentIdeaId)||selected;
    if(!n||!el.isConnected||!app.contains(el)||!['launchpad','notes'].includes(section)||n.id!==owner?.id)return;
    const explicitDictation=dictation.isWritingField(el);
    // Some mobile browsers restore or autofill values without the user
    // editing this field. Never let an ambient event rename a saved note.
    const deliberate=deliberateNoteTitleInputs.has(el);deliberateNoteTitleInputs.delete(el);
    if(!explicitDictation&&(document.activeElement!==el||e.isTrusted&&!(e instanceof InputEvent)&&!deliberate)){
      el.value=n.title||'';return;
    }
    n.title = el.value;
    save();
    const b = document.querySelector(`[data-note="${n.id}"]`);
    if (b) b.textContent = n.title || 'Untitled page';
  }
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (noteMedia.geometryChange(el)) return;
  if (coverGallery.change(el)) return;
  if (el.id === 'travel-attachment-file') {
    const file = el.files?.[0],
      form = el.closest('#travel-attachment');
    try {
      await getTravelPlanner().upload(
        file,
        form.dataset.bookingId,
        form.querySelector('[name=provider]').value,
      );
    } catch (err) {
      toast(err.message);
    }
    el.value = '';
    return;
  }
  if (el.hasAttribute('data-travel-research-status')) {
    await getTravelPlanner().handle({
      travelResearchStatus: el.dataset.travelResearchStatus,
      value: el.value,
    });
    return;
  }
  if(el.hasAttribute('data-travel-local-calendar')){
    if(!accountLocked&&!externalChange&&!storageCorrupt)await getTravelPlanner().handle({travelLocalCalendar:el});
    return;
  }
  if (el.dataset.travelSection || el.hasAttribute('data-travel-calendar')) {
    await getTravelPlanner().handle({
      travelSection: el.dataset.travelSection,
      travelCalendar: el.hasAttribute('data-travel-calendar') ? el : null,
    });
    return;
  }
  if (el.id === 'note-drive-file') {
    const file=el.files?.[0];
    el.value='';
    try {await noteMedia.uploadPrivate(file);} catch (err) {toast(err.message);}
    return;
  }
  if (el.id === 'note-attachment-file') {
    try {
      await noteMedia.upload(el.files?.[0]);
    } catch (err) {
      toast(err.message);
    }
    return;
  }
  if (
    (plannerMode === 'savings' && getSavingsFinder().changed(el)) ||
    taskWidget.changed(el) ||
    taskView.changed(el)
  )
    return;
  if (el.hasAttribute('data-eraser-mode')) {
    ideaEraserMode = el.value;
    return;
  }
  if (el.hasAttribute('data-idea-paper')) {
    if (el.value === 'custom' && !entry(paperEntry(noteId, 'custom'))) {
      document.querySelector('#idea-paper-file')?.click();
      return;
    }
    setEntry(paperEntry(noteId), el.value);
    render();
    return;
  }
  if (el.id === 'idea-paper-file') {
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast('Choose a paper image or PDF smaller than 5 MB.');
      return;
    }
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      toast('Choose an image or PDF for the paper background.');
      return;
    }
    const paperNote=noteId,paperNotebook=KEY;
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
    if(paperNote!==noteId||paperNotebook!==KEY||!state.notes.some(n=>n.id===paperNote))return;
    if(await saveNotebookPatch({[paperEntry(noteId,'custom')]:dataUrl,[paperEntry(noteId,'custom-type')]:file.type,[paperEntry(noteId,'library')]:undefined,[paperEntry(noteId)]:'custom'},{},{mirrorFirst:true})){closeModal();render();}
    else toast('Could not save this paper.');
    return;
  }
  if (el.id === 'year-select') {
    const d = parseDate(date);
    d.setDate(1);
    d.setFullYear(Number(el.value));
    date = dateKey(d);
    render();
    if (Google.connected())
      try {
        await refreshGoogle();
      } catch (err) {
        toast(err.message);
      }
  }
  if (el.id === 'favorites-only') {
    onlyFavorites = el.checked;
    gallery();
  }
  if(el.dataset.msCalendarToggle){const ms=microsoftCalendar.status();microsoftCalendar.choose(el.checked?[...ms.selected,el.dataset.msCalendarToggle]:ms.selected.filter(id=>id!==el.dataset.msCalendarToggle));await refreshMicrosoftVisible(true);return;}
  if (el.dataset.calendarToggle) {
    const c = el.dataset.calendarToggle;
    state.settings.selectedCalendars = el.checked
      ? [...state.settings.selectedCalendars, c]
      : state.settings.selectedCalendars.filter((x) => x !== c);
    save();
    if (Google.connected())
      try {
        await refreshGoogle();
        settings();
      } catch (err) {
        toast(err.message);
      }
  }
  if (el.id === 'default-calendar') {
    state.settings.defaultCalendar = el.value;
    save();
  }
});
document.addEventListener('input', (e) => {
  if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'household-budget') {
    const planner = getBudgetPlanner();
    planner.input(e.target);
    planner.textInputChanged?.(e.target);
  }
});
document.addEventListener('input', (e) => {
  if (
    !e.target.matches(
      '#travel-booking [name=location],#travel-booking [name=departureLocation],#travel-booking [name=arrivalLocation]',
    )
  )
    return;
  const form = e.target.form,
    value = e.target.value.trim(),
    link = e.target.matches('[name=location]')
      ? form?.querySelector('[data-travel-map-link]')
      : form?.querySelector(`[data-travel-map-field=\"${e.target.name}\"]`);
  if (!link) return;
  link.hidden = value.length < 4;
  if (value.length >= 4)
    link.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(value);
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'travel-booking-type') {
    getTravelPlanner().bookingTypeChanged(e.target.value);
    return;
  }
  if (e.target.id !== 'travel-booking-document') return;
  const file = e.target.files?.[0],
    panel = document.querySelector('#travel-extraction-review'),
    status = document.querySelector('#travel-booking-file-status');
  if (!file) return;
  if (status)
    status.textContent = `Selected: ${file.name} · ${(file.size / 1024 / 1024).toFixed(file.size > 1024 * 1024 ? 1 : 2)} MB`;
  if (!panel) return;
  panel.hidden = false;
  panel.innerHTML =
    '<strong>Document selected</strong><small>Preparing to read it on this device…</small>';
  try {
    const result = await getTravelPlanner().extractDocument(file, (progress) => {
      const status = panel.querySelector('strong');
      if (status)
        status.textContent =
          progress.phase === 'ocr'
            ? `Reading page ${progress.page} of ${progress.pages}…`
            : `Checking page ${progress.page} of ${progress.pages}…`;
    });
    const fields = result.fields || {};
    const labels = {
      name: 'Name',
      flightNumber: 'Flight / train number',
      trainNumber: 'Train number',
      departureLocation: 'From',
      arrivalLocation: 'To',
      date: 'Date',
      endDate: 'End date',
      time: 'Start time',
      endTime: 'End time',
      location: 'Location',
      reference: 'Reservation reference',
    };
    if (fields.trainNumber && !fields.flightNumber) fields.flightNumber = fields.trainNumber;
    const rows = Object.entries(fields)
      .filter(([key, value]) => value && key !== 'type' && key !== 'trainNumber')
      .map(
        ([key, value]) =>
          `<div><span>${esc(labels[key] || key)}</span><strong>${esc(value)}</strong></div>`,
      )
      .join('');
    const expected = {
      Flight: ['departureLocation', 'arrivalLocation', 'date', 'time', 'reference'],
      Train: ['departureLocation', 'arrivalLocation', 'date', 'time', 'reference'],
      Accommodation: ['name', 'location', 'date', 'endDate', 'reference'],
      Restaurant: ['name', 'location', 'date', 'time', 'reference'],
      Transport: ['departureLocation', 'arrivalLocation', 'date', 'time', 'reference'],
      'Car hire': ['name', 'location', 'date', 'endDate', 'reference'],
      Tour: ['name', 'location', 'date', 'time', 'reference'],
      Excursion: ['name', 'location', 'date', 'time', 'reference'],
      Event: ['name', 'location', 'date', 'time', 'reference'],
    };
    const missing = (expected[result.type] || [])
      .filter((key) => !fields[key])
      .map((key) => labels[key])
      .join(', ');
    const candidates = (result.candidates || [])
      .map((candidate, index) => {
        const values = { ...candidate.fields };
        if (values.trainNumber && !values.flightNumber) values.flightNumber = values.trainNumber;
        const names = [
          'name',
          'flightNumber',
          'departureLocation',
          'arrivalLocation',
          'date',
          'endDate',
          'time',
          'endTime',
          'location',
          'reference',
        ];
        return `<fieldset class="travel-candidate" data-travel-candidate="${index}"><legend>Booking ${index + 1}</legend><label>Booking type<select data-travel-field="type">${['Flight', 'Accommodation', 'Train', 'Transport', 'Car hire', 'Tour', 'Excursion', 'Event', 'Restaurant', 'Other'].map((type) => `<option ${type === (candidate.type || 'Other') ? 'selected' : ''}>${type}</option>`).join('')}</select></label>${names.map((key) => `<label>${esc(labels[key])}<input data-travel-field="${key}" value="${esc(values[key] || '')}"></label>`).join('')}</fieldset>`;
      })
      .join('');
    panel.innerHTML = `<strong>Review extracted details${result.type ? ' · ' + esc(result.type) : ''}</strong>${rows || '<p>No reliable booking details were found. Fill the fields manually or try a clearer document.</p>'}${missing ? `<p>Not found in this document: ${esc(missing)}.</p>` : ''}${!result.type ? '<p>Booking type not identified. Choose the type manually.</p>' : ''}${result.multiSegmentHint ? '<p>This looks like a multi-segment flight confirmation. Check the route and times carefully before saving.</p>' : ''}${candidates ? `<p>${candidates.length} distinct bookings were found on separate pages. Review and edit each before importing:</p>${candidates}` : ''}<small>Nothing is saved until you review and save the booking. Existing values will not be overwritten.</small>${rows ? '<button type="button" class="travel-secondary" data-travel-apply-extraction>Fill empty fields</button>' : ''}${candidates ? `<button type="button" class="travel-primary" data-travel-import-segments>Import ${candidates.length} separate bookings</button>` : ''}`;
    if (status) status.textContent = `Ready to review: ${file.name}`;
    if (result.type) {
      const type = document.querySelector('#travel-booking-type');
      if (
        type &&
        type.value !== result.type &&
        confirm(
          `This document looks like a ${result.type.toLowerCase()} booking. Switch the form to ${result.type.toLowerCase()} details?`,
        )
      ) {
        type.value = result.type;
        getTravelPlanner().bookingTypeChanged(result.type);
      }
    }
  } catch (error) {
    if (status) status.textContent = `Selected: ${file.name} · could not read`;
    panel.innerHTML = `<strong>Could not read ${esc(file.name)}</strong><p>${esc(error.message)}</p><small>You can still enter the booking details manually, or choose another document.</small>`;
  }
});

document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-day-cell]')) {
    e.preventDefault();
    date = e.target.dataset.dayCell;
    view = 'day';
    render();
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    search();
  }
});
// A budget field commits on blur and can rebuild the whole form. Keep the
// pressed button alive until its click handler has captured the intended action.
function activeBudgetField() {
  return document.activeElement?.matches('.budget-planner :is(input,select,textarea)')
    ? document.activeElement
    : null;
}
document.addEventListener('pointerdown', (e) => {
  if (
    e.button === 0 &&
    e.target.closest('.budget-planner [data-budget-action]') &&
    activeBudgetField()
  )
    e.preventDefault();
});
document.addEventListener('click', async (e) => {
  if (weatherOpen && !e.target.closest('.weather-popover,.day-weather')) {
    weatherOpen = false;
    render();
  }
  const sizeWidget = document.querySelector('.idea-floating-size');
  if (sizeWidget && !e.target.closest('.idea-floating-size')) {
    const p = sizeWidget.querySelector('.idea-size-popover');
    if (p) {
      p.hidden = true;
      sizeWidget
        .querySelector('[data-action="ink-size-toggle"]')
        ?.setAttribute('aria-expanded', 'false');
    }
  }
  if (e.target.closest('[data-weather-close]')) {
    weatherOpen = false;
    render();
    return;
  }
  const disclosureHeader=e.target.closest('[data-day-section-header]')||e.target.closest('.day-spread .is-collapsed')?.querySelector('[data-day-section-header]');
  const b = e.target.closest('button,[data-day-cell]') || (disclosureHeader&&!e.target.closest('a,input,textarea,select,label,summary,[contenteditable=true]') ? disclosureHeader.querySelector('[data-day-section-toggle]') : null);
  if (!b) return;
  const data = b.dataset;
  try {
    if(data.pushAction&&reminderPush){
      const panel=b.closest('[aria-label="Background notifications"]');
      const prefs={...reminderPush.state().prefs,details:!!panel?.querySelector('[data-push-details]')?.checked,overdue:!!panel?.querySelector('[data-push-overdue]')?.checked,quietStart:panel?.querySelector('[data-push-quiet-start]')?.value||'',quietEnd:panel?.querySelector('[data-push-quiet-end]')?.value||'',enabled:true};
      if(data.pushAction==='check')await reminderPush.check();
      else if(data.pushAction==='enable')await reminderPush.enable(prefs);
      else if(data.pushAction==='remove')await reminderPush.remove(data.deviceId);
      else if(data.pushAction==='test')await reminderPush.test();
      else if(data.pushAction==='preferences')await reminderPush.updatePrefs(prefs);
      return;
    }
    if (b.closest('.meal-event-form') && Object.hasOwn(data,'mpCloudSync')) {
      e.preventDefault(); await runCookbookSync(true); return;
    }
    if (b.closest('.budget-planner') && data.budgetAction) {
      e.preventDefault();
      activeBudgetField()?.blur();
      getBudgetPlanner().handle(data);
      return;
    }
    if (
      plannerMode === 'meals' &&
      b.closest('.meal-planner') &&
      Object.keys(data).some((key) => key.startsWith('mp'))
    ) {
      await mealPlanner.handle(data);
      return;
    }
    if(data.verdantCareAction){await completeVerdantCalendarCare(data,b);return;}
    if(data.returnPriority){await returnPriority(data.returnPriority,b);return;}
    if (data.priorityDone) {
      const key=data.priorityDone.replace(/:done$/,'');
      const linked=linkedPriority(key);
      if(linked){
        const originalDate=linked.date,restore=setTaskDone(linked,!linked.done,dateKey(new Date()));
        const old=state.entries[data.priorityDone];state.entries[data.priorityDone]=String(linked.done||linked.date!==originalDate);
        if(save({acceptRecoveryMirror:true})===false){restore();if(old===undefined)delete state.entries[data.priorityDone];else state.entries[data.priorityDone]=old;toast('Could not save the task completion.');}
      } else setEntry(data.priorityDone, entry(data.priorityDone) === 'true' ? 'false' : 'true');
      render();
      return;
    }
    if (data.weatherMode === 'day' || data.weatherMode === 'week') {
      weatherMode = data.weatherMode;
      render();
      document
        .querySelector(`[data-weather-mode="${weatherMode}"]`)
        ?.focus({ preventScroll: true });
      return;
    }
    if (data.weatherDay) {
      weatherFocusDate = data.weatherDay;
      weatherMode = 'day';
      render();
      document.querySelector('[data-weather-mode="day"]')?.focus({ preventScroll: true });
      return;
    }
    if (data.action === 'weather-toggle') {
      weatherOpen = !weatherOpen;
      if (weatherOpen) {
        weatherMode = view === 'week' ? 'week' : 'day';
        weatherFocusDate = date;
        const today=dateKey(new Date()),forecastDay=view==='week'&&weatherWeekDays(date).includes(today)?today:date;
        if (!weatherLoading && weatherForecastDay(forecastDay,today) && weatherNeedsUpdate(displayedWeather(),forecastDay)) loadWeather(null,null,'',forecastDay);
      }
      render();
      return;
    }
    if (data.action === 'weather-close' || e.target.closest('[data-weather-close]')) {
      weatherOpen = false;
      render();
      return;
    }
    if (data.action === 'weather-locate') {
      requestWeatherLocation();return;
    }
    if (data.action === 'weather-city') {
      const l = document.querySelector('.weather-city-entry');
      if (l) l.hidden = false;
      return;
    }
    if (data.action === 'weather-search') {
      await chooseWeatherCity(document.querySelector('[data-weather-city-input]'));return;
    }
    if (
      shoppingClick(data, b) ||
      coverGallery.click(data) ||
      taskWidget.click(data) ||
      taskView.click(data)
    )
      return;
    if (
      plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'gym' &&
      gym.handle(data)
    )
      return;
    if (
      plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'pack-go' &&
      packing.handle(data)
    )
      return;
    if (
      typeof plannerMode !== 'undefined' &&
      plannerMode === 'travel' &&
      Object.keys(data).some((key) => key.startsWith('travel'))
    ) {
      await getTravelPlanner().handle(data);
      return;
    }
    if (plannerClick(data, b)) return;
    if (data.clearDayInk) {
      const key = data.clearDayInk;
      if (!(state.ink[key] || []).length) return;
      confirmAction('Clear handwritten notes?', 'This day’s handwriting will be removed.', () => {
        snapshot();
        delete state.ink[key];
        save();
        render();
      });
      return;
    }
    if (data.clearEntry) {
      const key = data.clearEntry;
      confirmAction(
        'Clear this entry?',
        (data.entryLabel || 'Writing') + ' — this writing will be kept in Recently deleted.',
        () => {
          snapshot();
          state.trash.unshift({
            id: id(),
            collection: 'entries',
            item: { id: key, title: data.entryLabel || 'Writing', text: entry(key) },
            time: new Date().toISOString(),
          });
          state.trash = state.trash.filter((receipt,index)=>index<50 || receipt.bulkQuickNote);
          delete state.entries[key];
          save();
          render();
        },
      );
      return;
    }
    if (data.deleteStep) {
      const task = state.tasks.find((t) => t.id === data.parentTask),
        step = task?.steps?.find((s) => s.id === data.deleteStep);
      if (!step) return;
      confirmAction('Delete anchor step?', step.title, () => {
        snapshot();
        state.trash.unshift({
          id: id(),
          collection: 'steps',
          item: { ...structuredClone(step), parentTask: task.id, title: step.title },
          time: new Date().toISOString(),
        });
        state.trash = state.trash.filter((receipt,index)=>index<50 || receipt.bulkQuickNote);
        task.steps = task.steps.filter((s) => s.id !== step.id);
        save();
        render();
      });
      return;
    }
    if (data.igniteIdea) {
      igniteIdea(data.igniteIdea);
      return;
    }
    if (data.parkIdea) {
      const n = state.notes.find((x) => x.id === data.parkIdea);
      n.ideaStatus = 'parked';
      save();
      render();
      return;
    }
    if (data.ribbon) {
      closeModal();
      const r = state.bookmarks.find((x) => x.id === data.ribbon);
      if (r) {
        ({ date, section, view, noteId } = r.page);
        if (section === 'goals') plannerPage = noteId;
        closed = false;
        render();
      }
      return;
    }
    if (data.removeRibbon) {
      state.bookmarks = state.bookmarks.filter((x) => x.id !== data.removeRibbon);
      save();
      renderRibbons();
      ribbonManager();
      return;
    }
    if (data.mobileView) {
      closed = false;
      section = 'calendar';
      view = data.mobileView;
      render();
      return;
    }
    if (data.section === 'myforms') {
      closed = false;
      section = 'goals';
      plannerPinned = true;
      plannerPage = null;
      render();
      return;
    }
    if (data.section) {
      if (data.section === 'tasks' && section !== 'tasks') {
        taskView.enter();
        queueMicrotask(refreshTaskViews);
      }
      if (data.section === 'goals') {
        plannerMode = null;
        plannerPage = null;
        plannerCategory = null;
        plannerSearch = '';
        plannerManagingForms = false;
      }
      plannerPinned = false;
      closed = false;
      section = data.section === 'notes' ? 'launchpad' : data.section;
      render();
      return;
    }
    if (data.view) {
      view = data.view;
      render();
      return;
    }
    if (data.month !== undefined) {
      date = `${year()}-${pad(Number(data.month) + 1)}-01`;
      section = 'calendar';
      view = 'month';
      closed = false;
      render();
      return;
    }
    if (data.date) {
      date = data.date;
      section = 'calendar';
      view = 'day';
      render();
      if (data.taskCalendarId) {
        const task = [...document.querySelectorAll('.day-period [data-edit-task]')].find(
          (el) => el.dataset.editTask === data.taskCalendarId,
        );
        task?.focus();
      }
      return;
    }
    if (data.week) {
      date = data.week;
      view = 'week';
      render();
      return;
    }
    if (data.dayCell) {
      date = data.dayCell;
      view = 'day';
      render();
      return;
    }
    if (data.mealDayShopping) {
      openMealShopping(data.mealDayShopping);
      return;
    }
    if(data.mealShoppingMove){scheduleMealShopping(data.mealShoppingMove);return;}
    if(data.mealShoppingHide){
      const source=data.mealShoppingHide;
      if(section!=='calendar'||accountLocked||!mealShoppingSources(date).some(x=>x.source===source))return;
      const key=KEY;b.disabled=true;
      if(await saveNotebookPatch({[mealShoppingHiddenKey(source)]:'true'})){if(KEY===key)render();}
      else if(b.isConnected){b.disabled=false;toast('Could not save calendar removal.');}
      return;
    }
    if(data.dayScheduleMode){
      if(!['list','timeline'].includes(data.dayScheduleMode))return;
      if(state.settings.dayScheduleMode!==data.dayScheduleMode){
        const scope=KEY;calendarHighlightCleanup();b.disabled=true;
        if(!await saveNotebookPatch({}, {dayScheduleMode:data.dayScheduleMode})){
          if(b.isConnected)b.disabled=false;toast('Could not save your agenda view. Please try again.');return;
        }
        if(KEY===scope&&!accountLocked)render();
      }return;
    }
    if(data.openTripEvent){
      packingTripReturn=null;
      if(!getTravelPlanner().openTrip(data.openTripEvent)){toast('This trip is no longer available.');return;}
      plannerMode='travel';plannerPage=null;plannerCategory='travel';plannerPinned=false;plannerManagingForms=false;section='goals';closed=false;render();return;
    }
    if(data.openReadingEvent){showReadingAppointment(data.openReadingEvent,data.eventDay);return;}
    if(data.openMeditationEvent){showMeditationAppointment(data.openMeditationEvent,data.eventDay);return;}
    if(data.openMicrosoftEvent){showMicrosoftAppointment(data.openMicrosoftEvent);return;}
    if(data.reminderStatus){
      const item=findEvent(data.id),day=data.eventDay;
      if(!item||!isNotebookReminder(item)||!eventOnDate(item,day)||!['pending','completed','dismissed'].includes(data.reminderStatus))return;
      if(await saveNotebookPatch({[reminderOccurrenceKey(item.id,day)]:data.reminderStatus==='pending'?'':data.reminderStatus})){if(modal.open)closeModal();render();}
      else toast('Could not save reminder status. Try again.');
      return;
    }
    if(data.postponeReminder){const item=findEvent(data.postponeReminder);if(item&&isNotebookReminder(item)&&eventOnDate(item,data.eventDay))reminderQuickForm(item.title,data.eventDay,item,true);return;}
    if (data.editEvent) {
      const item=findEvent(data.editEvent);
      if(item&&isNotebookReminder(item)){reminderQuickForm(item.title,data.eventDay||item.date,item);return;}
      eventForm(data.editEvent, { occurrence: data.eventDay });
      return;
    }
    if (data.editTask) {
      if (section === 'tasks' && taskView.selectionMode()) return;
      taskForm(data.editTask);
      return;
    }
    if (data.moveTask) {
      const t = state.tasks.find((t) => t.id === data.moveTask);
      openModal(
        'Move task',
        `<p>${esc(t.title)}</p><form id="move-form" data-id="${t.id}"><label class="check-label">New date<input name="date" type="date" value="${addDays(t.date || TODAY, 1)}" required></label><div class="modal-footer"><button class="primary" type="submit">Move task</button></div></form>`,
      );
      return;
    }
    if (data.goalTask !== undefined) {
      const i = Number(data.goalTask);
      taskForm(null, entry(`goals:${year()}:${i}`).split('\n')[0]);
      document.querySelector('#task-form').dataset.linkedGoal = `${months[i]} ${year()}`;
      document.querySelector('#task-form [name=date]').value = `${year()}-${pad(i + 1)}-01`;
      return;
    }
    if (data.note) {
      noteMedia.flushGeometry();
      noteId = data.note;
      if (state.notes.find((n) => n.id === noteId)?.idea) section = 'launchpad';
      render();
      return;
    }
    if (data.cover !== undefined) {
      state.settings.cover = data.cover === 'custom' ? 'custom' : Number(data.cover);
      save();
      render();
      gallery();
      return;
    }
    if (data.fav !== undefined) {
      const i = Number(data.fav);
      state.settings.favorites = state.settings.favorites.includes(i)
        ? state.settings.favorites.filter((x) => x !== i)
        : [...state.settings.favorites, i];
      save();
      gallery();
      return;
    }
    if(data.lookaheadMode){await setLookaheadMode(data.lookaheadMode);return;}
    if(data.countdownPin){await changeCountdown(data.countdownPin,b,true);return;}
    if(data.countdownRemove){await changeCountdown(data.countdownRemove,b,false);return;}
    if (data.ritualComplete) {
      const day = data.ritualDay || date,
        h = state.habits.find((h) => h.id === data.ritualComplete);
      if (
        h &&
        validShoppingDate(day) &&
        toggleRitualGroup(state.habits,h.id,day,new Date().toISOString(),deviceId,Number(data.ritualSlot||1))
      ) {
        save();
        render();
      }
      return;
    }
    if(data.chooseRitualSchedule){
      if(chooseRitualSchedule(state.habits,data.chooseRitualSchedule,new Date().toISOString(),deviceId)){
        save();closeModal();render();toast('Habit schedule selected. All earlier records are retained.');
      }
      return;
    }
    if (data.editRitual) {
      const h = state.habits.find((h) => h.id === data.editRitual);
      if (h&&!h.deleted) ritualForm(activeRituals(ritualGroup(state.habits,h.id))[0]||h);
      return;
    }
    if (data.ritualProgress) {
      openRitualProgress('week', date, data.ritualProgress==='all'?'':data.ritualProgress);
      return;
    }
    if (data.ritualTab) {
      openRitualProgress(data.ritualTab, ritualProgressAnchor);
      return;
    }
    if (data.ritualNav) {
      openRitualProgress('week', addDays(ritualProgressAnchor, Number(data.ritualNav)));
      return;
    }
    if (data.ritualMonth) {
      const d = parseDate(ritualProgressAnchor);
      d.setMonth(d.getMonth() + Number(data.ritualMonth), 1);
      openRitualProgress('month', dateKey(d));
      return;
    }
    if (data.deleteRitual) {
      const h = state.habits.find((h) => h.id === data.deleteRitual);
      if (h&&!h.deleted)
        confirmAction(
          'Delete this habit?',
          `${h.title} and its saved schedule variants will be moved to Trash with their completion history.`,
          () => removeItem('habits', h),
        );
      return;
    }

    if (await noteMedia.click(data)) return;
    if (data.noteMode) {
      state.entries[paperEntry(noteId, 'mode')] = data.noteMode;
      save();
      render();
      return;
    }
    if (data.inkTool) {
      setupInk.finish?.();
      clearIdeaSizeTimer();
      ideaSizeDragging = false;
      const sizePopover = document.querySelector('[data-idea-size-popover]');
      if (sizePopover) sizePopover.hidden = true;
      if(data.inkTool==='eraser'&&inkTool==='eraser')inkTool=lastIdeaDrawingTool;
      else{
        if(['pen','pencil','highlighter'].includes(inkTool))lastIdeaDrawingTool=inkTool;
        inkTool=data.inkTool;
        if(['pen','pencil','highlighter'].includes(inkTool))lastIdeaDrawingTool=inkTool;
      }
      state.settings.previousNoteTool=lastIdeaDrawingTool;
      if (['pen', 'pencil'].includes(inkTool))
        ideaInkSize =
          Number(
            state.settings[inkTool === 'pencil' ? 'notePencilSize' : 'notePenSize'] ||
              state.settings.noteSize,
          ) || ideaInkSize;
      state.settings.noteTool = inkTool;
      ideaInkColour=noteDrawingColour(inkTool);
      document.querySelectorAll('[data-ink-colour]').forEach(input=>input.value=ideaInkColour);
      save();
      if (inkTool !== 'lasso') {
        ideaSelection = [];
        ideaLasso = [];
        drawInk();
      }
      document.querySelectorAll('[data-ink-tool]').forEach((x) => {
        const selected = x.dataset.inkTool === inkTool;
        x.classList.toggle('active', selected);
        x.setAttribute('aria-pressed', String(selected));
      });
      updateIdeaSelectionStatus();
      return;
    }

    if (data.clearNoteTitle) {
      const target=state.notes.find(item=>item.id===data.clearNoteTitle);
      if(!target?.title)return;
      const notebook=state,key=KEY;
      confirmAction('Clear title?', 'Only the title will be cleared. Your page, drawing and attachments stay in place.', ()=>{
        if(state!==notebook||KEY!==key||accountLocked||storageCorrupt||externalChange)throw Error('Notebook changed. Reopen the note and try again.');
        const current=state.notes.find(item=>item.id===target.id);
        if(!current)return;
        snapshot();current.title='';save();render();
      },'Clear title');
      return;
    }
    if (data.deleteNote) {
      const n = state.notes.find((item) => item.id === data.deleteNote);
      if (!n) return;
      if (n.parentIdeaId) {
        confirmAction(
          'Delete this page?',
          'This page and its writing will be kept in Recently deleted.',
          () => {
            removeItem('notes', n);
          },
        );
        return;
      }
      const pages = [n, ...state.notes.filter((item) => item.parentIdeaId === n.id)];
      confirmAction(
        'Delete this idea?',
        `This idea and ${pages.length} ${pages.length === 1 ? 'page' : 'pages'} will be kept in Recently deleted.`,
        () => {
          snapshot();
          for (const item of pages)
            state.trash.unshift({
              id: id(),
              collection: 'notes',
              item: structuredClone(item),
              time: new Date().toISOString(),
            });
          state.trash = state.trash.filter((receipt,index)=>index<50 || receipt.bulkQuickNote);
          const ids = new Set(pages.map((item) => item.id));
          if (state.travel?.ideaLinks)
            state.travel.ideaLinks = state.travel.ideaLinks.filter((link) => !ids.has(link.noteId));
          state.notes = state.notes.filter((item) => !ids.has(item.id));
          noteId = state.notes.find((item) => item.idea && !item.parentIdeaId)?.id || null;
          save();
          render();
        },
      );
      return;
    }
    if (data.deleteTask) {
      const t = state.tasks.find((t) => t.id === data.deleteTask);
      confirmAction(
        'Delete task?',
        t.title +
          (t.googleTask
            ? ' — deletes this task in Google after synchronisation. A recovery copy stays in Ringbound.'
            : ''),
        () => removeItem('tasks', t),
      );
      return;
    }
    if (data.deleteHabit) {
      const h = state.habits.find((h) => h.id === data.deleteHabit);
      confirmAction('Delete habit?', h.title, () => removeItem('habits', h));
      return;
    }
    if (data.saveBirthYear) {
      const item = findEvent(data.saveBirthYear);
      const form = document.querySelector('#event-form');
      if (!item || !form) return;
      const input = form.elements.birthYear;
      const y = birthYearValue(input?.value);
      const maxYear = Number((data.birthdayDay || item.date).slice(0, 4));
      if (input.value && (y === null || y > maxYear || maxYear - y > 150)) {
        input.setCustomValidity('Enter a valid birth year for this birthday.');
        input.reportValidity();
        input.setCustomValidity('');
        return;
      }
      if (!(await saveNotebookPatch(birthdayYearChanges(item, y)))) {
        toast('Birth year could not be saved. Try again.');
        return;
      }
      render();
      closeModal();
      toast(
        y === null
          ? 'Saved birth year cleared on this device.'
          : 'Birth year saved on this device.',
      );
      return;
    }
    if (data.deleteEvent) {
      const item=findEvent(data.deleteEvent);
      if(!item)return;
      const recurring=!!item.google?.series||!!item.google?.recurring||!!item.repeat&&item.repeat!=='none';
      const occurrence=data.eventDay&&eventOnDate(item,data.eventDay)?data.eventDay:(eventOnDate(item,date)?date:item.date);
      const notebook=state,key=KEY,googleAccount=state.googleCacheAccount||Google.calendarIdentity();
      const perform=async(scope)=>{
        if(state!==notebook||KEY!==key||accountLocked||storageCorrupt||externalChange)throw Error('Notebook changed. Reopen the appointment and try again.');
        const current=findEvent(item.id);
        if(!current)throw Error('This appointment is no longer available.');
        if(current.google){
          if(Google.calendarIdentity()&&googleAccount&&Google.calendarIdentity()!==googleAccount)throw Error('The Google account changed. Reopen the appointment before deleting.');
          await Google.deleteEvent(current,scope,googleAccount);
          if(state!==notebook||KEY!==key)return;
          state.cachedGoogle=state.cachedGoogle.filter(x=>x.id!==current.id&&!(scope==='series'&&x.google?.calendar===current.google.calendar&&x.google?.series&&x.google.series===(current.google.series||current.google.id)));
          save();render();toast('Deleted from Google Calendar.');
          refreshGoogle({force:true,skipBirthdayContacts:true}).catch(e=>toast('Deleted in Google Calendar. Refresh failed: '+e.message));
        }else if(recurring&&scope==='occurrence'){
          snapshot();
          current.exdates=[...new Set([...(current.exdates||[]),occurrence])];
          if(!save())toast('Could not confirm local storage. Check notebook recovery.');
          render();
        }else removeItem('events',current);
      };
      if(recurring){
        openModal(isNotebookReminder(item)?'Delete repeating reminder?':'Delete repeating appointment?',`<p><strong>${esc(item.title)}</strong></p><p>${item.google?'The deletion will also be made in Google Calendar.':'Choose which occurrence to remove from your notebook.'}</p><div class="event-delete-options"><label><input type="radio" name="event-delete-scope" value="occurrence" checked> Only this occurrence · ${esc(parseDate(occurrence).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))}</label><label><input type="radio" name="event-delete-scope" value="series"> Entire series · all occurrences</label></div>${item.eventType==='birthday'&&item.google?'<p class="scratch-note">Google may restrict deleting individual native birthday occurrences. Your Google Contacts are not changed.</p>':''}<div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="button" class="primary danger" id="confirm-action">Delete selected</button></div><p class="confirm-error error-text" role="alert" hidden></p>`);
        modal.querySelector('.modal-footer .secondary')?.focus();
        const confirm=modal.querySelector('#confirm-action');
        confirm.onclick=async()=>{
          confirm.disabled=true;
          const scope=modal.querySelector('[name="event-delete-scope"]:checked')?.value;
          try{if(!scope)throw Error('Choose one occurrence or the entire series.');await perform(scope);closeModal();}
          catch(error){const warning=modal.querySelector('.confirm-error');warning.textContent=error.message;warning.hidden=false;confirm.disabled=false;}
        };
      }else confirmAction(isNotebookReminder(item)?'Delete reminder?':'Delete appointment?',item.google?item.title+' — this also deletes the appointment in Google Calendar. Google deletions cannot be restored here.':item.title,()=>perform('occurrence'));
      return;
    }
    if (data.restoreTrash) {
      const index = state.trash.findIndex((t) => t.id === data.restoreTrash),
        t = state.trash[index];
      if (t.collection === 'entries') {
        if (entry(t.item.id) && entry(t.item.id) !== t.item.text) {
          toast('This entry has new writing. Copy it somewhere safe before restoring.');
          return;
        }
        state.entries[t.item.id] = t.item.text;
      } else if (t.collection === 'tasks') {
        restoreTask(state.tasks, t.item, id());
      } else if(t.collection==='events'&&t.item.source==='reading-room'){
        const current=state.events.find(x=>x.id===t.item.id);
        if(!current||current.deleted)state.events.push({...t.item,id:current?id():t.item.id,deleted:false});
      } else if(t.collection==='habits'){
        const row=state.habits.find(h=>h.id===t.item.id);
        if(row){
          const removedAt=row.presenceChange?.updatedAt;
          const restored=restoreRitualActivity(state.habits,row.id,new Date().toISOString(),deviceId);
          state.trash=state.trash.filter(record=>record.collection!=='habits'||!restored.includes(record.item?.id)||record.time!==removedAt);
        }else state.habits.push(setRitualPresence(structuredClone(t.item),false,new Date().toISOString(),deviceId));
      } else if (t.collection === 'steps') {
        const parent = state.tasks.find((x) => x.id === t.item.parentTask);
        if (!parent) {
          toast('Restore the parent task first.');
          return;
        }
        parent.steps ??= [];
        if (!parent.steps.some((x) => x.id === t.item.id)) parent.steps.push(t.item);
      } else if (t.collection === 'notes' && t.item.parentIdeaId) {
        const parentId = t.item.parentIdeaId;
        if (!state.notes.some((x) => x.id === parentId)) {
          const parentIndex = state.trash.findIndex(
            (record) => record.collection === 'notes' && record.item?.id === parentId,
          );
          if (parentIndex >= 0) {
            const parent = state.trash.splice(parentIndex, 1)[0];
            state.notes.push(parent.item);
          } else t.item = { ...t.item, parentIdeaId: null, ideaPage: false };
        }
        if (!state.notes.some((x) => x.id === t.item.id)) state.notes.push(t.item);
      } else if (!state[t.collection].some((x) => x.id === t.item.id))
        state[t.collection].push(t.item);
      const restoredIndex = state.trash.indexOf(t);
      if (restoredIndex >= 0) state.trash.splice(restoredIndex, 1);
      save();
      render();
      showTrash();
      return;
    }
    if (data.snapshot !== undefined) {
      const s = displayedSnapshots[Number(data.snapshot)];
      if (!s) return;
      const review=captureRestoreReview();
      confirmAction(
        'Restore saved copy?',
        `Replace this notebook with the copy saved ${new Date(s.time).toLocaleString('en-GB')}? Export your current notebook first if you need to keep it.`,
        async () => {
          const restored=structuredClone(s.data);validateBackup(restored);
          await applyVerifiedRestore(restored,review);
        },
      );
      return;
    }
    if (data.resultType) {
      const k = data.resultId;
      closeModal();
      closed = false;
      if (data.resultType === 'event') {
        const event = findEvent(k);
        date = event.date;
        section = 'calendar';
        view = 'day';
        render();
        eventForm(k);
      } else if(data.resultType==='microsoftEvent'){const event=microsoftCalendar.events().find(e=>e.id===k);if(event){date=event.date;section='calendar';view='day';render();showMicrosoftAppointment(k);}} else if (data.resultType === 'task') {
        section = 'tasks';
        render();
        taskForm(k);
      } else if (data.resultType === 'note') {
        section = state.notes.find((n) => n.id === k)?.idea ? 'launchpad' : 'notes';
        noteId = k;
        render();
      } else {
        const parts = k.split(':');
        if (parts[0] === 'form') {
          section = 'goals';
          plannerPage = parts[1];
        } else if (parts[0] === 'note') {
          section = state.notes.find((n) => n.id === parts[1])?.idea ? 'launchpad' : 'notes';
          noteId = parts[1];
        } else if (parts[0] === 'goals') {
          section = 'goals';
          date = `${parts[1]}-${pad((/^\d+$/.test(parts[2] || '') ? Number(parts[2]) : 0) + 1)}-01`;
        } else if (parts[0] === 'day') {
          section = 'calendar';
          view = 'day';
          date = parts[1];
        } else if (parts[0] === 'week') {
          section = 'calendar';
          view = 'week';
          date = parts[1];
        } else if (parts[0] === 'reflection') {
          section = 'reflection';
          date = `${parts[1]}-${pad(Number(parts[2]) + 1)}-01`;
        } else if (parts[0] === 'habits') {
          section = 'habits';
          date = parts[1] + '-01';
        } else if (parts[0] === 'year') {
          section = 'calendar';
          view = 'year';
          date = parts[1] + '-01-01';
        } else {
          section = 'calendar';
          view = 'month';
          date = `${parts[1]}-${pad(Number(parts[2]) + 1)}-01`;
        }
        render();
      }
      return;
    }
    if(Object.hasOwn(data,'googleDraft')){await reviewPendingGoogleEvent(Number(data.googleDraft));return;}
    if(Object.hasOwn(data,'discardGoogleDraft')){const draft=pendingGoogleSelection[Number(data.discardGoogleDraft)];if(draft&&confirm('Discard this local appointment draft? This does not delete any Google event.')){await pendingGoogleEvents.remove(draft.id);await showPendingGoogleEvents();}return;}
    if (Object.hasOwn(data,'privateCopy')) {await privateBackupRestore(Number(data.privateCopy));return;}
    if (data.cloudCopy) {
      const review=captureRestoreReview();
      const record = data.recoveryCopy
        ? await readBackupValue(await Google.readRecoveryBackup(data.cloudCopy))
        : await cloudProvider().readBackup(data.cloudCopy);
      requireRestoreReview(review);
      const restored = restorePayload(record);
      validateBackup(restored);
      confirmAction(
        'Restore Google notebook?',
        'This replaces the current notebook. Export a file first to keep a separate copy. A local recovery copy will also be kept.',
        async () => {
          await applyVerifiedRestore(restored,review);
        },
      );
      return;
    }
    switch (data.action) {
      case 'birthday-years':
        birthdayYearsForm();
        break;
      case 'birthday-connect':
        await importContactBirthdayYears();
        break;
      case 'open-account-settings':
        await accountManager?.show();
        break;
      case 'calendar-task-sync-check':
        await showCalendarTaskSyncCheck();
        break;
      case 'notebook-recovery':
        showNotebookRecovery();
        break;
      case 'download-recovery-cloud':
        await downloadRecoveryCloud();
        break;
      case 'retry-notebook-open':
        location.reload();
        break;
      case 'download-unreadable-notebook':
        if (localCopies.damaged !== null)
          download('unbound-unreadable-notebook.txt', localCopies.damaged, 'text/plain');
        break;
      case 'toggle-week-highlight-layout': {
        if(section!=='calendar'||view!=='week')break;
        const start=monday(date),id=KEY+':'+start;
        if(!weekHasOriginalHighlights(start))break;
        calendarHighlightEnabled=false;
        if(originalWeekHighlights.has(id))originalWeekHighlights.delete(id);else originalWeekHighlights.add(id);
        render();break;
      }
      case 'toggle-day-reminders':
        if(section==='calendar'&&view==='day'&&!preserveDayInkDisclosure()){toggleAutoDaySection('day-reminders');break;}
        // Historic ink pages retain their existing disclosure preferences.
      case 'toggle-day-agenda':
        if(section==='calendar'&&view==='day'&&!preserveDayInkDisclosure()){toggleAutoDaySection('day-agenda');break;}
      case 'toggle-day-meals':
      case 'toggle-day-notes':
        if(section==='calendar'&&view==='day'){
          const name=data.action.slice('toggle-'.length);
          rememberDaySectionCollapsed(name,!daySectionCollapsed(name));
          if(name==='day-notes')document.body.classList.remove('day-pencil-mode');
          render();document.querySelector('[data-action="'+data.action+'"]')?.focus({preventScroll:true});
        }
        break;
      case 'toggle-day-priorities':
        if(section==='calendar'&&view==='day'&&!preserveDayInkDisclosure()){toggleAutoDaySection('day-priorities');break;}
        if(section==='calendar'&&view==='day'){
          if(await saveNotebookPatch({}, {dayPrioritiesCollapsed:!state.settings.dayPrioritiesCollapsed}))render();
          else toast('Could not save the section preference. Please try again.');
        }
        break;
      case 'toggle-day-tasks':
        if(section==='calendar'&&view==='day'&&!preserveDayInkDisclosure()){toggleAutoDaySection('day-tasks');break;}
        if(section==='calendar'&&view==='day'){
          if(await saveNotebookPatch({}, {dayTasksCollapsed:!state.settings.dayTasksCollapsed}))render();
          else toast('Could not save the section preference. Please try again.');
        }
        break;
      case 'toggle-rituals':
        if(section==='calendar'&&view==='day'&&!preserveDayInkDisclosure()){toggleAutoDaySection('rituals');break;}
        state.settings.ritualsCollapsed = !state.settings.ritualsCollapsed;
        save();
        render();
        break;
      case 'hide-ritual-empty':
        state.settings.ritualEmptyHidden = true;
        save();
        render();
        break;
      case 'add-ritual': {
        const input = document.querySelector('#ritual-quick input[name="title"]');
        const prefill = input?.value || '';
        if (input) input.value = '';
        ritualForm(null, prefill);
        break;
      }
      case 'edit-rituals':
        openModal(
          'Edit Habits',
          `${activeRituals(state.habits).map((h) => `<button class="ritual-edit-list" data-edit-ritual="${esc(h.id)}">🌱 ${esc(h.title)}</button>`).join('') || '<p>No habits yet.</p>'}<div class="modal-footer"><button class="secondary" data-action="add-ritual">+ Add Habit</button><button class="primary" data-action="close-modal">Close</button></div>`,
        );
        break;
      case 'delete-custom-cover':
        confirmAction(
          'Delete uploaded cover?',
          'Remove your uploaded cover from this notebook? Your diary entries will be kept. If this cover is selected, the notebook will use Cognac leather.',
          () => {
            snapshot();
            delete state.settings.customCover;
            delete state.settings.coverPosition;
            if (state.settings.cover === 'custom') {
              state.settings.cover = 0;
              delete state.settings.coverInk;
            }
            save();
            render();
          },
        );
        break;
      case 'capture-idea':
        captureIdea();
        break;
      case 'idea-page': {
        const n = {
          id: id(),
          title: '',
          idea: true,
          ideaStatus: 'parked',
          createdAt: new Date().toISOString(),
        };
        state.notes.push(n);
        noteId = n.id;
        section = 'launchpad';
        closed = false;
        save();
        render();
        document.querySelector('[data-note-title]')?.focus({ preventScroll: true });
        break;
      }
      case 'idea-add-page': {
        const current = state.notes.find((item) => item.id === noteId);
        if (!current?.idea) {
          toast('Open a saved idea before adding a page.');
          break;
        }
        const parent = current.parentIdeaId
          ? state.notes.find((item) => item.id === current.parentIdeaId) || current
          : current;
        const page = {
          id: id(),
          title: '',
          idea: true,
          ideaPage: true,
          parentIdeaId: parent.id,
          ideaStatus: parent.ideaStatus,
          createdAt: new Date().toISOString(),
        };
        state.notes.push(page);
        noteId = page.id;
        section = 'launchpad';
        closed = false;
        save();
        render();
        break;
      }
      case 'quick-notes-delete-all': deleteAllQuickNotes(); break;
      case 'idea-paper-library': showPaperLibrary(); break;
      case 'idea-custom-paper': document.querySelector('#idea-paper-file')?.click(); break;
      case 'idea-collections': {
        ideaInboxOpen = !ideaInboxOpen;
        const drawer = document.querySelector('.idea-collection-popover');
        if (drawer) drawer.hidden = !ideaInboxOpen;
        document.querySelectorAll('[data-action="idea-collections"][aria-expanded]').forEach(button=>button.setAttribute('aria-expanded',String(ideaInboxOpen)));
        break;
      }
      case 'ink-size-toggle': {
        const widget = document.querySelector('.idea-floating-size'),
          panel = widget?.querySelector('.idea-size-popover'),
          button = widget?.querySelector('[data-action="ink-size-toggle"]');
        if (panel) {
          panel.hidden = !panel.hidden;
          button?.setAttribute('aria-expanded', String(!panel.hidden));
        }
        break;
      }
      case 'idea-import-paper':
        document.querySelector('#idea-paper-file')?.click();
        break;
      case 'idea-convert':
        convertIdeaToText();
        break;
      case 'idea-restore-ink':
        state.entries[paperEntry(noteId, 'mode')] = 'ink';
        save();
        render();
        break;
      case 'idea-scale-down':
        if (ideaSelection.length) {
          inkUndo.push(structuredClone(inkPaths));
          inkRedo = [];
          inkPaths = scaleStrokes(inkPaths, ideaSelection, 0.8);
          saveIdeaInk();
          drawInk();
          updateIdeaSelectionStatus();
        } else toast('Use the lasso to select handwriting first.');
        break;
      case 'idea-scale-up':
        if (ideaSelection.length) {
          inkUndo.push(structuredClone(inkPaths));
          inkRedo = [];
          inkPaths = scaleStrokes(inkPaths, ideaSelection, 1.2);
          saveIdeaInk();
          drawInk();
          updateIdeaSelectionStatus();
        } else toast('Use the lasso to select handwriting first.');
        break;
      case 'review-ideas':
        section = 'launchpad';
        closed = false;
        render();
        break;
      case 'private-save-google': case 'private-save-dropbox': case 'private-save-onedrive':
        b.disabled=true;try{await privateBackupSave(data.action.replace('private-save-',''));}finally{b.disabled=false;}break;
      case 'private-list-google': case 'private-list-dropbox': case 'private-list-onedrive':
        await privateBackupCopies(data.action.replace('private-list-',''));break;
      case 'private-connect-onedrive': if(OneDrive.configured())await OneDrive.connect(KEY);break;
      case 'private-connect-dropbox':
        await Dropbox.connect('private-backup',KEY);break;
      case 'cloud-backup':
        await runCloudBackup(true);
        settings();
        break;
      case 'cloud-copies':
        await cloudCopies();
        break;
      case 'export-before-restore': {
        const copy = await readMirror(KEY + '-before-restore');
        if (!copy) throw Error('No pre-restore recovery copy is stored on this device.');
        const { _cloud, ...exported } = copy;
        download('unbound-before-restore.json', JSON.stringify(exported), 'application/json');
        break;
      }
      case 'backup-setup':
        backupSetup();
        break;
      case 'backup-later':
        localStorage.setItem(KEY + '-backup-onboarding', 'deferred');
        closeModal();
        break;
      case 'backup-choose-google':
        settings();
        break;
      case 'backup-choose-dropbox':
        await Dropbox.connect(state.settings.backupProvider==='dropbox'?'backup':'private-backup',KEY);
        break;
      case 'backup-alternatives':
        await showBackupAlternatives();break;
      case 'download-backup-alternative':
        await downloadBackupAlternative(b.dataset.alternativeKey);break;
      case 'sync-now':
        if (Accounts.user) {
          closeModal();
          await accountManager.refresh();
          toast(accountManager.cloudStatus());
        } else {
          const result=await pullCloud();
          if(result==='checked'){toast('Notebook checked for changes from other devices.');updateSaveStatus();}
          else if(result!=='checked')toast('Backup changes will be checked automatically.');
        }
        break;
      case 'ribbons':
        ribbonManager();
        break;
      case 'dropbox-disconnect':
        Dropbox.disconnect();
        updateSaveStatus();
        settings();
        break;
      case 'protect-storage':
        toast(
          (await navigator.storage?.persist?.())
            ? 'Device storage protection enabled. Keep Google or file backups too.'
            : 'This browser manages storage protection automatically. Keep Google or file backups.',
        );
        break;
      case 'open':
        closed = false;
        render();
        break;
      case 'cover':
        closed = true;
        render();
        break;
      case 'close-modal':
        if (launchQuickCapture && quickCaptureController) {
          document
            .querySelector('[data-qc-action="cancel"],[data-qc-action="shopping-done"]')
            ?.click();
          break;
        }
        closeModal();
        break;
      case 'today':
        // A long-lived mobile notebook may stay open across midnight.
        date = dateKey(new Date());
        closed = false;
        section = 'calendar';
        view = 'day';
        render();
        break;
      case 'prev':
        navigate(-1);
        break;
      case 'next':
        navigate(1);
        break;
      case 'add-event':
        eventForm();
        break;
      case 'add-calendar-meal':
        eventForm(null, { localByDefault: true, mealByDefault: true });
        break;
      case 'notification-setup':
        settings();
        break;
      case 'add-day-reminder':
        taskForm(null,'',{calendarDate:date,reminderByDefault:true});
        break;
      case 'add-task':
        taskForm(null, '', { calendarDate: date });
        break;
      case 'gallery':
        gallery();
        break;
      case 'personalize':
        personalize();
        break;
      case 'personal-ai':
        openPersonalAISettings(render);
        break;
      case 'lookahead-apply':
        await applyLookaheadRange();
        break;
      case 'lookahead-load':
        await loadLookaheadGoogle(dayRitualSession);
        break;
      case 'copy-day-to-diary':
        await copyDayToDiary(b);break;
      case 'open-diary-date':
        await openDiaryFromCalendar(b.dataset.diaryDate);break;
      case 'retry-diary':
        diaryError='';render();break;
      case 'open-day-ritual':
        openDayRitual('open');
        break;
      case 'reading-room-open': {
        const event=data.readingEvent?findEvent(data.readingEvent):null;
        openReadingRoom(event?{event,day:data.eventDay||event.date,action:data.readingAction||'open'}:null);break;
      }
      case 'reading-room-skip': {
        const event=findEvent(data.readingEvent);if(event)await skipReadingAppointment(event,data.eventDay||event.date);break;
      }
      case 'reading-room-snooze': {
        const event=findEvent(data.readingEvent);if(event)await snoozeReadingAppointment(event,data.eventDay||event.date);break;
      }
      case 'open-meditation': {
        const scheduled=data.meditationEvent?findEvent(data.meditationEvent):null;
        if(scheduled)openMeditation(scheduled.meditationSessionId,scheduled.meditationMinutes);else openMeditation();break;
      }
      case 'open-nightfall':
        openNightfall();if(data.nightfallSetup){if(nightfallInstance)nightfallInstance.openTonight();else void loadNightfall().then(instance=>{if(instance&&!closed&&section==='goals'&&plannerMode==='nightfall')instance.openTonight();});}break;
      case 'close-day-ritual':
        openDayRitual('close');
        break;
      case 'ritual-move-task':
        await moveDayRitualTask(data.dayRitualTask,data.ritualDestination);
        break;
      case 'ritual-resolve-unfinished':
        await resolveCloseRitualTask(b);
        break;
      case 'ritual-keep-task':
        if(dayRitualSession){dayRitualSession.dismissed.add(data.dayRitualTask);openDayRitual(dayRitualSession.mode,true);}
        break;
      case 'add-priority-slot':
        await addPrioritySlot(b);
        break;
      case 'choose-priority-task':
        choosePriorityTask();
        break;
      case 'prioritise-calendar-task':
        await prioritiseCalendarTask(data.dayRitualTask,data.priorityDay,b);
        break;
      case 'ritual-prioritise-task':
        await prioritiseDayRitualTask(data.dayRitualTask,b);
        break;
      case 'ritual-finish':
        await finishDayRitual(false,b);
        break;
      case 'ritual-close-notebook':
        await finishDayRitual(true,b);
        break;
      case 'connections-setup':
        connectedServicesSetup();break;
      case 'connections-google-drive': case 'connections-google-only':
        await startSetupGoogle(b,data.action==='connections-google-drive');break;
      case 'settings':
        settings();
        break;
      case 'toggle-finger-drawing':
        state.settings.fingerDrawing=!fingerDrawingAllowed();
        save();render();settings();
        break;
      case 'about-ringbound':
        aboutRingbound();
        break;
      case 'how-to-use':
        howToUse();
        break;
      case 'search':
        search();
        break;
      case 'clear-writing': {
        const field=chooseWritingField(b), scope=KEY,holder=b.closest('.shared-write-tools');
        const valid=()=>isProofreadableField(field)&&field.isConnected&&writingTargets.get(holder)===field&&scopeKey(Accounts.user?.id)===scope&&!accountLocked&&!storageCorrupt&&!externalChange;
        if(!valid()||holder.dataset.writingBusy==='true')break;
        const undo=writingClearHistory.get(field);
        if(!field.value&&undo?.scope===scope){
          writingClearHistory.delete(field);field.value=undo.text;
        }else{
          if(!field.value||!confirm('Clear all text in this writing area? Handwriting, attachments and other entries will be kept.'))break;
          if(!valid())break;
          writingClearHistory.set(field,{scope,text:field.value});field.value='';
        }
        field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
        if(valid())updateClearWritingButton(holder,field);
        break;
      }
      case 'quick-proofread': {
        const field=chooseWritingField(b),scope=KEY,holder=b.closest('.shared-write-tools');
        const valid=()=>isReviewableField(field)&&field.isConnected&&writingTargets.get(holder)===field&&scopeKey(Accounts.user?.id)===scope&&!accountLocked&&!storageCorrupt&&!externalChange&&!holder.hidden&&!holder.closest('[hidden]')&&holder.dataset.writingBusy!=='true';
        if(!valid()||writingQuickJobs.has(field))break;
        const undo=writingQuickHistory.get(field);
        if(undo?.scope===scope&&field.value===undo.corrected){
          writingQuickHistory.delete(field);field.value=undo.original;
          field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
          if(valid())updateClearWritingButton(holder,field);toast('Original writing restored.');break;
        }
        const job={};writingQuickJobs.set(field,job);updateClearWritingButton(holder,field);
        try{
          const prepared=await prepareOfflineCorrection(field,{isCurrent:()=>valid()&&writingQuickJobs.get(field)===job});
          if(!valid()||prepared.status==='stale')break;
          if(prepared.status==='unavailable'){toast('Offline review unavailable. Your writing is unchanged.');break;}
          if(prepared.status==='unchanged'){toast(prepared.result?.uncertain?.length?'No confident changes. Use Review for possible spellings.':'No confident corrections needed.');break;}
          if(field.value!==prepared.original)break;
          writingQuickHistory.set(field,{scope,original:prepared.original,corrected:prepared.corrected});
          field.value=prepared.corrected;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
          toast(prepared.result?.uncertain?.length||prepared.result?.limited?'Corrected locally. Review uncertain words if needed. Undo is available.':'Writing corrected offline. Undo is available.');
        }finally{
          if(writingQuickJobs.get(field)===job)writingQuickJobs.delete(field);
          if(valid())updateClearWritingButton(holder,field);
        }
        break;
      }
      case 'polish-writing': {
        const field=chooseWritingField(b), scope=KEY;
        if(!isReviewableField(field))break;
        if(!field?.value.trim()){toast('Write or dictate something first.');break;}
        openWritingReview(field,{isCurrent:()=>scopeKey(Accounts.user?.id)===scope&&!accountLocked&&!storageCorrupt&&!externalChange&&field.isConnected});
        break;
      }
      case 'dictate':
        startDictation(chooseWritingField(b),b);
        break;
      case 'keyboard': {
        dictation.dismiss();
        const field=chooseWritingField(b);
        if(field){writingModes.set(field,'keyboard');diaryWritingMode(field,'keyboard');field.focus({preventScroll:true});showMobileWritingKeyboard(field);}
        document.body.classList.remove('pencil-mode');
        document
          .querySelectorAll('[data-action=pencil]')
          .forEach((x) => x.setAttribute('aria-pressed', 'false'));
        b.setAttribute('aria-pressed', 'true');
        setWritingMode(b.closest('.shared-write-tools'),'keyboard');
        break;
      }
      case 'pencil': {
        dictation.dismiss();
        const field = chooseWritingField(b);
        const enabled = !document.body.classList.contains('pencil-mode');
        document.body.classList.toggle('pencil-mode', enabled);
        document
          .querySelectorAll('[data-action=pencil]')
          .forEach((x) => x.setAttribute('aria-pressed', String(enabled)));
        if(field){if(enabled)writingModes.set(field,'pencil');else resetCursorField(field);}
        setWritingMode(b.closest('.shared-write-tools'),enabled?'pencil':'cursor');
        diaryWritingMode(field,enabled?'pencil':'keyboard');
        if (enabled&&!field?.matches('[data-book-writing-surface] textarea')) {field?.focus({preventScroll:true});showMobileWritingKeyboard(field);}
        // The diary's actual ink area and selected mode already explain
        // what Pen does. Do not cover its clean writing page with a toast.
        if(!field?.matches('[data-book-writing-surface] textarea'))toast(
          enabled
            ? (/Android|iPad|iPhone/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/i.test(navigator.platform)?'Use your device’s handwriting keyboard or Apple Pencil Scribble in the selected text field.':'Handwriting-to-text requires a supported device or handwriting keyboard. You can use Type or Dictate here, and draw in Notes.')
            : 'Pencil mode off.',
        );
        break;
      }
      case 'fullscreen':
        if (document.fullscreenElement) await document.exitFullscreen();
        else if (document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen();
        else toast('Add to Home Screen in Safari for an app-style full screen.');
        break;
      case 'add-note': {
        const n = { id: id(), title: 'Untitled page', createdAt: new Date().toISOString() };
        state.notes.push(n);
        noteId = n.id;
        save();
        render();
        document.querySelector('[data-note-title]')?.focus();
        break;
      }
      case 'add-habit':
        ritualForm();
        break;
      case 'carry-tasks': {
        const overdue = state.tasks.filter((t) => t.date && t.date < TODAY && !t.done);
        confirmAction('Move unfinished tasks?', `Move ${overdue.length} tasks to today?`, () => {
          overdue.forEach((t) => (t.date = TODAY));
          save();
          render();
        });
        break;
      }
      case 'upload-cover':
        document.querySelector('#cover-file').click();
        break;
      case 'create-cover-ai': {
        const key = KEY,
          active = () =>
            b.isConnected && KEY === key && !accountLocked && !storageCorrupt && !externalChange;
        openAIPhotoSource({
          title: 'Create your notebook cover',
          isActive: active,
          onPhoto: ({ dataURL }) => showCustomCoverPreview(dataURL),
        });
        break;
      }
      case 'undo-ink':
        setupInk.finish?.();
        if (entry(paperEntry(noteId, 'mode')) === 'text' && focusField?.isConnected) {
          focusField.focus({ preventScroll: true });
          document.execCommand('undo');
          break;
        }
        if (!inkUndo.length && noteMedia.undo()) break;
        if (inkUndo.length) {
          inkRedo.push(structuredClone(inkPaths));
          inkPaths = inkUndo.pop();
          ideaSelection = [];
          saveIdeaInk();
          drawInk();
          updateIdeaSelectionStatus();
        }
        break;
      case 'redo-ink':
        setupInk.finish?.();
        if (entry(paperEntry(noteId, 'mode')) === 'text' && focusField?.isConnected) {
          focusField.focus({ preventScroll: true });
          document.execCommand('redo');
          break;
        }
        if (!inkRedo.length && noteMedia.redo()) break;
        if (inkRedo.length) {
          inkUndo.push(structuredClone(inkPaths));
          inkPaths = inkRedo.pop();
          ideaSelection = [];
          saveIdeaInk();
          drawInk();
          updateIdeaSelectionStatus();
        }
        break;
      case 'clear-ink':
        confirmAction(
          'Clear pen strokes?',
          'Typed notes will be kept. Ink can be recovered from a recent saved copy.',
          () => {
            snapshot();
            inkUndo.push(structuredClone(inkPaths));
            inkRedo = [];
            inkPaths = [];
            ideaSelection = [];
            saveIdeaInk();
            drawInk();
            updateIdeaSelectionStatus();
            toast('Sketch erased. Use Undo to bring it back.');
          },
        );
        break;
      case 'export-backup':
        download(
          `Unbound-Days-${dateKey(new Date())}.json`,
          JSON.stringify(state, null, 2),
          'application/json',
        );
        noteManualBackupExport();
        break;
      case 'import-backup':
        document.querySelector('#backup-file').click();
        break;
      case 'export-ics':
        download('Unbound-Days.ics', toICS(state.events), 'text/calendar');
        break;
      case 'snapshots':
        await showSnapshots();
        break;
      case 'trash':
        showTrash();
        break;
      case 'microsoft-connect':
        if(!microsoftCalendar.status().configured){microsoftSetup();break;}
        try{await microsoftCalendar.connect();}catch(err){toast(err.message);}
        break;
      case 'microsoft-setup': microsoftSetup();break;
      case 'microsoft-save-client':
        try{microsoftCalendar.configure(document.querySelector('#microsoft-client-id').value.trim());settings();}
        catch(err){document.querySelector('[data-microsoft-setup-error]').textContent=err.message;}
        break;
      case 'microsoft-refresh': await refreshMicrosoftVisible(true);break;
      case 'microsoft-disconnect': microsoftCalendar.disconnect();settings();break;
      case 'samsung-calendar-help': samsungCalendarHelp();break;
      case 'google-pending-events': await showPendingGoogleEvents();break;
      case 'google-export-drafts': download('ringbound-google-appointment-drafts.json',JSON.stringify(await pendingGoogleEvents.list(),null,2),'application/json');break;
      case 'google-independent-start':
        if(!expectedGoogleIdentity()&&!confirm('Connect the Google account you choose to this notebook independently?'))break;
        await independentGoogle.start({drive:state.settings.backupProvider==='google'&&!!document.querySelector('#google-backup')?.checked});break;
      case 'google-independent-stop':
        if(!confirm('End independent Google renewal on this device? Your calendar cache and existing notebook account will remain.'))break;
        await independentGoogle.disconnect();Google.useIndependentConnection();settings();break;
      case 'google-direct-connect': {
        b.disabled=true;
        try {
          const backup=state.settings.backupProvider==='google'&&!!document.querySelector('#google-backup')?.checked;
          if(!await connectDirectGoogle({backup,active:()=>b.isConnected}))break;
          const result=await Promise.allSettled([refreshGoogle(),Google.tasksConnected()?syncTasks():Promise.resolve()]);
          const error=result.find(r=>r.status==='rejected');
          if(error)googleRestoreError=error.reason.message;
          settings();
        }catch(error){const el=document.querySelector('#google-error');if(el)el.textContent=error.message;else toast(error.message);}
        finally{b.disabled=false;}
        break;
      }
      case 'google-direct-stop':
        Google.stopDirectConnection();ownerProgress.hide();googleRestoreError='Direct session ended. Your existing notebook and Google grant have not been deleted.';settings();break;
      case 'google-connect': {
        if (Accounts.client) {
          await Accounts.signInGoogle(true);
          break;
        }
        const input = document.querySelector('#google-client');
        state.settings.googleClientId = input.value.trim() || cloudConfig.googleClientId;
        save();
        b.disabled = true;
        try {
          await Google.connect(
            state.settings.googleClientId,
            document.querySelector('#google-backup').checked,
          );
          await refreshGoogle();
          if (Google.tasksConnected()) {
            snapshot();
            await syncTasks();
          }
          if (Google.backupConnected()) {
            state.settings.backupProvider = 'google';
            cloudFailure = false;
            await runCloudBackup(true);
          }
          settings();
        } catch (err) {
          document.querySelector('#google-error').textContent = err.message;
          b.disabled = false;
        }
        break;
      }
      case 'tasks-sync':
        try {
          await syncTasks();
        } catch (err) {
          toast(err.message);
        }
        break;
      case 'google-refresh':
        b.disabled = true;
        try {
          await refreshGoogle({force:true});
          if (Google.tasksConnected()) await syncTasks();
          settings();
        } catch (err) {
          document.querySelector('#google-error').textContent = err.message;
          b.disabled = false;
        }
        break;
      case 'google-disconnect':
        if(Google.independentConnection()){await independentGoogle.disconnect();Google.useIndependentConnection();}
        else await Google.disconnectAccount();
        state.cachedGoogle = [];
        state.googleUpdatedAt = '';
        state.googleCacheAccount = '';
        state.googleFetchedYear = null;
        state.googleCalendars = [];
        state.settings.selectedCalendars = [];
        save();
        render();
        settings();
        break;
    }
  } catch (err) {
    const message = String(err?.message || err);
    if (/quota.*storage|storage.*quota|exceeded the quota|QuotaExceededError/i.test(message)) {
      cloudFailure = true;
      cloudStatus = message;
      updateSaveStatus();
    } else toast(message);
  }
});
function ritualScheduleLabel(h){
 const frequency=h.frequency==='custom'?(h.days||[]).map(i=>weekdayLabels[i]).join(', '):h.frequency==='interval'?'Every '+ritualInterval(h)+' days':h.frequency==='weekdays'?'Weekdays':h.frequency==='weekends'?'Weekends':h.frequency==='weekly'?'Weekly':h.frequency==='monthly'?'Monthly':'Daily';
 const start=h.startDate||dateKey(new Date()),today=dateKey(new Date()),target=ritualDailyTarget(h,start>today?start:today);
 return frequency+' · '+target+'× per day'+(h.preferredTime&&h.preferredTime!=='anytime'?' · '+h.preferredTime:'')+(h.startDate?' · from '+h.startDate:'');
}
function ritualForm(h = null, prefill = '') {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    legacyFrequency=h?.frequency==='weekdays'||h?.frequency==='weekends'?h.frequency:null,
    frequency = legacyFrequency?'custom':h?.frequency || 'daily',
    selectedDays=legacyFrequency==='weekdays'?[0,1,2,3,4]:legacyFrequency==='weekends'?[5,6]:(h?.days||[]),
    alternatives = h ? relatedRitualSchedules(state.habits,h.id) : [],
    start =
      h?.startDate ||
      h?.checks?.slice().sort()[0] ||
      (section === 'calendar' ? date : dateKey(new Date()));
  openModal(
    '',
    `<div class="ritual-dialog-heading"><span>🌱</span><div><h2>${h ? 'Edit Habit' : 'Add a Habit'}</h2><p>Build a routine and track your progress.</p></div><button type="button" class="icon-button" data-action="close-modal" aria-label="Close">×</button></div><form id="ritual-form" data-id="${esc(h?.id || '')}">${alternatives.length&&ritualActivityGroup(state.habits,h.id).length>ritualGroup(state.habits,h.id).length?`<details class="ritual-more" open><summary>Choose schedule · one activity</summary><p class="scratch-note">Only one schedule is counted. Earlier records are kept. Choose the schedule you want to use:</p><div>${[h,...alternatives].map(option=>`<button type="button" class="secondary" data-choose-ritual-schedule="${esc(option.id)}">${esc(option.title)} · ${esc(ritualScheduleLabel(option))}</button>`).join("")}</div></details>`:alternatives.length?`<p class="scratch-note">Another version has a different schedule. Compare and edit either routine: ${alternatives.map(other=>`<button type="button" class="secondary" data-edit-ritual="${esc(other.id)}">${esc(other.title)}</button>`).join(" ")}</p>`:''}<label>Habit name<input name="title" value="${esc(h?.title || prefill)}" required maxlength="100" placeholder="Exercise, Read 20 minutes, Practise piano" autofocus></label><fieldset class="ritual-frequency"><legend>${eventIcons('repeat')} Frequency</legend><div class="ritual-frequency-options">${[
      ['daily', 'Daily'],
      ['weekly', 'Weekly'],
      ['monthly', 'Monthly'],
      ['custom', 'Custom'],
      ['interval', 'Every…'],
    ]
      .map(
        ([v, l]) =>
          `<label><input type="radio" name="frequency" value="${v}" ${frequency === v ? 'checked' : ''}>${l}</label>`,
      )
      .join(
        '',
      )}</div><div class="ritual-days" ${frequency === 'custom' ? '' : 'hidden'}>${days.map((d, i) => `<label><input type="checkbox" name="day-${i}" ${selectedDays.includes(i) ? 'checked' : ''}>${d}</label>`).join('')}</div><div class="ritual-interval" ${frequency==='interval'?'':'hidden'}><span>Every</span><div class="habit-stepper"><button type="button" data-habit-step="-1" data-habit-field="intervalDays" aria-label="Fewer days">−</button><input name="intervalDays" aria-label="Days between habit occurrences" type="number" inputmode="numeric" min="1" max="365" step="1" value="${ritualInterval(h)}" ${frequency==='interval'?'required':'disabled'}><button type="button" data-habit-step="1" data-habit-field="intervalDays" aria-label="More days">+</button></div><span>days</span></div></fieldset><div class="habit-row"><label for="habit-daily-target">${eventIcons('count')} <span>Times per scheduled day</span></label><div class="habit-stepper"><button type="button" data-habit-step="-1" data-habit-field="dailyTarget" aria-label="Fewer times per day">−</button><input id="habit-daily-target" name="dailyTarget" aria-label="Times per scheduled day" type="number" inputmode="numeric" min="1" max="99" step="1" required value="${ritualDailyTarget(h,dateKey(new Date())>start?dateKey(new Date()):start)}"><button type="button" data-habit-step="1" data-habit-field="dailyTarget" aria-label="More times per day">+</button></div></div><div class="habit-row"><label for="habit-start-date">${eventIcons('date')} Start date</label><input id="habit-start-date" name="startDate" type="date" value="${esc(start)}" required hidden><button type="button" class="secondary habit-date-button" data-habit-date> ${eventIcons('date')} <span>${esc(formatDate(start,{weekday:'short',day:'numeric',month:'short'}))}</span></button></div><div class="habit-row habit-reminder-row"><button type="button" class="secondary" data-habit-reminder-pick>${eventIcons('bell')} <span data-habit-reminder-label>${h?.reminderTime?esc(h.reminderTime):'Set reminder'}</span></button><input name="reminderTime" type="time" value="${esc(h?.reminderTime||'')}" hidden><button type="button" class="text-action" data-ritual-reminder-off ${h?.reminderTime?'':'hidden'} aria-label="No reminder">×</button></div><details class="ritual-more"><summary>${eventIcons('sliders')} More options</summary><div><label>Preferred time<select name="preferredTime"><option value="anytime" ${!h?.preferredTime || h.preferredTime === 'anytime' ? 'selected' : ''}>Anytime</option><option value="morning" ${h?.preferredTime === 'morning' ? 'selected' : ''}>Morning</option><option value="afternoon" ${h?.preferredTime === 'afternoon' ? 'selected' : ''}>Afternoon</option><option value="evening" ${h?.preferredTime === 'evening' ? 'selected' : ''}>Evening</option></select></label><label>Weekly repetition goal (optional)<input name="weeklyGoal" type="number" min="1" max="693" value="${h?.weeklyGoal || ''}" placeholder="For example, 4"></label></div></details><div class="modal-footer">${h ? `<button type="button" class="secondary danger" data-delete-ritual="${esc(h.id)}">Delete</button>` : ''}<button type="button" class="secondary" data-action="close-modal">Cancel</button><button class="primary" type="submit">${h ? 'Save Habit' : 'Add Habit'}</button></div></form>`,
  );
  const modalBody = document.querySelector('#modal-content');
  modalBody.querySelector('.modal-head')?.remove();
  document.querySelector('#modal-title')?.remove();
  modal.classList.add('ritual-modal');
  const habitForm=modalBody.querySelector('#ritual-form'), reminderField=habitForm.elements.reminderTime,scope=KEY,notebook=state;
  habitForm.querySelector('[data-habit-date]').addEventListener('click',async()=>{const field=habitForm.elements.startDate,value=await pickTaskDate({value:field.value,today:dateKey(new Date())});if(value!==null&&habitForm.isConnected&&KEY===scope&&state===notebook&&!accountLocked){field.value=value;habitForm.querySelector('[data-habit-date] span').textContent=formatDate(value,{weekday:'short',day:'numeric',month:'short'});}});
  const paintReminder=()=>{habitForm.querySelector('[data-habit-reminder-label]').textContent=reminderField.value||'Set reminder';habitForm.querySelector('[data-habit-reminder-pick]').dataset.active=String(!!reminderField.value);habitForm.querySelector('[data-ritual-reminder-off]').hidden=!reminderField.value;};
  habitForm.querySelector('[data-habit-reminder-pick]').addEventListener('click',async()=>{const value=await pickTaskTime({value:reminderField.value,title:'Set reminder'});if(value!==null&&habitForm.isConnected&&KEY===scope&&state===notebook&&!accountLocked){reminderField.value=value;paintReminder();}});
  habitForm.querySelector('[data-ritual-reminder-off]').addEventListener('click',()=>{reminderField.value='';paintReminder();});paintReminder();
  habitForm.querySelectorAll('[data-habit-step]').forEach(b=>b.addEventListener('click',()=>{const input=habitForm.elements[b.dataset.habitField];input.value=Math.max(Number(input.min),Math.min(Number(input.max),(Number(input.value)||1)+Number(b.dataset.habitStep)));input.dispatchEvent(new Event('change',{bubbles:true}));}));
  modalBody.querySelectorAll('[name="frequency"]').forEach((el) =>
    el.addEventListener('change', () => {
      const custom = modalBody.querySelector('.ritual-days');
      const selected=modalBody.querySelector('[name="frequency"]:checked')?.value;
      custom.hidden=selected!=='custom';
      const interval=modalBody.querySelector('.ritual-interval');
      interval.hidden=selected!=='interval';
      interval.querySelector('input').disabled=interval.hidden;
      interval.querySelector('input').required=!interval.hidden;
    }),
  );
}
let ritualProgressFocus='';
function openRitualProgress(tab = 'week', anchor = TODAY, focus=ritualProgressFocus) {
  ritualProgressFocus=focus;
  ritualProgressTab = tab;
  ritualProgressAnchor = anchor;
  renderRitualProgress();
}
function renderRitualProgress() {
  const weekStart = monday(ritualProgressAnchor),
    weekEnd = addDays(weekStart, 6),
    monthStart = `${ritualProgressAnchor.slice(0, 7)}-01`,
    monthEnd = `${ritualProgressAnchor.slice(0, 7)}-${pad(new Date(Number(ritualProgressAnchor.slice(0, 4)), Number(ritualProgressAnchor.slice(5, 7)), 0).getDate())}`,
    rituals = activeRituals(state.habits);
  let body = '';
  const focused=rituals.find(r=>r.id===ritualProgressFocus),today=dateKey(new Date());
  if (ritualProgressTab === 'week') {
    let total = 0,
      done = 0;
    for (const r of rituals) {
      const p = ritualProgress(r, weekStart, weekEnd);
      total += p.scheduled;
      done += p.completed;
    }
    const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    const through=today<weekStart?null:today<weekEnd?today:weekEnd;
    const soFar=rituals.reduce((a,r)=>{const p=through?ritualProgress(r,weekStart,through):{completed:0,scheduled:0};return {done:a.done+p.completed,due:a.due+p.scheduled};},{done:0,due:0});
    const best=rituals.map(r=>({r,p:through?ritualProgress(r,weekStart,through):{completed:0,scheduled:0}})).filter(x=>x.p.completed>0).sort((a,b)=>b.p.completed/b.p.scheduled-a.p.completed/a.p.scheduled)[0];
    const spotlight=focused?ritualProgress(focused,weekStart,weekEnd):null;
    body = `<div class="ritual-progress-nav"><button data-ritual-nav="-7" aria-label="Previous week">‹</button><strong>${formatDate(weekStart, { day: 'numeric', month: 'short' })} – ${formatDate(weekEnd, { day: 'numeric', month: 'short', year: 'numeric' })}</strong><button data-ritual-nav="7" aria-label="Next week">›</button></div><div class="ritual-overview"><strong>${total ? Math.round((done / total) * 100) : 0}%</strong><span>${done} of ${total} scheduled occurrences this week</span></div><div class="ritual-insight-stats"><div><strong>${soFar.due?Math.round(100*soFar.done/soFar.due)+'%':'—'}</strong><small>Of repetitions due so far</small></div><div><strong>${soFar.done}</strong><small>Ticks earned so far</small></div><div><strong>${Math.max(0,total-done)}</strong><small>Left in the week</small></div></div>${best?'<p class="ritual-encouragement">✦ Strongest consistency so far: <b>'+esc(best.r.title)+'</b></p>':''}${spotlight?'<div class="ritual-spotlight"><strong>'+esc(focused.title)+'</strong><span>'+spotlight.completed+'/'+spotlight.scheduled+' · '+spotlight.percent+'% this week · '+currentStreak(focused,through||weekStart)+' day streak</span>'+(focused.weeklyGoal?'<small>Weekly goal: '+esc(focused.weeklyGoal)+' repetitions</small>':'')+'</div>':''}<div class="ritual-calendar-grid">${dates
      .map((d) => {
        const due = rituals.filter((r) => isScheduled(r, d)),
          scheduled = due.reduce((n,r)=>n+ritualDailyTarget(r,d),0),
          complete = due.reduce((n,r)=>n+ritualCompletedCount(r,d),0);
        return `<div><small>${weekdayLabels[(new Date(`${d}T12:00:00`).getDay() + 6) % 7]}</small><strong>${d.slice(-2)}</strong><span>${scheduled ? `${complete}/${scheduled}` : '—'}</span></div>`;
      })
      .join(
        '',
      )}</div><p class="ritual-streak">Current streaks: ${rituals.map((r) => `${esc(r.title)} ${currentStreak(r, ritualProgressAnchor)}d`).join(' · ') || 'No habits yet'}</p><div class="ritual-progress-bars">${rituals
      .map((r) => {
        const p = ritualProgress(r, weekStart, weekEnd);
        return `<div><span>${esc(r.title)}</span><progress max="${p.scheduled || 1}" value="${p.completed}"></progress><small>${p.completed}/${p.scheduled} · ${p.percent}%</small></div>`;
      })
      .join('')}</div>`;
  } else if (ritualProgressTab === 'month') {
    const days = rangeDates(monthStart, monthEnd),
      offset = (new Date(`${monthStart}T12:00:00`).getDay() + 6) % 7,
      monthly = rituals.reduce(
        (tot, r) => {
          const p = ritualProgress(r, monthStart, monthEnd);
          tot.completed += p.completed;
          tot.scheduled += p.scheduled;
          return tot;
        },
        { completed: 0, scheduled: 0 },
      );
    body = `<div class="ritual-progress-nav"><button data-ritual-month="-1" aria-label="Previous month">‹</button><strong>${formatDate(monthStart, { month: 'long', year: 'numeric' })}</strong><button data-ritual-month="1" aria-label="Next month">›</button></div><p class="ritual-month-total">${monthly.completed} of ${monthly.scheduled} scheduled completions · ${monthly.scheduled ? Math.round((monthly.completed / monthly.scheduled) * 100) : 0}%</p><div class="ritual-month-grid">${weekdayLabels.map((d) => `<small>${d}</small>`).join('')}${Array.from({ length: offset }, () => '<span class="blank"></span>').join('')}${days
      .map((d) => {
        const due = rituals.filter((r) => isScheduled(r, d)),
          scheduled = due.reduce((n,r)=>n+ritualDailyTarget(r,d),0),
          complete = due.reduce((n,r)=>n+ritualCompletedCount(r,d),0);
        return `<span class="${scheduled && complete === scheduled ? 'complete' : ''}" title="${d}: ${complete}/${scheduled}">${Number(d.slice(-2))}</span>`;
      })
      .join('')}</div>${rituals
      .map((r) => {
        const p = ritualProgress(r, monthStart, monthEnd);
        return `<p class="ritual-month-rate"><strong>${esc(r.title)}</strong><span>${p.completed}/${p.scheduled} · ${p.percent}%</span></p>`;
      })
      .join('')}`;
  } else {
    body = `<div class="ritual-trends">${
      rituals
        .map((r) => {
          const weeks = Array.from({ length: 8 }, (_, i) => {
            const start = addDays(monday(ritualProgressAnchor), -7 * (7 - i));
            return ritualProgress(r, start, addDays(start, 6));
          });
          return `<section><strong>${esc(r.title)}</strong><div class="ritual-trend-bars">${weeks.map((p, i) => `<span style="--ritual-rate:${p.percent}%" title="${p.completed}/${p.scheduled} in week ${i + 1}"></span>`).join('')}</div><small>Last 8 weeks · ${currentStreak(r, ritualProgressAnchor)} day streak</small></section>`;
        })
        .join('') || '<p>No habits to show yet.</p>'
    }</div>`;
  }
  openModal(
    '',
    `<div class="ritual-progress-head"><span>🌱</span><div><h2>Habit Progress</h2><p>See your consistency, your streaks and how far you have come.</p></div></div><nav class="ritual-progress-tabs">${[
      ['week', 'This Week'],
      ['month', 'This Month'],
      ['trends', 'Trends'],
    ]
      .map(
        ([k, v]) =>
          `<button data-ritual-tab="${k}" class="${ritualProgressTab === k ? 'active' : ''}">${v}</button>`,
      )
      .join(
        '',
      )}</nav><div class="ritual-progress-body">${body}</div><div class="modal-footer"><button class="secondary" data-action="edit-rituals">Edit Habits</button><button class="secondary" data-action="add-ritual">+ Add Habit</button><button class="primary" data-action="close-modal">Close</button></div>`,
  );
  modal.classList.add('ritual-modal', 'ritual-progress-modal');
}
function showTrash() {
  openModal(
    'Recently deleted',
    state.trash
      .map(
        (t) =>
          `<div class="trash-item"><span>${esc(t.item.title)}</span><button class="secondary" data-restore-trash="${t.id}">Restore</button></div>`,
      )
      .join('') || '<p>No deleted entries.</p>',
  );
}
function showNotebookRecovery() {
  openModal(
    'Notebook recovery',
    '<p>This device could not open a saved notebook copy. It has not been replaced, and syncing is paused to protect your writing.</p><div class="modal-footer">' +
      (localCopies.damaged !== null
        ? '<button class="secondary" data-action="download-unreadable-notebook">Download unreadable copy</button>'
        : '') +
      (Accounts.user
        ? '<button class="secondary" data-action="download-recovery-cloud">Download cloud copy</button>'
        : '') +
      '<button class="secondary" data-action="snapshots">Recent saved copies</button><button class="secondary" data-action="import-backup">Restore from file</button><button class="secondary" data-action="retry-notebook-open">Try opening again</button></div>',
  );
}
async function downloadRecoveryCloud() {
  const scope = Accounts.user?.id;
  if (!storageCorrupt || !scope || accountLocked || !Accounts.client || !navigator.onLine)
    throw Error('Connect to the internet and sign in to download your cloud copy.');
  const rows = await Accounts.result(Accounts.client.from('notebooks').select('data').limit(1));
  if (!storageCorrupt || accountLocked || Accounts.user?.id !== scope || scopeKey(scope) !== KEY)
    throw Error('The account changed. Reopen your notebook before downloading.');
  if (!rows?.[0]?.data) throw Error('No saved cloud notebook was found for this account.');
  const empty = emptyState(),
    remote = rows[0].data,
    copy = {
      ...empty,
      ...remote,
      settings: { ...empty.settings, ...remote.settings },
      cachedGoogle: [],
      googleCalendars: [],
    };
  validateBackup(copy);
  download('unbound-cloud-recovery.json', JSON.stringify(copy, null, 2), 'application/json');
}
let displayedSnapshots=[];
function notebookSnapshots(){return notebookHistory.list();}
async function showSnapshots(){
 const records=await notebookSnapshots();if(accountLocked)return;
 displayedSnapshots=records;
 openModal('Recent saved copies',
 `<p>Normally five recent copies, with any migrated history kept. Exported backups are safer if browser data is cleared.</p><div class="backup-list">${records.map((r,i)=>`<button data-snapshot="${i}">${new Date(r.time).toLocaleString('en-GB')} · ${r.data.events.length} events · ${r.data.tasks.length} tasks</button>`).join('')||'<p>No saved copies yet.</p>'}</div>`);
}
document.addEventListener('submit', async (e) => {
  if(e.target.closest?.('[data-diary]'))return;
  e.preventDefault();
  const form = e.target,
    data = Object.fromEntries(new FormData(form)),
    itemId = form.dataset.id;
  try {
    if(form.id==='shopping-favourite-select'){
      if(accountLocked||storageCorrupt||externalChange)throw Error('Notebook is unavailable.');
      const list=savedShoppingLists(state.entries).find(x=>x.id===itemId);
      if(!list)throw Error('Favourite list no longer exists.');
      const count=restoreShoppingList(state,{items:list.items.filter((x,i)=>data['item-'+i])},id,currentShoppingId());
      if(count)save({skipGoogleTaskSync:true});shoppingFolds.options=false;closeModal();render();toast(count?'Added '+count+' favourite items.':'No new items selected.');return;
    }
    if(form.id==='shopping-new-list'){
      if(accountLocked||storageCorrupt||externalChange)throw Error('Notebook is unavailable.');
      const name=data.name.trim();if(!name)throw Error('Enter a list name.');
      const list=createPrivateList(state,'shopping-list-'+id(),name,'planning');
      if(!list)throw Error('Could not create list.');
      save({skipGoogleTaskSync:true});closeModal();openShoppingList(false,list.id,shoppingSelection.fromMeal);return;
    }
    if (form.id === 'shopping-save-list-form') {
      if (accountLocked || storageCorrupt || externalChange)
        throw Error('Reload or recover the notebook before saving a list.');
      const name = data.name.trim().replace(/\s+/gu, ' ');
      if (!name || name.length > 80) throw Error('Enter a list name of up to 80 characters.');
      if (savedShoppingLists(state.entries).length >= 30)
        throw Error('You can keep up to 30 saved lists.');
      const entries = currentShoppingItems().filter((item) => data.includeBought || !item.done);
      if (entries.length > 250) throw Error('A saved list can contain up to 250 items.');
      const items = shoppingSnapshotItems(entries);
      if (!items.length) throw Error('Add some items or include ticked-off items before saving.');
      const key = `shopping:saved:${id()}`;
      state.entries[key] = JSON.stringify({ name, items });
      save({ skipGoogleTaskSync: true });
      await mirrorQueue;
      if (storageError) {
        delete state.entries[key];
        throw Error('Could not confirm the saved copy. Please try again.');
      }
      shoppingFolds.options = false;
      closeModal();
      render();
      toast('Shopping list saved for next time.');
      return;
    }
    if(form.id==='meal-shopping-date-form'){
      const source=itemId,shopDay=data.date;
      if(!validShoppingDate(source)||!validShoppingDate(shopDay)||section!=='calendar'||(source!==date&&mealShoppingDate(source)!==date)||(!mealPlanner.dayShoppingRows(eventsFor(source),source).length&&!shoppingRecord(state,mealListId(source))))throw Error('Choose a valid shopping day.');
      const scope=KEY,submit=form.querySelector('[type=submit]');submit.disabled=true;
      if(!await saveNotebookPatch({[mealShoppingDateKey(source)]:shopDay,[mealShoppingHiddenKey(source)]:undefined})){
        if(submit.isConnected)submit.disabled=false;throw Error('Could not save the shopping day. Try again.');
      }
      if(KEY!==scope||accountLocked||!form.isConnected)return;
      closeModal();render();toast('Meal shopping moved to '+formatDate(shopDay,{weekday:'short',day:'numeric',month:'short'}));
      return;
    }
    if (form.id === 'shopping-date-form' || form.id === 'shopping-store-form') {
      if (accountLocked || storageCorrupt || externalChange)
        throw Error('Reload or recover the notebook before editing Shopping List.');
      if (form.id === 'shopping-date-form') {
        saveShoppingDate(data.date,itemId??currentShoppingId());
        return;
      }
      const stores = getShoppingStores();
      if (itemId && !stores.some((store) => store.id === itemId))
        throw Error('This shop layout changed. Please reopen it.');
      const storeId = itemId || id();
      const [updated] = normaliseShoppingStores([
        {
          id: storeId,
          name: data.name,
          aisles: Object.fromEntries(
            Object.keys(shoppingAisles).map((key) => [key, data['aisle-' + key]]),
          ),
        },
      ]);
      if (!updated) throw Error('Enter a shop or branch name.');
      state.settings.shoppingStores = stores.some((store) => store.id === storeId)
        ? stores.map((store) => (store.id === storeId ? updated : store))
        : [...stores, updated];
      state.settings.shoppingStoreId = storeId;
      state.settings.shoppingByAisle = true;
      shoppingFolds.options = false;
      save();
      closeModal();
      render();
      return;
    }
    if (form.id === 'shopping-split-form') {
      if (accountLocked || storageCorrupt || externalChange)
        throw Error('Reload or recover the notebook before editing Shopping List.');
      const item = currentShoppingItems().find((item) => item.id === itemId);
      if (!item || item.title !== form.dataset.original)
        throw Error('This item changed. Open it again to review the new wording.');
      const titles = data.items
        .split(/\r?\n/u)
        .map((line) => line.trim())
        .filter(Boolean);
      if (!titles.length || titles.length > 50 || titles.some((title) => title.length > 200))
        throw Error('Enter 1–50 items, up to 200 characters each.');
      item.title = titles[0];
      for (const title of titles.slice(1))
        state.tasks.push({
          id: id(),
          title,
          listId: item.listId,
          notes: '',
          done: item.done,
          ...(item.done && item.shoppingVoiceChecked === true
            ? { shoppingVoiceChecked: true }
            : {}),
          date: '',
          time: '',
          priority: 'time',
          ...(item.ideaId ? { ideaId: item.ideaId } : {}),
        });
      save();
      closeModal();
      render();
      return;
    }
    if (form.id === 'shopping-add' || form.id === 'shopping-edit-form') {
      if (accountLocked || storageCorrupt || externalChange)
        throw Error('Reload or recover the notebook before editing Shopping List.');
      if (form.id === 'shopping-add') {
        const titles = captureItems(data.items || '', 'shopping');
        if (!titles.length || titles.length > 50 || titles.some((title) => title.length > 200))
          throw Error('Enter 1–50 items, up to 200 characters each.');
        shoppingFolds.add = true;
        shoppingDraft = { key: KEY, text: '' };
        addToShoppingList(titles,"",currentShoppingId());
        save();
        render();
        document.querySelector('#shopping-add textarea')?.focus({ preventScroll: true });
      } else {
        const item = currentShoppingItems().find((item) => item.id === itemId),
          title = data.title.trim();
        if (!item || !title) throw Error('Choose an item and enter a name.');
        item.title = title;
        item.shoppingEdited=true;
        item.shoppingQuantity = data.quantity.trim();
        item.shoppingAisle = Object.hasOwn(shoppingAisles, data.aisle) ? data.aisle : '';
        save();
        closeModal();
        render();
        [...document.querySelectorAll('[data-shopping-edit]')]
          .find((button) => button.dataset.shoppingEdit === itemId)
          ?.focus({ preventScroll: true });
      }
      return;
    }
    if (form.id.startsWith('travel-') && (await getTravelPlanner().submit(form, data))) return;
    if (form.id === 'template-library-form' && templateLibrary.submit(form, data)) return;
    if (taskView.submit(form, data)) return;
    if (form.id === 'reminder-quick') {
      const title = data.title.trim();
      if (!title) throw Error('Enter a reminder.');
      reminderQuickForm(title);
      return;
    }
    if (form.id === 'savings-schedule-form') {
      await submitSavingsSchedule(form, data);
      return;
    }
    if (form.id === 'task-reminder-form') {
      if (accountLocked || storageCorrupt || externalChange)
        throw Error('Reload or recover the notebook before saving a reminder.');
      const button=form.querySelector('[type=submit]');if(button.disabled)return;
      const existing=itemId?state.events.find(e=>e.id===itemId&&!e.deleted&&isNotebookReminder(e)):null;
      if(itemId&&!existing)throw Error('This reminder no longer exists.');
      const postpone=form.dataset.postpone==='yes',occurrence=form.dataset.occurrence,zone=existing?.reminderTimeZone||form.dataset.zone;
      const repeat=['none','daily','weekly','monthly','yearly'].includes(data.repeat)?data.repeat:'none';
      const recurring=existing&&existing.repeat&&existing.repeat!=='none';
      const category=['personal','work','family'].includes(data.category)?data.category:existing?.category||'personal';
      let event;
      if(existing&&!postpone&&existing.date===data.date&&existing.time===data.time){
        if(!data.title.trim()||data.title.trim().length>200)throw Error('Enter a reminder.');
        event={...existing,title:data.title.trim(),repeat,category,reminder:'0',reminderEnabled:data.reminderEnabled!=='off',reminderTimeZone:zone};
      }else{
        event=notebookReminder(data.title.trim(),data.date,data.time,{...(!postpone&&existing?existing:{}),id:existing&&!postpone?existing.id:id(),repeat:postpone?'none':repeat,category,reminder:'0',reminderTimeZone:zone,reminderEnabled:postpone?existing?.reminderEnabled!==false:data.reminderEnabled!=='off'});
        // Explicit schedule edits must not inherit the previous date or time.
        const fresh=notebookReminder(data.title.trim(),data.date,data.time,{reminderTimeZone:zone});
        Object.assign(event,{date:fresh.date,time:fresh.time,endDate:fresh.endDate,endTime:fresh.endTime,lastDate:fresh.lastDate,title:fresh.title});
      }
      if(!postpone){
        const until=repeat==='none'?'':String(data.until||'');
        if(until&&(!/^\d{4}-\d{2}-\d{2}$/.test(until)||until<data.date))throw Error('Repeat until must be on or after the reminder date.');
        if(until)event.until=until;else delete event.until;
        const match=/^(task|ritual|meal|appointment):(.{1,160})$/.exec(data.linkedItem||'');
        if(match){event.reminderLinkedType=match[1];event.reminderLinkedId=match[2];}
        else{delete event.reminderLinkedType;delete event.reminderLinkedId;}
      }else if(existing?.reminderLinkedId){event.reminderLinkedType=existing.reminderLinkedType;event.reminderLinkedId=existing.reminderLinkedId;}
      if(postpone&&(!existing||!eventOnDate(existing,occurrence)||data.date===occurrence))throw Error('Choose a different future day.');
      const notebook=state,scope=KEY,previous=existing?structuredClone(existing):null;
      button.disabled=true;
      try{
        if(existing&&postpone&&recurring){
          const overlaps=eventOnDate(existing,event.date)&&existing.time===event.time&&existing.title===event.title;
          existing.exdates=[...new Set([...(existing.exdates||[]),occurrence])];
          event.reminderParentId=existing.id;event.reminderParentOccurrence=occurrence;
          if(!overlaps)state.events.push(event);
        }
        else if(existing){event.id=existing.id;const i=state.events.indexOf(existing);state.events[i]=event;}
        else state.events.push(event);
        save({skipGoogleTaskSync:true});await mirrorQueue;
        if(KEY!==scope||state!==notebook||accountLocked)return;
        if(storageError){
          state.events=state.events.filter(e=>e.id!==event.id&&e.id!==previous?.id);if(previous)state.events.push(previous);
          throw Error('Could not confirm the save. Your reminder draft is still here.');
        }
        closeModal();render();toast(postpone?'Reminder moved.':existing?'Reminder updated.':'Reminder set in Calendar.');
      }finally{button.disabled=false;}
      return;
    }
    if (form.id === 'birthday-years-form') {
      const imported = importBirthdayYears(data.birthdays);
      if (imported.errors.length) throw Error(imported.errors[0]);
      if (!imported.count) throw Error('Add at least one date of birth.');
      const changes = {};
      for (const [key, value] of Object.entries(imported.changes)) {
        if (state.entries[key] && String(state.entries[key]) !== value)
          throw Error(
            'A saved birth year differs. Review the individual birthday before replacing it.',
          );
        for (const event of [...state.events, ...state.cachedGoogle])
          if (birthdayPersonKey(event) === key) {
            const known = eventBirthYear(event, state.entries);
            if (known !== null && String(known) !== value)
              throw Error('An existing birthday year differs. Review that entry first.');
          }
        changes[key] = value;
      }
      if (!(await saveNotebookPatch(changes)))
        throw Error('Could not save the birth years. Try again.');
      closeModal();
      render();
      toast(imported.count + ' birth years saved on this device.');
      return;
    }
    if (form.id === 'ritual-quick') {
      const input = form.querySelector('[name=title]');
      ritualForm(null, input.value.trim());
      input.value = '';
      return;
    }
    if (form.id === 'ritual-form') {
      const title = data.title.trim();
      if (!title) throw Error('Give this habit a name.');
      let frequency = form.querySelector('[name=frequency]:checked')?.value || 'daily';
      const days = [0, 1, 2, 3, 4, 5, 6].filter(
        (i) => form.querySelector(`[name=day-${i}]`)?.checked,
      );
      if (frequency === 'custom' && !days.length) throw Error('Choose at least one day.');
      const existing = state.habits.find((h) => h.id === itemId&&!h.deleted);
      if(itemId&&!existing)throw Error("This habit is no longer available.");
      if(frequency==='custom'&&existing?.frequency==='weekdays'&&days.join(',')==='0,1,2,3,4')frequency='weekdays';
      if(frequency==='custom'&&existing?.frequency==='weekends'&&days.join(',')==='5,6')frequency='weekends';
      const reminderTime=data.reminderTime||'';
      if(reminderTime&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(reminderTime))throw Error('Choose a valid reminder time.');
      const reminderTimeZone=reminderTime?(existing?.reminderTime===reminderTime&&existing.reminderTimeZone||Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'):'';
      const ritual = {
        ...existing,
        ...(reminderTime||Object.hasOwn(existing||{},'reminderTime')?{reminderTime,reminderTimeZone}:{}),
        id: itemId || id(),
        title,
        checks: existing?.checks || [],
        frequency,
        intervalDays: frequency==='interval'?Number(data.intervalDays):1,
        days: frequency === 'custom' ? days : [],
        startDate: data.startDate || TODAY,
        preferredTime: data.preferredTime || 'anytime',
        weeklyGoal: data.weeklyGoal ? Number(data.weeklyGoal) : null,
      };
      const today=dateKey(new Date()),effective=existing&&ritual.startDate<today?today:ritual.startDate;
      setRitualDailyTarget(ritual,Number(data.dailyTarget),effective);
      if(existing){
        const group=ritualGroup(state.habits,existing.id),original=activeRituals(group)[0]||existing;
        for(const row of group){
          const {checks,completionChanges,occurrenceChanges,presenceChange,deleted,id,startDate,dailyTargets,...config}=ritual;
          Object.assign(row,config,{scheduleUpdatedAt:new Date().toISOString(),scheduleDeviceId:deviceId});
          // A routine may have been entered twice on different dates. Normal
          // edits keep each real start/history; only an explicit date change
          // alters the start date of the grouped schedules.
          if(startDate!==original.startDate)row.startDate=startDate;
          setRitualDailyTarget(row,Number(data.dailyTarget),row.startDate<today?today:row.startDate||today);
        }
        chooseRitualSchedule(state.habits,existing.id,new Date().toISOString(),deviceId);
      }else if(ritualGroup([...state.habits,ritual],ritual.id).some(h=>h.id!==ritual.id)){
        toast('This habit is already in your notebook.');
        closeModal();
        return;
      }else{
        const alternatives=relatedRitualSchedules([...state.habits,ritual],ritual.id);
        const sameActivity=ritualActivityGroup([...state.habits,ritual],ritual.id).length>1;
        if(alternatives.length&&!confirm('A habit named '+alternatives[0].title+' already has a different schedule. '+(sameActivity?'Use this new schedule for the activity? Earlier records are retained.':'Keep this as a separate habit?')))return;
        ritual.scheduleUpdatedAt=new Date().toISOString();ritual.scheduleDeviceId=deviceId;
        state.habits.push(ritual);
        if(sameActivity)chooseRitualSchedule(state.habits,ritual.id,ritual.scheduleUpdatedAt,deviceId);
      }
      state.settings.ritualEmptyHidden = false;
      state.settings.ritualsCollapsed = false;
      save();
      closeModal();
      render();
      toast(existing ? 'Habit updated.' : 'Habit added. Track it in Daily Habits on Day View.');
      return;
    }
    if (form.id.startsWith('gym-') && gym.submit(form, data)) return;
    if (form.id.startsWith('pack-') && packing.submit(form, data)) return;
    if (form.id === 'idea-collection-create') {
      const name = data.name.trim();
      if (!name) throw Error('Give the collection a name.');
      if (
        state.collections.some(
          (collection) =>
            collection.name.toLocaleLowerCase('en-GB') === name.toLocaleLowerCase('en-GB'),
        )
      )
        throw Error('A collection with that name already exists.');
      const collection = { id: id(), name, createdAt: new Date().toISOString() };
      state.collections.push(collection);
      ideaCollectionFilter = collection.id;
      ideaInboxOpen = true;
      save();
      closeModal();
      render();
      return;
    }
    if (form.id === 'idea-collection-rename') {
      const collection = state.collections.find((item) => item.id === form.dataset.collectionId),
        name = data.name.trim();
      if (!collection) throw Error('Collection not found.');
      if (!name) throw Error('Give the collection a name.');
      collection.name = name;
      save();
      closeModal();
      render();
      return;
    }
    if (form.id === 'idea-organise') {
      const item = state.notes.find((note) => note.id === form.dataset.noteId);
      if (!item) throw Error('Saved item not found.');
      let collectionId = data.collectionId;
      if (collectionId === 'new') {
        const name = data.collectionName.trim();
        if (!name) throw Error('Type a name for the new collection.');
        let collection = state.collections.find(
          (item) => item.name.toLocaleLowerCase('en-GB') === name.toLocaleLowerCase('en-GB'),
        );
        if (!collection) {
          collection = { id: id(), name, createdAt: new Date().toISOString() };
          state.collections.push(collection);
        }
        collectionId = collection.id;
      }
      if (collectionId === 'inbox') {
        delete item.collectionId;
        item.quickCapture = true;
        item.quickCaptureInbox = true;
      } else {
        if (!state.collections.some((collection) => collection.id === collectionId))
          throw Error('Choose an existing collection or create one.');
        item.collectionId = collectionId;
        item.quickCapture = true;
        item.quickCaptureInbox = false;
      }
      ideaCollectionFilter = collectionId === 'inbox' ? 'inbox' : collectionId;
      ideaInboxOpen = true;
      save();
      closeModal();
      render();
      toast(collectionId === 'inbox' ? 'Moved to Quick Notes.' : 'Saved in collection.');
      return;
    }
    if (form.id === 'idea-capture') {
      const title = data.title.trim();
      if (!title) throw Error('Give your idea a name.');
      const n = {
        id: id(),
        title,
        idea: true,
        ideaStatus: 'parked',
        createdAt: new Date().toISOString(),
      };
      state.notes.push(n);
      state.entries['note:' + n.id] = data.body || '';
      save();
      closeModal();
      render();
      toast('Idea parked safely in Bright Ideas.');
    }
    if (form.id === 'idea-convert-form') {
      const note = state.notes.find((item) => item.id === itemId);
      if (!note) throw Error('Idea not found.');
      const text = data.text.trim();
      if (!text) throw Error('Add the converted text before replacing the canvas.');
      state.entries['note:' + note.id] = text;
      state.entries[paperEntry(note.id, 'mode')] = 'text';
      save();
      closeModal();
      render();
      toast('Handwriting canvas replaced with clean text.');
    }
    if (form.id === 'idea-ignite') {
      const n = state.notes.find((x) => x.id === itemId);
      if (!n?.idea) throw Error('Idea not found.');
      if (n.ideaStatus === 'ignited') throw Error('This idea has already been ignited.');
      const title = data.title.trim();
      if (!title) throw Error('Name the next step.');
      const targetDate = data.date;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) throw Error('Choose a planning date.');
      const notes = entry('note:' + n.id);
      if (data.destination === 'matrix') {
        const t = {
          id: id(),
          title,
          date: '',
          done: false,
          priority: data.importance === 'high' ? 'important' : 'time',
          notes,
          ideaId: n.id,
          matrixWeek: monday(targetDate),
          effort: data.effort,
          importance: data.importance,
          steps: [],
        };
        t.anchorActive =
          data.effort === 'high' &&
          data.importance === 'high' &&
          !state.tasks.some(
            (x) =>
              x.matrixWeek === t.matrixWeek &&
              x.anchorActive &&
              !x.done &&
              !x.deleted &&
              x.effort === 'high' &&
              x.importance === 'high',
          );
        state.tasks.push(t);
        n.ignitedTask = t.id;
      } else {
        if (!data.time || !data.endTime || data.endTime <= data.time)
          throw Error('Choose an end time after the start time.');
        const ev = {
          id: id(),
          title,
          date: targetDate,
          endDate: targetDate,
          lastDate: targetDate,
          time: data.time,
          endTime: data.endTime,
          notes,
          category: 'personal',
          repeat: 'none',
          ideaId: n.id,
        };
        state.events.push(ev);
        n.ignitedEvent = ev.id;
      }
      n.ideaStatus = 'ignited';
      n.ignitedAt = new Date().toISOString();
      save();
      closeModal();
      date = targetDate;
      section = 'calendar';
      view = 'week';
      render();
      toast('Idea ignited. Your original writing and sketches remain in Bright Ideas.');
    }
    if (form.id === 'ribbon-form') {
      const name = data.name.trim();
      if (!name) throw Error('Give your ribbon a name.');
      state.bookmarks.push({
        id: id(),
        name,
        color: data.color,
        page: { date, section, view, noteId: section === 'goals' ? plannerPage : noteId },
      });
      save();
      closeModal();
      renderRibbons();
    }
    if (form.id === 'event-form') {
      if (
        !itemId &&
        form.dataset.planningSource &&
        entry(form.dataset.planningSource + ':calendar-event')
      )
        throw Error('This form already has a linked event. Reopen it from the form.');
      const titleColour = data.titleColour,
        birthYearEntered = data.birthYear,
        birthYear = birthYearValue(birthYearEntered);
      delete data.titleColour;
      delete data.birthYear;
      const mealRecipeId = data.mealRecipeId,
        mealSlot = data.mealSlot,
        mealPortions = Number(data.mealPortions) || 2;
      delete data.mealRecipeId;
      delete data.mealSlot;
      delete data.mealPortions;
      const old = findEvent(itemId);
      if (form.dataset.googleLinked === 'true' && !old?.google)
        throw Error('The Google appointment is no longer in this notebook. Refresh Google Calendar before editing it.');
      if (old?.google && form.dataset.googleEtag && old.google.etag !== form.dataset.googleEtag)
        throw Error('This appointment changed in Google while you were editing. Cancel and reopen it to review the current version.');
      if (mealRecipeId && !data.title.trim())
        data.title = form.elements.mealRecipeId.selectedOptions[0]?.textContent || '';
      const destination = old?.google?.calendar || data.destination;
      const reminder = eventReminderConfig(data.reminder, data.reminderChannel, {
        google: destination !== 'local',
        linked: !!old?.google,
        time: data.time,
      });
      delete data.reminderChannel;
      delete data.reminder;
      if ((data.time&&!validAppointmentTime(data.time))||(data.endTime&&!validAppointmentTime(data.endTime))) throw Error('Enter valid 24-hour times, for example 08:30.');
      if (!data.time&&data.endTime) throw Error('Add a start time or choose All day.');
      if (data.endDate < data.date) throw Error('End date must be on or after the start date.');
      if (data.time && !data.endTime) throw Error('Add an end time for this appointment.');
      if (
        data.time &&
        new Date(`${data.endDate}T${data.endTime}`) <= new Date(`${data.date}T${data.time}`)
      )
        throw Error('End time must be after the start time.');
      const event = {
        ...old,
        ...data,
        ...reminder,
        id: itemId || id(),
        title: data.title.trim(),
        lastDate: data.time && data.endTime === '00:00' ? addDays(data.endDate, -1) : data.endDate,
        repeat: old?.google ? 'none' : data.repeat || 'none',
        ...(mealRecipeId || old?.mealPlannerRecipeId
          ? {
              mealPlannerRecipeId: mealRecipeId || old.mealPlannerRecipeId,
              mealPlannerSlot: mealSlot || old?.mealPlannerSlot || 'Dinner',
              mealPlannerPortions: mealPortions,
              mealPlannerId: old?.mealPlannerId || id(),
            }
          : {}),
      };
      if (!event.title) throw Error('Add an appointment title.');
      const eventYear = Number(data.date.slice(0, 4));
      if (
        birthYearEntered &&
        (birthYear === null || birthYear > eventYear || eventYear - birthYear > 150)
      )
        throw Error('Enter a valid birth year for this birthday.');
      const submit = form.querySelector('[type=submit]'), another=!!e.submitter?.hasAttribute('data-meal-add-another');
      if(submit.disabled)return;
      const submitButtons=[...form.querySelectorAll('[type=submit]')];submitButtons.forEach(button=>button.disabled=true);
      try {
        if (mealRecipeId && !(await mealPlanner.saveCalendarRecipe(form, mealRecipeId)))
          throw Error('The recipe could not be saved to My cookbook. Try again.');
        let calendarEventId = event.id;
        if (destination !== 'local') {
          if(form.dataset.draftDestination&&form.dataset.draftDestination!==destination)throw Error('This pending save belongs to another calendar. Review or discard the draft before changing its destination.');
          const draft=makePendingGoogleDraft(form,destination);
          await pendingGoogleEvents.keep(draft);form.dataset.draftKept='true';form.dataset.draftDestination=destination;
          if(!form.isConnected||accountLocked||externalChange)throw Error('Notebook changed. Your appointment draft is kept locally.');
          const result = await Google.saveEvent(event, destination,{operationId:draft.id,expectedAccount:draft.expected});
          const converted = Google.fromGoogle(result, destination);
          calendarEventId = converted.id;
          if (form.dataset.planningSource)
            state.entries[form.dataset.planningSource + ':calendar-event'] = converted.id;
          state.cachedGoogle = state.cachedGoogle.filter((x) => x.id !== converted.id);
          if (event.mealPlannerRecipeId)
            Object.assign(converted, {
              mealPlannerId: event.mealPlannerId,
              mealPlannerRecipeId: event.mealPlannerRecipeId,
              mealPlannerSlot: event.mealPlannerSlot,
              mealPlannerPortions: event.mealPlannerPortions,
            });
          state.cachedGoogle.push(converted);
          if (
            birthYearEntered !== undefined &&
            (birthYear !== null || (old && eventBirthYear(old, state.entries) !== null))
          )
            setBirthdayYear(converted, birthYear);
          if (old && !old.google) state.events = state.events.filter((x) => x.id !== old.id);
          if (!state.settings.selectedCalendars.includes(destination))
            state.settings.selectedCalendars.push(destination);
        } else {
          const i = state.events.findIndex((x) => x.id === itemId);
          if (i < 0) state.events.push(event);
          else state.events[i] = event;
          if (
            birthYearEntered !== undefined &&
            (birthYear !== null || (old && eventBirthYear(old, state.entries) !== null))
          )
            setBirthdayYear(event, birthYear);
          if (form.dataset.planningSource)
            state.entries[form.dataset.planningSource + ':calendar-event'] = event.id;
        }
        if (event.mealPlannerRecipeId)
          mealPlanner.addCalendarMeal({
            eventId: event.mealPlannerId,
            calendarEventId,
            recipeId: event.mealPlannerRecipeId,
            date: event.date,
            slot: event.mealPlannerSlot,
            portions: event.mealPlannerPortions,
          });
        if (titleColour !== undefined)
          setEventColour(state.entries, event.title, titleColour || '');
        const savedEvent=save();
        if(destination!=='local'&&savedEvent)try{await pendingGoogleEvents.remove(form.dataset.operationId);}catch{/* Keep a redundant draft rather than risk losing a pending write. */}
        date = data.date;
        render();
        closeModal();
        toast(event.mealPlannerRecipeId ? 'Meal saved to calendar.' : 'Appointment saved.');
        if(another&&savedEvent&&event.mealPlannerRecipeId){
          const occupied=new Set(eventsFor(date).filter(ev=>ev.mealPlannerRecipeId).map(ev=>ev.mealPlannerSlot));
          const nextSlot=['Breakfast','Lunch','Dinner','Snack','Dessert'].find(slot=>!occupied.has(slot))||'Dinner';
          eventForm(null,{localByDefault:true,mealByDefault:true,mealSlot:nextSlot});
        }
      } finally {
        submitButtons.forEach(button=>button.disabled=false);
      }
    }
    if (form.id === 'task-form') {
      if (!itemId && form.dataset.planningSource && entry(form.dataset.planningSource + ':task'))
        throw Error('This form already has a linked task. Reopen it from the form.');
      const title = data.title.trim();
      if (!title) throw Error('Add a task title.');
      const original = form.dataset.duplicate
        ? taskView.duplicate(
            state.tasks.find((t) => t.id === form.dataset.duplicate),
            id(),
          )
        : state.tasks.find((t) => t.id === itemId);
      if (
        original?.googleTask &&
        (data.listId !== original.listId || (data.parentId || '') !== (original.parentId || ''))
      )
        throw Error(
          'Keep the existing Google list and parent; duplicate the task to another list instead.',
        );
      if (
        data.parentId &&
        !state.tasks.some(
          (p) =>
            !p.deleted &&
            !p.parentId &&
            (p.id === data.parentId || p.googleTask?.id === data.parentId) &&
            (p.listId || 'local') === data.listId,
        )
      )
        throw Error('Choose a top-level parent from the same list.');
      if(accountLocked||storageCorrupt||externalChange)throw Error('Reload or recover the notebook before saving a task.');
      if(itemId&&(!original||original.deleted))throw Error('This task is no longer available.');
      if(!taskLists(state).some(l=>l.id===data.listId))throw Error('Choose an available task list.');
      const zone=form.dataset.taskScheduleZone||taskScheduleZone(original);
      const taskReminder=taskReminderFromInput(data.taskReminderChoice??'',data.taskReminderCustom,data.date,data.time,zone);
      const taskRepeat=taskRepeatFromInput(data.taskRepeatRule??original?.taskRepeat??'',data.date,data.time,zone,original);
      const subtasks=String(data.newSubtasks||'').split(/\r?\n/u).map(x=>x.trim()).filter(Boolean);
      if(subtasks.length>30||subtasks.some(x=>x.length>200))throw Error('Add up to 30 subtasks of at most 200 characters each.');
      if(data.parentId&&subtasks.length)throw Error('Subtasks must belong to a top-level task.');
      if(original&&data.parentId&&state.tasks.some(c=>!c.deleted&&(c.parentId===original.id||original.googleTask?.id&&c.parentId===original.googleTask.id)))throw Error('A task with subtasks must remain a top-level task.');
      if(data.parentId&&(data.parentId===original?.id||data.parentId===original?.googleTask?.id))throw Error('A task cannot be its own parent.');
      const t = {
        ...original,
        title,date:data.date||'',time:data.time||'',notes:data.notes||'',listId:data.listId,parentId:data.parentId||'',
        priority:original?.priority||'important',taskReminder,taskRepeat,
        ...(data.time||taskReminder||taskRepeat?{taskTimeZone:zone}:{}),
        ...(form.dataset.linkedGoal?{goal:form.dataset.linkedGoal}:{}),
        taskOriginDevice: original?.taskOriginDevice || deviceId,
        id: itemId || original?.id || id(),
        done: state.tasks.find((t) => t.id === itemId)?.done || false,
      };
      const previous=state.tasks.slice();
      const sourceKey=form.dataset.planningSource?form.dataset.planningSource+':task':'',oldLink=sourceKey?state.entries[sourceKey]:undefined;
      const i = state.tasks.findIndex((t) => t.id === itemId);
      if (i < 0) state.tasks.push(t);
      else state.tasks[i] = t;
      for(const child of subtasks)state.tasks.push({id:id(),title:child,date:t.date,time:'',notes:'',listId:t.listId,parentId:t.googleTask?.id||t.id,priority:'important',done:false,taskOriginDevice:deviceId});
      if(sourceKey)state.entries[sourceKey]=t.id;
      const oldView=state.settings.taskView;if(section==='tasks'&&oldView?.list==='all'&&oldView.filter==='today'&&t.date!==dateKey(new Date()))state.settings.taskView={...oldView,filter:'all'};
      if(save()===false){state.tasks=previous;state.settings.taskView=oldView;if(sourceKey){if(oldLink===undefined)delete state.entries[sourceKey];else state.entries[sourceKey]=oldLink;}throw Error('Task not saved; keep the draft open and recover the notebook.');}
      if (form.hasAttribute('data-calendar-task') && section === 'calendar' && view === 'day' && t.date)
        date = t.date;
      render();
      closeModal();
    }
    if (form.id === 'move-form') {
      state.tasks.find((t) => t.id === itemId).date = data.date;
      save();
      render();
      closeModal();
      toast('Task moved.');
    }
    if (form.id === 'personalize-form') {
      const selectedYear = Number(data.coverYear);
      if (!Number.isInteger(selectedYear) || selectedYear < 2000 || selectedYear > 2100) {
        toast('Choose a cover year between 2000 and 2100.');
        return;
      }
      data.coverYear = selectedYear;
      Object.assign(state.settings, data);
      save();
      render();
      closeModal();
    }

    if (form.id === 'upload-form') {
      state.settings.customCover = form.dataset.image;
      state.settings.cover = 'custom';
      state.settings.coverPosition = Number(data.position);
      state.settings.coverInk = data.coverInk;
      save();
      render();
      closeModal();
      toast('Your cover is ready.');
    }
  } catch (err) {
    const error = form.querySelector('#form-error');
    if (error) error.textContent = err.message+(form.id==='event-form'&&form.dataset.draftKept==='true'?' Appointment draft kept on this device; review it in Settings → Google sync diagnostics.':'');
    else toast(err.message);
    if (form.id === 'event-form' && (err.code === 'GOOGLE_RECONNECT' || /could not be restored/i.test(err.message))) {
      const button=form.querySelector('[data-event-reconnect]');
      if(button)button.hidden=false;
      showEventConnection(form,true,'Reconnect Google Calendar. Your appointment edits are still here.');
    }
  }
});
function showCustomCoverPreview(imageUrl) {
  openModal(
    'Your own cover',
    `<form id="upload-form" data-image="${imageUrl}"><div class="upload-preview" style="background-image:url('${imageUrl}')"></div><label class="check-label">Crop position<input name="position" type="range" min="0" max="100" value="50" aria-label="Cover crop position"></label><label class="check-label">Lettering<select name="coverInk"><option value="#fff9ec">White</option><option value="#273238">Black</option><option value="#e4c18c">Gold</option></select></label><div class="modal-footer"><button class="primary" type="submit">Use this cover</button></div></form>`,
  );
  document.querySelector('[name=position]').oninput = (e) =>
    (document.querySelector('.upload-preview').style.backgroundPosition =
      e.target.value + '% center');
  return true;
}
document.querySelector('#cover-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    toast('Choose an image smaller than 8 MB.');
    return;
  }
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    toast('Choose a JPEG, PNG or WebP image.');
    return;
  }
  try {
    const imageUrl = await readImageData(await optimiseImage(file,imageProfiles.cover));
    showCustomCoverPreview(imageUrl);
  } catch {
    toast('That image could not be opened. Try a JPEG or PNG.');
  }
});
document.querySelector('#backup-file').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const review=captureRestoreReview();
    const parsed = restorePayload(await readBackupValue(file));
    requireRestoreReview(review);
    validateBackup(parsed);
    confirmAction(
      'Restore notebook?',
      'This replaces the current notebook. A local saved copy will be kept, but export your current notebook first if you need it.',
      async () => {
        await applyVerifiedRestore(parsed,review);
        toast('Notebook restored.');
      },
    );
  } catch (err) {
    toast('Could not restore: ' + err.message);
  }
});
function validateBackup(data) {
  delete data._cloud;
  if (data.bookmarks === undefined) data.bookmarks = [];
  if (data.collections === undefined) data.collections = [];
  if (
    !Array.isArray(data.collections) ||
    data.collections.some(
      (collection) =>
        !collection ||
        typeof collection.id !== 'string' ||
        !collection.id ||
        typeof collection.name !== 'string' ||
        !collection.name.trim(),
    )
  )
    throw Error('Invalid collections.');
  if (
    !Array.isArray(data.bookmarks) ||
    data.bookmarks.some(
      (r) =>
        !r ||
        typeof r.name !== 'string' ||
        !/^[-a-zA-Z0-9]+$/.test(r.id) ||
        !/^#[a-f0-9]{6}$/i.test(r.color) ||
        !r.page ||
        !/^\d{4}-\d{2}-\d{2}$/.test(r.page.date) ||
        !['calendar', 'goals', 'tasks', 'notes', 'habits', 'reflection', 'launchpad'].includes(
          r.page.section,
        ) ||
        !['day', 'week', 'month', 'year'].includes(r.page.view),
    )
  )
    throw Error('Invalid bookmark ribbons.');
  if (data.version !== 1) throw Error('Unsupported backup format.');
  for (const key of [
    'events',
    'tasks',
    'notes',
    'collections',
    'habits',
    'trash',
    'cachedGoogle',
    'googleCalendars',
  ])
    if (!Array.isArray(data[key])) throw Error(`Missing ${key}.`);
  if (
    !data.entries ||
    typeof data.entries !== 'object' ||
    Array.isArray(data.entries) ||
    !data.settings ||
    !data.ink
  )
    throw Error('Invalid notebook data.');
  for (const e of [...data.events, ...data.cachedGoogle])
    if (
      typeof e.id !== 'string' ||
      typeof e.title !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(e.date)
    )
      throw Error('Invalid appointment.');
  for (const t of data.tasks)
    if (typeof t.id !== 'string' || typeof t.title !== 'string') throw Error('Invalid task.');
  for (const n of data.notes)
    if (typeof n.id !== 'string' || typeof n.title !== 'string') throw Error('Invalid note.');
  for (const h of data.habits)
    if (typeof h.title !== 'string' || !Array.isArray(h.checks)) throw Error('Invalid habit.');
  data.entries = notebookEntries(data.entries);
  for (const [key, value] of Object.entries(data.entries))
    if (!validNotebookEntry(key, value)) throw Error('Invalid writing.');
  if (!Array.isArray(data.settings.favorites) || !Array.isArray(data.settings.selectedCalendars))
    throw Error('Invalid preferences.');
  if (
    data.settings.customCover &&
    !/^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(data.settings.customCover)
  )
    throw Error('Invalid cover image.');
  if (
    !/^#[0-9a-fA-F]{6}$/.test(data.settings.ink) ||
    (data.settings.coverInk && !/^#[0-9a-fA-F]{6}$/.test(data.settings.coverInk))
  )
    throw Error('Invalid ink colour.');
  if (![...Array(coverNames.length).keys(), 'custom'].includes(data.settings.cover))
    throw Error('Invalid cover.');
  data.settings.font = 'Caveat';
}
let modalPointerInside=false;
modal.addEventListener('pointerdown',e=>{const r=modal.getBoundingClientRect();modalPointerInside=e.target!==modal||e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;},{capture:true});
modal.addEventListener('click', (e) => {
  const startedInside=modalPointerInside;modalPointerInside=false;
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (!startedInside&&(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) {
      if (launchQuickCapture && quickCaptureController)
        document
          .querySelector('[data-qc-action="cancel"],[data-qc-action="shopping-done"]')
          ?.click();
      else closeModal();
    }
  }
});
modal.addEventListener('cancel', (e) => {
  if(modal.classList.contains('day-ritual-modal')){e.preventDefault();closeModal();return;}
  if (launchQuickCapture && quickCaptureController) {
    e.preventDefault();
    document.querySelector('[data-qc-action="cancel"],[data-qc-action="shopping-done"]')?.click();
  }
});
app.addEventListener('click',event=>{
 const summary=event.target.closest('.day-countdown-strip > summary');
 if(!summary||event.target.closest?.('[data-feature-help]'))return;
 const panel=summary.parentElement;
 event.preventDefault();
 panel.open=!panel.open;
 rememberCountdownCollapsed(!panel.open);
});
app.addEventListener('change',event=>{
 const control=event.target.closest('[data-month-rituals]');
 if(!control||section!=='calendar'||view!=='month')return;
 calendarDisplayPreference('month-rituals',control.checked);
 render();
 app.querySelector('[data-month-rituals]')?.focus({preventScroll:true});
});
app.addEventListener('toggle',event=>{
 const panel=event.target;
 if(panel instanceof HTMLDetailsElement&&panel.isConnected&&panel.dataset.weekRituals)calendarDisplayPreference('week-rituals:'+panel.dataset.weekRituals,panel.open);
 if(panel instanceof HTMLDetailsElement&&panel.isConnected&&panel.dataset.weekTasks)calendarDisplayPreference('week-tasks:'+panel.dataset.weekTasks,panel.open);
 if(panel instanceof HTMLDetailsElement&&panel.isConnected&&panel.classList.contains('day-countdown-strip'))rememberCountdownCollapsed(!panel.open);
},true);
setInterval(()=>{updateDayTimelineNow(document);paintCountdowns();},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){updateDayTimelineNow(document);paintCountdowns();}});
const reminded = new Map();
async function checkReminders() {
  if (accountLocked) return;
  const notebook=state,generation=saveGeneration;
  let taskRecords;
  try{taskRecords=await projectTaskReminders(notebook.tasks);}catch{return;}
  if(accountLocked||state!==notebook||saveGeneration!==generation)return;
  const now = new Date(),
    today = dateKey(now),
    messages = [];
  for (const { event, date: occurrence } of dueCalendarReminders(
    [...state.events,...taskRecords,...projectRitualReminders(state.habits),...projectVerdantReminders(state.entries)],
    now,
    reminded,
    KEY,
    (event,day)=>!isNotebookReminder(event)||!entry(reminderOccurrenceKey(event.id,day)),
  )) {
    const linkedDay=event.taskDate||occurrence;
    const when =
      linkedDay === today
        ? 'today'
        : formatDate(linkedDay, { weekday: 'short', day: 'numeric', month: 'short' });
    messages.push(
      `Reminder: ${birthdayNotificationLabel(event, occurrence, state.entries)} · ${when} at ${event.taskTime||event.time}`,
    );
  }
  // All-day birthdays (including imported Google birthdays) have no start time.
  // Show once per person per day when the notebook is open; no external messages.
  if (document.visibilityState !== 'visible') {
    if (messages.length) toast(messages.join(' • '));
    return;
  }
  const key = KEY + '-birthday-notices';
  let seen = { date: today, names: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved?.date === today && Array.isArray(saved.names)) seen = saved;
  } catch {}
  const notices = birthdayNoticesForDay(eventsFor(today).filter(e=>e.source!=='microsoft-calendar'), today, state.entries).filter(
    (n) => !seen.names.includes(n.key),
  );
  if (notices.length) {
    const labels = notices.map((n) => n.label);
    messages.push(`Birthday today: ${labels.join(' • ')}`);
    seen.names.push(...notices.map((n) => n.key));
    try {
      localStorage.setItem(key, JSON.stringify(seen));
    } catch {}
  }
  if (messages.length) toast(messages.join(' • '));
}
setInterval(checkReminders, 30000);
window.addEventListener('online', () => {
  if(reminderPush?.optedIn)void reminderPush.check();
  cloudFailure = false;
  queueCloudBackup();
  toast('Back online. Connected notebook backups will resume.');
});
window.addEventListener('offline', ()=>{updateSaveStatus();paintCalendarFreshness();});
setInterval(() => {
  if (
    document.visibilityState === 'visible' &&
    !modal.open &&
    !document.activeElement.matches('textarea,input') &&
    cloudConnected() &&
    !cloudBusy &&
    Date.now()>=legacyNextCheck
  ) {
    if (cloudFailure) {
      cloudFailure = false;
      driveRetryAt = Math.max(driveRetryAt, Date.now() + AUTO_INTERVAL_MS);
    }
    if (authenticatedDrive()) queueCloudBackup();
    else
      pullCloud()
        .then(() => queueCloudBackup())
        .catch(() => {});
  }
  updateSaveStatus();
}, 60000);
window.addEventListener('storage', (e) => {
  // A confirmed deletion in a related tab invalidates this view immediately.
  // The receipt is written only after backend success; other accounts ignore it.
  if (Accounts.user?.id && e.key==='ringbound-account-deleted-v1:'+Accounts.user.id && e.newValue==='yes') {
    accountLocked=true;externalChange=true;document.body.style.visibility='hidden';
    diaryInstance?.dispose?.();meditationInstance?.setContext(KEY,false,false);nightfallInstance?.setContext(KEY,false,false);readingRoomPending=null;readingRoomInstance?.setContext(KEY,false,false);
    dictation.dismiss();quickCaptureController?.destroy?.({discard:true});
    location.reload();return;
  }
  if (e.key === backupReminderKey(KEY)) updateBackupReminder();
  if (e.key === KEY) {
    externalChange = true;
    document.querySelector('#save-status').textContent = 'Another tab updated this notebook';
    toast('Another tab updated this notebook. Reload before editing to keep both copies safe.');
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    updateBackupReminder();
    if (cloudDirty && cloudConnected()) queueCloudBackup();
  }
});
try {
  const last = JSON.parse(localStorage.getItem(KEY + '-last-page') || 'null');
  if (
    last &&
    /^\d{4}-\d{2}-\d{2}$/.test(last.date) &&
    ['calendar', 'goals', 'tasks', 'notes', 'habits', 'reflection', 'launchpad'].includes(
      last.section,
    ) &&
    ['day', 'week', 'month', 'year'].includes(last.view)
  ) {
    ({ date, section, noteId } = last);
    view = 'day';
  }
} catch {}
const matrix = createMatrix({
  getState: () => state,
  getDate: () => date,
  save,
  render,
  esc,
  id,
  openModal,
  closeModal,
  toast,
});
for (const n of state.notes) {
  if (!n.idea) {
    n.idea = true;
    n.ideaStatus = 'parked';
  }
}
closed = true;
section = 'calendar';
view = 'day';
date = TODAY;
OneDrive.finishAuth(KEY).then(done=>{if(done){toast('OneDrive connected for private backups. Existing backup provider unchanged.');settings();}}).catch(e=>toast(e.message));
Dropbox.finishAuth(KEY)
  .then(async (purpose) => {
    if (purpose) {
      if (purpose === 'backup') {
        if(state.settings.backupProvider==='dropbox')await runCloudBackup(true);
        else toast('Dropbox connected; existing backup provider retained. Use Private backup to verify a copy first.');
        settings();
      } else if(purpose==='private-backup'){toast('Dropbox connected for private backups. Existing backup provider unchanged.');settings();}
      else toast('Dropbox connected. Reopen the booking attachment picker to upload your file.');
    }
  })
  .catch((e) => toast(e.message))
  .finally(() => {
    backupReminderDropboxReady = true;
    updateBackupReminder();
  });
Box.finishAuth()
  .then((done) => {
    if (done) {
      toast('Box connected. Reopen the booking attachment picker to upload your file.');
    }
  })
  .catch((e) => toast(e.message));
// An updated cache can take control without replacing an open notebook.
// The new app shell is loaded at the next normal open or manual refresh.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

function writingFields(root) {
  return [...root.querySelectorAll(writingSelector)].filter(isWritingField);
}
let writingToolCleanup = new Map();
const writingTargets=new WeakMap();
const writingModes=new WeakMap();
// Ordinary writing fields start with a caret but no software keyboard. The
// original field restrictions are checked before marking: dates, PINs,
// secrets, numeric inputs, and provider-specific controls remain untouched.
function prepareCursorField(field){
  if(!isWritingField(field)||field.hasAttribute('data-rb-cursor-first'))return;
  field.setAttribute('data-rb-cursor-first','');field.setAttribute('inputmode','none');
}
function resetCursorField(field){
  if(!field?.hasAttribute('data-rb-cursor-first'))return;
  field.setAttribute('inputmode','none');writingModes.set(field,'cursor');
}
function enableWritingKeyboard(field){
  if(!field)return;
  if(field.getAttribute('inputmode')==='none'&&document.activeElement===field)field.blur();
  field.setAttribute('inputmode','text');
  field.focus({preventScroll:true});
}
const writingClearHistory=new WeakMap();
const writingQuickHistory=new WeakMap();
const writingQuickJobs=new WeakMap();
function updateClearWritingButton(holder,field){
 const quick=holder?.querySelector('[data-action=quick-proofread]');
 if(quick){
  const allowed=isReviewableField(field),job=allowed&&writingQuickJobs.has(field),undo=allowed&&writingQuickHistory.get(field);
  const canUndo=!!undo&&undo.scope===KEY&&field.value===undo.corrected;
  quick.hidden=!allowed;quick.disabled=!allowed||!field.value.trim()||job||holder.dataset.writingBusy==='true';
  quick.classList.toggle('restore-writing',canUndo);
  quick.setAttribute('aria-label',job?'Checking writing offline':canUndo?'Undo proofreading':'Correct writing offline');
  quick.title=job?'Checking writing offline…':canUndo?'Restore original writing':'Correct spelling, basic grammar and punctuation offline';
 }
 const button=holder?.querySelector('[data-action=clear-writing]');if(!button)return;
 const allowed=isProofreadableField(field),undo=allowed&&!field.value&&writingClearHistory.get(field)?.scope===KEY;
 button.hidden=!allowed;button.disabled=!allowed||holder.dataset.writingBusy==='true'||(!field.value&&!undo);
 button.classList.toggle('restore-writing',!!undo);button.setAttribute('aria-label',undo?'Undo clear text':'Clear text');button.title=undo?'Restore the text you just cleared':'Clear all text in this writing area';
}

function diaryWritingMode(field,mode){
  if(field?.closest('[data-book-writing]'))field.dispatchEvent(new CustomEvent('ringbound:diary-writing-mode',{bubbles:true,detail:{field,mode}}));
}
function setWritingMode(holder,mode){
  if(!holder)return;
  holder.querySelectorAll('[data-action=pencil],[data-action=dictate],[data-action=keyboard]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.action===mode)));
  if(mode!=='dictate'){holder.classList.remove('native-dictation');const hint=holder.querySelector('.native-dictation-hint');if(hint)hint.hidden=true;}
}
function attachWritingTools(root) {
  writingToolCleanup.get(root)?.();
  const controller = new AbortController();
  writingToolCleanup.set(root, () => controller.abort());
  const signal = controller.signal;
  root.querySelectorAll('.write-tools').forEach((t) => {
    const parent = t.parentElement;
    t.remove();
    if (
      parent?.tagName === 'DIV' &&
      parent.hasAttribute('style') &&
      !parent.children.length &&
      !parent.textContent.trim()
    )
      parent.remove();
  });
  const holder = document.createElement('span');
  holder.className = 'write-tools shared-write-tools inline-writing-tools';
  holder.setAttribute('role','toolbar');
  holder.setAttribute('aria-label','Writing controls');
  holder.innerHTML = tools().replace('<div class="write-tools">', '').replace('</div>', '');
  holder.insertAdjacentHTML('beforeend','<button type="button" data-action="quick-proofread" title="Correct writing offline" aria-label="Correct writing offline" hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m3 17 5-12 5 12M5 13h6m2 3 3 3 6-7"/></svg><span class="writing-tool-label">Fix</span></button>');
  holder.insertAdjacentHTML('beforeend','<button type="button" data-action="polish-writing" title="Review spelling, grammar and punctuation" aria-label="Review writing" hidden><span aria-hidden="true">✓</span><span class="writing-tool-label">Review</span></button>');
  holder.insertAdjacentHTML('beforeend','<button type="button" data-action="clear-writing" title="Clear all text in this writing area" aria-label="Clear text" hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7m4-7v7"/></svg><span class="writing-tool-label">Clear</span></button>');
  holder.querySelectorAll('button').forEach(button=>button.type='button');
  const nativeHint=document.createElement('span');nativeHint.className='native-dictation-hint';nativeHint.setAttribute('role','status');nativeHint.hidden=true;holder.append(nativeHint);
  holder.hidden=true;
  const diaryHost=root.querySelector('[data-diary-writing-host]'),diaryRow=diaryHost?.closest('[data-diary-writing-row]'),diaryView=diaryHost?.closest('.rb-diary-view-write'),diaryBar=diaryView?.querySelector('.rb-diary-controlbar');
  const insideDiary=element=>!!diaryView?.contains(element);
  (diaryHost||root).append(holder);
  let placement=null, interacting=false, interactionTimer=null, diaryGestureField=null,layoutTimer=null,heldLayout=null;
  let openingComposer=!!(root.querySelector('#task-form[data-id=""] input[name=title]')||mobileNewComposerTitle(root));
  if(openingComposer)setTimeout(()=>openingComposer=false,0);
  const releaseLayout=()=>{clearTimeout(layoutTimer);layoutTimer=null;if(heldLayout){holder.style.minHeight=heldLayout.minHeight;holder.style.boxSizing=heldLayout.boxSizing;heldLayout=null;}};
  const holdLayout=()=>{const r=holder.getBoundingClientRect();if(!r.height||heldLayout)return;heldLayout={minHeight:holder.style.minHeight,boxSizing:holder.style.boxSizing};holder.style.boxSizing='border-box';holder.style.minHeight=r.height+'px';layoutTimer=setTimeout(releaseLayout,900);};
  const hostDialog=root.closest('dialog');
  const fieldMatches=isWritingField;
  writingFields(root).forEach(prepareCursorField);
  const removePlacement=()=>{placement?.classList.remove('inline-writing-priority');placement=null;};
  const diaryRecording=()=>!!diaryRow?.querySelector('[data-diary-control-status]:not([hidden])');
  const hide=()=>{
    const field=writingTargets.get(holder);
    // The diary strip collapses without resetting the chosen mode or target.
    // During capture/processing its Stop control must remain accessible.
    if(diaryBar){
      if(diaryRecording())return;
      if(field){dictation.dismissField(field);if(writingModes.get(field)==='keyboard'){resetCursorField(field);setWritingMode(holder,'cursor');}}
      diaryRow.hidden=true;
      return;
    }
    if(field)dictation.dismissField(field);
    if(field?.closest('[data-book-writing-surface]'))diaryWritingMode(field,'keyboard');
    resetCursorField(field);
    holder.hidden=true;removePlacement();
    writingTargets.delete(holder);
    if(holder.parentElement!==root)root.append(holder);
  };
  const revealField=(field)=>{
    if(holder.hidden||!field.isConnected||writingTargets.get(holder)!==field||diaryRow?.hidden)return;
    const v=window.visualViewport,top=(v?.offsetTop||0)+8,bottom=(v?.offsetTop||0)+(v?.height||innerHeight)-8;
    const diaryInk=field.closest('[data-book-writing-surface].rb-pen-active')?.querySelector('[data-book-ink]');
    const a=(diaryRow||holder).getBoundingClientRect(),b=(diaryInk||field).getBoundingClientRect();
    const appHeader=diaryBar&&document.querySelector('.app-bar')?.getBoundingClientRect();
    const safeTop=Math.max(top,hostDialog?.querySelector('.modal-head')?.getBoundingClientRect().bottom+4||0,appHeader&&appHeader.top<=top+4?appHeader.bottom+4:0);
    if(a.top>=safeTop&&b.top+Math.min(b.height,30)<=bottom)return;
    if(diaryBar){
      // The external bar can be above the internal notebook or document
      // scroller. Once secondary menus are closed, bring it into view with
      // both scroll ancestors, leaving all controls outside the writing sheet.
      if(a.top<safeTop||a.top>=bottom||holder.getBoundingClientRect().bottom>bottom){diaryRow.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});return;}
      if(b.top+Math.min(b.height,30)>bottom&&a.top-(b.top+Math.min(b.height,30)-bottom)<safeTop)return;
    }
    // Keep the controls and top of the active field together when the
    // keyboard opens. Never move the whole notebook or resize the canvas.
    let scroller=field.parentElement;
    while(scroller&&scroller!==document.body&&!(scroller.scrollHeight>scroller.clientHeight&&/auto|scroll/.test(getComputedStyle(scroller).overflowY)))scroller=scroller.parentElement;
    if(!scroller||scroller===document.body)return;
    const delta=a.top<safeTop?a.top-safeTop:b.top+Math.min(b.height,30)-bottom;
    if(Math.abs(delta)>2)scroller.scrollBy({top:delta,behavior:'auto'});
  };
  const activate=(field,{expand=true}={})=>{
    if(!fieldMatches(field)||!root.contains(field)||diaryBar&&!insideDiary(field)||document.querySelector('dialog[open]')&&!hostDialog?.open)return;
    const previous=writingTargets.get(holder);
    if(previous!==field||holder.hidden){
      if(previous&&previous!==field){writingClearHistory.delete(previous);dictation.dismissField(previous);diaryWritingMode(previous,'keyboard');resetCursorField(previous);}
      removePlacement();
      writingTargets.set(holder,field);
      const reviewing=holder.querySelector('[data-action=polish-writing]');reviewing.hidden=!isReviewableField(field);reviewing.disabled=reviewing.hidden;holder.dataset.writingBusy='false';updateClearWritingButton(holder,field);
      const mode=writingModes.get(field)||'cursor';
      holder.classList.remove('native-dictation');
      nativeHint.hidden=!holder.classList.contains('native-dictation');
      if(!nativeHint.hidden)nativeHint.textContent=keyboardDictationHint;
      document.body.classList.toggle('pencil-mode',mode==='pencil');
      setWritingMode(holder,mode);
      const parent=field.parentElement,style=getComputedStyle(parent);
      // Priorities keep their number, text and return button in the same row.
      // For compact horizontal groups, place the toolbar directly above the
      // group rather than forcing the field into a different width.
      if(diaryHost){
        // The shared diary writing controller remains outside the sheet
        // and points at the selected field, independent of page controls.
        if(holder.parentElement!==diaryHost)diaryHost.append(holder);
        const label=diaryRow.querySelector('[data-diary-target-label]');
        if(label)label.textContent='Writing: '+(field.name==='title'?'Title':field.name==='text'?'Entry':field.hasAttribute('data-book-caption')?'Photo caption':'Text');
      }else if(parent.matches('.rb-diary-writing-field')){
        field.before(holder);
      }else if(parent.classList.contains('ritual-priority')){
        placement=parent;parent.classList.add('inline-writing-priority');field.before(holder);
      }else if(parent.matches('.task-entry-panel')){
        // Each quick-add form is a grid item. Inserting a toolbar before the
        // form creates a fourth grid item and displaces the other cards.
        // Anchor it inside the active card without adding a grid cell.
        parent.append(holder);
      }else if(field.isContentEditable){
        // Keep the clicked rich-text caret stationary when the toolbar appears.
        field.after(holder);
      }else if(parent.matches('.day-ink-surface')){parent.before(holder);
      }else if(parent.matches('[data-task-note-writing]')){parent.before(holder);
      }else if(parent!==root&&(style.display.includes('grid')||(style.display.includes('flex')&&!style.flexDirection.startsWith('column')))&&!parent.matches('td,th,li')){
        parent.before(holder);
      }else field.before(holder);
      holder.hidden=false;
      if(expand)requestAnimationFrame(()=>revealField(field));
    }
    if(diaryBar&&expand){
      // Focusing the paper is a return to writing, not a request to keep a
      // full page-management panel expanded. All applied settings are saved.
      for(const submenu of diaryBar.querySelectorAll('.rb-control-submenu[open]'))submenu.open=false;
      const picker=diaryBar.querySelector('[data-book-page-picker]'),options=diaryBar.querySelector('.rb-new-page-options');if(options&&!options.hidden){options.hidden=true;picker?.setAttribute('aria-expanded','false');}
      diaryBar.open=false;diaryRow.hidden=false;
      requestAnimationFrame(()=>revealField(field));
    }
    if(!expand)return;
    focusField=field;
    if(prefersKeyboardDictation()||field.closest('[data-diary]'))void dictation.warmIfPreviouslyUsed();
    field.dataset.writingKey||='writing-'+ ++writingSequence;
    field.setAttribute('autocapitalize','sentences');
  };
  // Delegated listeners cover fields inserted later by individual tools.
  // An iPad touch can blur a field with a null relatedTarget before click.
  // Keep the toolbar attached until a real outside interaction/field switch.
  const target=e=>e.target.closest?.(writingSelector);
  const sameInkSurface=(field,element)=>field.closest('[data-task-note-writing]')?.contains(element)||field.closest('[data-book-writing-surface]')?.querySelector('.rb-book-ink-panel')?.contains(element);
  // A first touch on a compact quick-add input must finish before the
  // shared toolbar opens its row and moves the input. Keyboard focus
  // continues to expose the controls immediately.
  let quickEntryPointer=null;
  root.addEventListener('pointerdown',e=>{
    const field=target(e);if(field)prepareCursorField(field);
    const dayField=fieldMatches(field)&&field.closest('.day-period')&&field.closest('.priority-input,.day-ink-surface');
    // Opening/moving this in-flow toolbar during focusin can change the
    // target of the same tap. Wait for click on Day priorities and Notes
    // (including switching directly between them), then reveal and focus.
    quickEntryPointer=(dayField&&(holder.hidden||writingTargets.get(holder)!==field))||(holder.hidden&&field?.closest('.task-entry-panel')&&matchMedia('(max-width:650px)').matches)?field:null;
  },{capture:true,signal});
  root.addEventListener('pointercancel',()=>{quickEntryPointer=null;},{signal});
  root.addEventListener('pointerup',()=>{setTimeout(()=>quickEntryPointer=null,350);},{signal});
  root.addEventListener('focusin',e=>{const field=target(e);if(field){prepareCursorField(field);if(field!==quickEntryPointer)activate(field);}},{signal});
  root.addEventListener('input',e=>{const field=target(e);if(field&&writingTargets.get(holder)===field){if(field.value)writingClearHistory.delete(field);const undo=writingQuickHistory.get(field);if(undo&&field.value!==undo.corrected)writingQuickHistory.delete(field);updateClearWritingButton(holder,field);}},{signal});

  root.addEventListener('click',e=>{
    const field=target(e),pressed=quickEntryPointer;quickEntryPointer=null;
    if(field){
      if(field===pressed&&fieldMatches(field)&&field.closest('.day-period')&&field.closest('.priority-input,.day-ink-surface')&&document.activeElement!==field){
        // Touch browsers can suppress native focus on inputmode=none.
        // Restore a real caret without opting into software keyboard/mic.
        prepareCursorField(field);field.focus({preventScroll:true});
      }
      activate(field);
    }
  },{signal});
  const beginControl=e=>{
    if(!e.target.closest('button'))return;
    interacting=true;clearTimeout(interactionTimer);interactionTimer=setTimeout(()=>interacting=false,700);
    if(e.cancelable)e.preventDefault();
  };
  diaryRow?.querySelector('[data-diary-hide-writing]')?.addEventListener('click',()=>{
    if(diaryRecording())return;
    const field=writingTargets.get(holder);if(document.activeElement===field)field.blur();
    hide();
  },{signal});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&diaryRow&&!diaryRow.hidden&&!diaryRecording()&&insideDiary(e.target)){e.preventDefault();const field=writingTargets.get(holder);if(document.activeElement===field)field.blur();hide();}},{signal});
  holder.addEventListener('pointerdown',beginControl,{signal});
  holder.addEventListener('mousedown',beginControl,{signal});
  // The fallback touch listener must not prevent the button's generated
  // click; it only protects the null-relatedTarget blur on Safari.
  holder.addEventListener('touchstart',()=>{interacting=true;clearTimeout(interactionTimer);interactionTimer=setTimeout(()=>interacting=false,700);},{passive:true,signal});
  document.addEventListener('pointerdown',e=>{
    // Moving the toolbar from a long diary body to its short title changes
    // the page before this same tap's click is delivered. Keep the intended
    // field from pointerdown instead of treating the shifted click as outside.
    const pressed=target(e);
    diaryGestureField=fieldMatches(pressed)&&root.contains(pressed)&&insideDiary(pressed)?pressed:null;
    const field=writingTargets.get(holder);
    if(diaryBar&&e.target.closest?.('.rb-control-summary')&&field&&document.activeElement===field&&e.cancelable)e.preventDefault();
    if(!field||insideDiary(e.target)||holder.contains(e.target)||field.contains(e.target)||sameInkSurface(field,e.target)||target(e)===field)return;
    // Release recognition as soon as the user leaves the field, but don't
    // remove an in-flow toolbar until click; doing so on pointerdown moves
    // a Save button before the pointer's click is delivered. Dictation's
    // own correction controls can disappear immediately, so reserve the
    // toolbar's height until this exact click has completed.
    holdLayout();
    dictation.dismissField(field);
  },{capture:true,signal});
  // A focus-driven expansion can move controls under a finger before the
  // same gesture releases. Never interpret that displaced click as a button.
  root.addEventListener('click',e=>{
    if(diaryGestureField&&writingTargets.get(holder)===diaryGestureField&&(diaryBar?.contains(e.target)||diaryRow?.contains(e.target))&&target(e)!==diaryGestureField){diaryGestureField=null;e.preventDefault();e.stopImmediatePropagation();}
  },{signal,capture:true});
  document.addEventListener('click',e=>{
    releaseLayout();
    if(openingComposer)return;
    const field=writingTargets.get(holder),pressed=diaryGestureField;diaryGestureField=null;
    if(!field||pressed===field||e.composedPath().includes(holder)||holder.contains(e.target)||sameInkSurface(field,e.target)||target(e)===field||diaryRow?.contains(e.target))return;
    if(fieldMatches(target(e))&&root.contains(target(e)))return;
    hide();
  },{signal});
  let diaryPointerAt=0;
  if(diaryRow)document.addEventListener('pointerdown',()=>{diaryPointerAt=Date.now();},{signal,capture:true});
  document.addEventListener('focusin',e=>{
    const field=writingTargets.get(holder);
    if(diaryRow&&!diaryRow.hidden&&field&&Date.now()-diaryPointerAt>700&&!diaryRecording()&&!diaryRow.contains(e.target)&&!sameInkSurface(field,e.target)&&e.target!==field&&!fieldMatches(target(e))){hide();return;}
    if(!field||insideDiary(e.target)||holder.contains(e.target)||sameInkSurface(field,e.target)||e.target===field||interacting)return;
    if(fieldMatches(target(e))&&root.contains(target(e)))return;
    // A keyboard Tab or a pointer focus on another action may be followed
    // by that action's click. Retain layout until the click.
    dictation.dismissField(field);
  },{signal});
  signal.addEventListener('abort',()=>{clearTimeout(interactionTimer);releaseLayout();removePlacement();holder.remove();},{once:true});
  holder.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest('[data-action]');
      if (!b) return;
      const field=writingTargets.get(holder);
      if(!field)return;
      focusField=field;
      if (focusField?.matches('[data-task-notes]')) {
        const surface = focusField.closest('[data-task-note-writing]'),
          canvas = surface?.querySelector('[data-task-note-canvas]');
        if (canvas?.dataset.taskNoteInkReady) {
          const enabled = b.dataset.action === 'pencil';
          if(!enabled)canvas.finishDrawing?.();
          surface.classList.toggle('ink-active', enabled);
          canvas.style.pointerEvents = enabled ? 'auto' : 'none';
          canvas.style.touchAction = enabled ? 'none' : 'auto';
          if (!enabled && b.dataset.action === 'keyboard')
            focusField.focus({ preventScroll: true });
        }
      }
    },
    { signal },
  );
  window.visualViewport?.addEventListener('resize',()=>{const field=writingTargets.get(holder);if(field)requestAnimationFrame(()=>revealField(field));},{passive:true,signal});
  const active=document.activeElement;
  if(diaryBar){
    // Remember a sensible default without showing or focusing any
    // writing controls during rendering or a read-only visit.
    const preferred=fieldMatches(active)&&insideDiary(active)?active:diaryView.querySelector('[data-book-writing] [name=text]');
    if(preferred)activate(preferred,{expand:false});
  }else {
    const defaultTitle=mobileNewComposerTitle(root);
    if(defaultTitle&&fieldMatches(defaultTitle)){
      writingModes.set(defaultTitle,'dictate');
      activate(defaultTitle,{expand:false});

    }else if(fieldMatches(active)&&root.contains(active))activate(active);
  }

}
function chooseWritingField(button) {
  const root = button.closest('#modal-content') || app;
  const holder=button.closest('.shared-write-tools'),target=writingTargets.get(holder);
  // A contextual button must never fall back to a different field after its target is removed.
  if(holder&&(!isWritingField(target)||!target?.isConnected||!root.contains(target)))return null;
  if(target)focusField=target;
  if (!isWritingField(focusField) || !focusField?.isConnected || !root.contains(focusField)) {
    const fields = writingFields(root).filter((f) => !f.hasAttribute('data-no-writing-tools'));
    const visible = fields.filter((f) => {
      const r = f.getBoundingClientRect();
      return r.width > 0 && r.bottom > 80 && r.top < innerHeight - 80;
    });
    focusField =
      visible.find((f) => f.matches('textarea')) ||
      visible[0] ||
      fields.find((f) => f.matches('textarea')) ||
      fields[0] ||
      null;
  }
  if (focusField) {
    const select = root.querySelector('.writing-target');
    if (select) select.value = focusField.dataset.writingKey;
    if(button.dataset.action==='dictate'){
      if(focusField.getAttribute('inputmode')!=='none'){focusField.blur();focusField.setAttribute('inputmode','none');}
    }else if(button.dataset.action==='pencil'&&focusField.matches('[data-book-writing-surface] textarea')){
      // The Diary has its own drawing canvas, not a handwriting keyboard.
      resetCursorField(focusField);focusField.blur();
    }else if(button.dataset.action==='keyboard'||button.dataset.action==='pencil'){
      enableWritingKeyboard(focusField);
    }
  }
  return focusField;
}
function showMobileWritingKeyboard(field) {
  if (!field || !/Android/i.test(navigator.userAgent || '')) return;
  field.setAttribute('inputmode', 'text');
  try {
    navigator.virtualKeyboard?.show?.();
  } catch {}
}
function rememberPage() {
  try {
    localStorage.setItem(KEY + '-last-page', JSON.stringify({ date, section, view, noteId }));
  } catch {}
}
function renderRibbons() {
  document.querySelector('.named-ribbons')?.remove();
  const shell = document.querySelector('.book-shell') || document.querySelector('.cover-book');
  if (!shell) return;
  const nav = document.createElement('nav');
  nav.className = 'named-ribbons';
  nav.setAttribute('aria-label', 'Bookmarked pages');
  if (closed) nav.classList.add('cover-bookmarks');
  nav.innerHTML =
    (state.bookmarks || [])
      .map(
        (r, i) =>
          `<button data-ribbon="${r.id}" class="fabric-ribbon" aria-label="Open bookmark ${esc(r.name)}" style="--ribbon-colour:${/^#[a-f0-9]{6}$/i.test(r.color) ? r.color : '#725142'};--ribbon-length:${94 + (i % 3) * 12}px;--ribbon-tilt:${[-3, 2, -1, 3][i % 4]}deg" title="${esc(r.name)}"><span class="ribbon-fabric"><span class="ribbon-label">${esc(r.name)}</span></span></button>`,
      )
      .join('') +
    '<button class="ribbon-add" data-action="ribbons" aria-label="Manage named ribbons">+ Ribbon</button>';
  shell.append(nav);
}
function ribbonManager() {
  openModal(
    'Your named ribbons',
    `<p>Keep a ribbon at the page you’re viewing. Your ribbons are included in notebook backups.</p><div class="ribbon-list">${(state.bookmarks || []).map((r) => `<div><button class="secondary" data-ribbon="${r.id}">${esc(r.name)}</button><button type="button" class="text-action" data-remove-ribbon="${r.id}" aria-label="Remove ${esc(r.name)} ribbon">Remove</button></div>`).join('')}</div><form id="ribbon-form"><label>Name for this page<input type="text" name="name" maxlength="40" required placeholder="For example, My ideas"></label><label class="check-label">Ribbon colour<select name="color"><option value="#725142">Cognac</option><option value="#426653">Forest</option><option value="#344e6e">Navy</option><option value="#863f52">Burgundy</option><option value="#9c7329">Antique gold</option><option value="#357e83">Peacock teal</option><option value="#685080">Plum</option><option value="#b15435">Copper</option></select></label><div class="modal-footer"><button class="primary" type="submit">Bookmark this page</button></div></form>`,
  );
}
function backupSetup() {
  openModal(
    'Keep your days safe',
    `<p>Your calendar and notebook save automatically on this device. A cloud copy lets you recover them if your iPad is lost, and continue on another device.</p><div class="backup-providers"><button class="secondary" data-action="backup-choose-google"><strong>Google Drive</strong><span>${state.settings.googleClientId || cloudConfig.googleClientId ? 'Connect your Google account' : 'Connection setup required'}</span></button><button class="secondary" data-action="backup-choose-dropbox" ${cloudConfig.dropboxAppKey ? '' : 'disabled'}><strong>Dropbox</strong><span>${cloudConfig.dropboxAppKey ? 'Connect your Dropbox account' : 'Awaiting application registration'}</span></button><button class="secondary" disabled><strong>Box</strong><span>Secure connection service required</span></button></div><p class="scratch-note">Cloud providers require a registered application and your consent. No connection is claimed until sign-in succeeds. Google Calendar synchronises appointments; notebook backup additionally includes notes, goals, tasks, pen strokes and ribbons.</p><div class="backup-steps"><p><strong>1.</strong> Choose a cloud account and connect it.</p><p><strong>2.</strong> Wait for “Saved · cloud copy” before relying on that backup.</p><p><strong>3.</strong> On another device, open Ringbound and connect the same account. Review any conflicts before applying changes.</p></div><button class="secondary" data-action="export-backup">Save complete notebook to Files</button><p class="scratch-note">On iPad, keep this JSON file in Files → On My iPad, or choose your Google Drive, Dropbox or Box folder in Files. To recover, use Settings → Restore from file. This includes your original ink, not just a printed calendar.</p><div class="modal-footer"><button class="secondary" data-action="backup-later">Set up later</button><button class="primary" data-action="protect-storage">Protect device storage</button></div>`,
  );
}

function attachQuickDelete(root) {
  const add = (el, attribute, value, label, extra = {}) => {
    if (el.closest('[inert],.task-widget') || el.dataset.quickDeleteAttached) return;
    el.dataset.quickDeleteAttached = 'true';
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'quick-delete';
    b.setAttribute(attribute, value);
    for (const [key, v] of Object.entries(extra)) b.setAttribute(key, v);
    b.setAttribute('aria-label', 'Delete ' + label);
    b.title = 'Delete ' + label;
    b.innerHTML =
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"/></svg>';
    el.after(b);
  };
  root
    .querySelectorAll('[data-edit-event]')
    .forEach((el) => add(el, 'data-delete-event', el.dataset.editEvent, el.textContent.trim(), {'data-event-day':el.dataset.eventDay||date}));
  root
    .querySelectorAll('[data-edit-task]')
    .forEach((el) => add(el, 'data-delete-task', el.dataset.editTask, el.textContent.trim()));
  root
    .querySelectorAll('[data-note]')
    .forEach((el) => add(el, 'data-delete-note', el.dataset.note, el.textContent.trim()));
  root
    .querySelectorAll('[data-edit-habit]')
    .forEach((el) => add(el, 'data-delete-habit', el.dataset.editHabit, el.textContent.trim()));
  root.querySelectorAll('[data-matrix-edit]').forEach((el) => {
    const t = state.tasks.find((t) => t.id === el.dataset.matrixEdit);
    if (t) add(el, 'data-delete-task', t.id, t.title);
  });
  root.querySelectorAll('[data-matrix-drag][data-matrix-step]').forEach((el) => {
    if (el.dataset.matrixStep)
      add(
        el,
        'data-delete-step',
        el.dataset.matrixStep,
        el.querySelector('label')?.textContent.trim() || 'anchor step',
        { 'data-parent-task': el.dataset.matrixDrag },
      );
  });
  root.querySelectorAll('[data-entry]').forEach((el) => {
    if (!el.value || el.hasAttribute('data-no-quick-delete')) return;
    const label = el.getAttribute('aria-label') || 'Writing';
    add(el, 'data-clear-entry', el.dataset.entry, label, { 'data-entry-label': label });
  });
}

/* A single paper leaf follows the finger; scrolling and writing retain native gestures. */
let daySwipe = null,
  swipeTurnProgress = 0;
function capturePage(book) {
  if (!book) return null;
  const copy = book.cloneNode(true);
  const live = book.querySelectorAll('input,textarea,select');
  copy.querySelectorAll('input,textarea,select').forEach((f, i) => {
    f.value = live[i].value;
  });
  const scroll = copy.querySelector('.page-content');
  if (scroll) scroll.dataset.turnScroll = String(book.querySelector('.page-content').scrollTop);
  return copy;
}
function pageTransform(progress, backwards) {
  const angle = (backwards ? 1 : -1) * progress * 178;
  return `rotateY(${angle}deg) translateZ(${Math.sin(progress * Math.PI) * 18}px)`;
}
function createPageLeaf(book, departing, backwards) {
  book.querySelectorAll('.turn-leaf,.turn-shadow').forEach((e) => e.remove());
  const leaf = document.createElement('div');
  leaf.className = 'turn-leaf' + (backwards ? ' backwards' : '');
  leaf.inert = true;
  leaf.setAttribute('aria-hidden', 'true');
  const face = document.createElement('div');
  face.className = 'leaf-face';
  const width = book.clientWidth,
    height = book.clientHeight;
  departing.className = 'departing-page';
  departing.style.width = width + 'px';
  departing.style.height = height + 'px';
  departing.style.padding = getComputedStyle(book).padding;
  departing.querySelectorAll('.turn-leaf,.turn-shadow').forEach((e) => e.remove());
  departing.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
  // cloneNode does not reliably copy the live value or the inner scrolling position.

  const scroll = departing.querySelector('.page-content');
  face.append(departing);
  leaf.append(face);
  book.append(leaf);
  if (scroll) scroll.scrollTop = Number(scroll.dataset.turnScroll) || 0;
  const shadow = document.createElement('div');
  shadow.className = 'turn-shadow' + (backwards ? ' backwards' : '');
  shadow.setAttribute('aria-hidden', 'true');
  book.append(shadow);
  return { leaf, shadow, backwards };
}
function positionPage(turn, progress) {
  turn.leaf.style.transform = pageTransform(progress, turn.backwards);
  turn.shadow.style.opacity = String(Math.sin(progress * Math.PI) * 0.55);
  turn.shadow.style.transform = `scaleX(${Math.max(0.05, 1 - progress)})`;
}
function animatePageTurn(book, departing, backwards, progress = 0) {
  const turn = createPageLeaf(book, departing, backwards);
  positionPage(turn, progress);
  const animation = turn.leaf.animate(
    [
      { transform: pageTransform(progress, backwards), opacity: 1 },
      { transform: pageTransform(1, backwards), opacity: 0 },
    ],
    {
      duration: Math.max(140, 340 * (1 - progress)),
      easing: 'cubic-bezier(.2,.65,.25,1)',
      fill: 'forwards',
    },
  );
  turn.shadow.animate([{ opacity: 0.4 }, { opacity: 0 }], { duration: 340, fill: 'forwards' });
  const finish = () => {
    turn.leaf.remove();
    turn.shadow.remove();
  };
  animation.onfinish = finish;
  animation.oncancel = finish;
}
function cancelDaySwipe() {
  const s = daySwipe;
  daySwipe = null;
  if (!s?.turn) return;
  const t = s.turn;
  const animation = t.leaf.animate(
    [
      { transform: pageTransform(s.progress, t.backwards) },
      { transform: pageTransform(0, t.backwards) },
    ],
    { duration: 140, easing: 'ease-out' },
  );
  animation.onfinish = () => {
    t.leaf.remove();
    t.shadow.remove();
  };
}
app.addEventListener('pointerdown', (e) => {
  if (
    e.pointerType !== 'touch' ||
    !e.isPrimary ||
    closed ||
    section !== 'calendar' ||
    view !== 'day' ||
    modal.open
  )
    return;
  if (
    e.target.closest(
      'button,input,textarea,select,a,canvas,[contenteditable],.month-tabs,.section-tabs,.named-ribbons',
    ) ||
    window.getSelection()?.toString()
  )
    return;
  const book = e.target.closest('[data-day-swipe]');
  if (!book) return;
  daySwipe = {
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    time: performance.now(),
    date,
    book,
    progress: 0,
  };
});
app.addEventListener('pointermove', (e) => {
  const s = daySwipe;
  if (!s || e.pointerId !== s.id) return;
  const dx = e.clientX - s.x,
    dy = e.clientY - s.y;
  if (!s.turn) {
    if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
      cancelDaySwipe();
      return;
    }
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    s.backwards = dx > 0;
    s.book.setPointerCapture(e.pointerId);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      s.turn = createPageLeaf(s.book, capturePage(s.book), s.backwards);
    s.horizontal = true;
  }
  const distance = Math.max(0, (s.backwards ? 1 : -1) * dx);
  s.progress = Math.min(0.8, distance / (s.book.clientWidth * 0.55));
  if (s.turn) positionPage(s.turn, s.progress);
});
app.addEventListener('pointercancel', cancelDaySwipe);
app.addEventListener('pointerup', (e) => {
  const s = daySwipe;
  if (!s || s.id !== e.pointerId) return;
  const dx = e.clientX - s.x,
    dy = e.clientY - s.y,
    elapsed = performance.now() - s.time;
  if (
    closed ||
    section !== 'calendar' ||
    view !== 'day' ||
    s.date !== date ||
    modal.open ||
    Math.abs(dx) < 24 ||
    Math.abs(dx) < Math.abs(dy) * 1.2 ||
    elapsed > 2500 ||
    window.getSelection()?.toString()
  ) {
    cancelDaySwipe();
    return;
  }
  daySwipe = null;
  s.turn?.leaf.remove();
  s.turn?.shadow.remove();
  swipeTurnProgress = s.progress;
  navigate(dx < 0 ? 1 : -1);
});

function renderLegacyGoals() {
  return `<div style="display:flex;justify-content:flex-end;margin-bottom:12px">${tools()}</div><section class="side-section"><h2>The bigger picture</h2>${ruled(`goals:${year()}:year`, 'Your goals for the year', 'style="min-height:100px;height:100px"')}</section><div class="goals-grid">${months.map((m, i) => `<section class="goal-box"><h2>${m}</h2>${ruled(`goals:${year()}:${i}`, `Goals for ${m}`)}<div class="goal-actions"><button class="text-action" data-goal-task="${i}">Make a task from this goal</button></div></section>`).join('')}</div>`;
}
function budgetLinkSources() {
  return plannerRecords().filter(
    (record) => record.template.id === 'household-budget' && !record.archived,
  );
}
function resolveBudgetLink(raw) {
  let ref;
  try {
    ref = JSON.parse(raw);
  } catch {
    return null;
  }
  if (
    !ref ||
    typeof ref.id !== 'string' ||
    typeof ref.month !== 'string' ||
    typeof ref.planner !== 'string' ||
    !budgetLinkSources().some((record) => record.key === ref.planner)
  )
    return null;
  const row = savedBudgetRows(entry(`budget:${ref.planner}:data`)).find(
    (item) => item.month === ref.month && item.id === ref.id,
  );
  return row ? { ...row, planner: ref.planner } : null;
}
function chooseBudgetLink({ value, update }) {
  const sources = budgetLinkSources()
    .map((record) => ({ record, rows: savedBudgetRows(entry(`budget:${record.key}:data`)) }))
    .filter((source) => source.rows.length);
  if (!sources.length) {
    toast('There are no saved budget entries to link yet.');
    return;
  }
  const current = resolveBudgetLink(value);
  const groups = sources
    .map(
      ({ record, rows }) =>
        `<optgroup label="${esc(record.title)}">${rows
          .map((row) => {
            const ref = JSON.stringify({ planner: record.key, month: row.month, id: row.id });
            const selected =
              current?.planner === record.key &&
              current.month === row.month &&
              current.id === row.id;
            return `<option value="${esc(ref)}" ${selected ? 'selected' : ''}>${esc([row.month, row.category, row.name].filter(Boolean).join(' · '))}</option>`;
          })
          .join('')}</optgroup>`,
    )
    .join('');
  openModal(
    'Link a budget entry',
    `<form id="smart-budget-link-form"><p>The form reads the saved amount. It will not create or change a budget entry.</p><label>Budget entry<select name="budgetEntry" required><option value="">Choose a saved entry</option>${groups}</select></label><div class="form-actions"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save link</button></div></form>`,
  );
  document.querySelector('#smart-budget-link-form').addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const selected = event.currentTarget.elements.budgetEntry.value;
    if (!resolveBudgetLink(selected)) {
      toast('That budget entry is no longer available.');
      return;
    }
    if (update(selected)) closeModal();
  });
}
function reviewBudgetLink({ value, amount, isCurrent }) {
  if (!isCurrent() || (Accounts.user && accountManager?.cloudChecked() !== true)) {
    toast('Wait for the notebook to finish checking the account before reviewing this change.');
    return;
  }
  const row = resolveBudgetLink(value);
  if (!row?.canReviewPlanned) {
    toast('This item can only be edited in Budget Planner.');
    return;
  }
  const key = `budget:${row.planner}:data`,
    before = state.entries[key];
  const next = plannedBudgetReview(before, row.month, row.id, amount);
  if (!next) {
    toast('Enter a different, non-negative GBP amount with no more than two decimal places.');
    return;
  }
  const display = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' }),
    money = (minor) => display.format(minor / 100);
  openModal(
    'Review linked budget amount',
    `<p><strong>${esc(next.name)}</strong> · ${esc(next.month)}</p><p>${esc(next.category)}</p>
  <dl><dt>Current planned amount</dt><dd>${money(next.prior)}</dd><dt>Proposed planned amount</dt><dd>${money(next.amount)}</dd></dl>
  <p>Only this one-off planned amount in this budget month changes. No payment is made. Actual spending and other entries stay the same.</p>
  <p class="error-text" id="review-budget-error" role="alert"></p><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="button" class="primary" id="review-budget-save">Save planned amount</button></div>`,
  );
  document.querySelector('#review-budget-save').addEventListener('click', () => {
    const error = document.querySelector('#review-budget-error'),
      fresh = resolveBudgetLink(value);
    if (
      !isCurrent() ||
      (Accounts.user && accountManager?.cloudChecked() !== true) ||
      state.entries[key] !== before ||
      !fresh?.canReviewPlanned
    ) {
      error.textContent = 'The form amount or budget changed. Close this review and reopen it.';
      return;
    }
    const data = state.entries;
    data[key] = next.raw;
    let saved = false;
    try {
      saved = save({ acceptRecoveryMirror: true, skipGoogleTaskSync: true }) !== false;
    } catch {}
    if (!saved) {
      data[key] = before;
      error.textContent = 'The planned amount could not be saved.';
      return;
    }
    closeModal();
    render();
    toast('Planned amount updated in this notebook.');
  });
}
function openBudgetLink(value) {
  const row = resolveBudgetLink(value);
  if (!row) {
    toast('This budget entry is unavailable.');
    return;
  }
  plannerPage = row.planner;
  section = 'goals';
  closed = false;
  plannerManagingForms = false;
  plannerPinned = false;
  plannerMode = 'forms';
  render();
  const input =
    row.active && document.querySelector(`[data-budget-item-name="${CSS.escape(row.id)}"]`);
  if (input) {
    input.focus();
    input.scrollIntoView({ block: 'nearest' });
  } else toast(`Linked entry: ${row.name} · ${row.month}`);
}
function resolveFormReference(destination, raw) {
  if (typeof raw !== 'string' || !raw) return null;
  return resolveNumericFormReference(raw, {
    destination,
    recordFor: (key) => {
      const type = state.entries[`form:${key}:type`],
        title = state.entries[`form:${key}:title`];
      return type === 'custom'
        ? {
            key,
            title,
            template: { id: type },
            archived: state.entries[`form:${key}:archived`] === 'yes',
            deleted: state.entries[`form:${key}:deleted`] === 'yes',
          }
        : null;
    },
    definitionFor: (key) => customBuilder.get(key),
    answerFor: (form, field) => state.entries[`form:${form}:custom:${field}:value`],
    entryFor: (key) => state.entries[key],
    resolveBudgetLink,
  });
}
function chooseFormReference({ form, value, update }) {
  const records = plannerRecords().filter(
    (record) => record.key !== form && record.template.id === 'custom' && !record.archived,
  );
  const current = resolveFormReference(form, value);
  const groups = records
    .map((record) => {
      const fields = customBuilder.get(record.key)?.components.filter(isFormReferenceSource) || [];
      if (!fields.length) return '';
      return `<optgroup label="${esc(record.title)}">${fields
        .map((field) => {
          const ref = JSON.stringify({ form: record.key, field: field.id });
          return `<option value="${esc(ref)}" ${current?.form === record.key && current.field === field.id ? 'selected' : ''}>${esc(field.title || 'Untitled field')}</option>`;
        })
        .join('')}</optgroup>`;
    })
    .join('');
  if (!groups) {
    toast('Add a Number, Currency, Percentage or Calculation to another form before linking it.');
    return;
  }
  openModal(
    'Link a number from another form',
    `<form id="smart-reference-form"><p>Read an answer or calculated result from another form without copying or changing it.</p>
 <label>Source number<select name="reference" required><option value="">Choose a field</option>${groups}</select></label>
 <div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save link</button></div></form>`,
  );
  document.querySelector('#smart-reference-form').addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const ref = event.currentTarget.elements.reference.value;
    if (!resolveFormReference(form, ref)) {
      toast('That field is no longer available.');
      return;
    }
    if (update(ref)) closeModal();
  });
}
function openFormReference(destination, value) {
  const reference = resolveFormReference(destination, value);
  if (!reference) {
    toast('The original field is no longer available.');
    return;
  }
  plannerClick({ plannerOpen: reference.form });
}
const resolveNoteLink = (value) => resolveFormNoteLink(state.notes, value);
function chooseNoteLink({ value, update }) {
  const pages = state.notes
    .flatMap((note) => {
      const page = resolveFormNoteLink([note], note.id);
      return page ? [page] : [];
    })
    .sort((a, b) => a.title.localeCompare(b.title, 'en-GB'));
  if (!pages.length) {
    toast('Add a page in Notes & Ideas first.');
    return;
  }
  const groups = ['Note', 'Idea', 'Idea page']
    .map((kind) => {
      const matching = pages.filter((page) => page.kind === kind);
      return matching.length
        ? `<optgroup label="${kind === 'Idea page' ? 'Idea pages' : kind + 's'}">${matching.map((page) => `<option value="${esc(page.id)}" ${page.id === value ? 'selected' : ''}>${esc(page.title)}</option>`).join('')}</optgroup>`
        : '';
    })
    .join('');
  openModal(
    'Link a notebook page',
    `<form id="smart-note-link-form"><p>This stores a shortcut, not a copy. Edit the writing in the original page.</p><label>Notebook page<select name="linkedPage" required aria-label="Notebook page"><option value="">Choose a page</option>${groups}</select></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save link</button></div></form>`,
  );
  document.querySelector('#smart-note-link-form').addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const selected = event.currentTarget.elements.linkedPage.value;
    if (!resolveNoteLink(selected)) {
      toast('That notebook page is no longer available.');
      return;
    }
    if (update(selected)) closeModal();
  });
}
function openNoteLink(value) {
  const linked = resolveNoteLink(value);
  if (!linked) {
    toast('The original notebook page is no longer available.');
    return;
  }
  noteId = linked.id;
  closed = false;
  section = 'launchpad';
  ideaInboxOpen = false;
  rememberPage();
  render();
}
const noteAttachmentEntry = (id) => state.entries[`idea:${id}:attachments`];
const resolveMediaLink = (value) => resolveFormMediaLink(state.notes, noteAttachmentEntry, value);
function chooseMediaLink({ value, update }) {
  const selected = resolveMediaLink(value);
  const groups = state.notes
    .flatMap((note) => {
      const page = resolveFormNoteLink([note], note?.id);
      if (!page) return [];
      const files = readFormMediaAssets(noteAttachmentEntry(page.id));
      return files.length
        ? [
            `<optgroup label="${esc(page.title)}">${files.map((file) => `<option value="${esc(JSON.stringify({ page: page.id, asset: file.id }))}" ${selected?.page.id === page.id && selected.asset.id === file.id ? 'selected' : ''}>${esc(file.name)}</option>`).join('')}</optgroup>`,
          ]
        : [];
    })
    .join('');
  if (!groups) {
    toast('Add an image or file to a page in Notes & Ideas first.');
    return;
  }
  openModal(
    'Link an attachment',
    `<form id="smart-media-link-form"><p>Use an image or file you already attached to a notebook page. The file stays where it is; nothing is uploaded or copied.</p><label>Notebook attachment<select name="linkedMedia" required aria-label="Notebook attachment"><option value="">Choose an attachment</option>${groups}</select></label><div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save link</button></div></form>`,
  );
  document.querySelector('#smart-media-link-form').addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const ref = event.currentTarget.elements.linkedMedia.value;
    if (!resolveMediaLink(ref)) {
      toast('That attachment is no longer available.');
      return;
    }
    if (update(ref)) closeModal();
  });
}
function attachMediaLink({ update }) {
  const pages = state.notes
    .map((note) => resolveFormNoteLink([note], note?.id))
    .filter(Boolean)
    .sort((a, b) => a.title.localeCompare(b.title, 'en-GB'));
  if (!pages.length) {
    toast('Create a page in Notes & Ideas to hold the attachment first.');
    return;
  }
  const scope = KEY;
  openModal(
    'Attach a file to this form',
    `<form id="smart-media-attach-form">
  <p>Choose which Notes &amp; Ideas page will hold the file. This form links to that one copy.</p>
  <div class="form-grid"><label class="wide">Notebook page<select name="mediaOwner" required><option value="">Choose a page</option>${pages.map((page) => `<option value="${esc(page.id)}">${esc(page.kind + ' · ' + page.title)}</option>`).join('')}</select></label>
  <label class="wide">File (up to 3 MB)<input name="mediaFile" type="file" accept="${esc(noteFormAttachmentAccept)}" required></label><div class="wide">${aiPhotoButton('data-form-photo-ai')}<div class="unbound-ai-photo-staged" data-form-photo-staged hidden><img alt="Generated attachment"><span>Image ready to attach</span><button type="button" class="text-action" data-form-photo-discard>Remove image</button></div></div></div>
  <p class="error-text" data-media-attach-error role="alert"></p>
  <div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Attach and link</button></div></form>`,
  );
  const form = document.querySelector('#smart-media-attach-form'),
    input = form.elements.mediaFile;
  const stage = form.querySelector('[data-form-photo-staged]');
  let aiFile = null;
  const unstage = () => {
    aiFile = null;
    input.required = true;
    stage.hidden = true;
    stage.querySelector('img').removeAttribute('src');
  };
  input.addEventListener('change', () => {
    if (input.files.length) unstage();
  });
  form.querySelector('[data-form-photo-discard]').addEventListener('click', unstage);
  form.querySelector('[data-form-photo-ai]').addEventListener('click', () =>
    openAIPhotoSource({
      title: 'Create an image for this form',
      isActive: () =>
        form.isConnected && modal.open && KEY === scope && !accountLocked && !externalChange,
      onPhoto: ({ file, dataURL }) => {
        aiFile = file;
        input.value = '';
        input.required = false;
        stage.querySelector('img').src = dataURL;
        stage.hidden = false;
        return true;
      },
    }),
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    const file = aiFile || form.elements.mediaFile.files[0],
      pageId = form.elements.mediaOwner.value,
      error = form.querySelector('[data-media-attach-error]'),
      button = form.querySelector('[type=submit]');
    if (button.disabled) return;
    error.textContent = '';
    button.disabled = true;
    try {
      const asset = await prepareFormNoteAttachment(file);
      if (!modal.open || document.querySelector('#smart-media-attach-form') !== form) return;
      if (
        KEY !== scope ||
        accountLocked ||
        externalChange ||
        storageCorrupt ||
        !resolveFormNoteLink(state.notes, pageId)
      )
        throw Error('The selected notebook page changed. Reopen this form and choose a page.');
      const data = state.entries,
        key = `idea:${pageId}:attachments`,
        before = data[key],
        staged = stageFormNoteAttachment(before, asset);
      if (staged.added) data[key] = staged.raw;
      const ref = JSON.stringify({ page: pageId, asset: staged.id });
      if (!update(ref)) {
        if (staged.added) {
          if (before === undefined) delete data[key];
          else data[key] = before;
        }
        throw Error('The attachment could not be saved. Reopen the form and try again.');
      }
      closeModal();
      toast(
        staged.added
          ? 'Attached to the notebook page and linked here.'
          : 'Linked the existing copy from this notebook page.',
      );
    } catch (reason) {
      if (form.isConnected) error.textContent = reason.message;
    } finally {
      button.disabled = false;
    }
  });
}
function openMediaLink(value) {
  const linked = resolveMediaLink(value);
  if (!linked) {
    toast('The original attachment is no longer available.');
    return;
  }
  openNoteLink(linked.page.id);
  requestAnimationFrame(() =>
    document
      .querySelector(`[data-note-object="${CSS.escape(linked.asset.id)}"]`)
      ?.scrollIntoView({ block: 'center' }),
  );
}
const findLocalFormTask = (taskId) =>
  localTaskForFormAction(state.tasks, state.settings.taskLists, taskId);
const canCompleteLinkedTask = (taskId) => !!findLocalFormTask(taskId);
function completeLinkedFormTask(taskId) {
  const task = findLocalFormTask(taskId);
  if (!task || task.done) return null;
  return setTaskDone(task,true,dateKey(new Date()));
}
function chooseExistingFormRecord(kind, update) {
  const label = kind === 'calendar-event' ? 'Calendar event' : 'To-Do task';
  const records = () =>
    formExistingRecords(kind, {
      events: state.events,
      tasks: state.tasks,
      lists: state.settings.taskLists || [],
    });
  const initial = records();
  if (!initial.length) {
    toast(`No existing Ringbound ${label.toLowerCase()} is available to link.`);
    return;
  }
  openModal(
    `Link an existing ${label}`,
    `<form id="form-existing-record">
  <p>This links a record already in this notebook. It won’t make a copy or edit the original.</p>
  <label>Find a record<input type="search" data-existing-record-search placeholder="Search by name or date" autocomplete="off" data-no-writing-tools></label>
  <label>${label}<select name="record" required></select></label><p data-record-count role="status"></p>
  <p class="error-text" data-record-error role="alert"></p><div class="modal-footer">
  <button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="submit" class="primary">Save link</button></div></form>`,
  );
  const picker = document.querySelector('#form-existing-record'),
    query = picker.querySelector('[data-existing-record-search]'),
    select = picker.elements.record;
  const renderOptions = () => {
    const current = select.value,
      words = query.value.toLowerCase().trim().split(/\s+/),
      found = initial.filter((record) =>
        words.every((word) => (record.title + ' ' + record.date).toLowerCase().includes(word)),
      );
    select.innerHTML =
      '<option value="">Choose a record</option>' +
      found
        .slice(0, 80)
        .map(
          (record) =>
            `<option value="${esc(record.id)}">${esc([record.title, record.date, record.done ? 'Completed' : ''].filter(Boolean).join(' · '))}</option>`,
        )
        .join('');
    if (found.slice(0, 80).some((record) => record.id === current)) select.value = current;
    picker.querySelector('[data-record-count]').textContent = !found.length
      ? 'No matching records.'
      : found.length > 80
        ? `Showing 80 of ${found.length}. Search to narrow the list.`
        : `${found.length} ${found.length === 1 ? 'record' : 'records'}`;
  };
  query.addEventListener('input', renderOptions);
  renderOptions();
  picker.addEventListener('submit', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const error = picker.querySelector('[data-record-error]'),
      id = select.value;
    if (!records().some((record) => record.id === id)) {
      error.textContent = 'That record is no longer available.';
      return;
    }
    if (update(id)) {
      closeModal();
      return;
    }
    error.textContent = 'The link could not be saved. Reopen the form and try again.';
  });
}
function calendarDateReview(id, targetDate) {
  return linkedLocalDateChange(
    state.events.find((event) => event.id === id),
    targetDate,
  );
}
function taskDateReview(id, targetDate) {
  return linkedLocalTaskDateChange(findLocalFormTask(id), state.settings.taskLists, targetDate);
}
const linkedDateFormatter = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeZone: 'UTC',
});
const linkedDateLabel = (date) =>
  date ? linkedDateFormatter.format(new Date(date)) : 'No date set';
function confirmLinkedFormDate({
  kind,
  linkKey,
  source,
  id,
  targetDate,
  record,
  changed,
  previousLabel,
  nextLabel,
  detail,
  records,
  resolve,
  success,
}) {
  const before = structuredClone(record),
    scope = KEY;
  openModal(
    kind === 'task' ? 'Review task due date' : 'Review appointment date change',
    `<p><strong>${esc(record.title)}</strong></p><dl><dt>Current date</dt><dd>${esc(previousLabel)}</dd><dt>Proposed date</dt><dd>${esc(nextLabel)}</dd></dl>
  <p>${esc(detail)}</p><p id="calendar-date-review-error" class="error-text" role="alert"></p>
  <div class="modal-footer"><button type="button" class="secondary" data-action="close-modal">Cancel</button><button type="button" class="primary" id="calendar-date-review-save">Save date change</button></div>`,
  );
  document.querySelector('#calendar-date-review-save').addEventListener('click', () => {
    const error = document.querySelector('#calendar-date-review-error'),
      all = records(),
      index = all.findIndex((item) => item.id === id),
      current = all[index];
    if (
      KEY !== scope ||
      accountLocked ||
      externalChange ||
      storageCorrupt ||
      entry(source + ':' + linkKey) !== id ||
      entry(source + ':value') !== targetDate ||
      !sameNotebookValue(current, before) ||
      !resolve(id, targetDate)
    ) {
      error.textContent = `The ${kind} or form date changed. Close this review and reopen it.`;
      return;
    }
    all[index] = { ...current, ...changed };
    let saved = false;
    try {
      saved = save({ acceptRecoveryMirror: true, skipGoogleTaskSync: true }) !== false;
    } catch {}
    if (!saved) {
      all[index] = current;
      error.textContent = 'The date change could not be saved.';
      return;
    }
    closeModal();
    render();
    toast(success);
  });
}
function reviewSmartFormCalendarDate(source, id, targetDate) {
  const appointment = state.events.find((event) => event.id === id),
    shifted = linkedLocalDateChange(appointment, targetDate);
  if (!shifted) {
    toast('This appointment cannot be moved from the form. Open it in Calendar to review.');
    return;
  }
  const span = (start, end) => {
    const a = linkedDateLabel(start),
      b = linkedDateLabel(end);
    if (appointment.time && appointment.endTime)
      return a + ' ' + appointment.time + ' to ' + (a === b ? '' : b + ' ') + appointment.endTime;
    return a === b ? a : a + ' to ' + b;
  };
  confirmLinkedFormDate({
    kind: 'appointment',
    linkKey: 'calendar-event',
    source,
    id,
    targetDate,
    record: appointment,
    changed: shifted,
    previousLabel: span(
      appointment.date,
      appointment.endDate || appointment.lastDate || appointment.date,
    ),
    nextLabel: span(shifted.date, shifted.endDate),
    detail:
      'This changes only the dates of this notebook appointment. Its times and other details stay the same.',
    records: () => state.events,
    resolve: calendarDateReview,
    success: 'Appointment moved in this notebook.',
  });
}
function reviewSmartFormTaskDate(source, id, targetDate) {
  const task = findLocalFormTask(id),
    changed = linkedLocalTaskDateChange(task, state.settings.taskLists, targetDate);
  if (!changed) {
    toast('This task cannot be rescheduled from the form. Open it in To-Do to review.');
    return;
  }
  confirmLinkedFormDate({
    kind: 'task',
    linkKey: 'task',
    source,
    id,
    targetDate,
    record: task,
    changed,
    previousLabel: linkedDateLabel(task.date),
    nextLabel: linkedDateLabel(changed.date),
    detail:
      'This changes only the due date of this notebook task. Its time and other details stay the same. Google Tasks is not changed.',
    records: () => state.tasks,
    resolve: taskDateReview,
    success: 'Due date updated in this notebook.',
  });
}
const customBuilder = createPlanningBuilder({
  canRepeatRows: () => !Accounts.user || accountManager?.cloudChecked() === true,
  blocked: () => accountLocked || externalChange || storageCorrupt,
  entries: () => state.entries,
  ink: () => state.ink,
  notebookIdentity: () => KEY,
  allowFinger: fingerDrawingAllowed,
  protectInk,
  commitInk: commitProtectedInk,
  save,
  render,
  toast,
  id,
  esc,
  current: () => plannerPage,
  chooseExistingFormRecord,
  resolveBudgetLink,
  chooseBudgetLink,
  openBudgetLink,
  reviewBudgetLink,
  resolveFormReference,
  chooseFormReference,
  openFormReference,
  resolveNoteLink,
  chooseNoteLink,
  openNoteLink,
  resolveMediaLink,
  chooseMediaLink,
  attachMediaLink,
  openMediaLink,
  canCompleteLinkedTask,
  completeLinkedTask: completeLinkedFormTask,
  open: (key) => {
    plannerMode = 'custom';
    plannerPage = key;
    plannerPinned = false;
    section = 'goals';
    closed = false;
    render();
  },
  library: () => {
    plannerMode = 'custom';
    plannerPage = null;
    plannerPinned = false;
    section = 'goals';
    render();
  },
  schedule: ({ title, date: targetDate, time, source, preset }) => {
    const linked = entry(source + ':calendar-event');
    if (preset === 'review-date') {
      if (linked) reviewSmartFormCalendarDate(source, linked, targetDate);
      return;
    }
    if (linked && !findEvent(linked)) {
      toast(
        'The linked event is unavailable. Reconnect Calendar or unlink it before creating another.',
      );
      return;
    }
    eventForm(linked || null, { localByDefault: true });
    const form = document.querySelector('#event-form');
    form.dataset.planningSource = source;
    if (linked) return;
    form.querySelector('[name=title]').value = title || 'Planning deadline';
    form.querySelector('[name=date]').value = targetDate;
    form.querySelector('[name=endDate]').value = targetDate;
    if (preset === 'yearly') form.elements.repeat.value = 'yearly';
    const timing =
      formCalendarDraftTimes(targetDate, time) ||
      (preset === 'reminder' ? formCalendarDraftTimes(targetDate, '09:00') : null);
    if (timing)
      for (const [name, value] of Object.entries(timing)) form.elements[name].value = value;
    if (preset === 'reminder') form.elements.reminder.value = '1440';
  },
  linkTask: ({ title, date: targetDate, source, preset }) => {
    const linked = entry(source + ':task');
    if (preset === 'review-date') {
      if (linked) reviewSmartFormTaskDate(source, linked, targetDate);
      return;
    }
    if (linked && !state.tasks.some((t) => t.id === linked && !t.deleted)) {
      toast(
        'The linked task is unavailable. Reconnect To-Do or unlink it before creating another.',
      );
      return;
    }
    taskForm(linked || null, title || 'Planning task', { localByDefault: true });
    const form = document.querySelector('#task-form');
    form.dataset.planningSource = source;
    if (!linked && targetDate) form.querySelector('[name=date]').value = targetDate;
  },
});
const templateLibrary = createTemplateLibrary({
  entries: () => state.entries,
  save,
  render,
  id,
  esc,
  openModal,
  closeModal,
  builder: customBuilder,
  current: () => plannerPage,
  toast,
  download,
  notebookIdentity: () => KEY,
  blocked: () => accountLocked || externalChange || storageCorrupt,
});
const customTemplate = {
  id: 'custom',
  title: 'Custom planning page',
  summary: 'A page assembled from your own reusable components.',
  sections: [],
  columns: [],
  group: 'custom',
};
function plannerRecords() {
  return Object.keys(state.entries)
    .filter((k) => /^form:[a-z0-9-]+:type$/.test(k))
    .map((k) => {
      const key = k.split(':')[1],
        type = entry(k),
        template = type === 'custom' ? customTemplate : plannerTemplates.find((t) => t.id === type);
      return template
        ? {
            key,
            template,
            title: entry(`form:${key}:title`) || template.title,
            archived: entry(`form:${key}:archived`) === 'yes',
            pinned: entry(`form:${key}:pinned`) === 'yes' || !!customNavigationTab(key),
            tabHidden: customNavigationTab(key)?.hidden === true,
          }
        : null;
    })
    .filter((r) => r && entry(`form:${r.key}:deleted`) !== 'yes');
}
let emptyPackingBaselines;
function savedPlanningForms(records) {
  const fields = new Map(records.map((r) => [r.key, {}])),
    inked = new Set(),
    tabbed = new Set(
      navigationTabRecords(true)
        .filter((tab) => tab.kind === 'form')
        .map((tab) => tab.formKey),
    );
  for (const [key, value] of Object.entries(state.entries)) {
    if (!key.startsWith('form:')) continue;
    const end = key.indexOf(':', 5);
    if (end > 0) {
      const record = fields.get(key.slice(5, end));
      if (record) Object.defineProperty(record, key.slice(end + 1), { value, enumerable: true });
    }
  }
  for (const [key, value] of Object.entries(state.ink || {})) {
    if (!value || (Array.isArray(value) && !value.length)) continue;
    const match = /^(?:planner|form):([^:]+):/.exec(key);
    if (match) inked.add(match[1]);
  }
  if (records.some((record) => record.template.id === 'pack-go')) {
    emptyPackingBaselines ??= [false, true].map((legacyDefaults) => {
      const draft = {};
      PackGo.initialisePacking(draft, 'empty-preview', { legacyDefaults });
      const pairs = Object.entries(draft).map(([key, value]) => [
        key.slice('form:empty-preview:'.length),
        value,
      ]);
      return { pairs, keys: new Set(pairs.map(([key]) => key)) };
    });
    for (const record of records.filter((record) => record.template.id === 'pack-go')) {
      const items = fields.get(record.key);
      const baseline = emptyPackingBaselines.find(({ pairs }) =>
        pairs.every(([key, value]) => items[key] === value),
      );
      if (baseline)
        fields.set(
          record.key,
          Object.fromEntries(Object.entries(items).filter(([key]) => !baseline.keys.has(key))),
        );
    }
  }
  return records
    .map((record) => ({
      ...record,
      tabbed: tabbed.has(record.key),
      explicitlySaved: fields.get(record.key)?.['saved-sheet'] === 'yes',
    }))
    .filter((record) =>
      formHasSavedWork({
        record,
        fields: fields.get(record.key),
        definition: record.template.id === 'custom' ? customBuilder.get(record.key) : undefined,
        hasInk: inked.has(record.key),
        hasExternalData:
          record.template.id === 'household-budget' &&
          Object.hasOwn(state.entries, `budget:${record.key}:data`),
      }),
    );
}
function savePlanningSheet(key) {
  const record = plannerRecords().find((item) => item.key === key);
  if (!record || accountLocked || externalChange || storageCorrupt) return;
  const storedKey = `form:${record.key}:saved-sheet`;
  if (!savedPlanningForms([record]).length) {
    toast('Add a component or enter some details before saving this form.');
    return;
  }
  const keys = [storedKey, `form:${key}:custom-definition`, `form:${key}:layout-edit`],
    previous = keys.map((k) => state.entries[k]);
  if (record.template.id === 'custom' && !customBuilder.finish(key)) {
    toast('This layout cannot be changed. Its saved data is intact.');
    return;
  }
  state.entries[storedKey] = 'yes';
  if (save() === false) {
    keys.forEach((k, i) => {
      if (previous[i] === undefined) delete state.entries[k];
      else state.entries[k] = previous[i];
    });
    toast('The form could not be saved.');
    return;
  }
  render();
  toast('Form saved. Check the notebook status for cloud sync.');
}
function plannerBatchState(container) {
  const shown = [...container.querySelectorAll('[data-planner-bulk-select]')].filter(
    (field) => !field.closest('[data-planner-record]').hidden,
  );
  return { shown, selected: shown.filter((field) => field.checked) };
}
function plannerUpdateBatch(container) {
  const { shown, selected } = plannerBatchState(container);
  const all = container.querySelector('[data-planner-batch-all]');
  all.disabled = !shown.length;
  all.textContent =
    shown.length && shown.length === selected.length ? 'Clear shown selection' : 'Select all shown';
  container.querySelector(
    '[data-planner-batch-apply]:not([data-planner-batch-apply="delete-all"])',
  ).disabled = !selected.length;
  container.querySelector('[data-planner-batch-count]').textContent = `${selected.length} selected`;
}
function plannerBatchClick(button) {
  const container = button.closest('[data-planner-batch]');
  if (!container) return;
  if (button.hasAttribute('data-planner-batch-mode')) {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    button.textContent = on ? 'Done selecting' : 'Select forms';
    container
      .querySelectorAll(
        '.planner-record-select, [data-planner-batch-all], [data-planner-batch-count], [data-planner-batch-apply]:not([data-planner-batch-apply="delete-all"])',
      )
      .forEach((control) => {
        control.hidden = !on;
      });
    if (!on)
      container.querySelectorAll('[data-planner-bulk-select]').forEach((field) => {
        field.checked = false;
      });
  } else if (button.hasAttribute('data-planner-batch-all')) {
    const { shown, selected } = plannerBatchState(container);
    shown.forEach((field) => {
      field.checked = selected.length !== shown.length;
    });
  } else {
    const operation = button.dataset.plannerBatchApply;
    const fields =
      operation === 'delete-all'
        ? Array.from(container.querySelectorAll('[data-planner-bulk-select]'))
        : plannerBatchState(container).selected;
    const targets = fields.map((field) => field.dataset.plannerBulkSelect);
    changePlanningArchive(targets, operation === 'archive' ? 'archive' : 'delete', {
      all: operation === 'delete-all',
      custom: plannerMode === 'custom',
    });
  }
  plannerUpdateBatch(container);
}
function changePlanningArchive(keys, operation, { all = false, custom } = {}) {
  const failIfChanged = () => {
    if (accountLocked || externalChange || storageCorrupt)
      throw Error('Reload or recover the notebook before changing forms.');
  };
  try {
    failIfChanged();
  } catch (err) {
    toast(err.message);
    return;
  }
  const notebook = KEY;
  const list = () =>
    plannerRecords().filter(
      (record) => custom === undefined || (record.template.id === 'custom') === custom,
    );
  const isPinned = (record) =>
    record.pinned || (state.settings.customTabs || []).some((tab) => tab.formKey === record.key);
  const valid = (record) => record.archived === (operation !== 'archive');
  const selected = new Set(keys);
  const records = list().filter((record) => selected.has(record.key) && valid(record));
  if (!records.length) return;
  const pinned = new Set(records.filter(isPinned).map((record) => record.key));
  const noun = `${records.length} ${records.length === 1 ? 'form' : 'forms'}`;
  const title =
    operation === 'archive'
      ? `Archive ${noun}`
      : operation === 'delete'
        ? `Delete ${noun} from archive`
        : 'Restore form';
  const pinWarning = pinned.size
    ? ` This will remove ${pinned.size} linked notebook ${pinned.size === 1 ? 'tab' : 'tabs'}. To keep the ${pinned.size === 1 ? 'tab' : 'tabs'}, cancel and leave the associated forms unselected.`
    : '';
  const scope = custom ? 'Build Your Own' : 'My Forms';
  const description =
    operation === 'archive'
      ? `Move ${noun} to Archived forms? You can restore archived forms later.`
      : operation === 'delete'
        ? `Remove ${all ? 'all ' + noun + ' currently shown in the archive for ' + scope : noun + ' from Archived forms'}? They can’t be restored from the library. Existing notebook backups may still contain copies. Other forms and templates won’t be changed.`
        : '';
  const commit = () => {
    failIfChanged();
    if (KEY !== notebook) throw Error('The notebook changed. Reopen and review the forms again.');
    const latest = list().filter((record) => selected.has(record.key) && valid(record));
    if (
      latest.length !== records.length ||
      latest.some((record) => isPinned(record) !== pinned.has(record.key))
    )
      throw Error('The forms changed. Review the selection again.');
    const before = new Map(),
      tabs = state.settings.customTabs,
      order = state.settings.navigationOrder;
    function write(key, value) {
      if (!before.has(key)) before.set(key, state.entries[key]);
      state.entries[key] = value;
    }
    if (operation === 'delete') snapshot();
    for (const record of latest) {
      const prefix = `form:${record.key}:`;
      if (operation !== 'restore' && pinned.has(record.key)) {
        before.set(prefix + 'pinned', state.entries[prefix + 'pinned']);
        removeNavigationTab(record.key, { preserve: false });
      }
      if (operation === 'delete') {
        write(prefix + 'deleted', 'yes');
        write(prefix + 'pinned', 'no');
      } else {
        write(prefix + 'archived', operation === 'archive' ? 'yes' : 'no');
        if (operation === 'restore') write(prefix + 'saved-sheet', 'yes');
      }
    }
    if (save({ acceptRecoveryMirror: true, skipGoogleTaskSync: true }) === false) {
      for (const [key, value] of before) {
        if (value === undefined) delete state.entries[key];
        else state.entries[key] = value;
      }
      if (tabs === undefined) delete state.settings.customTabs;
      else state.settings.customTabs = tabs;
      if (order === undefined) delete state.settings.navigationOrder;
      else state.settings.navigationOrder = order;
      throw Error('The forms change could not be saved.');
    }
    if (selected.has(plannerPage)) plannerPage = null;
    render();
    if (operation !== 'restore')
      document.querySelector('[data-planner-archive-list]')?.setAttribute('open', '');
    toast(
      operation === 'archive'
        ? `Archived ${noun}.`
        : operation === 'delete'
          ? `Removed ${noun} from the archive.`
          : 'Form restored.',
    );
  };
  if (operation === 'restore') {
    try {
      commit();
    } catch (err) {
      toast(err.message);
    }
    return;
  }
  confirmAction(title + '?', description + pinWarning, commit, title);
}
function deletePlanningSheet(key) {
  const record = plannerRecords().find((item) => item.key === key);
  if (!record) {
    toast('This form is already gone.');
    render();
    return;
  }
  if (accountLocked || externalChange || storageCorrupt) {
    toast(
      externalChange
        ? 'This notebook changed in another tab. Reload before deleting the form.'
        : storageCorrupt
          ? 'Recover the notebook before deleting this form.'
          : 'Reopen your notebook before deleting this form.',
    );
    return;
  }
  const notebook = KEY,
    pinned = navigationTabRecords(true).some((tab) => tab.formKey === record.key) || record.pinned;
  const saved = entry(`form:${key}:saved-sheet`) === 'yes';
  const label = pinned
    ? 'This form is on a notebook tab. Deleting it will also remove that tab. To keep your form, cancel and remove only the tab. '
    : saved
      ? 'This is a form you explicitly saved. '
      : '';
  confirmAction(
    'Delete form?',
    label +
      `Delete “${record.title}” from your forms? The reusable template and other sheets are not affected.`,
    () => {
      if (!plannerRecords().some((item) => item.key === key)) return;
      if (KEY !== notebook || accountLocked || externalChange || storageCorrupt)
        throw Error('The notebook changed. Reopen it before deleting this form.');
      if (!pinned && navigationTabRecords(true).some((tab) => tab.formKey === key))
        throw Error('The form was pinned elsewhere. Reopen the confirmation to review its tab.');
      const deletedKey = `form:${key}:deleted`,
        pinKey = `form:${key}:pinned`,
        before = [
          state.entries[deletedKey],
          state.entries[pinKey],
          state.settings.customTabs,
          state.settings.navigationOrder,
        ];
      snapshot();
      if (pinned) removeNavigationTab(key, { preserve: false });
      state.entries[deletedKey] = 'yes';
      state.entries[pinKey] = 'no';
      if (save({ acceptRecoveryMirror: true, skipGoogleTaskSync: true }) === false) {
        for (const [object, name, value] of [
          [state.entries, deletedKey, before[0]],
          [state.entries, pinKey, before[1]],
          [state.settings, 'customTabs', before[2]],
          [state.settings, 'navigationOrder', before[3]],
        ]) {
          if (value === undefined) delete object[name];
          else object[name] = value;
        }
        throw Error('The deletion could not be saved.');
      }
      if (plannerPage === key) plannerPage = null;
      render();
      toast('Form removed from My Forms.');
    },
    'Delete form',
  );
}
const SURVEY_NAV_ID = 'tool:surveys';
const PLANNER_TOOL_TABS = {
  'reading-room':{label:'Reading Room',tone:'copper',icon:'star'},
  meditation: {label:'Meditation',tone:'sage',icon:'star'},
  nightfall: {label:'Nightfall',tone:'ink',icon:'star'},
  diary: { label: 'Diary', tone: 'copper', icon: 'check' },
  savings: { label: 'Savings Finder', tone: 'sage', icon: 'budget' },
  diy: { label: 'DIY Workshop', tone: 'copper', icon: 'home' },
  verdant: { label: 'Plant by Plant', tone: 'sage', icon: 'home' },
  learning: { label: 'Flashcard Studio', tone: 'ink', icon: 'star' },
  travel: { label: 'Travel Planner', tone: 'ink', icon: 'travel' },
  meals: { label: 'Meal & Recipe Planner', tone: 'sage', icon: 'check' },
  shopping: { label: 'Shopping List', tone: 'sage', icon: 'check' },
  'pack-go': { label: 'Packing List', tone: 'ink', icon: 'check', template: 'pack-go' },
  'moving-planner': {
    label: 'Moving Planner',
    tone: 'copper',
    icon: 'home',
    template: 'moving-planner',
  },
  gym: { label: 'Gym Workout Planner', tone: 'slate', icon: 'check', template: 'gym' },
  'household-budget': {
    label: 'Budget Planner',
    tone: 'sage',
    icon: 'budget',
    template: 'household-budget',
  },
};
function preferredToolRecord(type, pinnedOnly = false) {
  const records = plannerRecords().filter(
    (r) => !r.archived && r.template.id === type && (!pinnedOnly || r.pinned),
  );
  const accessed = (r) => entry(`form:${r.key}:accessed`) || entry(`form:${r.key}:edited`) || '';
  const populated = (r) =>
    type === 'household-budget' && state.entries['budget:' + r.key + ':data'] != null;
  return records.sort(
    (a, b) =>
      Number(populated(b)) - Number(populated(a)) ||
      Number(b.pinned) - Number(a.pinned) ||
      accessed(b).localeCompare(accessed(a)),
  )[0];
}
function isCurrentToolTab(tool) {
  const template = PLANNER_TOOL_TABS[tool]?.template;
  return (
    section === 'goals' &&
    (plannerMode === tool || (template && preferredToolRecord(template)?.key === plannerPage))
  );
}
function catalogueToolPin(id, label) {
  if (!Object.hasOwn(PLANNER_TOOL_TABS, id)) return '';
  const existing =
    PLANNER_TOOL_TABS[id].template && !plannerToolTabState(id) && preferredToolRecord(id, true);
  return existing
    ? pinTabButton({
        attrs: `data-planner-pin="${esc(existing.key)}"`,
        pinned: !existing.tabHidden,
        hidden: existing.tabHidden,
        label: esc(label),
      })
    : toolTabPin(id, true);
}
const plannerToolTabState = (tool) => state.settings?.plannerToolTabs?.[tool];
function plannerHeaderPin() {
  if (Object.hasOwn(PLANNER_TOOL_TABS, plannerMode)) return toolTabPin(plannerMode);
  const record = plannerRecords().find((item) => item.key === plannerPage && !item.archived);
  const tool = record?.template.id;
  if (
    tool &&
    PLANNER_TOOL_TABS[tool]?.template &&
    !record.pinned &&
    plannerToolTabState(tool) &&
    preferredToolRecord(tool)?.key === record.key
  )
    return toolTabPin(tool);
  return record
    ? pinTabButton({
        attrs: `data-planner-pin="${esc(record.key)}"`,
        pinned: record.pinned && !record.tabHidden,
        hidden: record.tabHidden,
      })
    : '';
}
function toolTabPin(tool, withLabel = false) {
  const survey = tool === 'surveys',
    pref = survey ? state.settings?.surveyTab : plannerToolTabState(tool),
    visible = pref === 'visible';
  const attrs = survey
    ? `data-survey-tab-pref="${visible ? 'removed' : 'visible'}"`
    : `data-tool-tab-pref="${visible ? 'removed' : 'visible'}" data-pin-tool="${tool}"`;
  return pinTabButton({
    attrs,
    pinned: visible,
    hidden: pref === 'hidden',
    label: withLabel ? (survey ? 'Surveys' : PLANNER_TOOL_TABS[tool].label) : '',
  });
}
function revealNotebookTab(id) {
  const rail = document.querySelector('.section-tabs');
  const tab = [...(rail?.querySelectorAll('[data-nav-tab-id]') || [])].find(
    (button) => button.dataset.navTabId === id,
  );
  if (!rail || !tab) return;
  const frame = rail.getBoundingClientRect(),
    bounds = tab.getBoundingClientRect();
  const right = frame.right;
  if (bounds.right > right) rail.scrollLeft += Math.ceil(bounds.right - right + 8);
  else if (bounds.left < frame.left) rail.scrollLeft -= Math.ceil(frame.left - bounds.left + 8);
}
function changedTabOrder(tabId, show) {
  const order = navigationOrder();
  if (!show) return order.filter((id) => id !== tabId);
  return order.includes(tabId) ? order : [...order, tabId];
}
async function saveTabChange(settings, entries = {}) {
  if (accountLocked || storageCorrupt || externalChange) {
    toast('Your notebook needs attention before this tab can change.');
    return false;
  }
  if (pendingNotebookPatch) {
    toast('A notebook change is still saving. Try the tab again in a moment.');
    return false;
  }
  const ok = await saveNotebookPatch(entries, settings);
  if (!ok) toast('Could not save the tab. Your notebook content is unchanged.');
  return ok;
}
async function updatePlannerToolTab(tool, next) {
  if (!Object.hasOwn(PLANNER_TOOL_TABS, tool) || !['visible', 'hidden', 'removed'].includes(next))
    return;
  const prefs = { ...state.settings.plannerToolTabs };
  if (next === 'removed') delete prefs[tool];
  else prefs[tool] = next;
  if (
    !(await saveTabChange({
      plannerToolTabs: prefs,
      navigationOrder: changedTabOrder('tool:' + tool, next !== 'removed'),
    }))
  )
    return;
  const wasOpen = modal.open;
  render();
  if (wasOpen) {
    manageNavigationTabs();
    document.querySelector(`[data-pin-tool="${tool}"]`)?.focus({ preventScroll: true });
  } else {
    document
      .querySelector(
        `.planner-tool-tile [data-pin-tool="${tool}"],.book-head [data-pin-tool="${tool}"]`,
      )
      ?.focus({ preventScroll: true });
    if (next === 'visible') revealNotebookTab('tool:' + tool);
  }
  toast(
    next === 'removed'
      ? 'Tab unpinned. Your planner is unchanged.'
      : next === 'hidden'
        ? 'Tab hidden. Your planner is unchanged.'
        : 'Pinned to notebook tabs.',
  );
}
const BUILTIN_NAV_TABS = [
  { id: 'calendar', label: 'Calendar', kind: 'builtin' },
  { id: 'goals', label: 'Planning Tools', kind: 'builtin' },
  { id: 'tasks', label: 'To do', kind: 'builtin' },
  { id: 'launchpad', label: 'Notes & Ideas', kind: 'builtin' },
];
const NAV_TAB_COLOURS = {
  sage: 'Sage',
  ink: 'Blue',
  plum: 'Plum',
  rose: 'Rose',
  copper: 'Copper',
  slate: 'Slate',
};
const NAV_TAB_ICONS = {
  budget: { label: 'Money', glyph: '£' },
  check: { label: 'Checklist', glyph: '✓' },
  note: { label: 'Note', glyph: '✎' },
  calendar: { label: 'Calendar', glyph: '▦' },
  home: { label: 'Home', glyph: '⌂' },
  travel: { label: 'Travel', glyph: '✈' },
  star: { label: 'Star', glyph: '★' },
};
function pinnedTabCaption(tab) {
  return `${Object.hasOwn(NAV_TAB_ICONS, tab.icon) ? `<span class="pinned-tab-icon" aria-hidden="true">${NAV_TAB_ICONS[tab.icon].glyph}</span>` : ''}<span class="pinned-tab-title">${esc(tab.label)}</span>`;
}
function navigationTabRecords(includeHidden = false) {
  state.settings ??= {};
  const records = plannerRecords(),
    byForm = new Map(records.filter((r) => !r.archived).map((r) => [r.key, r])),
    custom = Array.isArray(state.settings.customTabs) ? state.settings.customTabs : [],
    seen = new Set(),
    available = [...BUILTIN_NAV_TABS];
  for (const tab of custom) {
    const record = byForm.get(tab?.formKey);
    if (!record || seen.has(record.key)) continue;
    const id = 'form:' + record.key;
    seen.add(record.key);
    available.push({
      id,
      formKey: record.key,
      label: String(tab.label || record.title).trim() || record.title,
      kind: 'form',
      title: record.title,
      hidden: tab.hidden === true,
      icon: Object.hasOwn(NAV_TAB_ICONS, tab.icon) ? tab.icon : '',
      tone: Object.hasOwn(NAV_TAB_COLOURS, tab.tone) ? tab.tone : '',
    });
  }
  // Older notebooks represented pinned forms with form:*:pinned entries. Keep
  // those tabs visible and migrate them to the managed representation on the
  // next explicit pin/unpin action, without changing their saved form data.
  for (const record of records.filter((r) => r.pinned && !r.archived)) {
    if (seen.has(record.key)) continue;
    seen.add(record.key);
    available.push({
      id: 'form:' + record.key,
      formKey: record.key,
      label: record.title,
      kind: 'form',
      title: record.title,
      legacy: true,
    });
  }
  for (const [tool, def] of Object.entries(PLANNER_TOOL_TABS)) {
    const pref = plannerToolTabState(tool);
    if (['visible', 'hidden'].includes(pref))
      available.push({ id: 'tool:' + tool, kind: 'tool', tool, ...def, hidden: pref === 'hidden' });
  }
  if (['visible', 'hidden'].includes(state.settings.surveyTab))
    available.push({
      id: SURVEY_NAV_ID,
      label: 'Surveys',
      kind: 'survey',
      hidden: state.settings.surveyTab === 'hidden',
    });
  const order = Array.isArray(state.settings.navigationOrder) ? state.settings.navigationOrder : [],
    byId = new Map(available.map((tab) => [tab.id, tab]));
  return [...order, ...available.map((tab) => tab.id)]
    .filter((id, index, list) => byId.has(id) && list.indexOf(id) === index)
    .map((id) => byId.get(id))
    .filter((tab) => includeHidden || !tab.hidden);
}
function navigationTabGrip() {
  return '<span class="section-tab-grip" data-notebook-tab-grip aria-hidden="true" title="Drag to move this tab"></span>';
}
function navigationOrder() {
  return navigationTabRecords(true).map((tab) => tab.id);
}
function saveNavigationOrder(order) {
  state.settings.navigationOrder = [...new Set(order.filter(Boolean))];
  save();
}
function customNavigationTab(formKey) {
  return (Array.isArray(state.settings?.customTabs) ? state.settings.customTabs : []).find(
    (tab) => tab?.formKey === formKey,
  );
}
function addNavigationTab(formKey, label) {
  state.settings ??= {};
  const record = plannerRecords().find((item) => item.key === formKey);
  if (!record) return;
  state.settings.customTabs = Array.isArray(state.settings.customTabs)
    ? state.settings.customTabs
    : [];
  const existing = customNavigationTab(formKey),
    tabId = 'form:' + formKey;
  if (existing) existing.label = String(label || record.title).trim() || record.title;
  else
    state.settings.customTabs.push({
      id: id(),
      formKey,
      label: String(label || record.title).trim() || record.title,
    });
  const order = navigationOrder();
  if (!order.includes(tabId)) order.push(tabId);
  state.settings.navigationOrder = order;
  state.entries[`form:${formKey}:pinned`] = 'yes';
  state.entries[`form:${formKey}:archived`] = 'no';
}
function removeNavigationTab(formKey, { preserve = true } = {}) {
  state.settings ??= {};
  state.settings.customTabs = (state.settings.customTabs || []).filter(
    (tab) => tab.formKey !== formKey,
  );
  state.settings.navigationOrder = navigationOrder().filter((tabId) => tabId !== 'form:' + formKey);
  state.entries[`form:${formKey}:pinned`] = 'no';
  if (preserve) state.entries[`form:${formKey}:saved-sheet`] = 'yes';
}
function moveNavigationTab(tabId, delta) {
  const order = navigationOrder(),
    index = order.indexOf(tabId),
    target = index + delta;
  if (index < 0 || target < 0 || target >= order.length) return;
  [order[index], order[target]] = [order[target], order[index]];
  saveNavigationOrder(order);
  render();
}
function setNavigationTabHidden(formKey, hidden) {
  const record = plannerRecords().find(
    (item) => item.key === formKey && item.pinned && !item.archived,
  );
  if (!record) return;
  if (!customNavigationTab(formKey)) addNavigationTab(formKey, record.title);
  const tab = customNavigationTab(formKey);
  if (!tab) return;
  if (hidden) tab.hidden = true;
  else delete tab.hidden;
  const wasOpen = modal.open;
  save();
  render();
  if (wasOpen) manageNavigationTabs();
  document.querySelector(`[data-nav-hide="${formKey}"]`)?.focus();
  toast(hidden ? 'Tab hidden. You can restore it in Notebook tabs.' : 'Tab restored.');
}
async function updateSurveyTab(next) {
  if (!['visible', 'hidden', 'removed'].includes(next)) return;
  if (
    !(await saveTabChange({
      surveyTab: next === 'removed' ? undefined : next,
      navigationOrder: changedTabOrder(SURVEY_NAV_ID, next !== 'removed'),
    }))
  )
    return;
  const wasOpen = modal.open;
  render();
  if (wasOpen) {
    manageNavigationTabs();
    document.querySelector('[data-survey-tab-pref]')?.focus();
  } else if (next === 'visible') revealNotebookTab(SURVEY_NAV_ID);
  toast(
    next === 'visible'
      ? 'Surveys is available on your notebook tabs.'
      : next === 'hidden'
        ? 'Surveys tab hidden. Your surveys are unchanged.'
        : 'Tab removed. Your surveys are unchanged.',
  );
}
const managerIconPaths = {
  calendar: 'M4 6h16v14H4zM4 10h16M8 4v4m8-4v4m-7 6h2m2 0h2m-6 3h2',
  goals: 'M12 3v18m-8-9h16m-5-5 3-3m-12 12 3-3m-3-9 3 3m6 6 3 3',
  tasks: 'M4 5h16v14H4zM8 12l2 2 5-5',
  launchpad: 'M5 4h12v16H5zM8 8h6m-6 4h6m-6 4h3',
  survey: 'M5 19V9m5 10V5m5 14v-7m4 7H4',
  tab: 'M5 7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12l-7-4-7 4Z',
  grip: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  up: 'm6 14 6-6 6 6',
  down: 'm6 10 6 6 6-6',
  options: 'M5 12h.01M12 12h.01M19 12h.01',
  manageTabs: 'M3 17V6a2 2 0 0 1 2-2h6l2 3h4a2 2 0 0 1 2 2v2M5 20h15a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-6l-2-3H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2ZM16 14v4m-2-2h4',
};
const managerIcon = (key) =>
  `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="${key === 'grip' || key === 'options' ? 3.3 : 1.65}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${managerIconPaths[key] || managerIconPaths.tab}"/></svg>`;
function manageNavigationTabs() {
  const tabs = navigationTabRecords(true),
    shown = tabs.filter((tab) => !tab.hidden).length;
  const options = (values, current, blank) =>
    `<option value="">${blank}</option>${Object.entries(values)
      .map(
        ([key, label]) =>
          `<option value="${key}" ${key === current ? 'selected' : ''}>${esc(label)}</option>`,
      )
      .join('')}`;
  const iconLabels = Object.fromEntries(
    Object.entries(NAV_TAB_ICONS).map(([id, icon]) => [id, `${icon.glyph} ${icon.label}`]),
  );
  const tones = { calendar: 'ink', goals: 'sage', tasks: 'copper', launchpad: 'plum' };
  const tabFields = (tab) => `<div class="navigation-tab-fields">
  <label>Name<input type="text" data-nav-label="${esc(tab.formKey)}" value="${esc(tab.label)}" maxlength="60"></label>
  <label>Icon<select aria-label="Icon" data-nav-icon="${esc(tab.formKey)}">${options(iconLabels, tab.icon, 'None')}</select></label>
  <label>Colour<select aria-label="Colour" data-nav-tone="${esc(tab.formKey)}">${options(NAV_TAB_COLOURS, tab.tone, 'Automatic')}</select></label></div>`;
  const detailActions = (tab) => {
    const toggle = tab.hidden ? 'Restore tab' : 'Hide tab';
    const hide =
      tab.kind === 'form'
        ? `data-nav-hide="${esc(tab.formKey)}" data-hidden="${tab.hidden === true}"`
        : tab.kind === 'survey'
          ? `data-survey-tab-pref="${tab.hidden ? 'visible' : 'hidden'}"`
          : `data-pin-tool="${esc(tab.tool)}" data-tool-tab-pref="${tab.hidden ? 'visible' : 'hidden'}"`;
    const remove =
      tab.kind === 'form'
        ? `data-nav-remove="${esc(tab.formKey)}"`
        : tab.kind === 'survey'
          ? 'data-survey-tab-pref="removed"'
          : `data-pin-tool="${esc(tab.tool)}" data-tool-tab-pref="removed"`;
    return `<div class="nt-detail-actions"><button type="button" class="secondary" ${hide}>${toggle}</button>${pinTabButton({ attrs: remove, pinned: true, label: esc(tab.label) })}</div>`;
  };
  const rows = tabs
    .map((tab, index) => {
      const details = tab.kind !== 'builtin',
        label = esc(tab.label),
        panel = 'nt-options-' + index,
        tone = tab.tone || tones[tab.id] || (tab.kind === 'survey' ? 'copper' : 'slate');
      const glyph = NAV_TAB_ICONS[tab.icon]?.glyph;
      return `<div class="navigation-tab-manager-row" data-nav-manager-id="${esc(tab.id)}" data-manager-tone="${tone}" ${tab.hidden ? 'data-manager-hidden' : ''}>
   <span class="navigation-tab-drag" aria-hidden="true" data-nav-manager-drag="${esc(tab.id)}" title="Drag to reorder">${managerIcon('grip')}</span>
   <span class="nt-row-icon" aria-hidden="true">${glyph ? esc(glyph) : managerIcon(tab.kind === 'survey' ? 'survey' : tab.id)}</span>
   <div class="nt-row-title"><strong data-nt-label>${label}</strong>${tab.hidden ? '<small class="navigation-tab-hidden-tag">Hidden</small>' : ''}</div>
   <div class="nt-row-actions">
    <button type="button" data-nav-move="-1" data-nav-id="${esc(tab.id)}" ${index === 0 ? 'disabled' : ''} title="Move earlier" aria-label="Move ${label} earlier">${managerIcon('up')}</button>
    <button type="button" data-nav-move="1" data-nav-id="${esc(tab.id)}" ${index === tabs.length - 1 ? 'disabled' : ''} title="Move later" aria-label="Move ${label} later">${managerIcon('down')}</button>
    ${details ? `<button type="button" data-nt-options aria-controls="${panel}" aria-expanded="false" title="Tab options" aria-label="Options for ${label}">${managerIcon('options')}</button>` : ''}
   </div>
   ${details ? `<div id="${panel}" class="nt-option-panel" hidden>${tab.kind === 'form' ? tabFields(tab) : ''}${detailActions(tab)}</div>` : ''}
  </div>`;
    })
    .join('');
  openModal(
    'Notebook tabs',
    `<div class="nt-panel"><div class="nt-intro"><span class="nt-hero-icon">${managerIcon('tab')}</span><div><small>RINGBOUND NOTEBOOK</small><strong>Your tab order</strong><p>Drag a grip or use the arrows to reorder.</p></div><span class="nt-count">${shown} shown</span></div>
 ${!tabs.some((tab) => tab.kind === 'survey') ? `<div class="nt-survey"><span class="nt-row-icon" aria-hidden="true">${managerIcon('survey')}</span><span><strong>Survey Studio</strong><small>Add a shortcut to your surveys</small></span>${toolTabPin('surveys', true)}</div>` : ''}
 <div class="navigation-tab-manager">${rows}</div>
 <div class="nt-footer"><span>Hiding a tab keeps your work.</span><button type="button" class="primary" data-action="close-modal">Done</button></div></div>`,
  );
}
document.addEventListener('click', (event) => {
  const button = event.target.closest?.('[data-nt-options]');
  if (!button) return;
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  if (!panel) return;
  panel.hidden = !panel.hidden;
  button.setAttribute('aria-expanded', String(!panel.hidden));
});
const notebookTabSelector = '.section-tabs [data-nav-tab-id]';
let notebookTabDrag = null,
  touchNotebookTabDrag = null;
function clearNotebookTabDrop(drag) {
  if (drag?.target) delete drag.target.dataset.tabDrop;
  if (drag) drag.target = null;
}
function notebookTabDrop(drag, target, x) {
  clearNotebookTabDrop(drag);
  if (!target || target === drag.source || !drag.source.isConnected) return;
  const rect = target.getBoundingClientRect();
  drag.target = target;
  drag.side = x < rect.left + rect.width / 2 ? 'before' : 'after';
  target.dataset.tabDrop = drag.side;
}
function reorderNotebookTab(fromId, toId, side, keyboard = false) {
  if (accountLocked || storageCorrupt || externalChange || modal.open) return;
  const order = navigationOrder(),
    from = order.indexOf(fromId),
    to = order.indexOf(toId);
  if (from < 0 || to < 0 || from === to) return;
  const index = to - Number(from < to) + Number(side === 'after');
  if (from === index) return;
  const previous = state.settings.navigationOrder;
  order.splice(from, 1);
  order.splice(index, 0, fromId);
  state.settings.navigationOrder = order;
  if (save() === false) {
    if (previous === undefined) delete state.settings.navigationOrder;
    else state.settings.navigationOrder = previous;
    return;
  }
  render();
  const moved = document.querySelector(
    `${notebookTabSelector}[data-nav-tab-id="${CSS.escape(fromId)}"]`,
  );
  if (keyboard) moved?.focus({ preventScroll: true });
  moved?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  if (keyboard) toast('Tab moved.');
}
document.addEventListener('dragstart', (event) => {
  const tab = event.target.closest?.(notebookTabSelector);
  if (!tab || touchNotebookTabDrag || !event.dataTransfer) return;
  notebookTabDrag = { source: tab, target: null };
  event.dataTransfer.setData('text/plain', tab.dataset.navTabId);
  event.dataTransfer.effectAllowed = 'move';
});
document.addEventListener('dragover', (event) => {
  if (!notebookTabDrag) return;
  const tab = event.target.closest?.(notebookTabSelector);
  if (tab) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }
  notebookTabDrop(notebookTabDrag, tab, event.clientX);
});
document.addEventListener('drop', (event) => {
  const drag = notebookTabDrag;
  notebookTabDrag = null;
  if (!drag) return;
  const target = event.target.closest?.(notebookTabSelector);
  notebookTabDrop(drag, target, event.clientX);
  clearNotebookTabDrop(drag);
  if (!target || target === drag.source) return;
  event.preventDefault();
  reorderNotebookTab(drag.source.dataset.navTabId, target.dataset.navTabId, drag.side);
});
document.addEventListener('dragend', () => {
  clearNotebookTabDrop(notebookTabDrag);
  notebookTabDrag = null;
});
document.addEventListener('pointerdown', (event) => {
  const grip = event.target.closest?.('[data-notebook-tab-grip]'),
    source = grip?.closest(notebookTabSelector);
  if (
    !source ||
    event.pointerType === 'mouse' ||
    !event.isPrimary ||
    event.button !== 0 ||
    touchNotebookTabDrag
  )
    return;
  event.preventDefault();
  grip.setPointerCapture(event.pointerId);
  touchNotebookTabDrag = { grip, source, pointer: event.pointerId, x: event.clientX, target: null };
});
document.addEventListener('pointermove', (event) => {
  const drag = touchNotebookTabDrag;
  if (drag?.pointer !== event.pointerId || (!drag.target && Math.abs(event.clientX - drag.x) < 6))
    return;
  drag.source.dataset.tabDragging = 'true';
  const target = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest(notebookTabSelector);
  notebookTabDrop(drag, target, event.clientX);
});
function finishNotebookTabDrag(event) {
  const drag = touchNotebookTabDrag;
  if (drag?.pointer !== event.pointerId) return;
  touchNotebookTabDrag = null;
  delete drag.source.dataset.tabDragging;
  const target = drag.target,
    side = drag.side;
  clearNotebookTabDrop(drag);
  if (drag.grip.hasPointerCapture(event.pointerId))
    drag.grip.releasePointerCapture(event.pointerId);
  if (event.type === 'pointerup' && target && drag.source.isConnected)
    reorderNotebookTab(drag.source.dataset.navTabId, target.dataset.navTabId, side);
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  document.addEventListener(type, finishNotebookTabDrag);
document.addEventListener(
  'click',
  (event) => {
    if (event.target.closest?.('[data-notebook-tab-grip]')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true,
);
document.addEventListener('keydown', (event) => {
  const tab = event.target.closest?.(notebookTabSelector);
  if (
    !tab ||
    !event.altKey ||
    !event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    !['ArrowLeft', 'ArrowRight'].includes(event.key)
  )
    return;
  event.preventDefault();
  const direction = event.key === 'ArrowLeft' ? -1 : 1,
    list = [...tab.parentElement.querySelectorAll('[data-nav-tab-id]')],
    target = list[list.indexOf(tab) + direction];
  if (target)
    reorderNotebookTab(
      tab.dataset.navTabId,
      target.dataset.navTabId,
      direction < 0 ? 'before' : 'after',
      true,
    );
});
let tabManagerDrag = null;
document.addEventListener('pointerdown', (event) => {
  const grip = event.target.closest?.('[data-nav-manager-drag]');
  if (!grip || !event.isPrimary || event.button !== 0 || tabManagerDrag) return;
  tabManagerDrag = {
    grip,
    pointer: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    target: null,
    side: null,
  };
  event.preventDefault();
  grip.setPointerCapture(event.pointerId);
});
document.addEventListener('pointermove', (event) => {
  const drag = tabManagerDrag;
  if (drag?.pointer !== event.pointerId) return;
  if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 6 && !drag.target) return;
  if (drag.target) delete drag.target.dataset.navDrop;
  const row = document
    .elementFromPoint(event.clientX, event.clientY)
    ?.closest('[data-nav-manager-id]');
  drag.target = row && row !== drag.grip.closest('[data-nav-manager-id]') ? row : null;
  if (!drag.target) return;
  const rect = row.getBoundingClientRect();
  drag.side = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
  row.dataset.navDrop = drag.side;
});
function finishTabManagerDrag(event) {
  const drag = tabManagerDrag;
  if (drag?.pointer !== event.pointerId) return;
  tabManagerDrag = null;
  if (drag.target) delete drag.target.dataset.navDrop;
  if (drag.grip.hasPointerCapture(event.pointerId))
    drag.grip.releasePointerCapture(event.pointerId);
  if (event.type !== 'pointerup' || !drag.target || !drag.grip.isConnected) return;
  const order = navigationOrder(),
    tabId = drag.grip.dataset.navManagerDrag,
    from = order.indexOf(tabId),
    to = order.indexOf(drag.target.dataset.navManagerId);
  if (from < 0 || to < 0) return;
  const index = to - Number(from < to) + Number(drag.side === 'after');
  if (index === from) return;
  order.splice(from, 1);
  order.splice(index, 0, tabId);
  saveNavigationOrder(order);
  render();
  manageNavigationTabs();
}
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  document.addEventListener(type, finishTabManagerDrag);
document.addEventListener('change', (event) => {
  const field = event.target.closest?.('[data-nav-label], [data-nav-tone], [data-nav-icon]');
  if (!field) return;
  const formKey = field.dataset.navLabel || field.dataset.navTone || field.dataset.navIcon;
  const record = plannerRecords().find(
    (item) => item.key === formKey && item.pinned && !item.archived,
  );
  if (!record) return;
  if (!customNavigationTab(formKey)) addNavigationTab(formKey, record.title);
  const tab = customNavigationTab(formKey);
  if (!tab) return;
  if (field.dataset.navLabel) {
    tab.label = field.value.trim().slice(0, 60) || record.title;
    field.value = tab.label;
    const row = field.closest('[data-nav-manager-id]');
    const label = row?.querySelector('[data-nt-label]');
    if (label) label.textContent = tab.label;
    row?.querySelector('[data-nt-options]')?.setAttribute('aria-label', 'Options for ' + tab.label);
    for (const [i, button] of [...(row?.querySelectorAll('[data-nav-move]') || [])].entries())
      button.setAttribute('aria-label', `Move ${tab.label} ${i === 0 ? 'earlier' : 'later'}`);
  } else if (field.dataset.navTone) {
    if (Object.hasOwn(NAV_TAB_COLOURS, field.value)) tab.tone = field.value;
    else delete tab.tone;
  } else if (field.dataset.navIcon) {
    if (Object.hasOwn(NAV_TAB_ICONS, field.value)) tab.icon = field.value;
    else delete tab.icon;
  }
  const manager = field.closest('[data-nav-manager-id]');
  if (manager && field.dataset.navTone) manager.dataset.managerTone = tab.tone || 'slate';
  if (manager && field.dataset.navIcon) {
    const badge = manager.querySelector('.nt-row-icon');
    if (badge) {
      const glyph = NAV_TAB_ICONS[tab.icon]?.glyph;
      if (glyph) badge.textContent = glyph;
      else badge.innerHTML = managerIcon('tab');
    }
  }
  const button = document.querySelector(`.section-tabs [data-nav-tab-id="form:${formKey}"]`);
  if (button) {
    button.innerHTML = pinnedTabCaption(tab) + navigationTabGrip();
    if (tab.tone) button.dataset.tabTone = tab.tone;
    else delete button.dataset.tabTone;
  }
  save();
});
document.addEventListener('click', (event) => {
  const button = event.target.closest?.('button');
  if (!button) return;
  if (button.dataset.action === 'open-survey-studio') {
    event.preventDefault();
    location.assign('./surveys.html');
    return;
  }
  if (button.dataset.toolTabPref) {
    event.preventDefault();
    updatePlannerToolTab(button.dataset.pinTool, button.dataset.toolTabPref);
    return;
  }
  if (button.dataset.surveyTabPref) {
    event.preventDefault();
    updateSurveyTab(button.dataset.surveyTabPref);
    return;
  }
  if (button.dataset.action === 'manage-tabs') {
    event.preventDefault();
    manageNavigationTabs();
    return;
  }
  if (button.dataset.navMove) {
    event.preventDefault();
    moveNavigationTab(button.dataset.navId, Number(button.dataset.navMove));
    manageNavigationTabs();
    return;
  }
  if (button.dataset.navHide) {
    event.preventDefault();
    setNavigationTabHidden(button.dataset.navHide, button.dataset.hidden !== 'true');
    return;
  }
  if (button.dataset.navRemove) {
    event.preventDefault();
    removeNavigationTab(button.dataset.navRemove);
    save();
    closeModal();
    render();
    toast('Tab removed. The form and its writing are still saved.');
  }
});
function deleteFormButton(key) {
  return `<button type="button" class="secondary form-secondary-action" data-planner-save="${esc(key)}">Save form</button><button type="button" class="form-delete" data-planner-delete="${esc(key)}" aria-label="Delete form" title="Delete form"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/></svg><span class="form-delete-label">Delete</span></button>`;
}
function plannerKey(field) {
  return `form:${plannerPage}:${field}`;
}
function plannerTitle() {
  if (plannerMode === 'shopping') return 'Shopping List';
  if (Object.hasOwn(PLANNER_TOOL_TABS, plannerMode)) return PLANNER_TOOL_TABS[plannerMode].label;
  if (plannerPage === 'legacy') return 'Your existing goals';
  const r = plannerRecords().find((r) => r.key === plannerPage);
  return r
    ? r.title
    : plannerPinned
      ? 'My forms'
      : plannerMode === 'custom'
        ? 'Build Your Own'
        : plannerMode === 'forms'
          ? 'Planning Tools'
          : 'Planning Tools';
}
function plannerField(field, label, type = 'text') {
  const k = plannerKey(field),
    defaultTitle = field === 'title' && entry(k) === 'My Planning Page';
  return `<label class="planner-label">${esc(label)}<input type="${type}" data-entry="${k}" ${defaultTitle ? 'data-select-default-title="true"' : ''} ${type==='text'?'':'data-no-writing-tools'} data-no-quick-delete aria-label="${esc(label)}" value="${esc(entry(k))}"></label>`;
}
const gym = Gym.createGymController({
  entries: () => state.entries,
  form: () => plannerPage,
  esc,
  save,
  render,
  id,
  openModal,
  closeModal,
  toast,
  confirmAction,
  snapshot,
  download,
  select: (key) => {
    plannerPage = key;
  },
  fileInput: () => document.querySelector('#gym-routine-file'),
});
document.addEventListener('change', async (e) => {
  if (e.target.id === 'gym-routine-file') {
    try {
      await gym.importFile(e.target.files[0]);
    } catch (err) {
      toast(err.message);
    }
    e.target.value = '';
  } else if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'gym')
    gym.changed(e.target);
});
const packing = PackGo.createPackingController({
  entries: () => state.entries,
  form: () => plannerPage,
  esc,
  save,
  render,
  id,
  openModal,
  closeModal,
  toast,
  select: (key) => {
    plannerPage = key;
  },
});
// Optional personal Drive cookbook transport; only runs for the enabled
// local notebook and original connected Google identity.
let cookbookBusy=false,cookbookTimer=0,cookbookLast=0,cookbookWait=0,cookbookOwner='',cookbookMessage='';
const cookbookChoiceKey=()=>KEY+'-cookbook-drive-sync-v1';
function cookbookChoice(){try{return JSON.parse(localStorage.getItem(cookbookChoiceKey())||'null');}catch{return null;}}
function cookbookStatus(message){
 if(message!==undefined)cookbookMessage=message;
 document.querySelectorAll('[data-mp-cloud-status]').forEach(el=>el.textContent=cookbookMessage||(cookbookChoice()?.enabled?'Saved locally · Drive sync pending.':'Saved locally · Drive backup not enabled.'));
 document.querySelectorAll('[data-mp-cloud-sync]').forEach(el=>{el.disabled=cookbookBusy;el.textContent=el.hasAttribute('data-mp-calendar-sync')?'↻ Sync recipes':cookbookChoice()?.enabled?'Sync now':'Enable cookbook sync';});
 document.querySelectorAll('[data-mp-cloud-pause]').forEach(el=>el.hidden=!cookbookChoice()?.enabled);
}
function queueCookbookSync(changed=false){
 if(!cookbookChoice()?.enabled||document.hidden)return;
 if(cookbookOwner!==KEY){cookbookOwner=KEY;cookbookLast=0;cookbookWait=0;cookbookMessage='';}
 if(changed){clearTimeout(cookbookTimer);cookbookTimer=0;}
 if(cookbookTimer||cookbookBusy)return;
 cookbookTimer=setTimeout(()=>{cookbookTimer=0;void runCookbookSync();},Math.max(changed?1500:4000,cookbookWait-Date.now(),changed?0:120000-(Date.now()-cookbookLast)));
}
async function runCookbookSync(manual=false){
 if(cookbookBusy||accountLocked||externalChange||storageCorrupt||!manual&&!cookbookChoice()?.enabled)return;
 const scope=KEY,existing=cookbookChoice();
 if(!navigator.onLine){cookbookStatus('Offline · recipes stay on this device.');return;}
 if(manual&&!existing?.namespace&&!confirm('Sync your cookbook privately through your connected Google Drive? Enable cookbook sync on your other devices using the same account.'))return;
 cookbookBusy=true;cookbookStatus('Checking your private cookbook in Drive…');
 const active=()=>scope===KEY&&!accountLocked&&!externalChange&&!storageCorrupt;let repaint=false;
 try{
  const session=await cookbookDriveSession(active),drive=await openCookbookDrive(session,scope);
  if(existing?.namespace&&existing.namespace!==drive.namespace)throw Error('Reconnect the original Google account to sync this cookbook.');
  if(!active())return;
  if(!existing?.enabled)localStorage.setItem(cookbookChoiceKey(),JSON.stringify({enabled:true,namespace:drive.namespace}));
  const cache=cookbookCache(scope),current=()=>active()&&session.active()&&cookbookChoice()?.enabled&&cookbookChoice()?.namespace===drive.namespace;
  const result=await syncCookbook({drive,cache,entries:()=>active()?state.entries:{},active:current,apply:async(k,expected,value)=>{
   if(!current())return false;
   const raw=state.entries[cookbookKey],updated=applyCookbookRecipe(raw,k,expected,value);
   if(updated===null)return false;
   const saved=await saveNotebookPatch({[cookbookKey]:updated},{},{mirrorFirst:true,localOnly:true});if(saved)repaint=true;return saved;
  }});
  if(!current())return;cookbookLast=Date.now();cookbookWait=0;
  cookbookStatus(result.conflicts?'Different recipe versions kept safely · '+result.conflicts+' need review.':result.pending?'Some recipes or photos pending · local copies kept.':'Cookbook synced privately with Google Drive.');
  if(result.pending)cookbookWait=Date.now()+60000;
 }catch(error){if(active()){cookbookWait=Date.now()+120000;cookbookStatus(error.message||'Cookbook sync pending · local copies kept.');}}
 finally{
  cookbookBusy=false;
  if(active()){
   if(repaint&&!modal.open&&plannerMode==='meals'&&!document.querySelector('.meal-planner [data-mp-recipe-form]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable]'))render();
   else if(repaint&&modal.open&&!formDirty&&modal.querySelector('#event-form [name=mealRecipeId]'))mealPlanner.refreshCalendarCookbook(modal.querySelector('#event-form'));
   cookbookStatus();if(manual){const panel=document.querySelector('.mp-cookbook-cloud');if(panel)panel.open=true;}queueCookbookSync();
  }
 }
}
async function showCookbookRecovery(){
 const scope=KEY,notebook=state;
 const active=()=>KEY===scope&&state===notebook&&!accountLocked&&!externalChange&&!storageCorrupt;
 if(!active())return;
 let history;try{history=await notebookHistory.list();}catch{toast('Local recovery copies could not be read.');return;}
 if(!active())return;
 const candidates=recoverableCookbookRecipes(state.entries[cookbookKey],history);
 openModal('Recover missing recipes','<p>These are older recipes found on this device. Choose only recipes you recognise. Nothing else in your notebook will change.</p>'+
 (candidates.length?'<div class="backup-list">'+candidates.map((x,i)=>'<button type="button" data-cookbook-recovery-index="'+i+'">'+esc(x.recipe.title)+' · '+esc(new Date(x.time).toLocaleDateString('en-GB'))+'</button>').join('')+'</div>':'<p>No missing recipes were found in the local recovery copies of this notebook. Try Sync recipes with the original Google account.</p>'));
 const dialog=document.querySelector('#modal-content');
 dialog?.querySelectorAll('[data-cookbook-recovery-index]').forEach(button=>button.addEventListener('click',async()=>{
  if(!active()||!modal.open||!button.isConnected)return;
  const candidate=candidates[Number(button.dataset.cookbookRecoveryIndex)];
  if(!candidate||!confirm('Recover “'+candidate.recipe.title+'” into My cookbook?'))return;
  const raw=state.entries[cookbookKey],available=recoverableCookbookRecipes(raw,history);
  const recipe=available.find(x=>x.recipe.id===candidate.recipe.id)?.recipe;
  if(!recipe){toast('Recipe already present or removed.');return;}
  const value=applyCookbookRecipe(raw,'cookbook:recipe:'+recipe.id,null,recipe);
  if(value===null){toast('Cookbook changed. Try again.');return;}
  button.disabled=true;
  if(!await saveNotebookPatch({[cookbookKey]:value},{},{mirrorFirst:true})){if(button.isConnected)button.disabled=false;toast('Could not save recovered recipe.');return;}
  if(active()){button.remove();queueCookbookSync(true);render();toast('Recipe recovered and saved on this device.');}
 }));
}
function pauseCookbookSync(){const choice=cookbookChoice();if(choice)localStorage.setItem(cookbookChoiceKey(),JSON.stringify({...choice,enabled:false}));clearTimeout(cookbookTimer);cookbookTimer=0;cookbookStatus('Cookbook sync paused · recipes retained.');}
function cookbookDriveSession(active){return new Promise((resolve,reject)=>{const detail={active,resolve,reject,handled:false};window.dispatchEvent(new CustomEvent('unbound:cookbook-drive-session',{detail}));if(!detail.handled)reject(Error('Connect Google Drive in Settings first.'));});}
if(typeof window!=='undefined'){
 window.addEventListener('unbound:cookbook-drive-session',e=>{
  const d=e.detail;if(!d||typeof d.resolve!=='function'||typeof d.reject!=='function'||typeof d.active!=='function')return;
  d.handled=true;const notebook=state,account=Accounts.user?.id,scope=KEY;
  const active=()=>d.active()&&state===notebook&&Accounts.user?.id===account&&KEY===scope&&!accountLocked&&!externalChange&&!storageCorrupt;
  Google.openPersonalBackupSession(active).then(d.resolve,d.reject);
 });
 window.addEventListener('online',()=>queueCookbookSync(true));document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueCookbookSync();});
}
const mealPlanner = MealPlanner.createMealPlanner({
  getState: () => state,
  getCookScope: () => KEY+':'+(accountLocked?'locked':'ready'),
  save:()=>{const ok=save();if(ok)queueCookbookSync(true);return ok;},
  saveEntries:async changes=>{const ok=await saveNotebookPatch(changes,{},{mirrorFirst:true});if(ok)queueCookbookSync(true);return ok;},
  recoverRecipes:showCookbookRecovery,
  cookbookSync:{run:()=>runCookbookSync(true),pause:pauseCookbookSync,enabled:()=>!!cookbookChoice()?.enabled,configured:()=>!!cookbookChoice()?.namespace,scopeLabel:()=>Accounts.user?.id?'Signed-in notebook':'Guest notebook',status:()=>cookbookMessage,queue:queueCookbookSync},
  render,
  esc,
  makeId: id,
  toast,
  onOpenShoppingLists:()=>{openShoppingList(false,'',true);shoppingDirectory();},
  onShareIngredients: (title, items, options) => {
    const form=modal.open?modal.querySelector('#event-form'):null;
    if(form&&formDirty){
      if(!Accounts.user){toast('Sign in or save your meal before sharing its shopping list.');return;}
      // Preserve the unsaved meal editor in memory while creating the list.
      // Creating a shopping list must never silently create an appointment.
      const key=KEY,account=Accounts.user.id,day=date,eventId=form.dataset.id||null,etag=form.dataset.googleEtag||'';
      const values=Object.fromEntries(eventReconnectFields.filter(k=>form.elements[k]&&!form.elements[k].disabled).map(k=>[k,String(form.elements[k].value)]));
      modal.addEventListener('close',()=>{
        if(KEY!==key||Accounts.user?.id!==account||accountLocked||storageCorrupt||externalChange||section!=='calendar'||date!==day||modal.open)return;
        if(eventId&&(!findEvent(eventId)||(etag&&findEvent(eventId).google?.etag!==etag))){toast('The original meal changed. Reopen it before editing.');return;}
        eventForm(eventId,{localByDefault:values.destination==='local',mealByDefault:true,occurrence:day});
        const restored=modal.querySelector('#event-form');if(!restored)return;
        for(const [name,value] of Object.entries(values))if(restored.elements[name]&&!restored.elements[name].disabled)restored.elements[name].value=value;
        mealPlanner.updateCalendarPreview(restored);
        restored.dispatchEvent(new Event('change',{bubbles:true}));
        formDirty=true;updateSaveStatus();
      },{once:true});
    }
    const sourceDay=form?.elements?.date?.value||options?.day||(section==='calendar'?date:dateKey(new Date()));
    if(validShoppingDate(sourceDay)&&options?.recipeId){
      const original=eventsFor(sourceDay),events=original.filter(e=>!form?.dataset.id||e.id!==form.dataset.id),listId=mealListId(sourceDay),before=shoppingRecord(state,listId),wasEmpty=!listItems(state,listId).length;
      const selections=[...(wasEmpty?[]:(before?.shoppingRecipeSelections||[])).filter(x=>x.recipeId!==options.recipeId),{recipeId:options.recipeId,portions:Math.max(1,Number(options.recipe?.portions)||1)}];
      const result=materializeMealList(state,sourceDay,mealPlanner.shoppingDataForDay(sourceDay,events,selections),mealPlanner.shoppingLegacy().shoppingChecked||{},'Meals · '+formatDate(sourceDay,{weekday:'short',day:'numeric',month:'short'}),wasEmpty?mealPlanner.shoppingDataForRecipe(options.recipeId,options.recipe?.portions):[]);
      if(!result.listId){toast('No ingredients available for this meal.');return;}
      const record=shoppingRecord(state,result.listId),changed=JSON.stringify(record.shoppingRecipeSelections||[])!==JSON.stringify(selections);
      record.shoppingRecipeSelections=selections;
      if(wasEmpty||!record.shoppingCoverRecipeId)record.shoppingCoverRecipeId=options.recipeId;
      const hidden=entry(mealShoppingHiddenKey(sourceDay))==='true';
      if(hidden){delete state.entries[mealShoppingHiddenKey(sourceDay)];state.entries[mealShoppingDateKey(sourceDay)]=sourceDay;}
      if((result.changed||changed||hidden)&&save({skipGoogleTaskSync:true})===false){toast('Could not confirm the shopping list save. Please reopen it.');return;}
      if(section==='calendar')render();
      const linkKey='shopping:share-link:'+result.listId,existing=state.entries[linkKey],scope=KEY;
      if(existing){getSharedNotes().openShoppingShare(existing);return;}
      const pending=listItems(state,result.listId).filter(x=>!x.done).map(x=>x.title+(x.shoppingQuantity?' · '+x.shoppingQuantity:''));
      getSharedNotes().openChecklist(record.title,pending,{coverPhoto:options.coverPhoto,day:shoppingDate(result.listId),recipes:mealPlanner.dayShoppingRecipes(events,sourceDay,selections),onCreated:noteId=>{if(KEY===scope&&!accountLocked){state.entries[linkKey]=noteId;save({skipGoogleTaskSync:true});}}});
      return;
    }
    getSharedNotes().openChecklist(title,items,{...options,day:sourceDay||(section==='calendar'?date:shoppingDate(''))});
  },
  onShoppingIngredients: (titles, {coverPhoto='',day:sourceDay='',recipeId='',portions=0}={}) => {
    if(accountLocked||storageCorrupt||externalChange)return -1;
    if(recipeId){
      sourceDay=validShoppingDate(sourceDay)?sourceDay:section==='calendar'&&validShoppingDate(date)?date:dateKey(new Date());
      const before=state.tasks.length,form=modal.querySelector('#event-form'),listId=mealListId(sourceDay);
      const existing=shoppingRecord(state,listId),wasEmpty=!listItems(state,listId).length;
      const priorSelections=wasEmpty?[]:(existing?.shoppingRecipeSelections||[]);
      const selections=[...priorSelections.filter(x=>x.recipeId!==recipeId),{recipeId,portions:Math.max(1,Number(portions)||1)}];
      const sourceEvents=eventsFor(sourceDay).filter(e=>!form?.dataset.id||e.id!==form.dataset.id);
      const rows=mealPlanner.shoppingDataForDay(sourceDay,sourceEvents,selections);
      const explicitRows=mealPlanner.shoppingDataForRecipe(recipeId,portions);
      if(!explicitRows.length)return 0;
      const result=materializeMealList(state,sourceDay,rows,mealPlanner.shoppingLegacy().shoppingChecked||{},'Meals · '+formatDate(sourceDay,{weekday:'short',day:'numeric',month:'short'}),(wasEmpty||!priorSelections.some(x=>x.recipeId===recipeId))?explicitRows:[]);
      if(!result.listId)return 0;
      const record=shoppingRecord(state,result.listId),selectionChanged=JSON.stringify(record.shoppingRecipeSelections||[])!==JSON.stringify(selections);
      record.shoppingRecipeSelections=selections;
      const coverKey=shoppingCoverKey+':'+result.listId,addedCover=!!coverPhoto&&!Object.hasOwn(state.entries,coverKey)&&(wasEmpty||!record.shoppingCoverRecipeId);
      if(addedCover)record.shoppingCoverRecipeId=recipeId;
      // An explicit request to add ingredients restores a hidden shopping row,
      // without scheduling the meal or changing an existing visible move.
      const hidden=entry(mealShoppingHiddenKey(sourceDay))==='true';
      if(hidden){delete state.entries[mealShoppingHiddenKey(sourceDay)];state.entries[mealShoppingDateKey(sourceDay)]=sourceDay;}
      const count=state.tasks.length-before,scope=KEY;
      if(result.changed||selectionChanged||addedCover||hidden){
        const expected=state.tasks.filter(t=>t.listId===result.listId&&!t.deleted&&!t.archived).map(t=>({id:t.id,quantity:t.shoppingQuantity})),beforeGeneration=saveGeneration;
        const show=()=>{if(KEY===scope&&section==='calendar')render();};
        if(save({skipGoogleTaskSync:true})===false){
          if(saveGeneration===beforeGeneration)return -1;
          return mirrorQueue.then(async()=>{
            if(KEY!==scope)return -1;
            try{const committed=await readMirror(scope);const durable=KEY===scope&&expected.every(x=>committed?.tasks?.some(t=>t.id===x.id&&t.shoppingQuantity===x.quantity&&!t.deleted&&!t.archived))&&committed.settings?.taskLists?.some(l=>l.id===result.listId&&l.shoppingRecipeSelections?.some(x=>x.recipeId===recipeId));if(durable){show();return Math.max(count,1);}return -1;}catch{return -1;}
          });
        }
        show();
        return Math.max(count,1);
      }
      return count;
    }
    const key = (text) => text.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en-GB');
    const seen = new Set(
      shoppingItems(state)
        .filter((item) => !item.done)
        .map((item) => key(item.title)),
    );
    const fresh = titles.filter((title) => {
      const normal = key(title);
      if (!normal || seen.has(normal)) return false;
      seen.add(normal);
      return true;
    });
    if (fresh.length) {
      const priorIds=new Set(state.tasks.map(t=>t.id));
      addToShoppingList(fresh);
      const freshIds=state.tasks.filter(t=>!priorIds.has(t.id)).map(t=>t.id);
      // Do not replace an existing personal cover on the combined shopping list.
      const jpeg=existingCoverJpeg(coverPhoto);
      if(jpeg&&!state.entries[shoppingCoverKey])state.entries[shoppingCoverKey]=jpeg;
      const beforeGeneration=saveGeneration;
      if(save()===false){
        const key=KEY,generation=saveGeneration;
        if(generation===beforeGeneration)return -1;
        // The large localStorage copy can fail while the IndexedDB write is
        // still pending. Wait for its actual outcome, never claim cloud sync.
        return mirrorQueue.then(async()=>{
          if(KEY!==key)return -1;
          try{
            const committed=await readMirror(key);
            return KEY===key&&freshIds.length===fresh.length&&freshIds.every(id=>committed?.tasks?.some(t=>t.id===id&&!t.deleted&&!t.archived))?fresh.length:-1;
          }catch{return -1;}
        });
      }
    }
    return fresh.length;
  },
  onCalendarMeal: (meals) => {
    if (!meals.length) {
      toast('There are no planned meals this week to add.');
      return;
    }
    const existing = new Set(
      state.events.filter((e) => e.mealPlannerId).map((e) => e.mealPlannerId),
    );
    let added = 0;
    for (const meal of meals) {
      if (existing.has(meal.id)) continue;
      const eventId = id();
      meal.calendarEventId = eventId;
      state.events.push({
        id: eventId,
        title: `${meal.slot}: ${meal.title}`,
        date: meal.date,
        endDate: meal.date,
        lastDate: meal.date,
        allDay: true,
        notes: `Meal plan · ${meal.portions} portions`,
        mealPlannerId: meal.id,
        mealPlannerRecipeId: meal.recipeId,
        mealPlannerSlot: meal.slot,
        mealPlannerPortions: meal.portions,
        source: 'meal-planner',
      });
      added++;
    }
    mealPlanner.addCalendarMeals(meals);
    save();
    section = 'calendar';
    view = 'month';
    date = meals[0].date;
    plannerMode = null;
    render();
    toast(`${added} meal${added === 1 ? '' : 's'} added to Calendar.`);
  },
});
let travelPlannerInstance;
function getTravelPlanner() {
  return (
    travelPlannerInstance ||
    (travelPlannerInstance = TravelPlanner.create({
      getState: () => state,
      save,
      render,
      openModal,
      closeModal,
      toast,
      ideas: () => state.notes || [],
      packing,
      google: Google,
      cloud: { Google, Dropbox, Box },
      // Load the PDF/OCR engine only when a booking document is selected.
      extractor: async (...args) => (await import('./travel-extractor.js?v=0.4.547')).extractBookingDocument(...args),
      jumpToCalendar:target=>{date=target;section='calendar';view='day';closed=false;render();},
      openPacking:(formKey,packingView)=>{
        const record=plannerRecords().find(r=>r.key===formKey&&r.template.id==='pack-go'&&!r.archived);
        if(!record){toast('This packing list is no longer available.');return;}
        packingTripReturn={formKey,tripId:getTravelPlanner().getSelected()};
        plannerCategory='travel';plannerPage=formKey;plannerMode='forms';plannerPinned=false;closed=false;section='goals';packing.setView(packingView);render();
      },
    }))
  );
}
document.addEventListener('change', (e) => {
  if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'pack-go')
    packing.changed(e.target);
});
document.addEventListener('change', (e) => {
  if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'custom')
    customBuilder.changed(e.target);
  if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'household-budget')
    getBudgetPlanner().changed(e.target);
});
function syncBudgetDebtPayoffCalendar({ planner, events }) {
  const prefix = 'budget-debt-payoff:' + planner + ':',
    wanted = new Map(events.map((event) => [prefix + event.debtId, event]));
  let changed = false;
  for (const event of [...state.events])
    if (
      event.source === 'budget-debt-payoff' &&
      String(event.sourceId || '').startsWith(prefix) &&
      !wanted.has(event.sourceId)
    ) {
      state.events = state.events.filter((item) => item.id !== event.id);
      changed = true;
    }
  for (const [sourceId, payoff] of wanted) {
    const existing = state.events.find(
        (event) => event.source === 'budget-debt-payoff' && event.sourceId === sourceId,
      ),
      dateValue = payoff.date,
      title = payoff.name + ' paid off',
      notes = payoff.settled
        ? 'Confirmed fully paid off.'
        : 'Estimated from the latest recorded balance and regular repayments; actual lender calculations may differ.';
    if (existing) {
      if (
        existing.title !== title ||
        existing.date !== dateValue ||
        existing.endDate !== dateValue ||
        existing.notes !== notes
      ) {
        Object.assign(existing, {
          title,
          date: dateValue,
          endDate: dateValue,
          lastDate: dateValue,
          notes,
        });
        changed = true;
      }
    } else {
      state.events.push({
        id: sourceId,
        title,
        date: dateValue,
        endDate: dateValue,
        lastDate: dateValue,
        time: '',
        endTime: '',
        allDay: true,
        repeat: 'none',
        category: 'personal',
        notes,
        source: 'budget-debt-payoff',
        sourceId,
      });
      changed = true;
    }
  }
  return changed;
}
let budgetPlannerInstance;
function getBudgetPlanner() {
  if (!budgetPlannerInstance) {
    budgetPlannerInstance = createBudgetPlanner({
      entries: () => state.entries,
      form: () => plannerPage,
      save: () => save({ acceptRecoveryMirror: true }),
      render,
      esc,
      toast,
      openModal,
      closeModal,
      canInitialise: () => !Accounts.user || accountManager?.cloudChecked(),
      refreshCloud: () => accountManager?.refresh(),
      cloudStatus: () => (Accounts.user && accountManager ? accountManager.cloudStatus() : null),
      cloudReady: () => (Accounts.user && accountManager ? accountManager.ready : null),
      syncDebtPayoffCalendar: syncBudgetDebtPayoffCalendar,
      schedule: ({ title, date: targetDate, source }) => {
        const linked = source && entry(source + ':calendar-event');
        if (linked) {
          if (findEvent(linked)) {
            eventForm(linked);
            return;
          }
          toast('The linked event is not available. Refresh Calendar before creating another.');
          return;
        }
        eventForm();
        const f = document.querySelector('#event-form');
        if (source) f.dataset.planningSource = source;
        f.querySelector('[name=title]').value = title || 'Payment due';
        f.querySelector('[name=date]').value = targetDate;
        f.querySelector('[name=endDate]').value = targetDate;
        f.querySelector('[name=notes]').value = 'Created from Budget Planner.';
      },
    });
    budgetPlannerInstance.initialise();
  }
  return budgetPlannerInstance;
}
let movingPlannerInstance;
function getMovingPlanner() {
  return (
    movingPlannerInstance ||
    (movingPlannerInstance = createMovingPlanner({
      entries: () => state.entries,
      form: () => plannerPage,
      save,
      render,
      toast,
      openTask: taskForm,
      openEvent: eventForm,
      openBudget: () => {
        const record = plannerRecords().find(
          (r) => r.template.id === 'household-budget' && !r.archived,
        );
        if (record) {
          plannerPage = record.key;
          section = 'goals';
          closed = false;
          plannerManagingForms = false;
          plannerMode = 'forms';
          render();
        } else plannerNew('household-budget');
      },
    }))
  );
}
function plannerBackButton(action, label) {
  return `<button type="button" class="notebook-back" data-${action}>${esc(label)}</button>`;
}
function plannerCategoryBack() {
  return `<div class="planner-toolbar">${plannerBackButton('planner-root', 'Back to Planning Tools')}</div>`;
}
const plannerReminderMarkup = new WeakMap();
function refreshPlannerReminders() {
  const container = document.querySelector('[data-planner-reminders]');
  if (container && document.visibilityState === 'visible') {
    const html = renderFormNotebookReminders({ records: plannerRecords(), entry, esc });
    if (plannerReminderMarkup.get(container) !== html) {
      container.innerHTML = html;
      plannerReminderMarkup.set(container, html);
    }
  }
}
document.addEventListener('visibilitychange', refreshPlannerReminders);
let trainerInstance;
function getLearningTrainer() {
  return (trainerInstance ??= createLearningTrainer({
    entries: () => state.entries,
    saveEntries: saveLearningEntries,
    render,
    esc,
    id,
    toast,
    scope: () => KEY,
    canEdit: () => !accountLocked && !externalChange && !storageCorrupt,
    onReminder: () => reminderQuickForm('Study flashcards'),
  }));
}
let diyWorkshop;
function getDiyWorkshop() {
  return (diyWorkshop ??= createDiyWorkshop({
    entries: () => state.entries,
    saveEntries: saveNotebookPatch,
    render,
    toast,
    scope: () => KEY,
    canEdit: () => !accountLocked && !externalChange && !storageCorrupt,
    isOpen: () => !closed && section === 'goals' && plannerMode === 'diy',
  }));
}
let savingsFinder;
function getSavingsFinder() {
  return (savingsFinder ??= createSavingsFinder({
    onSchedule: openSavingsSchedule,
    onDictate: (field, button) => {
      if (field && button) dictation.start(field, button,{continuous:true,focusField:!prefersKeyboardDictation()});
    },
    entries: () => state.entries,
    saveEntries: saveNotebookPatch,
    render,
    toast,
    scope: () => KEY,
    esc,
    canEdit: () => !accountLocked && !externalChange && !storageCorrupt,
  }));
}
document.addEventListener(
  'toggle',
  (event) => {
    if (
      plannerMode === 'savings' &&
      event.target.isConnected &&
      event.target.matches?.('.sf-profile')
    )
      getSavingsFinder().rememberProfile(event.target);
  },
  true,
);
// Plant by Plant is a self-contained planning tool. Do not load its module on
// notebook startup. Literal dynamic imports stay in the offline asset graph.
// Private Drive transport for garden records, alongside the normal notebook
// queue. Never send photo bytes to notebook sync after local migration.
let gardenSyncTimer=0,gardenSyncBusy=false,gardenSyncLast=0,gardenSyncWait=0,gardenSyncFailures=0,gardenSyncMessage='',gardenSyncOwner='',gardenOpenPending='';
const gardenActive=()=>!accountLocked&&!externalChange&&!storageCorrupt;
function gardenStatus(message){
 gardenSyncMessage=message;for(const el of document.querySelectorAll('[data-vd-sync-status]')){el.textContent=message;el.hidden=!message;}
}
function gardenCanRun(){return gardenActive()&&(verdantOpen()||Object.keys(state.entries||{}).some(gardenKey));}
function queueGardenSync(changed=false){
 if(!gardenCanRun()||document.hidden)return;
 if(gardenSyncOwner!==KEY){gardenSyncOwner=KEY;gardenSyncLast=0;gardenSyncWait=0;gardenSyncMessage='';gardenSyncFailures=0;}
 if(changed){gardenStatus('Saved on this device · syncing when connected');clearTimeout(gardenSyncTimer);gardenSyncTimer=0;}
 if(gardenSyncTimer||gardenSyncBusy)return;
 const delay=Math.max(changed?1300:3000,gardenSyncWait-Date.now(),changed?0:120000-(Date.now()-gardenSyncLast));
 gardenSyncTimer=setTimeout(()=>{gardenSyncTimer=0;void runGardenSync();},delay);
}
async function hydrateGarden(){const scope=KEY;await hydrateGardenImages(document,createGardenCache(scope),()=>KEY===scope&&gardenActive());}
async function runGardenSync(){
 if(gardenSyncBusy||!gardenCanRun()||document.hidden)return;
 gardenSyncBusy=true;const scope=KEY,active=()=>KEY===scope&&gardenActive(),cache=createGardenCache(scope);let repaint=false;
 try{
  // Migrate only records containing legacy embedded JPEGs. Never remove bytes
  // without a confirmed durable local cache write.
  const patch={};for(const [key,raw] of Object.entries(state.entries)){if(!gardenKey(key)||!raw.includes?.('data:image/jpeg;base64,'))continue;
    try{const next=await separateGardenMedia(key,raw,cache);if(next!==raw&&state.entries[key]===raw)patch[key]=next;}catch{/* Keep original record. */}
  }
  if(Object.keys(patch).length&&active()){if(await saveNotebookPatch(patch,{},{mirrorFirst:true}))repaint=true;}
  if(!active())return;
  if(!navigator.onLine){gardenSyncLast=Date.now();gardenStatus('Offline · changes saved on this device');return;}
  if(!Google.backupConnected()){gardenSyncLast=Date.now();gardenStatus('Saved locally · connect Google Drive for garden sync');return;}
  gardenStatus('Checking your private garden in Drive…');
  const session=await Google.openPersonalBackupSession(active),drive=await openGardenDrive(session,scope);
  const bound=await cache.get('drive-namespace');if(bound&&bound!==drive.namespace){gardenStatus('Garden sync paused · reconnect the original Google account');gardenSyncLast=Date.now();return;}if(!bound)await cache.put('drive-namespace',drive.namespace);
  const result=await syncGarden({drive,entries:()=>active()?state.entries:{},cache,active:()=>active()&&session.active(),
    apply:async(key,expected,value)=>{if(!active()||state.entries[key]!==expected)return false;const saved=await saveNotebookPatch({[key]:value},{},{mirrorFirst:true});if(saved)repaint=true;return saved;}});
  if(!active())return;
  gardenSyncLast=Date.now();gardenSyncFailures=0;gardenSyncWait=0;
  if(result.conflicts||result.failed||result.pendingRecords)gardenStatus('Some garden records need attention · local and cloud copies kept');
  else if(result.pendingPhotos)gardenStatus('Plant records synced · photos pending');
  else gardenStatus('');
  if(result.failed||result.pendingPhotos||result.pendingRecords)gardenSyncWait=Date.now()+60000;
 }catch{if(active()){gardenSyncFailures++;gardenSyncWait=Date.now()+Math.min(300000,15000*2**gardenSyncFailures);gardenStatus('Garden sync pending · local changes kept');}}
 finally{
  gardenSyncBusy=false;
  if(active()){if(repaint&&!modal.open&&plannerMode==='meals'&&!document.querySelector('.meal-planner [data-mp-recipe-form]')&&!document.activeElement?.matches('input,textarea,select,[contenteditable]'))render();else void hydrateGarden();queueGardenSync();}
 }
}
if(typeof window!=='undefined'&&typeof document!=='undefined'){
window.addEventListener('online',()=>queueGardenSync(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queueGardenSync();});
document.addEventListener('click',e=>{const summary=e.target.closest?.('[data-garden-calendar-panel] > summary');if(summary&&!e.target.closest?.('[data-feature-help]'))try{localStorage.setItem(KEY+'-plant-care-day-expanded',String(!summary.parentElement.open));}catch{}},true);
}
let verdantInstance, verdantLoading, verdantError='';
const verdantOpen=()=>!closed && section==='goals' && plannerMode==='verdant';
function loadVerdant(){
  if(verdantInstance||verdantLoading)return;
  verdantError='';
  verdantLoading=import('./verdant.js?v=0.4.547').then(({createVerdant})=>{
    verdantInstance=createVerdant({
      entries:()=>state.entries,
      saveEntries:changes=>saveNotebookPatch(changes,{},{mirrorFirst:true}),
      queueSync:queueGardenSync,syncStatus:()=>gardenSyncMessage,hydrate:hydrateGarden,
      render,toast,scope:()=>KEY,
      canEdit:()=>!accountLocked&&!externalChange&&!storageCorrupt,
      isOpen:verdantOpen,esc,makeId:id,
    });
  }).catch(()=>{verdantError='Plant by Plant could not open. Check your connection and try again.';})
    .finally(()=>{verdantLoading=null;if(verdantOpen())render();});
}
function renderVerdant(){
  if(verdantInstance){if(gardenOpenPending){verdantInstance.openPlant(gardenOpenPending);gardenOpenPending='';}return verdantInstance.render();}
  if(!verdantLoading&&!verdantError)loadVerdant();
  return '<section class="verdant vd-panel" role="status"><h2>Plant by Plant</h2><p>'+esc(verdantError||'Opening your garden…')+'</p>'+(verdantError?'<button type="button" class="vd-btn vd-primary" data-vd-retry>Try again</button>':'')+'</section>';
}
// Journals are independently saved per date and all attachment bytes stay in
// IndexedDB or the user's private Drive. The app only syncs text and metadata.
let diaryInstance=null,diaryLoading=null,diaryOwner=null,diaryError='',diaryStartDay=null;
function openDiaryCalendar(day){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return;
  date=day;section='calendar';view='day';closed=false;render();
}
async function ensureDiary(){
  const owner=KEY;
  if(diaryInstance&&diaryOwner===owner)return diaryInstance;
  if(diaryLoading&&diaryOwner===owner)return diaryLoading;
  diaryInstance?.dispose?.();diaryOwner=owner;diaryInstance=null;diaryError='';
  const active=()=>KEY===owner&&!accountLocked;
  const cloudActive=()=>active()&&!externalChange&&!storageCorrupt;
  const diaryMedia={connected:()=>cloudActive()&&Google.backupConnected(),store:file=>Google.uploadPrivateNoteAttachment(file,cloudActive),read:ref=>Google.downloadPrivateNoteAttachment(ref,cloudActive)};
  diaryLoading=import('./diary-book.js?v=0.4.547').then(book=>{
    if(!active()||diaryOwner!==owner)throw Error('Notebook changed. Open your diary again.');
    diaryInstance=book.createBookDiary({scope:owner,active,remote:()=>active()?state.entries:{},savePatch:patch=>cloudActive()?saveNotebookPatch(patch,{},{mirrorFirst:true}):false,
      render,toast,openCalendar:openDiaryCalendar,media:diaryMedia,
      dictationDismiss:()=>dictation.dismiss(),
      onDates:days=>{if(active()){diaryMarkerScope=owner;diaryMarkerDays=new Set(days);}}
    });
    diaryInstance.open(diaryStartDay||dateKey(new Date()));diaryStartDay=null;return diaryInstance;
  }).catch(error=>{if(diaryOwner===owner){diaryError=error.message||'Diary could not open.';}throw error;}).finally(()=>{if(diaryOwner===owner)diaryLoading=null;});
  return diaryLoading;
}
function renderDiary(){
  if(diaryInstance&&diaryOwner===KEY)return diaryInstance.render();
  if(diaryOwner!==KEY||(!diaryLoading&&!diaryError))void ensureDiary().then(()=>{if(section==='goals'&&plannerMode==='diary')render();}).catch(()=>{if(section==='goals'&&plannerMode==='diary')render();});
  return `<section class="rb-diary" role="status"><h2>Diary</h2><p>${esc(diaryError||'Opening your diary…')}</p>${diaryError?'<button type="button" data-action="retry-diary">Try again</button>':''}</section>`;
}
function switchToDiary(){recordLibraryUse('diary');section='goals';plannerMode='diary';plannerPage=null;plannerPinned=false;closed=false;render();}
async function openDiaryFromCalendar(day){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day||''))return;const owner=KEY;
  try{const diary=await ensureDiary();if(KEY!==owner)return;diary.openDate(day);switchToDiary();}catch(error){toast(error.message||'Diary could not open.');}
}
async function copyDayToDiary(button){
  const selected=date,owner=KEY,strokes=state.ink[`day:${selected}:ink`]||[];
  const sections=dailyDiarySections(selected,state.entries);
  if(strokes.length)sections.push({label:'Handwritten notes',text:'A copy of the original day’s handwriting will be saved privately.',ink:true});
  if(!sections.length){toast('Write something in Notes, Open the Day or Close the Day first.');return;}
  if(button)button.disabled=true;
  try{
    const diary=await ensureDiary();if(KEY!==owner||accountLocked||externalChange||storageCorrupt)throw Error('Notebook changed. Try again.');
    diary.requestCopy({date:selected,sections,sourceId:`day:${selected}:notes`,strokes:structuredClone(strokes)});switchToDiary();
  }catch(error){toast(error.message||'Diary could not be opened.');if(button?.isConnected)button.disabled=false;}
}
// Reading Room reuses the notebook calendar, but files and frequent position
// updates are local/device-scoped. Personal Drive sync is optional.
let readingRoomInstance=null,readingRoomLoading=null,readingRoomError='',readingRoomPending=null;
function openReadingRoom(pending=null){
  if(modal.open)closeModal();recordLibraryUse('reading-room');section='goals';plannerMode='reading-room';plannerPage=null;plannerPinned=false;plannerManagingForms=false;closed=false;readingRoomError='';
  if(pending)readingRoomPending=pending;render();
}
async function saveReadingEvents(changes,{localOnly=false}={}){
  if(accountLocked||externalChange||storageCorrupt||!Array.isArray(changes)||!changes.length)return false;
  const before=state.events,updated=before.slice();
  for(const {event:raw,expected} of changes){
   const event=cleanReadingEvent(raw);if(!event)return false;
   const index=updated.findIndex(e=>e.id===event.id),old=index>=0?updated[index]:null;
   if(expected&&!sameNotebookValue(cleanReadingEvent(old),cleanReadingEvent(expected))||!expected&&old)return false;
   if(index>=0)updated[index]=event;else updated.push(event);
  }
  if(!localOnly)snapshot();state.events=updated;
  const saved=save(localOnly?{skipAccountSync:true,skipDriveBackup:true,skipGoogleTaskSync:true}:{skipGoogleTaskSync:true});
  await mirrorQueue;if(!saved&&storageError&&state.events===updated)state.events=before;
  return !storageError;
}
const saveReadingEvent=(event,expected=null,options={})=>saveReadingEvents([{event,expected}],options);
function readingPendingAction(){
 if(!readingRoomInstance||!readingRoomPending)return;
 const p=readingRoomPending;readingRoomPending=null;
 if(p.action==='shared-book'){if(p.scope===KEY&&!accountLocked&&!externalChange&&!storageCorrupt)readingRoomInstance.beginSharedBook(p.draft);}
 else if(p.action==='edit')readingRoomInstance.editSchedule(p.event);
 else if(p.action==='log')readingRoomInstance.logEvent(p.event,p.day);
 else if(p.action==='details')readingRoomInstance.fromEvent(p.event,p.day,{externalAlreadyOpened:true,showOnly:true});
 else readingRoomInstance.fromEvent(p.event,p.day,{externalAlreadyOpened:p.externalAlreadyOpened});
}
function renderReadingRoom(){
 if(readingRoomInstance)return '<section class="reading-room" data-reading-room aria-label="Reading Room"></section>';
 if(!readingRoomLoading&&!readingRoomError){
  const owner=KEY;readingRoomLoading=import('./reading-room.js?v=0.4.547').then(({createReadingRoom})=>{
   readingRoomInstance=createReadingRoom({scope:owner,events:()=>state.events,
    saveEvent:(event,old)=>saveReadingEvent(event,old),saveEvents:changes=>saveReadingEvents(changes),applyEvent:(event,old)=>saveReadingEvent(event,old,{localOnly:true}),
    openCalendar:day=>{date=day;section='calendar';view='day';closed=false;render();},
    openTool:()=>openReadingRoom(),canEdit:()=>!accountLocked&&!externalChange&&!storageCorrupt,toast,
    connectDrive:active=>{const scope=KEY,account=Accounts.user?.id;return Google.openPersonalBackupSession(()=>active()&&scope===KEY&&account===Accounts.user?.id&&!accountLocked&&!externalChange&&!storageCorrupt);}
   });readingRoomInstance.setContext(KEY,!closed&&section==='goals'&&plannerMode==='reading-room',!accountLocked&&!externalChange&&!storageCorrupt);
  }).catch(()=>{readingRoomError='Reading Room could not open. Try again.';}).finally(()=>{readingRoomLoading=null;if(!closed&&section==='goals'&&plannerMode==='reading-room')render();});
 }
 return '<section class="reading-room" role="status"><h2>Reading Room</h2><p>'+esc(readingRoomError||'Opening your bookshelf…')+'</p>'+(readingRoomError?'<button data-action="reading-room-open">Try again</button>':'')+'</section>';
}
function showReadingAppointment(eventId,day){
 const event=findEvent(eventId);if(!event||event.source!=='reading-room'||event.deleted)return;
 // Launch a saved official link directly on the calendar tap; provider apps
 // remain responsible for DRM, play state, progress and account controls.
 const p=READING_PROVIDERS[event.readingProvider],url=readingLink(event.readingURL,event.readingProvider)||p?.home||'';
 if(p?.canPlayInsideRingbound||event.readingProvider==='localBook'){openReadingRoom({event,day,action:'open'});return;}
 if(url)window.open(url,'_blank','noopener,noreferrer');
 openModal(event.readingKind==='read'?'Reading session':'Listening session',
  `<p><strong>${esc(event.readingTitle||event.title)}</strong></p><p>${esc(day||event.date)} · ${esc(event.time)} · ${esc(event.readingMinutes)} minutes</p><p class="scratch-note">${url?'Your saved provider link was requested. If it did not open, tap Open provider. Return here to log progress.':'Enjoy your reading session and log your progress when you return.'}</p><div class="hub-actions">${url?'<a class="primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Open provider</a>':''}<button type="button" class="secondary" data-action="reading-room-open" data-reading-event="${esc(eventId)}" data-event-day="${esc(day||event.date)}" data-reading-action="details">Reading Room</button><button type="button" class="primary" data-action="reading-room-open" data-reading-event="${esc(eventId)}" data-event-day="${esc(day||event.date)}" data-reading-action="log">Log progress</button><button type="button" class="secondary" data-action="reading-room-open" data-reading-event="${esc(eventId)}" data-reading-action="edit">Reschedule</button><button type="button" class="secondary" data-action="reading-room-snooze" data-reading-event="${esc(eventId)}" data-event-day="${esc(day||event.date)}">Move to 10 minutes from now</button><button type="button" class="secondary" data-action="reading-room-skip" data-reading-event="${esc(eventId)}" data-event-day="${esc(day||event.date)}">Skip session</button></div>`.replaceAll('\$','$'));
}
async function skipReadingAppointment(event,day){
 if(!confirm('Skip this reading or listening session?'))return;
 const next=event.repeat&&event.repeat!=='none'?{...event,exdates:[...new Set([...(event.exdates||[]),day])]}:{...event,deleted:true};
 if(await saveReadingEvent(next,event)){closeModal();render();toast('Session skipped.');}else toast('Calendar change could not be saved.');
}
async function snoozeReadingAppointment(event,day){
 const next=new Date(Date.now()+10*60000),time=pad(next.getHours())+':'+pad(next.getMinutes());
 const b={id:event.readingBookId,title:event.readingTitle,provider:event.readingProvider,kind:event.readingKind,url:event.readingURL,ringboundId:event.readingRingboundId};
 const replacement=makeReadingEvent(b,{date:dateKey(next),time,minutes:event.readingMinutes||30,repeat:'none',reminder:event.reminder},event.repeat&&event.repeat!=='none'?id():event.id);
 if(event.repeat&&event.repeat!=='none'){
  if(!await saveReadingEvents([{event:{...event,exdates:[...new Set([...(event.exdates||[]),day])]},expected:event},{event:replacement,expected:null}]))return toast('Calendar change could not be saved.');
 }else if(!await saveReadingEvent(replacement,event))return toast('Calendar change could not be saved.');
 closeModal();render();toast('Session moved to 10 minutes from now.');
}

// small, independent log entries. Its UI is loaded only when requested.
let meditationInstance=null,meditationLoading=null,meditationError='',meditationPending=null;
function openMeditation(sessionId,minutes){
  if(modal.open)closeModal();
  recordLibraryUse('meditation');section='goals';plannerMode='meditation';plannerPage=null;plannerPinned=false;plannerManagingForms=false;closed=false;meditationError='';
  if(sessionId){meditationPending={id:sessionId,minutes};}
  render();
}
function showMeditationAppointment(eventId,day){
  const event=findEvent(eventId);if(!event||event.source!=='meditation')return;
  openModal('Meditation',`<p><strong>${esc(event.title)}</strong></p><p>${esc(day||event.date)} · ${esc(event.time||'')} · ${esc(event.meditationMinutes||5)} minutes</p><div class="modal-footer"><button type="button" class="secondary" data-edit-event="${esc(eventId)}" data-event-day="${esc(day||event.date)}">Edit appointment</button><button type="button" class="primary" data-action="open-meditation" data-meditation-event="${esc(eventId)}">Open practice</button></div>`);
}
function renderMeditation(){
  if(meditationInstance){
    if(meditationPending){const p=meditationPending;meditationPending=null;meditationInstance.openPractice(p.id,p.minutes);}
    return '<section class="meditation" data-meditation aria-label="Meditation"></section>';
  }
  if(!meditationLoading&&!meditationError){
    meditationLoading=import('./meditation.js?v=0.4.547').then(({createMeditation})=>{
      meditationInstance=createMeditation({scope:KEY,entries:()=>state.entries,
        saveEntries:changes=>saveNotebookPatch(changes,{},{mirrorFirst:true}),
        events:()=>state.events,toast,canEdit:()=>!accountLocked&&!externalChange&&!storageCorrupt,makeId:id,
        openCalendar:day=>{date=day;section='calendar';view='day';closed=false;render();},
        schedule:event=>{
          if(accountLocked||externalChange||storageCorrupt)throw Error('The notebook is not ready for editing.');
          if(state.events.some(e=>!e.deleted&&e.source==='meditation'&&e.date===event.date&&e.time===event.time&&e.meditationSessionId===event.meditationSessionId&&e.repeat===event.repeat))return true;
          snapshot();state.events.push(event);
          if(!save())throw Error('Calendar save is pending. Your appointment is kept locally while recovery is attempted.');
          return true;
        }
      });
      meditationInstance.setContext(KEY,!closed&&section==='goals'&&plannerMode==='meditation',!accountLocked&&!externalChange&&!storageCorrupt);
    }).catch(()=>{meditationError='Meditation could not open. Check your connection and try again.';})
      .finally(()=>{meditationLoading=null;if(!closed&&section==='goals'&&plannerMode==='meditation')render();});
  }
  return '<section class="meditation" role="status"><h2>Meditation</h2><p>'+esc(meditationError||'Preparing a quiet space…')+'</p>'+(meditationError?'<button data-action="open-meditation">Try again</button>':'')+'</section>';
}
// Load the evening workspace and stylesheet only when the tool is opened.
let nightfallInstance=null,nightfallLoading=null,nightfallError='';
function openNightfall(){
  if(modal.open)closeModal();
  recordLibraryUse('nightfall');section='goals';plannerMode='nightfall';plannerPage=null;plannerPinned=false;plannerManagingForms=false;closed=false;nightfallError='';render();
}
function loadNightfall(){
  if(nightfallInstance)return Promise.resolve(nightfallInstance);
  if(nightfallLoading)return nightfallLoading;
  const owner=KEY;
  nightfallLoading=import('./nightfall.js?v=0.4.547').then(({createNightfall})=>{
    nightfallInstance=createNightfall({openTool:openNightfall,toast,scope:owner,
      canSync:()=>!!Accounts.user&&!accountLocked&&!externalChange&&!storageCorrupt,
      readRemote:()=>state.entries['note:nightfall:preferences']||null,
      writeRemote:(value,expected)=>(state.entries['note:nightfall:preferences']||null)===expected&&!!Accounts.user?saveNotebookPatch({'note:nightfall:preferences':value},{},{mirrorFirst:true}):false});
    nightfallInstance.setContext(KEY,!closed&&section==='goals'&&plannerMode==='nightfall',!accountLocked&&!externalChange&&!storageCorrupt);
    nightfallError='';return nightfallInstance;
  }).catch(()=>{nightfallError='Nightfall could not open. Check your connection and try again.';return null;})
    .finally(()=>{nightfallLoading=null;if(!closed&&section==='goals'&&plannerMode==='nightfall')render();});
  return nightfallLoading;
}
function renderNightfall(){
  if(nightfallInstance)return '<section class="nightfall" data-nightfall aria-label="Nightfall"></section>';
  if(!nightfallLoading&&!nightfallError)void loadNightfall();
  return '<section class="nightfall" role="status"><h2>Nightfall</h2><p>'+esc(nightfallError||'Preparing a quiet evening…')+'</p>'+(nightfallError?'<button data-action="open-nightfall">Try again</button>':'')+'</section>';
}
function renderPlanner() {
  if(plannerMode==='reading-room')return plannerCategoryBack()+renderReadingRoom();
  if(plannerMode==='meditation')return plannerCategoryBack()+renderMeditation();
  if(plannerMode==='nightfall')return plannerCategoryBack()+renderNightfall();
  if (plannerMode === 'diary') return (diaryInstance&&diaryOwner===KEY&&!diaryInstance.isCover()?'':plannerCategoryBack()) + renderDiary();
  if (plannerMode === 'verdant') return plannerCategoryBack('home') + renderVerdant();
  if (plannerMode === 'savings') return plannerCategoryBack('money') + getSavingsFinder().render();
  if (plannerMode === 'diy') return plannerCategoryBack('skills') + getDiyWorkshop().render();
  if (plannerMode === 'learning') {
    const studio = getLearningTrainer();
    return (
      (studio.isHome() ? plannerCategoryBack() : '') + studio.render()
    );
  }
  if (plannerMode === 'shopping') return renderShoppingList();
  if (plannerMode === 'travel') return plannerCategoryBack('travel') + getTravelPlanner().render();
  if (plannerMode === 'meals') return plannerCategoryBack('cooking') + mealPlanner.render();
  const records = plannerRecords(),
    record = records.find((r) => r.key === plannerPage);
  if (record?.template.id === 'household-budget')
    return (
      plannerCategoryBack('money') +
      getBudgetPlanner().render({ pinControl: plannerHeaderPin(), formKey: record.key })
    );
  if (record?.template.id === 'moving-planner')
    return (
      plannerCategoryBack() +
      `<div class="planner-toolbar dedicated-planner-tab-action">${deleteFormButton(record.key)}</div>` +
      getMovingPlanner().render()
    );
  if (plannerPage === 'legacy')
    return `<button type="button" class="notebook-back" data-planner-home>Back to forms</button>${renderLegacyGoals()}`;
  if (record?.template.id === 'custom')
    return renderBuilder({
      record,
      definition: customBuilder.get(record.key),
      entry,
      esc,
      undoAvailable: customBuilder.hasUndo(),
      tableUndo: customBuilder.tableUndo(),
      editingTemplate: entry(`form:${record.key}:template-edit`),
      resolveBudgetLink,
      canCompleteLinkedTask,
      resolveFormReference,
      resolveNoteLink,
      resolveMediaLink,
      calendarDateReview,
      taskDateReview,
    });
  if (record?.template.id === 'gym')
    return compactFormToolbar(
      `<div class="planner-toolbar"><button type="button" class="notebook-back" data-planner-root>Back to Planning Tools</button><button class="secondary" data-planner-copy="${record.key}">Copy into Build Your Own</button>${deleteFormButton(record.key)}</div><div class="planner-meta">${plannerField('title', 'Routine / session name')}</div>${gym.render()}`,
    );
  if (record?.template.id === 'pack-go')
    return compactFormToolbar(
      `<div class="planner-toolbar">${packingTripReturn?.formKey===record.key&&packingTripReturn.tripId?`<button type="button" class="notebook-back" data-open-trip-event="${esc(packingTripReturn.tripId)}">Back to Trip</button>`:'<button type="button" class="notebook-back" data-planner-root>Back to Planning Tools</button>'}<button class="secondary" data-planner-copy="${record.key}">Copy into Build Your Own</button>${deleteFormButton(record.key)}</div><div class="planner-meta">${plannerField('title', 'Packing list name')}</div>${packing.render()}`,
    );
  if (record) {
    const t = record.template,
      f = plannerFlows[t.id],
      count = Math.min(100, Math.max(4, Number(entry(plannerKey('rows'))) || 4));
    return compactFormToolbar(
      `<div class="planner-toolbar"><button type="button" class="notebook-back" data-planner-home>Back to ${plannerPinned ? 'My Forms' : 'Planning Tools'}</button><button class="secondary" data-planner-copy="${record.key}">Copy into Build Your Own</button>${deleteFormButton(record.key)}</div><div class="planner-meta">${plannerField('title', 'Name this form')}${plannerField('date', t.group === 'plan' ? 'Target date (optional)' : 'Review date (optional)', 'date')}</div><section class="planner-section"><h2>1. ${esc(f.contextTitle)}</h2><p class="planner-guide">${esc(f.contextGuide)}</p>${ruled(plannerKey('flow-context'), f.contextTitle, 'data-no-quick-delete')}</section><section class="planner-register"><h2>2. ${esc(f.tableTitle)}</h2><p class="planner-guide">One item per row. Fill only what helps; add rows as you need them. Tick a row when finished.</p><div class="planner-table-scroll"><table class="planner-table"><thead><tr><th scope="col">Done</th>${f.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: count }, (_, r) => `<tr class="${entry(plannerKey('flow-done-' + r)) === 'yes' ? 'planner-row-done' : ''}"><td><button class="habit-check ${entry(plannerKey('flow-done-' + r)) === 'yes' ? 'checked' : ''}" data-planner-done="${r}" aria-label="Mark row ${r + 1} done" aria-pressed="${entry(plannerKey('flow-done-' + r)) === 'yes'}">${entry(plannerKey('flow-done-' + r)) === 'yes' ? '✓' : ''}</button></td>${f.columns.map((c, i) => `<td data-label="${esc(c)}">${ruled(plannerKey(`flow-cell-${r}-${i}`), `${c}, row ${r + 1}`, 'data-no-quick-delete')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>${count < 100 ? '<button class="text-action" data-planner-row>Add a row</button>' : ''}</section><details class="planner-extra" ${entry(plannerKey('flow-note')) ? 'open' : ''}><summary>3. ${esc(f.noteTitle)} (optional)</summary><p class="planner-guide">${esc(f.noteGuide)}</p>${ruled(plannerKey('flow-note'), f.noteTitle, 'data-no-quick-delete')}</details>${plannerPrevious(record, count)}<details class="planner-extra" ${entry(plannerKey('next')) ? 'open' : ''}><summary>Create a task or reserve time</summary><p class="planner-guide">Choose an action from your list to send to your to-do list or calendar.</p>${ruled(plannerKey('next'), 'Action to schedule', 'data-no-quick-delete')}<div class="planner-toolbar"><button class="secondary" data-planner-task>Make a task</button><button class="secondary" data-planner-event>Schedule time</button><span class="planner-saving" data-saving-status></span></div></details>`,
    );
  }
  if (plannerPinned) {
    plannerPage = null;
    const pinned = records.filter((r) => r.pinned && !r.archived);
    return `<div class="planner-toolbar"><button class="secondary" data-planner-library>Browse all forms</button></div><div class="planner-cards">${pinned.map((r) => `<button class="planner-card" data-planner-open="${r.key}">${plannerToolIcon(r.template.id, plannerHomeCategory(r.template)?.id)}<strong>${esc(r.title)}</strong><span>${esc(r.template.title)}</span></button>`).join('') || '<p class="empty-note">Open a saved form and choose “Pin to tabs” to keep it here.</p>'}</div>`;
  }

  if (plannerMode === 'custom')
    return renderCustomLibrary({
      records: savedPlanningForms(records.filter((r) => r.template.id === 'custom')),
      esc,
    });
  plannerPage = null;
  const templateRecords = savedPlanningForms(records),
    active = templateRecords
      .filter((r) => !r.archived)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned)),
    archived = templateRecords.filter((r) => r.archived);
  if (plannerManagingForms) {
    const activeCards = `<div class="planner-saved-list">${active.map((record) => renderSavedFormCard({ record, esc, kind: 'planner-saved-item', search: true, selectable: true, subtitle: record.template.title + (entry(`form:${record.key}:date`) ? ' · ' + entry(`form:${record.key}:date`) : '') })).join('') || '<p class="planner-guide">No forms saved yet. Forms you start using will appear here.</p>'}<p id="planner-saved-no-match" class="planner-guide" hidden>No saved forms match this search.</p></div>`;
    const archivedCards = `<div class="planner-saved-list">${archived.map((record) => renderSavedFormCard({ record, esc, kind: 'planner-saved-item', selectable: true })).join('')}</div>`;
    return `<div class="planner-hub planner-management"><div class="planner-toolbar">${plannerBackButton('planner-manage-back', 'Back to Planning Tools')}</div><section class="my-forms-management"><h2>My Forms</h2><p class="planner-guide">Your saved forms and plans. Pick up where you left off.</p><label class="planner-search-label">Search saved forms<input type="search" id="planner-saved-search" data-no-writing-tools placeholder="Search saved forms..." autocomplete="off" value="${esc(plannerSavedSearch)}"></label>${renderFormBatch({ records: active, cards: activeCards })}${archived.length ? `<details data-planner-archive-list><summary>Archived forms (${archived.length})</summary>${renderFormBatch({ records: archived, archived: true, cards: archivedCards })}</details>` : ''}<button class="text-action planner-legacy" data-planner-legacy>Your existing goals</button></section>${templateLibrary.html()}</div>`;
  }
  const prefs = getLibraryPreferences(),catalogue=plannerCatalogue();
  const recent = active.slice().sort((a,b)=>
    (entry(`form:${b.key}:accessed`) || entry(`form:${b.key}:edited`) || '').localeCompare(
    entry(`form:${a.key}:accessed`) || entry(`form:${a.key}:edited`) || '')).slice(0,3);
  return `<div class="planner-hub planner-explore planner-library"><section class="planner-explore-forms"><h2 class="sr-only" id="planner-explore-heading" tabindex="-1">Planning Tools library</h2><div id="planner-catalogue"><details class="library-browse" data-library-browse ${prefs.controlsOpen?'open':''}><summary><span>Search &amp; filters</span><small data-library-browse-summary>${esc(plannerBrowseSummary())}</small></summary><div class="library-browse-body"><label class="planner-search-label library-search"><span class="sr-only">Search planning tools</span><input type="search" id="planner-search" data-no-writing-tools placeholder="Search your tools..." autocomplete="off" value="${esc(plannerSearch)}"></label><div data-library-filter-content>${catalogue.controls}</div></div></details><div data-library-results>${catalogue.results}</div></div></section><section class="planner-my-forms library-saved"><div class="library-saved-heading"><details data-library-saved ${prefs.savedOpen?'open':''}><summary>My Saved Forms &amp; Plans <small>${active.length}</small></summary>${recent.length?`<div class="planner-recent-list">${recent.map(record=>renderSavedFormCard({record,esc,kind:'planner-recent-item',subtitle:plannerEditedLabel(record.key),icon:plannerToolIcon(record.template.id,plannerHomeCategory(record.template)?.id)})).join('')}</div>`:'<p class="planner-empty">Your saved forms will appear here.</p>'}</details><button class="text-action" data-planner-manage>Manage forms</button></div></section><div data-planner-reminders>${renderFormNotebookReminders({records,entry,esc})}</div></div>`;

}

// Three small editorial stationery scenes for the planning front page.
function plannerLandingArt(kind) {
  const scenes = {
    shared: `<ellipse cx="96" cy="98" rx="77" ry="14" fill="#174b42" opacity=".1"/>
      <g transform="translate(15 32) rotate(-13 40 34)" stroke="#4d766e" stroke-width="1.2" stroke-linejoin="round">
        <rect x="3" y="4" width="72" height="58" rx="6" fill="#d7e6dd"/><path d="M5 11l34 28 33-28M5 56l24-22M72 56L49 34" fill="none"/>
        <path d="M22 15h33" stroke="#aec5b9"/><circle cx="39" cy="40" r="6" fill="#b47d53" stroke="#88563b"/><path d="M37 40l2 2 4-4" fill="none" stroke="#fff7e7" stroke-width="1.6"/>
      </g><g transform="translate(85 10) rotate(12 29 38)" stroke="#426b61" stroke-width="1.1">
        <rect x="2" y="3" width="56" height="68" rx="3" fill="#fffaf0"/><rect x="8" y="9" width="44" height="39" rx="2" fill="#a5d1ce"/>
        <circle cx="40" cy="18" r="5" fill="#f4d783" stroke="none"/><path d="M8 42l14-18 10 13 9-8 11 15v4H8z" fill="#67988b" stroke="none"/><path d="M9 49l13-9 8 5 11-6 11 8v2" fill="#356e5a" stroke="none"/>
        <path d="M14 55h32M19 61h22" stroke="#c4b7a2" stroke-linecap="round"/>
      </g><g transform="translate(52 23) rotate(-4 35 46)" stroke="#427366" stroke-width="1.2">
        <rect x="0" y="5" width="69" height="85" rx="5" fill="#497d6d"/><rect x="5" y="0" width="69" height="86" rx="5" fill="#fff9e9"/>
        <path d="M18 15h43" stroke="#8fa79a" stroke-width="2.5" stroke-linecap="round"/>
        <g fill="none" stroke="#78988b"><rect x="17" y="25" width="9" height="9" rx="1"/><rect x="17" y="41" width="9" height="9" rx="1"/><rect x="17" y="57" width="9" height="9" rx="1"/><path d="M19 29l2 2 4-5M19 45l2 2 4-5" stroke="#477967" stroke-width="1.8"/>
        <path d="M31 29h28M31 45h22M31 61h29M17 76h41" stroke="#bcbcac" stroke-linecap="round"/></g>
      </g><g fill="#d3a45c"><circle cx="153" cy="18" r="3"/><circle cx="20" cy="18" r="2"/><path d="M151 75v10m-5-5h10" stroke="#be9150" stroke-width="1.6" stroke-linecap="round"/></g>`,
    build: `<ellipse cx="92" cy="101" rx="75" ry="12" fill="#8a4938" opacity=".11"/>
      <g transform="translate(16 16) rotate(-9 42 43)" stroke="#a16b52" stroke-width="1">
        <rect width="75" height="84" rx="5" fill="#e9ab81"/><path d="M8 12H65M8 24H65M8 36H65M8 48H65M8 60H65M8 72H65" stroke="#c38464" opacity=".5"/>
        <rect x="8" y="5" width="70" height="83" rx="3" fill="#fff9ed"/><path d="M17 20H62M17 27H54" stroke="#957a6b" stroke-width="1.6" stroke-linecap="round"/>
        <rect x="16" y="37" width="23" height="23" rx="3" fill="#d6e3d6"/><path d="M20 54l5-7 5 5 4-9" stroke="#7b9a87" fill="none" stroke-width="1.8"/>
        <path d="M46 39h17M46 46h15M46 53h18M17 70H65M17 77H53" stroke="#d1bbab" stroke-linecap="round"/>
      </g><g transform="translate(85 9) rotate(7 34 42)" stroke="#886f8c" stroke-width="1.2">
        <rect x="0" y="3" width="64" height="88" rx="4" fill="#bfaac8"/><rect x="4" y="0" width="64" height="87" rx="4" fill="#f8f0fc"/>
        <path d="M13 13h42M13 20h30" stroke="#a58eab" stroke-width="2" stroke-linecap="round"/>
        <rect x="13" y="30" width="46" height="12" rx="3" fill="#e3c2cd" stroke="none"/><path d="M17 36h25" stroke="#a17b89" stroke-linecap="round"/>
        <rect x="13" y="49" width="18" height="19" rx="2" fill="#ecd79b" stroke="none"/><path d="M18 56h8M18 62h8" stroke="#bba265"/>
        <rect x="36" y="49" width="23" height="19" rx="2" fill="#a8c7be" stroke="none"/><path d="M40 63l5-7 4 4 6-8" fill="none" stroke="#578473"/>
        <path d="M13 77h45" stroke="#cfc0d0"/>
      </g><g transform="translate(117 16) rotate(32 16 46)" stroke="#9e653a" stroke-width="1">
        <rect x="12" y="0" width="8" height="71" rx="2" fill="#e2b45f"/><path d="M15 6v57M20 10h-8" stroke="#a9703f"/><path d="M12 70h8l-4 13z" fill="#e9d4ac"/><path d="M15 80h2l-1 4z" fill="#4d433a"/>
      </g><g stroke="#b2765d" stroke-width="1.6" stroke-linecap="round"><path d="M24 8v9m-4.5-4.5h9M151 92v8m-4-4h8"/><circle cx="162" cy="31" r="2" fill="#d5a563" stroke="none"/></g>`,
    explore: `<ellipse cx="94" cy="103" rx="81" ry="12" fill="#264982" opacity=".09"/>
      <g transform="translate(13 22) rotate(-9 35 34)" stroke="#627e9b" stroke-width="1.1"><rect width="63" height="69" rx="6" fill="#adc6dc"/><rect x="5" y="3" width="63" height="69" rx="4" fill="#fffaf0"/>
        <path d="M13 14h46" stroke="#99abc1" stroke-width="2.5" stroke-linecap="round"/><path d="M15 46h11V31H15z" fill="#8aaf9b" stroke="none"/><path d="M30 46h11V24H30z" fill="#d6ae69" stroke="none"/><path d="M45 46h11V19H45z" fill="#8ea9c6" stroke="none"/>
        <path d="M14 55h43M14 62h29" stroke="#c9c3b5" stroke-linecap="round"/>
      </g><g transform="translate(51 9) rotate(7 42 45)" stroke="#526b8d" stroke-width="1.2">
        <rect x="2" y="8" width="80" height="90" rx="7" fill="#567b9d"/>
        <rect x="6" y="4" width="75" height="88" rx="4" fill="#d4cec1"/><rect x="9" y="0" width="73" height="88" rx="4" fill="#fff9e9"/>
        <path d="M82 17h10v15H82" fill="#c58b6b"/><path d="M82 37h10v15H82" fill="#83aa91"/><path d="M82 57h10v15H82" fill="#dcbf76"/>
        <path d="M31 13h36" stroke="#7b99a4" stroke-width="2.2" stroke-linecap="round"/>
        <rect x="22" y="25" width="16" height="16" rx="4" fill="#dce9db" stroke="none"/><path d="M30 36v-7m0 4l-4-3m4 3l4-3" stroke="#66896c" stroke-width="1.5" stroke-linecap="round"/>
        <rect x="45" y="25" width="16" height="16" rx="4" fill="#f7e2b6" stroke="none"/><path d="M50 29v8h7m-5-7h4" fill="none" stroke="#b28b45" stroke-linecap="round"/>
        <rect x="22" y="48" width="16" height="16" rx="4" fill="#e8d8e5" stroke="none"/><path d="M26 53h8v7h-8zM30 53v7" stroke="#987692" fill="none"/>
        <rect x="45" y="48" width="16" height="16" rx="4" fill="#d5e4f1" stroke="none"/><path d="M50 59l3-7 3 7z" fill="#7499b6" stroke="none"/>
        <path d="M22 75h42" stroke="#b9bdbe" stroke-linecap="round"/>
        <path d="M7 13c-12 0-12 9 0 9M7 33c-12 0-12 9 0 9M7 53c-12 0-12 9 0 9M7 73c-12 0-12 9 0 9" stroke="#8b9ca4" stroke-width="2.1" fill="none" stroke-linecap="round"/>
      </g><g transform="translate(126 57) rotate(12 17 23)" stroke="#ac8452" stroke-width="1.1"><rect width="32" height="40" rx="3" fill="#e9cb8b"/><path d="M6 11h20M6 18h17M6 25h20M6 32h12" stroke="#b89b64" stroke-linecap="round"/><path d="M0 8h32" stroke="#ac8452" stroke-width="2"/></g><path d="M150 20v11m-5.5-5.5h11M33 11v8m-4-4h8" stroke="#9aaeae" stroke-width="1.6" stroke-linecap="round"/><circle cx="164" cy="44" r="2" fill="#d2ae67"/>`
  };
  return `<span class="planner-landing-art" aria-hidden="true"><svg viewBox="0 0 180 120" xmlns="http://www.w3.org/2000/svg" focusable="false">${scenes[kind] || ''}</svg></span>`;
}

function plannerHomeCategory(t) {
  return plannerCategories.find(c=>c.id===availableApplications.find(tool=>tool.id===t.id)?.primaryCategory || c.id===legacyPlanningForms.find(form=>form.id===t.id)?.category);
}
const plannerToolEmojis = {
  'survey-studio': '📊',
  gym: '🏋️',
  'pack-go': '🧳',
  holiday: '🗺️',
  celebration: '🎉',
  project: '🧩',
  move: '📦',
  'moving-planner': '🚚',
  'home-improvement': '🛠️',
  'meal-week': '🍲',
  'learning-plan': '📚',
  presentation: '🎤',
  conference: '🎟️',
  weekend: '🌳',
  'family-event': '👨‍👩‍👧‍👦',
  purchase: '🛍️',
  garden: '🪴',
  'fitness-project': '🏃',
  creative: '🎨',
  'household-budget': '💷',
  volunteer: '🤝',
  'job-change': '💼',
  'busy-period': '📆',
  season: '🌱',
  'normal-day': '☀️',
  morning: '🌅',
  evening: '🌙',
  'weekly-reset': '🗓️',
  'time-audit': '⏱️',
  energy: '🔋',
  'task-triage': '✅',
  desk: '🖥️',
  digital: '💻',
  email: '✉️',
  paperwork: '📑',
  household: '🏠',
  'meal-routine': '🥕',
  'money-admin': '🧾',
  'learning-log': '✏️',
  habit: '🔁',
  procrastination: '🪜',
  decision: '⚖️',
  boundaries: '🛡️',
  'monthly-review': '📖',
};
function plannerToolIcon(id, category) {
  if (id === 'shopping-list')
    return `<span class="planner-choice-icon tool-icon tool-icon-home shopping-tool-icon">${shoppingIcon()}</span>`;
  return `<span class="planner-choice-icon tool-icon tool-icon-${esc(category || 'personal')}" aria-hidden="true">${plannerToolEmojis[id] || '✦'}</span>`;
}
// Preserve the original asset bytes and full image proportions.
function plannerToolIllustration(tool){
  if(tool.existingArt) return `<span class="library-existing-art">${plannerLandingArt(tool.existingArt)}</span>`;
  if(!tool.picture)return plannerToolIcon(tool.icon||tool.id,tool.primaryCategory);
  return `<span class="planner-tool-art" aria-hidden="true"><img class="library-tool-picture" src="${esc(tool.picture)}" alt="" loading="lazy" decoding="async"></span>`;
}
function plannerEditedLabel(key) {
  const value = entry(`form:${key}:edited`);
  if (!value) return 'Ready to continue';
  const d = new Date(value);
  if (!Number.isFinite(d.getTime())) return 'Recently edited';
  const days = Math.floor((Date.now() - d.getTime()) / 86400000);
  return days < 1 ? 'Edited today' : days === 1 ? 'Edited yesterday' : `Edited ${days} days ago`;
}
// These are small device preferences, not notebook content. No cloud writes.
let libraryPrefsCache;
function getLibraryPreferences(){
  if(!libraryPrefsCache){
    try {libraryPrefsCache=libraryPreferences(JSON.parse(localStorage.getItem(KEY+'-planning-library-v1')||'null'));}
    catch {libraryPrefsCache=libraryPreferences(null);}
  }
  return libraryPrefsCache;
}
function setLibraryPreferences(patch){
  libraryPrefsCache=libraryPreferences({...getLibraryPreferences(),...patch});
  try {localStorage.setItem(KEY+'-planning-library-v1',JSON.stringify(libraryPrefsCache));}catch{}
}
function recordLibraryUse(id){
  if(!availableApplications.some(tool=>tool.id===id))return;
  const current=getLibraryPreferences().recent;
  setLibraryPreferences({recent:[id,...current.filter(item=>item!==id)]});
}
function plannerCatalogue() {
  const query=plannerSearch.trim(), category=libraryCategory(plannerCategory), prefs=getLibraryPreferences();
  const cards=libraryApplications(query,category,prefs);
  const activeIds=new Set(prefs.favourites);
  const form=tool=>{
    const route=tool.route;
    const attrs=route.href?`href="${esc(route.href)}"`:route.shared?'data-shared-open=""':route.mode?`data-planner-choice="${esc(route.mode)}"`:`data-planner-template="${esc(route.template)}"`;
    const tag=route.href?'a':'button';
    const pin=tool.id==='survey-studio'?toolTabPin('surveys',true):catalogueToolPin(tool.mode||tool.id,tool.title);
    const selected=activeIds.has(tool.id);
    return `<div class="planner-tool-tile library-tile"><${tag} ${tag==='button'?'type="button"':''} class="planner-card" data-illustrated data-library-open="${esc(tool.id)}" ${attrs}>${plannerToolIllustration(tool)}<strong>${esc(tool.title)}</strong><span>${esc(tool.summary)}</span><small class="planner-card-footer"><span>${esc(plannerCategories.find(c=>c.id===tool.primaryCategory)?.title||'')}</span><span class="planner-card-open">Open <span aria-hidden="true">→</span></span></small></${tag}><button type="button" class="library-favourite" data-library-favourite="${esc(tool.id)}" aria-pressed="${selected}" aria-label="${selected?'Remove':'Add'} ${esc(tool.title)} ${selected?'from':'to'} favourites" title="${selected?'Remove from':'Add to'} favourites"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m12 3 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3-4.6-4.5 6.3-.9z"/></svg></button>${pin||'<span class="library-pin-spacer" aria-hidden="true"></span>'}</div>`;
  };
  const shortcuts=(title,ids,kind)=>{
    const tools=ids.map(id=>availableApplications.find(tool=>tool.id===id)).filter(Boolean);
    return tools.length?`<section class="library-shortcuts" aria-label="${title}"><h2>${title}</h2><div>${tools.map(tool=>`<button type="button" data-library-shortcut="${esc(tool.id)}" class="library-shortcut">${esc(tool.title)} <span aria-hidden="true">→</span></button>`).join('')}</div></section>`:'';
  };
  const filters=[{id:'all',title:'All Tools'},...plannerCategories].map(c=>`<button type="button" class="library-filter planner-category-card" data-planner-category="${c.id}" aria-pressed="${(category||'all')===c.id}">${esc(c.title)}</button>`).join('');
  const words=query.toLowerCase().split(/\s+/).filter(Boolean);
  const forms=legacyPlanningForms.filter(t=>(!category||t.category===category)&&words.every(w=>[t.title,t.summary,plannerCategories.find(c=>c.id===t.category)?.title].join(' ').toLowerCase().includes(w)));
  const controls=`${!query&&!category?shortcuts('My Favourites',prefs.favourites,'favourites')+shortcuts('Recently Used',prefs.recent.slice(0,4),'recent'):''}<div class="library-controls"><div class="library-filters" aria-label="Filter planning tools">${filters}</div><label class="library-sort">Sort <select data-library-sort aria-label="Sort tools"><option value="alphabetical" ${prefs.sort==='alphabetical'?'selected':''}>A–Z</option><option value="recent" ${prefs.sort==='recent'?'selected':''}>Recently used</option></select></label></div>`;
  const results=`<div class="planner-catalogue-heading"><h2 class="planner-catalogue-title">${query?'Search results':category?esc(plannerCategories.find(c=>c.id===category)?.title):'All Tools'}</h2><span class="planner-result-count" role="status">${cards.length} ${cards.length===1?'tool':'tools'}</span></div>${cards.length?`<div class="planner-cards library-grid">${cards.map(form).join('')}</div>`:'<p class="empty-note">No matching applications. Try another search or choose All Tools.</p>'}${forms.length?`<details class="library-form-templates" ${query?'open':''}><summary>Ready-made planning forms <small>${forms.length}</small></summary><div class="library-form-grid">${forms.map(t=>`<button type="button" data-planner-template="${esc(t.id)}" class="library-form-card">${plannerToolIcon(t.id,t.category)}<span><strong>${esc(t.title)}</strong><small>${esc(t.summary)}</small></span></button>`).join('')}</div></details>`:''}`;
  return {controls,results};
}
function plannerBrowseSummary(){
  const query=plannerSearch.trim(),category=plannerCategories.find(c=>c.id===libraryCategory(plannerCategory));
  return query?'Search active':category?category.title:'All tools';
}
function refreshLibrary(focusSelector){
  if(document.querySelector('[data-planning-demo]'))dayFeatureHelp.closePage();
  const catalogue=document.querySelector('#planner-catalogue');
  if(!catalogue)return;
  const view=plannerCatalogue();
  catalogue.querySelector('[data-library-filter-content]').innerHTML=view.controls;
  catalogue.querySelector('[data-library-results]').innerHTML=view.results;
  catalogue.querySelector('[data-library-browse-summary]').textContent=plannerBrowseSummary();
  if(focusSelector)catalogue.querySelector(focusSelector)?.focus({preventScroll:true});
}
document.addEventListener('toggle',e=>{
  if(e.target.matches?.('[data-library-saved]'))setLibraryPreferences({savedOpen:e.target.open});
  if(e.target.matches?.('[data-library-browse]')&&e.target.isConnected)setLibraryPreferences({controlsOpen:e.target.open});
},true);
document.addEventListener('change',e=>{
  if(e.target.matches?.('[data-library-sort]')){
    setLibraryPreferences({sort:e.target.value}); refreshLibrary('[data-library-sort]');
  }
});
document.addEventListener('click',e=>{
  const card=e.target.closest?.('[data-library-open]');
  if(card)recordLibraryUse(card.dataset.libraryOpen);
},true);
function plannerFilterSaved() {
  const query = (plannerManagingForms ? plannerSavedSearch : plannerSearch).toLowerCase().trim(),
    buttons = app.querySelectorAll('[data-saved-match]');
  let count = 0;
  buttons.forEach((b) => {
    b.hidden = !b.dataset.savedMatch.includes(query);
    if (!b.hidden) count++;
    else {
      const field = b.querySelector('[data-planner-bulk-select]');
      if (field) field.checked = false;
    }
  });
  app.querySelectorAll('[data-planner-batch]').forEach(plannerUpdateBatch);
  const message = document.querySelector('#planner-saved-no-match');
  if (message) message.hidden = !query || count > 0 || !buttons.length;
}
function plannerPrevious(record, count) {
  const t = record.template,
    hasOld =
      t.sections.some((_, i) => entry(plannerKey('section-' + i))) ||
      Array.from({ length: count }, (_, r) =>
        t.columns.some((_, c) => entry(plannerKey(`cell-${r}-${c}`))),
      ).some(Boolean);
  if (!hasOld) return '';
  return `<details class="planner-extra"><summary>Your previous answers</summary><p class="planner-guide">Your earlier writing is kept here with its original headings. You can still edit it.</p>${t.sections.map((x, i) => (entry(plannerKey('section-' + i)) ? `<section><h2>${esc(x.title)}</h2>${ruled(plannerKey('section-' + i), x.title, 'data-no-quick-delete')}</section>` : '')).join('')}<div class="planner-table-scroll"><table class="planner-table"><thead><tr>${t.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: count }, (_, r) => (t.columns.some((_, c) => entry(plannerKey(`cell-${r}-${c}`))) ? `<tr>${t.columns.map((c, i) => `<td>${ruled(plannerKey(`cell-${r}-${i}`), `${c}, previous row ${r + 1}`, 'data-no-quick-delete')}</td>`).join('')}</tr>` : '')).join('')}</tbody></table></div></details>`;
}
function plannerNew(type) {
  const t = plannerTemplates.find((t) => t.id === type);
  if (!t) return;
  if (type === 'meal-week') {
    plannerManagingForms = false;
    plannerPinned = false;
    plannerPage = null;
    plannerMode = 'meals';
    section = 'goals';
    closed = false;
    render();
    return;
  }
  plannerManagingForms = false;
  plannerPage = id();
  const now = new Date().toISOString();
  state.entries[plannerKey('type')] = type;
  state.entries[plannerKey('title')] = t.title;
  state.entries[plannerKey('rows')] = '4';
  state.entries[plannerKey('edited')] = now;
  state.entries[plannerKey('accessed')] = now;
  if (type === 'pack-go') {
    PackGo.initialisePacking(state.entries, plannerPage);
    packing.setView('setup');
  }
  save();
  plannerMode = 'forms';
  section = 'goals';
  closed = false;
  render();
}
document.addEventListener('change', (e) => {
  if (e.target.matches('[data-planner-bulk-select]'))
    plannerUpdateBatch(e.target.closest('[data-planner-batch]'));
});
function plannerClick(data, button) {
  const openedTool=availableApplications.find(tool=>
    (data.plannerChoice && (tool.route.mode===data.plannerChoice || tool.route.template===data.plannerChoice)) ||
    (data.plannerTemplate && (tool.id===data.plannerTemplate)) ||
    (data.plannerOpen && (tool.id===plannerRecords().find(r=>r.key===data.plannerOpen)?.template.id))
  );
  if(openedTool) recordLibraryUse(openedTool.id);

  if(plannerMode==='verdant'){
    if('vdRetry' in data){loadVerdant();render();return true;}
    if(verdantInstance?.handle(data,button))return true;
  }
  if (plannerMode === 'savings' && getSavingsFinder().handle(data, button)) return true;
  if (plannerMode === 'diy' && getDiyWorkshop().handle(data, button)) return true;
  if (
    plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'household-budget' &&
    getBudgetPlanner().handle(data)
  )
    return true;
  if (plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'moving-planner') {
    if (data.moveSection) return getMovingPlanner().handle('section', data.moveSection);
    if (Object.keys(data).some((key) => key.startsWith('move')))
      return getMovingPlanner().handle(data.moveAction, data.moveValue ?? data.moveId);
  }
  if (plannerMode === 'meals' && Object.keys(data).some((key) => key.startsWith('mp')))
    return mealPlanner.handle(data).catch((err) => toast(err.message));
  if (
    typeof plannerMode !== 'undefined' &&
    plannerMode === 'travel' &&
    Object.keys(data).some((key) => key.startsWith('travel'))
  )
    return getTravelPlanner()
      .handle(data)
      .catch((err) => toast(err.message));
  if ('templateSaveSheet' in data || data.plannerSave) {
    savePlanningSheet(data.plannerSave || plannerPage);
    return true;
  }
  if (Object.keys(data).some((key) => key.startsWith('template'))) {
    try {
      return templateLibrary.handle(data);
    } catch (err) {
      toast(err.message);
      return true;
    }
  }
  if ('plannerRoot' in data) {
    plannerMode = null;
    plannerPinned = false;
    plannerManagingForms = false;
    plannerPage = null;
    plannerCategory = null;
    plannerSearch = '';
    section = 'goals';
    render();
    return true;
  }
  if ('plannerManage' in data) {
    plannerMode = 'forms';
    plannerManagingForms = true;
    plannerSavedSearch = '';
    plannerCategory = null;
    plannerSearch = '';
    render();
    return true;
  }
  if ('plannerManageBack' in data) {
    plannerManagingForms = false;
    render();
    document.querySelector('#planner-explore-heading')?.focus();
    return true;
  }
  if (data.plannerChoice === 'shopping') {
    openShoppingList();
    return true;
  }
  const shortcut = Object.hasOwn(PLANNER_TOOL_TABS, data.plannerChoice)
    ? PLANNER_TOOL_TABS[data.plannerChoice]
    : null;
  if (shortcut?.template) {
    const record = preferredToolRecord(shortcut.template);
    if (record) return plannerClick({ plannerOpen: record.key }, button);
    plannerNew(shortcut.template);
    return true;
  }
  if (data.plannerChoice) {
    packingTripReturn=null;
    closed = false;
    section = 'goals';
    templateLibrary.reset();
    plannerMode =
      data.plannerChoice === 'reading-room'
        ? 'reading-room'
        : data.plannerChoice === 'meditation'
        ? 'meditation'
        : data.plannerChoice === 'nightfall'
        ? 'nightfall'
        : data.plannerChoice === 'diary'
        ? 'diary'
        : data.plannerChoice === 'verdant'
        ? 'verdant'
        : data.plannerChoice === 'savings'
        ? 'savings'
        : data.plannerChoice === 'diy'
          ? 'diy'
          : data.plannerChoice === 'learning'
            ? 'learning'
            : data.plannerChoice === 'travel'
              ? 'travel'
              : data.plannerChoice === 'meals'
                ? 'meals'
                : data.plannerChoice === 'custom'
                  ? 'custom'
                  : 'forms';
    plannerManagingForms = false;
    plannerPinned = false;
    plannerPage = null;
    if(plannerMode==='meditation')meditationError='';
    if(plannerMode==='reading-room')readingRoomError='';
    if (plannerMode === 'diary'){diaryError='';diaryStartDay=dateKey(new Date());if(diaryInstance&&diaryOwner===KEY){diaryInstance.open(diaryStartDay);diaryStartDay=null;}}
    if (plannerMode === 'verdant'&&data.verdantOpen)gardenOpenPending=data.verdantOpen;
    if (plannerMode === 'meals') mealPlanner.open();
    if (plannerMode === 'forms' && data.plannerCategory) {
      plannerCategory = libraryCategory(data.plannerCategory);
      plannerSearch = '';
    }
    render();
    return true;
  }
  if (Object.keys(data).some((key) => key.startsWith('custom'))) {
    customBuilder.handle(data).catch((err) => toast(err.message));
    return true;
  }
  if ('plannerLibrary' in data) {
    plannerMode = 'forms';
    plannerPinned = false;
    plannerPage = null;
    section = 'goals';
    render();
    return true;
  }
  if (data.plannerPin) {
    const record = plannerRecords().find((item) => item.key === data.plannerPin && !item.archived);
    if (!record) return true;
    if (accountLocked || storageCorrupt || externalChange || pendingNotebookPatch) {
      toast('Your notebook needs attention or is still saving. Try the tab again shortly.');
      return true;
    }
    const pin = !record.pinned || record.tabHidden;
    const fromHeader = button?.closest('.book-head,.budget-heading-controls');
    const tabs = structuredClone(
      (state.settings.customTabs || []).filter((tab) => tab.formKey !== record.key),
    );
    const tabId = 'form:' + record.key,
      stem = 'form:' + record.key + ':';
    const flags = pin
      ? { [stem + 'pinned']: 'yes', [stem + 'archived']: 'no' }
      : { [stem + 'pinned']: 'no', [stem + 'saved-sheet']: 'yes' };
    if (pin) {
      if (!record.pinned && record.template.id === 'custom') {
        const keys = [stem + 'custom-definition', stem + 'layout-edit'];
        const prior = Object.fromEntries(keys.map((key) => [key, state.entries[key]]));
        if (customBuilder.finish(record.key))
          for (const key of keys) flags[key] = state.entries[key];
        applyNotebookPatch(state.entries, prior);
      }
      const restored = structuredClone(
        customNavigationTab(record.key) || { id: id(), formKey: record.key, label: record.title },
      );
      delete restored.hidden;
      tabs.push(restored);
    }
    void saveTabChange(
      { customTabs: tabs, navigationOrder: changedTabOrder(tabId, pin) },
      flags,
    ).then((saved) => {
      if (!saved) return;
      render();
      (fromHeader
        ? document.querySelector(
            '.book-head [data-planner-pin],.budget-heading-controls [data-planner-pin]',
          )
        : [
            ...document.querySelectorAll(
              '.planner-record-footer [data-planner-pin],.planner-tool-tile [data-planner-pin]',
            ),
          ].find((item) => item.dataset.plannerPin === record.key)
      )?.focus({ preventScroll: true });
      if (pin) revealNotebookTab(tabId);
      toast(pin ? 'Pinned to notebook tabs.' : 'Tab unpinned. Your form is still in My Forms.');
    });
    return true;
  }
  if ('plannerDone' in data) {
    const k = plannerKey('flow-done-' + data.plannerDone);
    state.entries[k] = entry(k) === 'yes' ? 'no' : 'yes';
    save();
    render();
    return true;
  }

  if (data.libraryFavourite) {
    const id=data.libraryFavourite, prefs=getLibraryPreferences();
    if(availableApplications.some(tool=>tool.id===id)){
      setLibraryPreferences({favourites:prefs.favourites.includes(id)?prefs.favourites.filter(item=>item!==id):[...prefs.favourites,id]});
      refreshLibrary(`[data-library-favourite="${id}"]`);
    }
    return true;
  }
  if(data.libraryShortcut){
    if(availableApplications.some(tool=>tool.id===data.libraryShortcut))document.querySelector(`[data-library-open="${data.libraryShortcut}"]`)?.click();
    return true;
  }
  if (data.plannerCategory) {
    plannerPinned = false;
    plannerCategory = libraryCategory(data.plannerCategory);
    plannerPage = null;
    refreshLibrary(`[data-planner-category="${plannerCategory||'all'}"]`);
    return true;
  }
  if ('plannerCategories' in data) {
    plannerCategory = null;
    plannerSearch = '';
    render();
    document.querySelector('#planner-explore-heading')?.focus();
    return true;
  }
  if ('plannerHome' in data) {
    if (!plannerMode) plannerMode = 'forms';
    plannerManagingForms = false;
    plannerPage = null;
    render();
    return true;
  }
  if ('plannerLegacy' in data) {
    plannerPage = 'legacy';
    render();
    return true;
  }
  if (data.plannerTemplate) {
    if (data.plannerTemplate === 'household-budget') {
      // The catalogue and a pinned tab must reach the same saved planner.
      // Prefer a populated copy; never create a blank replacement on a conflict.
      const budget = preferredToolRecord('household-budget');
      if (budget) return plannerClick({ plannerOpen: budget.key }, button);
    }
    plannerNew(data.plannerTemplate);
    return true;
  }
  if (data.plannerOpen) {
    packingTripReturn=null;
    section = 'goals';
    closed = false;
    plannerPage = data.plannerOpen;
    state.entries[`form:${plannerPage}:accessed`] = new Date().toISOString();
    save();
    plannerMode =
      plannerRecords().find((r) => r.key === plannerPage)?.template.id === 'custom'
        ? 'custom'
        : 'forms';
    render();
    const openedRecord = plannerRecords().find((r) => r.key === data.plannerOpen);
    if (openedRecord?.template.id === 'household-budget' && Accounts.user && accountManager) {
      Promise.resolve(accountManager.check?.())
        .then(() => {
          if (
            plannerPage === data.plannerOpen &&
            !closed &&
            document.querySelector('.budget-cloud-loading, [data-budget-action=retry-load]')
          )
            render();
        })
        .catch(() => {});
    }
    return true;
  }
  if (data.plannerCopy) {
    const record = plannerRecords().find((r) => r.key === data.plannerCopy);
    if (record && record.template.id !== 'custom') {
      const title = record.title + ' — custom';
      customBuilder.create(
        title,
        definitionFromTemplate(record.template, plannerFlows[record.template.id], title),
      );
      toast('Copied into Build Your Own.');
    }
    return true;
  }
  if ('plannerBatchMode' in data || 'plannerBatchAll' in data || data.plannerBatchApply) {
    plannerBatchClick(button);
    return true;
  }
  if (data.plannerRestore) {
    changePlanningArchive([data.plannerRestore], 'restore');
    return true;
  }
  if (data.plannerDelete) {
    const record = plannerRecords().find((item) => item.key === data.plannerDelete);
    if (record?.archived)
      changePlanningArchive([record.key], 'delete', { custom: record.template.id === 'custom' });
    else deletePlanningSheet(data.plannerDelete);
    return true;
  }
  if (data.plannerArchive) {
    const k = `form:${data.plannerArchive}:archived`;
    state.entries[k] = entry(k) === 'yes' ? 'no' : 'yes';
    save();
    plannerPage = null;
    render();
    return true;
  }
  if ('plannerRow' in data) {
    state.entries[plannerKey('rows')] = String(
      Math.min(100, (Number(entry(plannerKey('rows'))) || 4) + 1),
    );
    save();
    render();
    return true;
  }
  if (
    ('plannerTask' in data && !entry(plannerKey('next')).trim()) ||
    ('plannerEvent' in data && !entry(plannerKey('next')).trim())
  ) {
    toast('Write the action you want to schedule first.');
    return true;
  }
  if ('plannerTask' in data) {
    taskForm(null, entry(plannerKey('next')).split('\n')[0] || plannerTitle());
    const f = document.querySelector('#task-form');
    f.querySelector('[name=notes]').value =
      `From Planning Tools: ${plannerTitle()}\n${entry(plannerKey('next'))}`;
    const d = entry(plannerKey('date'));
    if (d) f.querySelector('[name=date]').value = d;
    return true;
  }
  if ('plannerEvent' in data) {
    eventForm();
    const f = document.querySelector('#event-form');
    f.querySelector('[name=title]').value =
      entry(plannerKey('next')).split('\n')[0] || plannerTitle();
    f.querySelector('[name=notes]').value =
      `From Planning Tools: ${plannerTitle()}\n${entry(plannerKey('next'))}`;
    const d = entry(plannerKey('date'));
    if (d) {
      f.querySelector('[name=date]').value = d;
      f.querySelector('[name=endDate]').value = d;
    }
    return true;
  }
  return false;
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'planner-search') {
    plannerSearch = e.target.value;
    plannerCategory = null;
    refreshLibrary();
    plannerFilterSaved();
  }
  if (e.target.id === 'planner-saved-search') {
    plannerSavedSearch = e.target.value;
    plannerFilterSaved();
  }
  customBuilder.input(e.target);
  if (e.target.dataset.entry?.startsWith('form:') && e.target.dataset.entry.endsWith(':title')) {
    const h = app.querySelector('.book-head h1');
    if (h) h.textContent = e.target.value || 'Planning Tools';
  }
});
document.addEventListener('focusin', (e) => {
  const field = e.target,
    isDefaultTitle =
      field.matches('input[data-entry^="form:"][data-entry$=":title"]') &&
      field.value.trim().toLocaleLowerCase('en-GB') === 'my planning page';
  if (isDefaultTitle)
    queueMicrotask(() => {
      if (
        document.activeElement === field &&
        field.value.trim().toLocaleLowerCase('en-GB') === 'my planning page'
      )
        field.select();
    });
});

document.addEventListener('input', (e) => templateLibrary.input(e.target));

// Account foundation: local keys and recovery mirrors are scoped before loading.
accountManager = mountAccounts({
  beforeLogout:async()=>!reminderPush?.optedIn||await reminderPush.remove(),
  getState: () => state,
  captureImportReview: captureRestoreReview,
  importReviewCurrent: restoreReviewCurrent,
  commitReviewedCloud: (content,cloud,review,acceptReview) => applyVerifiedRestore(content,review,cloud,acceptReview),
  empty: emptyState,
  setCloud: (metadata) => {
    state._cloud = metadata;
  },
  receiveTasks: (tasks) => state.tasks.push(...tasks),
  receiveRecipes: (recipes) => {
    const key='meal-planner:data';
    const current=JSON.parse(state.entries[key]);
    state.entries[key]=JSON.stringify({...current,recipes});
    const form=modal.open&&modal.querySelector('#event-form');
    if(form&&!formDirty&&form.elements.mealRecipeId)mealPlanner.refreshCalendarCookbook(form);
  },
  canReceiveRecipes:()=>!!(modal.open&&!formDirty&&modal.querySelector('#event-form [name=mealRecipeId]')),
  apply: (content, cloud) => {
    applyCloudContent(content);
    state._cloud = cloud;
    if (!state.notes.some((n) => n.id === noteId)) noteId = state.notes[0]?.id || null;
  },
  checkLocal: async () => {
    const notebook=state,scope=KEY;
    await mirrorQueue.catch(()=>{});
    if(state!==notebook||KEY!==scope||accountLocked||externalChange||storageCorrupt)return false;
    let saved;
    try{saved=await readMirror(scope);}catch{return !accountLocked&&!externalChange&&!storageCorrupt&&KEY===scope&&state===notebook;}
    if(state!==notebook||KEY!==scope||accountLocked||externalChange||storageCorrupt)return false;
    if((Date.parse(saved?.savedAt)||0)>(Date.parse(notebook.savedAt)||0)){
      externalChange=true;updateSaveStatus();toast('Newer writing was saved on this device. Reload before continuing.');return false;
    }
    return true;
  },
  persist: async () => {
    if (accountLocked || externalChange || storageCorrupt)
      throw Error('Local notebook needs reload/recovery');
    const notebook=state,scope=KEY,generation=saveGeneration,priorTime=state.savedAt;
    const copy=structuredClone(state);
    copy.savedAt=new Date(Math.max(Date.now(),(Date.parse(priorTime)||0)+1)).toISOString();
    // Reserve this tab's timestamp before a new local edit can queue behind the
    // transaction, so that its own previous save is not mistaken for a rival.
    state.savedAt=copy.savedAt;
    // Do not overwrite the local cache before the atomic recovery-store check.
    // A competing tab may have been able to save only to IndexedDB.
    const write=mirrorQueue.catch(()=>{}).then(()=>writeMirror(copy,scope,{notNewerThan:priorTime}));
    mirrorQueue=write.catch(()=>{});
    let mirrorOK=false;
    try{await write;mirrorOK=true;}catch(error){
      if(error?.code==='newer_local_notebook'){
        if(KEY===scope&&state===notebook){externalChange=true;updateSaveStatus();toast('Newer writing was saved on this device. Reload before continuing.');}
        throw error;
      }
    }
    if(state!==notebook||KEY!==scope||accountLocked||externalChange||storageCorrupt)return;
    // A normal local save that occurred during this transaction is queued
    // behind it and must retain its own cache, timestamp and writing.
    if(saveGeneration!==generation||state.savedAt!==copy.savedAt)return;
    let localOK=false;
    try{localStorage.setItem(scope,JSON.stringify(copy));localOK=true;}catch{}
    storageError=!mirrorOK&&!localOK;
    if(storageError)throw Error('Local recovery storage unavailable. Export immediately.');
    reminderPush?.queue();
    updateSaveStatus();
  },
  finishLocal: () => Promise.all([mirrorQueue.catch(()=>{}),notebookHistory.settled()]),
  blocked: () => externalChange || accountLocked || storageCorrupt || Boolean(pendingNotebookPatch),
  editing: () =>
    googleTaskSync.busy ||
    !!inkDrawing ||
    !!pendingIdeaSave ||
    drawingPointers.size > 0 ||
    modal.open ||
    (document.activeElement?.matches('input,textarea,select,[contenteditable=true]') &&
     // Adding shopping items refocuses the now-empty textarea. This is not
     // an unsaved draft; allow the receiving list to refresh while it is blank.
     !(document.activeElement.matches('#shopping-add textarea')&&!document.activeElement.value.trim())),
  onStatus: accountCloudStatusChanged,
  render: () => {
    if (startupReady) render();
  },
  openModal,
  closeModal,
  toast,
  snapshot,
  exportNotebook: () => {
    const { _cloud, ...copy } = state;
    download('unbound-account-export.json', JSON.stringify(copy, null, 2), 'application/json');
    noteManualBackupExport();
  },
  lock: ({deleting=false}={}) => {
    const closing=[];
    dictation.dismiss();
    customBuilder.cancelRecording();
    noteMedia.cancel();
    taskView.cancel();
    microsoftCalendar.disconnect();
    accountLocked = true;
    readingRoomPending=null;readingRoomInstance?.setContext(KEY,false,false);
    ownerProgress.hide();
    if(deleting){
      const closedDiary=diaryInstance?.dispose?.();if(closedDiary)closing.push(closedDiary);
      meditationInstance?.setContext(KEY,false,false);
      nightfallInstance?.setContext(KEY,false,false);
      const captureClosed=quickCaptureController?.destroy?.({discard:true});if(captureClosed)closing.push(captureClosed);
    }
    publishDeskState();
    clearTimeout(taskSyncTimer);
    if(independentGoogle.selected()){const disconnected=independentGoogle.disconnect().catch(()=>{});if(deleting)closing.push(disconnected);}
    const clearedGoogle=Google.disconnect();if(deleting)closing.push(clearedGoogle);
    Dropbox.disconnect();OneDrive.disconnect();
    document.querySelector('#app').inert = true;
    document.querySelector('#modal').inert = true;
    if(deleting)return Promise.race([Promise.all(closing),new Promise((_,reject)=>setTimeout(()=>reject(Error('Some device operations were still closing.')),6000))]);
  },
  // Cloud snapshots omit device-only preferences and Google caches by design.
  // Validate a hydrated copy without modifying the stored cloud payload.
  validateBackup: (data) =>
    validateBackup({
      ...emptyState(),
      ...data,
      settings: { ...emptyState().settings, ...data.settings },
      cachedGoogle: [],
      googleCalendars: [],
    }),
});

// The account-scoped local notebook and recovery copy are ready. Cloud
// reconciliation started in mountAccounts and can finish after the first paint.
try {
  const draft = JSON.parse(localStorage.getItem(KEY + '-active-ink') || 'null');
  if (
    draft &&
    Array.isArray(draft.paths) &&
    (state.notes.some((n) => n.id === draft.key) ||
      /^planner:/.test(draft.key) ||
      /^day:\d{4}-\d{2}-\d{2}:ink$/.test(draft.key) ||
      /^calendar-highlight:(?:day|week|month|year):\d{4}(?:-\d{2}){0,2}(?::timeline)?$/.test(draft.key) ||
      state.tasks.some(t => !t.deleted && draft.key === `task:${t.id}:ink`)) &&
    draft.updatedAt > (Date.parse(state.savedAt) || 0)
  ) {
    state.ink[draft.key] = draft.paths;
    save();
  }
  if (!storageError) localStorage.removeItem(KEY + '-active-ink');
} catch {}

startupReady = true;
if(location.origin==='https://unbound-development.pages.dev'&&Accounts.user?.id&&Accounts.client){
 const owner=Accounts.user.id;
 reminderPush=createBackgroundReminderController({
  scope:KEY,
  getToken:async()=>{if(accountLocked||Accounts.user?.id!==owner||Accounts.localOnlyAuth)return null;const {data,error}=await Accounts.client.auth.getSession();return !error&&data.session?.user?.id===owner?data.session.access_token:null;},
  getRecords:async()=>{
   const notebook=state,generation=saveGeneration,valid=()=>!accountLocked&&!storageCorrupt&&!externalChange&&!storageError&&Accounts.user?.id===owner&&state===notebook&&saveGeneration===generation;
   if(!valid())return null;
   const taskRecords=await projectTaskReminders(notebook.tasks);
   if(!valid())return null;
   return reminderProjection([...notebook.events,...taskRecords,...projectRitualReminders(notebook.habits),...projectVerdantReminders(notebook.entries)],notebook.entries,Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC');
  },
  onChange:s=>{const panel=document.querySelector('[aria-label="Background notifications"]');if(panel&&modal.open){const opened=panel.querySelector('details')?.open;panel.outerHTML=liveBackgroundReminderMarkup(s,esc).replace('<section class="settings-section"','<section class="hub-card hub-slate"').replace('<h3>Background notifications</h3>',settingsHeading('settings-notifications','Notifications','bell'));if(opened){const detail=document.querySelector('[aria-label="Background notifications"] details');if(detail)detail.open=true;}}}
 });
 if(reminderPush.optedIn)void reminderPush.check();
}
// Migrate previously stored recovery history without blocking first paint.
void notebookHistory.list().catch(()=>{});
if (captureQuery.has('shopping') && !launchQuickCapture && !accountLocked) {
  history.replaceState(null, '', location.pathname + location.hash);
  openShoppingList();
} else if(captureQuery.has('reminderDay')&&!launchQuickCapture&&!accountLocked){
 const taskMatch=/^#ringboundTask=([A-Za-z0-9_-]{1,123})$/.exec(location.hash);
 const notebook=state;
 const foundTask=taskMatch?await findTaskForReminderTarget(notebook.tasks,taskMatch[1]).catch(()=>null):null;
 const linkedTask=!accountLocked&&state===notebook?foundTask:null;
 const target=linkedTask?.date||captureQuery.get('reminderDay');const valid=/^\d{4}-\d{2}-\d{2}$/.test(target||'')&&Number.isFinite(Date.parse(target+'T00:00:00Z'))&&new Date(target+'T00:00:00Z').toISOString().slice(0,10)===target;
 history.replaceState(null,'',location.pathname+(taskMatch?'':location.hash));
 if(valid){date=target;section='calendar';view='day';closed=false;const disclosure=linkedTask||!preserveDayInkDisclosure()?'day-tasks':'day-reminders';if(preserveDayInkDisclosure())rememberDaySectionCollapsed(disclosure,false);else rememberAutoDayCollapsed(disclosure,false);}
 render();
} else if (captureQuery.has('quickNotes') && !launchQuickCapture && !accountLocked)
  openQuickNotes();
else if (captureQuery.get('planning') === 'categories' && !launchQuickCapture && !accountLocked) {
  closed = false;
  section = 'goals';
  plannerMode = 'forms';
  plannerCategory = null;
  render();
} else render();
// The first cover may render before the service worker controls the page.
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.ready
    .then((registration) => {
      const url = coverStyle().match(/url\('(assets\/[^']+)'\)/)?.[1];
      if (url) registration.active?.postMessage({ type: 'CACHE_ACTIVE_COVER', url });
    })
    .catch(() => {});
}
performance.mark('unbound:app-ready');
performance.measure('unbound:startup-to-visible', { start: 0, end: 'unbound:app-ready' });
document.querySelector('.app-bar').inert = false;
if (hasSharedInvite()) getSharedNotes().openInvite();
if (launchQuickCapture) queueMicrotask(() => {showQuickCapture(incomingShare);if(shareIntakeError)toast('The new share could not be opened. Share again or paste it into Quick Notes.');});

// Restore the account-bound grant on every device, reload and foreground return.
let restoringGoogle = false,
  googleRestoreError = '',
  googleRestoreNotified = false;
let lastSuccessfulGoogleCheck=0;
async function restoreAccountGoogle() {
  if(Google.connected()&&lastSuccessfulGoogleCheck&&Date.now()-lastSuccessfulGoogleCheck<15000)return;
  if (restoringGoogle || accountLocked || (!Accounts.user&&!Google.directConnection()&&!Google.independentConnection()) || !navigator.onLine) return;
  restoringGoogle = true;
  try {
    if (!(await Google.restoreConnection())) {
      googleRestoreError =
        Google.directConnection()?'Direct Google session expired. Choose Connect directly to Google in Settings.':'Google access needs consent. Choose Connect Google Calendar, Tasks & Drive in Settings.';
      return;
    }
    googleRestoreError = '';
    googleRestoreNotified = false;
    if(location.origin===ownerProgressOrigin&&closed)void ownerProgress.check();
    // Refreshing a calendar must not change the user's backup provider.
    clearMismatchedCalendar();
    // A calendar or backup error must not prevent the Tasks refresh.
    const results = await Promise.allSettled([
      refreshGoogle(),
      Google.tasksConnected() ? syncTasks() : Promise.resolve(),
    ]);
    if (Google.backupConnected() && state.settings.backupProvider==='google') {
      if (Google.directConnection()) { /* Independent personal backups are separate from confirmed account recovery. */ }
      else if (authenticatedDrive()) {
        await loadRecoveryJournal();
        accountCloudStatusChanged();
        queueCloudBackup();
      } else await runCloudBackup();
    }
    const failure = results.find((result) => result.status === 'rejected');
    if (failure) throw failure.reason;
    lastSuccessfulGoogleCheck=Date.now();
    let birthdayPending=false;
    try{birthdayPending=sessionStorage.getItem(birthdayImportPending)===Accounts.user?.id;if(birthdayPending)sessionStorage.removeItem(birthdayImportPending);}catch{}
    if(birthdayPending&&Google.birthdayContactsConnected())await importContactBirthdayYears({refresh:false});
    else if(birthdayPending){birthdayImportStatus='Google did not grant Contacts permission. You can still import confirmed birth years manually.';}
  } catch (e) {
    googleRestoreError = e.message;
    if (!Google.tasksConnected()) taskSyncStatus = e.message;
    if (!googleRestoreNotified) {
      toast(e.message);
      googleRestoreNotified = true;
    }
  } finally {
    restoringGoogle = false;
    backupReminderGoogleReady = true;
    updateSaveStatus();
    paintCalendarFreshness();
    const error = document.querySelector('#google-error');
    if (error) error.textContent = googleRestoreError;
  }
}
if (Accounts.client && Accounts.user) {
  Google.configureAccountConnection({
    retryMs:60000,
    enabled: () => !accountLocked && !!Accounts.user,
    cacheScope: () => Accounts.user?.id || '',
    credentials: Accounts.googleCredentials,
    invoke: async (body) => {
      const credentials = Accounts.googleCredentials();
      const response = await Accounts.client.functions.invoke('google-connection', { body });
      // Clear the transferred credentials only if they are still the same
      // grant; never discard a newer callback or a transient failed exchange.
      if (!response.error && body.action === 'store' && credentials?.accessToken === body.accessToken && (response.data?.accessToken || response.data?.status === 'reconnect')) Accounts.clearGoogleCredentials(credentials);
      return response;
    },
  });
  recoverEventAfterGoogleReconnect();
}
Google.configureIndependentConnection({retryMs:60000,cacheScope:()=>Accounts.user?.id||'',enabled:independentGoogle.enabled,invoke:independentGoogle.invoke});
const independentCallback=new URLSearchParams(location.search).get('google-broker');
if(independentCallback){
 const clean=new URL(location.href);clean.searchParams.delete('google-broker');history.replaceState(null,'',clean);
 const showSetup=takeSetupReturn();
 independentGoogle.finish(independentCallback).then(async ready=>{
  if(ready){Google.useIndependentConnection();await restoreAccountGoogle();}
  if(showSetup&&!accountLocked&&!modal.open)connectedServicesSetup(ready?(Google.connected()?'Google connection confirmed.':'Connection approved; Google is still checking access.'):'Google setup could not be completed on this notebook. Please start again.');
 }).catch(e=>{googleRestoreError=e.message;if(showSetup&&!modal.open&&!accountLocked)connectedServicesSetup(e.message);else toast(e.message);});
}else if(Accounts.user||Google.independentConnection()){
 // Do not wait for an unavailable cloud service to show the optional guide.
 offerNewAccountConnections();
 restoreAccountGoogle().finally(recoverEventAfterGoogleReconnect);
}

window.addEventListener('online', restoreAccountGoogle);
if(location.origin===ownerProgressOrigin){
 window.addEventListener('offline',()=>ownerProgress.hide());
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')void ownerProgress.check({force:true,display:true});});
 setInterval(()=>{if(document.visibilityState==='visible'&&closed)void ownerProgress.check();},15000);
}

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') restoreAccountGoogle();
  });
  setInterval(() => {
    if (document.visibilityState === 'visible') restoreAccountGoogle();
  }, 60000);

/* Hover help follows icon controls across views without adding visible labels. */
{
  const selector = 'button,[role="button"],a[data-tooltip]';
  let active = null,
    help = null,
    timer = 0,
    restoreTitle = null;
  const owner = (e) => e?.closest?.(selector);
  function hide() {
    clearTimeout(timer);
    active = null;
    restoreTitle?.();
    restoreTitle = null;
    if (help) {
      if (typeof help.hidePopover === 'function' && help.matches(':popover-open'))
        help.hidePopover();
      help.remove();
      help = null;
    }
  }
  function label(control) {
    const explicit = control.dataset.tooltip?.trim();
    if (explicit) return explicit;
    const native = control.getAttribute('title')?.trim();
    if (native) return native;
    const text = control.innerText.trim();
    return !/[\p{L}\p{N}]/u.test(text) ? control.getAttribute('aria-label')?.trim() || '' : '';
  }
  function show(control, keyboard) {
    hide();
    if (!control || control.matches(':disabled,[aria-disabled="true"]')) return;
    const words = label(control);
    if (!words) return;
    active = control;
    const originalTitle = control.getAttribute('title');
    if (!keyboard && originalTitle) {
      // Avoid a second, unstyled browser bubble, without dropping the accessible name.
      const addedLabel =
        !control.hasAttribute('aria-label') &&
        !control.hasAttribute('aria-labelledby') &&
        !/[\p{L}\p{N}]/u.test(control.innerText.trim());
      if (addedLabel) control.setAttribute('aria-label', originalTitle);
      control.setAttribute('title', '');
      restoreTitle = () => {
        if (control.getAttribute('title') === '') control.setAttribute('title', originalTitle);
        if (addedLabel && control.getAttribute('aria-label') === originalTitle)
          control.removeAttribute('aria-label');
      };
    }
    const draw = () => {
      if (active !== control || !control.isConnected) return hide();
      help = document.createElement('div');
      help.className = 'unbound-control-help';
      help.textContent = words;
      help.setAttribute('aria-hidden', 'true');
      if (typeof help.showPopover === 'function') {
        help.setAttribute('popover', 'manual');
        document.body.append(help);
        help.showPopover();
      } else (control.closest('dialog[open]') || document.body).append(help);
      const box = help.getBoundingClientRect(),
        anchor = control.getBoundingClientRect(),
        gap = 7;
      help.style.left =
        Math.max(
          8,
          Math.min(innerWidth - box.width - 8, anchor.left + (anchor.width - box.width) / 2),
        ) + 'px';
      const top = anchor.top - box.height - gap;
      help.style.top =
        Math.max(8, Math.min(innerHeight - box.height - 8, top >= 8 ? top : anchor.bottom + gap)) +
        'px';
    };
    if (keyboard) draw();
    else timer = setTimeout(draw, 380);
  }
  document.addEventListener('pointerover', (e) => {
    const control = owner(e.target);
    if (e.pointerType !== 'touch' && control && owner(e.relatedTarget) !== control)
      show(control, false);
  });
  document.addEventListener('pointerout', (e) => {
    if (active === owner(e.target) && active !== owner(e.relatedTarget)) hide();
  });
  document.addEventListener('focusin', (e) => {
    const control = owner(e.target);
    if (control?.matches(':focus-visible')) show(control, true);
  });
  document.addEventListener('focusout', (e) => {
    if (active === owner(e.target)) hide();
  });
  document.addEventListener('pointerdown', hide);
  document.addEventListener('scroll', hide, true);
  window.addEventListener('resize', hide);
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && help) {
        hide();
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
}
