// Contextual help is static copy only: no notebook data is spoken or sent.
export const RITUALS_SUMMARY_AUDIO=new URL("./assets/day-page-guidance/habits-summary.mp3?v=410737aa",import.meta.url).href;
export const RITUALS_SUMMARY_TEXT="Habits help you build meaningful routines, track your progress and stay consistent with what matters to you.";
export const MEAL_SUMMARY_AUDIO=new URL("./assets/narration/plan-a-meal-summary.mp3?v=8ae9f97b",import.meta.url).href;
export const MEAL_SUMMARY_TEXT="Plan a Meal helps you choose what to cook, organise the ingredients and add the meal to your day. For more information, open the feature with the Meal icon and tap the info button.";
export const CLOSE_DAY_SUMMARY_AUDIO=new URL("./assets/narration/close-the-day-summary.mp3?v=b4d90b51",import.meta.url).href;
export const CLOSE_DAY_SUMMARY_TEXT="Close the Day helps you reflect on what you’ve accomplished, review what remains and bring your day to a thoughtful conclusion. It also gives you access to Nightfall, Ringbound’s sleep app. For more information, open the feature and tap the info button.";
export const CLOSE_DAY_AUDIO=new URL("./assets/narration/close-the-day.mp3?v=716d7242",import.meta.url).href;
export const CLOSE_DAY_BEDTIME_SENTENCE="And now, it's time to rest. Drift off to a sleep story, or let your favourite sleep sound gently accompany you into the night.";
export const OPEN_DAY_AUDIO=new URL("./assets/narration/open-the-day.mp3?v=580c3d04",import.meta.url).href;
export const OPEN_DAY_SUMMARY_AUDIO=new URL("./assets/narration/open-the-day-summary.mp3?v=aa793f24",import.meta.url).href;
export const OPEN_DAY_SUMMARY_TEXT="Start your morning with Open the Day. It helps you review what lies ahead, check your appointments, tasks and rituals, carry forward anything unfinished, choose your priorities and set an intention for the day. For more information, open the feature and tap the info button.";
export const OPEN_DAY_GUIDE_AUDIO=new URL("./assets/narration/open-the-day-guide.mp3?v=6e1cf7a6",import.meta.url).href;
export const OPEN_DAY_TRANSCRIPT=Object.freeze([
  "Let's start by having a look at how to use your calendar in Ringbound.",
  "When you tap on Today, your notebook opens on the day view. The idea here is to start your morning with a little routine that we call Open the Day.",
  "The first thing you might want to do is look ahead.",
  "If you've connected Ringbound to Google Calendar, or one of the other supported calendars, your appointments will automatically appear in your notebook.",
  "The Look Ahead feature allows you to see what's coming up over the next week, the next month, or any period of time you choose.",
  "If there's a particular event that's important to you, you can pin it to your day page. Ringbound will then display a countdown, showing you how much time you have until that event. I think this is a particularly nice way of keeping important upcoming events in focus.",
  "Next, we move on to What's on Today.",
  "Here, you can see your appointments in the calendar, the tasks you've set yourself for today, any reminders you've previously set, and your daily rituals.",
  "Daily rituals are things you'd like to turn into habits over time. This could be going to the gym three times a week, reading a few pages of a book, or simply taking some time for yourself.",
  "We then have a look at yesterday. Perhaps there were a few things you didn't quite manage to finish. You can review those tasks and decide which ones you'd like to carry forward into today.",
  "Next, it's time to make a plan.",
  "In Ringbound, we encourage you to choose three priorities for the day. These are the three things you'd particularly like to achieve. Of course, you may have many other things to do, but choosing just three helps you focus on what really matters.",
  "And finally, there's your intention for the day.",
  "This is a little opportunity to think about what you'd like your day to look like. It doesn't necessarily have to be something you want to achieve. It could simply be how you'd like to approach the day, how you'd like to feel, or something you'd like to be more mindful of.",
  "And that's it. You've opened your day.",
  "It only takes a few minutes, but the idea is to start your day with a little more clarity, a sense of direction, and, hopefully, a little less stress."
]);
export const OPEN_DAY_GUIDE_TRANSCRIPT=Object.freeze([
  "On the day page of your calendar, you'll find Open the Day, a little routine to help you start your morning.",
  ...OPEN_DAY_TRANSCRIPT.slice(2)
]);
export const calendarDayHelp = Object.freeze({
  date: {title:'Date and Today',text:'Use the arrows to move between days. Tap the Today bookmark to return to today. Choose Week, Month or Year to look further ahead.'},
  weather: {title:'Weather',text:'See the forecast for your chosen location. Tap the weather badge to change the location or see more detail.'},
  open: {title:'Open the Day',text:'Start your morning with Look Ahead, today’s appointments, tasks, reminders and Daily Rituals. Carry forward unfinished tasks, choose three priorities and set an intention for the day.',audio:OPEN_DAY_AUDIO,transcript:OPEN_DAY_TRANSCRIPT},
  'open-summary': {title:'Open the Day',text:OPEN_DAY_SUMMARY_TEXT,audio:OPEN_DAY_SUMMARY_AUDIO,compactAudio:true},
  'close-summary': {title:'Close the Day',text:CLOSE_DAY_SUMMARY_TEXT,audio:CLOSE_DAY_SUMMARY_AUDIO,compactAudio:true},
  close: {title:'Close the Day',text:'Take a few moments to bring your day to a thoughtful conclusion.',bullets:Object.freeze([
    "Look back: Review and appreciate what you've accomplished.",
    'Unfinished tasks: Carry them forward to tomorrow, move them to another day or simply let them go.',
    'Reflect: Write a little something about your day. A single line to remember.',
    'Start bedtime: Choose your favourite sleep story or sleep sound.'
  ]),ending:'And now, it’s time to rest.',audio:CLOSE_DAY_AUDIO,compactAudio:true},
  priorities: {title:'Three priorities',text:'Focus on what matters most. Write a priority or pick a task in Open the Day. Tick it off when finished. Use the return arrow to move a linked task back to To-Do. Collapse this section whenever you like.'},
  writing: {title:'Writing tools',text:'Tap a writing field for Pen, Dictate and Type. Tap Dictate again to stop. While Ringbound is listening, you can say “insert comma” or “insert full stop” for punctuation. Review longer notes before applying corrections. If Ringbound cannot start speech recognition, use the microphone on your device’s keyboard.'},
  rituals: {title:'Daily Habits',text:RITUALS_SUMMARY_TEXT,audio:RITUALS_SUMMARY_AUDIO,compactAudio:true},
  "agenda": {title:"On the agenda",text:"On the agenda shows what is scheduled in your calendar today. It can be synchronised with Google Calendar.",audio:new URL("./assets/day-page-guidance/on-the-agenda.mp3?v=1eb1c6ca",import.meta.url).href,compactAudio:true},
  "countdowns": {title:"Countdowns",text:"Countdowns are set in Open the Day under Look Ahead and show how much time remains until important dates or events.",audio:new URL("./assets/day-page-guidance/countdowns.mp3?v=1c2f5b08",import.meta.url).href,compactAudio:true},
  "plant-care": {title:"Plant Care",text:"Plant Care sits within Things to do and shows which plants need attention today. Tap its heading to expand the list, tick individual checks as you complete them, or open Plant by Plant for details.",audio:new URL("./assets/day-page-guidance/plant-care-group.mp3?v=eb31a61c",import.meta.url).href,compactAudio:true},
  "reminders": {title:"Reminders",text:"Reminders highlight the things you do not want to forget today, including important actions, appointments or personal notes.",audio:new URL("./assets/day-page-guidance/reminders.mp3?v=e462199c",import.meta.url).href,compactAudio:true},
  timeline: {title:'List or Timeline',text:'Choose List for a compact schedule or Timeline to see appointments in time order. Your chosen view is remembered.'},
  'meal-summary': {title:'Plan a Meal',text:MEAL_SUMMARY_TEXT,audio:MEAL_SUMMARY_AUDIO,compactAudio:true},
  meal: {title:'Plan a meal',text:'Choose a saved recipe, create one with your preferred AI or find one online. Schedule it for this day. Use the shopping icon to open the ingredients for your planned meals.'},
  "tasks": {title:"Things to do",text:"Things to do brings together today's tasks and can synchronise with Google Tasks. Tap plus Task to add one. Choose a date, a time and an optional reminder. Expand Plant Care to see and tick off your plant checks.",audio:new URL("./assets/day-page-guidance/things-to-do-habits.mp3?v=ecd504db",import.meta.url).href,compactAudio:true},
  sync: {title:'Task sync check',text:'Check whether the calendar tasks on this device match the cloud, and whether Google Tasks is connected. It is a diagnostic check, not a way to complete or delete tasks.'},
  notes: {title:'Notes',text:'Capture thoughts for this day. Type in the notes area or use the drawing icon to handwrite or sketch. Your notes stay with this date.'},
  highlight: {title:'Calendar highlighter',text:'Highlight parts of your calendar like a paper notebook. Pick a colour, draw, then tap Done. Undo, redo or erase highlights without changing your appointments.'},
  shopping: {title:'Shopping List',text:'Open the shopping checklist for this day. Use the date icon to reschedule it or the remove icon to take it off the calendar without deleting your list.'},
  shared: {title:'Shared notes',text:'Open a shared note pinned to this date. Changes made by you or collaborators appear in the shared note.'},
});
// Settings explanations never contain account fields, notebook entries or credentials.
export const settingsHelp=Object.freeze({
  'account-sync':{title:'Sync & backup',text:'See whether your notebook is safely synced. If changes need attention, review the versions before deciding which to keep. Sync check compares dated task counts and shows connection status without exposing task titles.'},
  'account-backup':{title:'Notebook copies',text:'Export a notebook file as a recovery copy. Import legacy notebook is for moving an older notebook into a new account; it is not needed for normal synchronisation.'},
  'account-profile':{title:'Personal details',text:'Update your email address or password here. Email changes may require confirmation. To change your password, enter your current password as well.'},
  'account-security':{title:'Account security',text:'Deleting your account permanently removes its live cloud notebook. Export a recovery copy first. Your separate Google Drive backups are not removed automatically.'},
  'settings-handwriting':{title:'Handwriting',text:'Switch finger drawing on to draw with your finger. Switch it off for Apple Pencil or S Pen palm rejection. This does not affect your saved writing.'},
  'settings-birthdays':{title:'Birthdays',text:'Import confirmed birth years or, with permission, read birth dates from Google Contacts to display ages on existing birthdays. No additional calendar events are created.'},
  'settings-ai':{title:'My AI',text:'Choose the AI assistant you already use. Ringbound prepares prompts and opens that service; it does not need you to buy another AI subscription.'},
  'settings-tasks':{title:'Tasks',text:'Choose the list that opens first. Sync Google Tasks sends and receives changes through your connected Google account. Task sync details shows connection information.'},
  'settings-google':{title:'Google connections',text:'Connect Google Calendar, Tasks and Drive. Choose visible calendars, the calendar for new appointments and automatic backup. Reconnect only if needed.'},
  'settings-notifications':{title:'Background notifications',text:'Reminders work while Ringbound is open. Notifications when the app is closed are not available yet; the options are shown disabled until setup is ready.'},
  'settings-backup':{title:'Backup & recovery',text:'Connect a backup provider, check other devices, export a recovery file or restore a previous copy. Always keep an export before restoring or clearing browser data.'},
  'settings-guide':{title:'Notebook guide',text:'Open How to Use for a short guide to writing, navigating the notebook, Google connections and installing Ringbound on your home screen.'},
});
// The detailed Meal Planner introduction is separate from the Day page summary.
export const MEAL_GUIDE_AUDIO=new URL("./assets/narration/meal-planner-guide.mp3?v=3a37e185",import.meta.url).href;
export const MEAL_GUIDE_TRANSCRIPT=Object.freeze([
 "Welcome to the Meal Planner, where you can choose what to cook today or plan your meals for the weeks ahead.",
 "There are three ways to find a recipe. You can choose a favourite from your personal cookbook, or let your preferred AI assistant inspire you. If you already use an AI assistant that knows your tastes and preferences, simply copy the recipe prompt, open your assistant and paste it in. Once your recipe is ready, copy it back into Ringbound.",
 "Alternatively, you can explore recipes on the web. When something catches your eye, simply copy the page link and paste it into Ringbound.",
 "Next, choose whether you're planning breakfast, lunch, dinner or a snack, and how many portions you'll need. Choose the day, and, if you wish, the time you'd like the meal served.",
 "Save your meal, or add another. You can even create a shopping list from your planned meals and choose a separate day to do your shopping.",
 "A little planning can make mealtimes much more enjoyable."
]);
// Checked phrase boundaries in the approved 58.258s recording.
export const MEAL_GUIDE_CUES=Object.freeze([
 {at:0,target:'intro',label:'Choose your meal'},
 {at:6.74,target:'choices',label:'Three ways to find a recipe'},
 {at:9.12,target:'cookbook',label:'My cookbook'},
 {at:11.62,target:'ai',label:'Create a recipe with AI'},
 {at:20,target:'ai-copy',label:'Copy the prompt & open your AI'},
 {at:24.12,target:'ai-paste',label:'Paste your recipe into Ringbound'},
 {at:28,target:'web',label:'Find recipes on the web'},
 {at:32.54,target:'web-paste',label:'Paste the recipe link'},
 {at:36.26,target:'type',label:'Meal type'},
 {at:40.56,target:'portions',label:'How many portions'},
 {at:42.84,target:'date',label:'Choose your meal date'},
 {at:44.26,target:'time',label:'Optional serving time'},
 {at:47.22,target:'save',label:'Save meal or add another'},
 {at:49.4,target:'shopping',label:'Your shopping list'},
 {at:52.32,target:'shopping-date',label:'Choose a separate shopping day'},
 {at:54.4,target:'finish',label:'Enjoy your meals'}
]);
export const TODO_GUIDE_AUDIO=new URL("./assets/day-page-guidance/todo-with-habits.mp3?v=1af9ed8c",import.meta.url).href;
export const TODO_GUIDE_TRANSCRIPT=Object.freeze([
 "Welcome to your To-Do List. Connect Ringbound to Google Tasks if you would like your tasks to synchronise automatically between the two.",
 "Use a task for something you need to do, or a habit for something you want to do regularly.",
 "To create a task, tap the plus next to Task. Write, dictate or type what you want to do.",
 "Choose when to do it. You can pick a day, or leave it for Someday. For a particular time, tap the clock.",
 "If you need a nudge, open Reminder and choose when to be reminded. This is optional and belongs to your task, not a separate entry.",
 "Open Details if you want to add notes or subtasks. Save your task, and a dated task will appear under Things to do on your Day page.",
 "To create a habit, enter what you want to do regularly, such as drinking more water, and tap the plus button.",
 "Choose how often to do it and how many times per day. Set an optional preferred time, or add a reminder in More options. Tap Add Habit.",
 "Your habits appear on the appropriate days in your calendar. Tick each repetition as you go.",
 "Now the things you need to do and the habits you want to build have a place in your notebook."
]);
// Word-aligned phrase boundaries in the revised 79.37-second recording.
export const TODO_GUIDE_CUES=Object.freeze([
 {"at":0,"target":"intro","label":"Your To-Do List"},
 {"at":2.64,"target":"google","label":"Connect to Google Tasks"},
 {"at":9.66,"target":"three","label":"Tasks and habits"},
 {"at":15.46,"target":"task","label":"Add a task"},
 {"at":19.62,"target":"task-input","label":"Write, dictate or type"},
 {"at":23.3,"target":"task-date","label":"Choose a day or Someday"},
 {"at":27.92,"target":"task-time","label":"Choose an optional time"},
 {"at":31.2,"target":"reminder","label":"Set an optional reminder"},
 {"at":40.44,"target":"details","label":"Notes and optional subtasks"},
 {"at":44.48,"target":"task-save","label":"Save your task"},
 {"at":45.76,"target":"task-calendar","label":"Your task on the Day page"},
 {"at":50.82,"target":"ritual","label":"Create a habit"},
 {"at":52.32,"target":"ritual-plus","label":"Name your habit and tap plus"},
 {"at":58.26,"target":"frequency","label":"Choose how often"},
 {"at":59.82,"target":"repetitions","label":"Times per scheduled day"},
 {"at":61.82,"target":"preferred-time","label":"Optional preferred time and reminder"},
 {"at":66.7,"target":"ritual-add","label":"Add Habit"},
 {"at":68.88,"target":"calendar","label":"Your habit on the Day page"},
 {"at":74.78,"target":"finish","label":"Tasks and habits in one notebook"}
]);
export const PLANNING_GUIDE_AUDIO=new URL("./assets/narration/planning-tools-intro.mp3?v=80a2d319",import.meta.url).href;
export const PLANNING_GUIDE_TRANSCRIPT=Object.freeze([
 "Welcome to Planning Tools, a little treasure trove of ideas and practical tools to help you organise your life, look after yourself and make more of your time.",
 "Some tools are included as part of Ringbound, while others are optional extras that you can try before deciding whether to purchase them for a small additional fee.",
 "The collection will continue to grow over time, bringing you new ways to plan, learn, stay organised and enjoy the things that matter to you.",
 "Have a little explore. You might discover something you didn't know you needed."
]);
export const PLANNING_GUIDE_CUES=Object.freeze([
 {at:0,target:'intro',label:'Your library of planning tools'},
 {at:9.98,target:'included',label:'Tools included with Ringbound'},
 {at:12.68,target:'extras',label:'Optional extras, where offered'},
 {at:18.84,target:'categories',label:'Explore the growing collection'},
 {at:27.64,target:'explore',label:'Find something useful for you'}
]);
export const NOTES_GUIDE_AUDIO=new URL("./assets/narration/notes-ideas-intro.mp3?v=e5b203eb",import.meta.url).href;
export const NOTES_GUIDE_TRANSCRIPT=Object.freeze([
 "Not every thought needs a deadline. Sometimes, you simply want somewhere to capture an idea before it slips away.",
 "In Notes and Ideas, you can write, dictate, type or draw whatever comes to mind. Keep quick thoughts in Quick Notes, or gather related ideas into collections of your own.",
 "Come back to them whenever you like. When something inspires you, it might become the starting point for a new project, or something you decide to act upon.",
 "Think of it as a little space for curiosity, creativity and thoughts that are not quite ready to become plans."
]);
export const NOTES_GUIDE_CUES=Object.freeze([
 {at:0,target:'intro',label:'A place for your thoughts'},
 {at:2.24,target:'capture',label:'Capture a thought or a new idea'},
 {at:7.08,target:'writing',label:'Write, dictate or type'},
 {at:11.48,target:'sketch',label:'Draw and sketch freely'},
 {at:13.74,target:'quick',label:'Quick Notes'},
 {at:15.94,target:'collections',label:'Gather ideas in collections'},
 {at:19.46,target:'revisit',label:'Come back to your ideas'},
 {at:21.74,target:'project',label:'Let an idea inspire a project'},
 {at:28.12,target:'finish',label:'Room for curiosity and creativity'}
]);
// Additional full-page guides register a sheet, inline fallback panel, top
// heading, cue array and isolated demo factory here. A demo returns
// {root,scroll,advance(target),dispose()} and never mutates real notebook data.
export const PAGE_GUIDES=Object.freeze({
 'todo-guide':{sheet:'[data-todo-guide-sheet]',slot:'[data-todo-help-slot]',heading:'.todo-guide-heading',cues:TODO_GUIDE_CUES,create:createTodoDemonstration},
 'planning-guide':{sheet:'[data-planning-guide-sheet]',slot:'[data-planning-help-slot]',heading:'.planning-guide-heading',cues:PLANNING_GUIDE_CUES,create:createPlanningDemonstration},
 'notes-guide':{sheet:'[data-notes-guide-sheet]',slot:'[data-notes-help-slot]',heading:'.notes-guide-heading',cues:NOTES_GUIDE_CUES,create:createNotesDemonstration}
});
export const plannerFeatureHelp=Object.freeze({
  'planning-guide':{title:'Planning Tools',text:'Explore a growing library of practical tools to plan, learn, stay organised and look after yourself. Some are included and others may be optional extras.',audio:PLANNING_GUIDE_AUDIO,transcript:PLANNING_GUIDE_TRANSCRIPT,compactAudio:true},
  'notes-guide':{title:'Notes & Ideas',text:'Capture a thought using writing, dictation, typing or sketching. Keep it in Quick Notes or organise related ideas into collections, and revisit them whenever you like.',audio:NOTES_GUIDE_AUDIO,transcript:NOTES_GUIDE_TRANSCRIPT,compactAudio:true},

  'todo-guide':{title:'To-Do List',text:'Connect Google Tasks, add a task with an optional reminder, and create habits. The examples show how these appear in your calendar.',audio:TODO_GUIDE_AUDIO,transcript:TODO_GUIDE_TRANSCRIPT,compactAudio:true},
  'meal-guide':{title:'Meal Planner',text:'Choose a saved recipe, create one with your AI or find one on the web. Choose meal type, portions, day and optional serving time. Save, add another or plan your shopping separately.',audio:MEAL_GUIDE_AUDIO,transcript:MEAL_GUIDE_TRANSCRIPT,compactAudio:true},
  'todo-task':{title:'Task',text:'Add something you want to get done. Choose today, tomorrow or another date to put it in the calendar, or leave the date blank to keep it only in this task list.'},
  'todo-reminder':{title:'Reminder',text:'Choose a date and time for your task and open Reminder to set an optional notification, at the task time or beforehand. The reminder stays with the task.'},
  'todo-ritual':{title:'Habit',text:'Create a habit you want to repeat. Choose when it starts, how often it repeats (including every few days), and how many times per scheduled day. Add an optional reminder in More options. Tick each repetition in Daily Habits on the calendar.'},
  'recipe-shopping-add':{title:'Add ingredients to Shopping List',text:'Add the ingredients you still need to your main Shopping List, alongside your other groceries. Items already in My kitchen or already on your list are not added again. This does not create a separate list.'},
  'recipe-shopping-share':{title:'Share meal shopping list',text:'Create a separate tickable list for this meal only, using the chosen portions. Share its photo and link via WhatsApp or email. Choose Can edit if others should tick or add items. Your main Shopping List stays unchanged.'},
  'recipe-ai':{title:'Create recipe with AI',text:'Tap Copy recipe prompt & open AI. Tell your AI what you would like to cook. Copy the recipe it creates, return to Ringbound and tap Paste recipe. Review it and save it to My cookbook.'},
  'recipe-web':{title:'Find recipes on the web',text:'Search for a recipe in your browser. When you find one you like, copy the recipe page link. Return to Ringbound and tap Paste link & import. Review the recipe and save it to My cookbook.'},
  'verdant-care':{title:'Plant by Plant',text:'Identify plants, create care routines and review today’s checks. Check the soil before watering. Still damp? Choose Later to postpone. Show care checks in the collapsible Plant Care group within Things to do on your Day page if you wish.',narration:'Plant by Plant helps you look after your plants and understand how they grow. Identify a new plant, discover its preferred growing conditions and create a personalised care routine. Check what needs attention today, plan upcoming care and keep a photographic journal of your plant’s progress. You can also bring your plant care checks into the collapsible Plant Care group within Things to do on your Day page.'},
  'verdant-plan':{title:'Care plan',text:'Adjust or disable individual checks. A watering reminder means check the soil, not automatically water.',narration:'Your care plan helps you remember when to check your plant. Adjust watering, feeding and other care intervals to suit your plant and its surroundings. Remember that a watering reminder is an invitation to check the soil, not necessarily to water the plant.'},
  'verdant-journal':{title:'Plant journal',text:'Add a photo or observation and compare how your plant changes over time.',narration:'Use your plant journal to record changes over time. Add a photograph, note new growth or flowering, or record anything that concerns you. Looking back at earlier entries can help you understand how your plant responds to its environment and the care you give it.'},
  'verdant-ai':{title:'Analyse with your own AI',text:'Open your AI and take or attach the photo there. The instructions are copied for you. If you already took photos here, use Share photos + instructions when available. Copy the AI’s JSON reply, return to Ringbound and tap Paste result. Review before saving. Identity, health and toxicity are not guaranteed.'},
  'flashcards-ai':{title:'Create flashcards with AI',text:'Open your preferred AI with Ringbound’s ready-made prompt. Tell it what you want to learn and how many cards. Copy the flashcards it creates, return to Ringbound and tap Paste cards to create your new deck.'},
});
const helpContent={...calendarDayHelp,...settingsHelp,...plannerFeatureHelp};
const settingGlyphs={
  sync:'M3 10a9 9 0 0 1 15-5l2 3M20 3v5h-5M21 14a9 9 0 0 1-15 5l-2-3M4 21v-5h5',
  backup:'M4 8h16v12H4zM7 4h10l3 4M12 10v6m-3-3 3 3 3-3',
  profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8v-2a7 7 0 0 1 14 0v2',
  security:'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6l-8-3Zm-3 9 2 2 4-4',
  pen:'M4 20l4-1L20 7l-3-3L5 16zM14 7l3 3',
  birthday:'M5 13h14v7H5zM7 10h10v3M12 5v5M12 2v1M5 16h14',
  ai:'M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z',
  tasks:'M5 4h14v16H5zM8 9l1 1 2-2m2 1h3m-8 5 1 1 2-2m2 1h3',
  google:'M4 7h16v13H4zM4 11h16M8 3v6m8-6v6M8 15h2m4 0h2',
  bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 20h4',
  guide:'M4 4h7v16H4zM13 4h7v16h-7z',
};
export function settingsHeading(id,title,glyph){
 const path=settingGlyphs[glyph]||settingGlyphs.guide;
 return `<div class="hub-heading"><span class="hub-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></span><h3>${escapeText(title)}</h3>${featureHelpIcon(id)}</div>`;
}
const escapeText = input => String(input).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function featureHelpIcon(id, extraClass='', {inline=false,label=''}={}) {
  const item=helpContent[id];
  if(!item)return '';
  return `<button type="button" class="feature-help-trigger ${escapeText(extraClass)}" data-feature-help="${escapeText(id)}" aria-label="Help: ${escapeText(item.title)}" ${inline?'data-inline-feature-help':'aria-haspopup="dialog"'} aria-expanded="false">${label?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m10 8 6 4-6 4z" stroke-linejoin="round"/></svg><span class="ritual-guide-label">${escapeText(label)}</span>`:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01" stroke-linecap="round"/></svg>`}</button>`;
}
// Only an explicitly chosen recording creates an Audio instance. All other
// explanations retain the existing browser speech synthesis behaviour.
const activeNarrators=new WeakMap();
export function stopHelpNarration(host=globalThis){activeNarrators.get(host)?.();}
export function createHelpNarrator(host=globalThis,onState=()=>{}) {
  const engine=host.speechSynthesis, Speech=host.SpeechSynthesisUtterance;
  const supported=!!(engine&&Speech);
  let active=null, state='idle';
  const set=value=>{state=value;onState(value);};
  const supports=audio=>audio?typeof host.Audio==='function':supported;
  const relinquish=()=>{if(activeNarrators.get(host)===stop)activeNarrators.delete(host);};
  const stop=()=>{
    const was=active;active=null;relinquish();
    if(was){try{
      if(was.kind==='audio'){was.media.pause();was.media.removeAttribute('src');was.media.load();}
      else engine.cancel();
    }catch{}}
    set('idle');
  };
  function play(text,audio=null){
    stop();
    if(!supports(audio)){set('unavailable');return false;}
    activeNarrators.get(host)?.();activeNarrators.set(host,stop);
    if(typeof host.dispatchEvent==='function'&&typeof host.Event==='function')host.dispatchEvent(new host.Event('ringbound:help-playing'));
    try{
      if(audio){
        const media=new host.Audio(),record={kind:'audio',media};active=record;
        media.preload='none';media.src=audio;
        media.onplaying=()=>{if(active===record)set('playing');};
        media.onended=()=>{if(active===record){active=null;relinquish();set('ended');}};
        media.onerror=()=>{if(active===record){active=null;relinquish();set('unavailable');}};
        set('loading');
        const result=media.play();
        result?.then?.(()=>{if(active===record&&state==='loading')set('playing');}).catch(()=>{if(active===record){active=null;relinquish();set('unavailable');}});
        return true;
      }
      const utterance=new Speech(text),record={kind:'speech',media:utterance};active=record;utterance.lang='en-GB';utterance.rate=.94;
      utterance.onstart=()=>{if(active===record)set('playing');};
      utterance.onend=()=>{if(active===record){active=null;relinquish();set('ended');}};
      utterance.onerror=()=>{if(active===record){active=null;relinquish();set('unavailable');}};
      if(engine.paused)engine.resume();set('playing');engine.speak(utterance);return true;
    }catch{active=null;relinquish();set('unavailable');return false;}
  }
  function pause(){if(!active||state!=='playing')return;try{if(active.kind==='audio')active.media.pause();else engine.pause();set('paused');}catch{stop();}}
  function resume(){
    if(!active||state!=='paused')return;
    const record=active;
    try{
      if(record.kind==='audio'){set('loading');record.media.play()?.then?.(()=>{if(active===record)set('playing');}).catch(()=>{if(active===record){active=null;relinquish();set('unavailable');}});}
      else{engine.resume();set('playing');}
    }catch{stop();}
  }
  return {play,stop,pause,resume,supports,get isPlaying(){return state==='playing'||state==='loading';},get state(){return state;},get currentTime(){return active?.kind==='audio'?active.media.currentTime||0:0;},isSupported:supported};
}
export function helpCompactSummaryMarkup(item){
  return '<ul class="help-summary-points">'+(item.bullets||[]).map(text=>'<li>'+escapeText(text)+'</li>').join('')+'</ul><p class="help-summary-ending">'+escapeText(item.ending||'')+'</p>';
}
const narrationGlyph=playing=>playing
  ? '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6m2.5-8.5a8 8 0 0 1 0 11"/></svg>';
export function narrationToggleMarkup(attributes,title){
  const label='Listen: '+title;
  return '<button type="button" class="narration-icon-button" '+attributes+' aria-label="'+escapeText(label)+'" title="'+escapeText(label)+'" aria-pressed="false">'+narrationGlyph(false)+'</button>';
}
export function updateNarrationToggle(button,playing,title){
  const label=playing?'Stop narration':'Listen: '+title;
  button.setAttribute('aria-label',label);button.setAttribute('title',label);
  button.setAttribute('aria-pressed',String(playing));button.innerHTML=narrationGlyph(playing);
}
export function helpTranscriptMarkup(paragraphs){
  return '<details class="help-transcript"><summary>Read full transcript</summary><div>'+paragraphs.map(text=>'<p>'+escapeText(text)+'</p>').join('')+'</div></details>';
}
const inlineHelpItem=(item,mode,inline)=>inline&&mode==='open'?{...item,audio:OPEN_DAY_GUIDE_AUDIO,transcript:OPEN_DAY_GUIDE_TRANSCRIPT}:item;
export const RITUAL_NARRATION_CUES=Object.freeze({
  open:Object.freeze([
    {at:0,target:'intro',label:'Open the Day'},
    {at:7.19,target:'lookahead',label:'Look Ahead'},
    {at:38.53,target:'today',label:"What's on Today"},
    {at:43.53,target:'tasks',label:"Today's tasks"},
    {at:50.03,target:'rituals',fallback:'today',label:'Daily Rituals'},
    {at:60.71,target:'yesterday',label:'From yesterday'},
    {at:70.28,target:'plan',label:'Make a plan'},
    {at:72.45,target:'priorities',label:'Your priorities'},
    {at:85.62,target:'intention',label:'Intention'},
    {at:101.17,target:'finish',label:'Begin my day'}
  ]),
  close:Object.freeze([
    {at:0,target:'intro',label:'Close the Day'},
    {at:4.80,target:'accomplished',label:'What you accomplished'},
    {at:15.07,target:'unfinished',label:'Anything unfinished?'},
    {at:25.45,target:'reflection',label:'A line to remember'},
    {at:41.12,target:'bedtime',label:'Start bedtime'}
  ])
});
export function ritualNarrationCue(mode,seconds){
  return (mode==='meal-guide'?MEAL_GUIDE_CUES:PAGE_GUIDES[mode]?.cues||RITUAL_NARRATION_CUES[mode]||[]).findLast(cue=>seconds>=cue.at)||null;
}
// The narrated example is a private, ephemeral view. It never calls the
// notebook's task, calendar, countdown, priority or Nightfall save handlers.
function createRitualDemonstration(sheet,mode,modal){
  if(!sheet||!['open','close'].includes(mode))return null;
  const real=sheet.querySelector('.ritual-main-content');
  if(!real)return null;
  const doc=sheet.ownerDocument,open=mode==='open',scrollTop=modal?.scrollTop||0;
  const day=/^\d{4}-\d{2}-\d{2}$/.test(sheet.dataset.ritualDate||'')?sheet.dataset.ritualDate:new Date().toISOString().slice(0,10);
  const dateAt=n=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
  const e=escapeText,button=(action,text,attrs='')=>'<button type="button" data-demo-action="'+action+'" '+attrs+'>'+text+'</button>';
  const events=[
    {id:'lunch',date:day,time:'12:30',title:'Lunch with a friend'},
    {id:'dentist',date:dateAt(1),time:'10:00',title:'Dentist appointment'},
    {id:'birthday',date:dateAt(3),time:'',title:'Alex’s birthday'},
    {id:'train',date:dateAt(6),time:'09:45',title:'Weekend away'},
    {id:'concert',date:dateAt(12),time:'19:30',title:'Concert tickets'},
    {id:'holiday',date:dateAt(24),time:'',title:'Holiday begins'}
  ];
  let rangeMode='week',from=day,to=dateAt(6),pinned=new Set(['birthday']);
  const today=['Send the project email','Pick up groceries','Book train tickets'];
  let yesterday=['Return library books','Sort receipts'],priorities=['Send the project email','',''];
  let unfinished=['Book train tickets','Sort receipts','Return library books'];
  const root=doc.createElement('div');
  root.className='ritual-main-content ritual-demonstration';
  root.setAttribute('data-ritual-demo',mode);
  root.setAttribute('aria-label','Example notebook entries for the narrated guide');
  const oldHidden=real.hidden,oldInert=real.inert;
  const actualSummary=sheet.querySelector('.ritual-paper-cover .ritual-summary');
  const oldSummaryHidden=actualSummary?.hidden;
  const note=doc.createElement('div');note.className='ritual-demo-notice';note.setAttribute('role','status');
  note.textContent='Guide mode · Example entries only';
  const demoSummary=doc.createElement('div'); demoSummary.className='ritual-summary ritual-demo-summary';
  demoSummary.innerHTML=open?'<span>2 appointments & reminders</span><span>3 tasks to do</span>':'<span>3 tasks ticked off</span><span>3 unfinished tasks</span>';
  const summaryAnchor=actualSummary||sheet.querySelector('.ritual-guide-link');
  summaryAnchor?.before(note,demoSummary);
  if(actualSummary)actualSummary.hidden=true;
  // Clone only the decorative section heading; no live form/data binding.
  const step=(key,body)=>{
    const orig=real.querySelector('[data-ritual-guide-target="'+key+'"]');
    const section=doc.createElement('section');section.className=orig?.className||'ritual-step';
    section.dataset.ritualGuideTarget=key;
    const head=orig?.querySelector('.ritual-step-head');
    if(head)section.append(head.cloneNode(true));
    const content=doc.createElement('div');content.className='ritual-step-body';content.innerHTML=body;section.append(content);
    return section;
  };
  function taskRow(text,action,label,extra=''){
    return '<div class="ritual-task-line'+(action==='prioritise'?' ritual-planning-task':'')+'"><span>'+e(text)+'</span><div class="ritual-task-actions">'+button(action,label,'data-demo-id="'+e(text)+'"')+extra+'</div></div>';
  }
  function planRows(){
    const remaining=today.filter(t=>!priorities.includes(t));
    return remaining.map(t=>taskRow(t,'prioritise','<span aria-hidden="true">◎</span> Prioritise')).join('')||'<p class="ritual-complete">All example tasks have been prioritised.</p>';
  }
  const priorityRows=()=>priorities.map((t,i)=>'<div class="ritual-priority"><span>'+(i+1)+'.</span><textarea rows="1" class="priority-text" data-no-writing-tools aria-label="Example priority '+(i+1)+'" placeholder="One thing that matters" readonly>'+e(t)+'</textarea>'+(t?button('return','↩','data-demo-index="'+i+'" aria-label="Return '+e(t)+' to example tasks"'):'')+'</div>').join('');
  function drawPlan(){
    root.querySelector('[data-demo-plan]').innerHTML=planRows();
    root.querySelector('[data-demo-priorities]').innerHTML=priorityRows();
    if(priorities.every(Boolean))root.querySelectorAll('[data-demo-action=prioritise]').forEach(b=>b.disabled=true);
  }
  function drawYesterday(){root.querySelector('[data-demo-yesterday]').innerHTML=yesterday.map(t=>taskRow(t,'bring','Bring to today',button('keep','Keep for later','data-demo-id="'+e(t)+'"'))).join('')||'<p class="ritual-complete">Nothing to carry forward.</p>';}
  function drawToday(){
    const target=root.querySelector('[data-demo-tasks]');
    target.innerHTML='<small>'+today.length+' to do · 1 complete</small><ul>'+today.map(t=>'<li><span aria-label="To do">○</span> '+e(t)+'</li>').join('')+'<li class="completed"><span aria-label="Completed">✓</span> Put laundry away</li></ul>';
  }
  function drawLookahead(){
    const list=events.filter(x=>x.date>=from&&x.date<=to);
    root.querySelector('[data-demo-lookahead-summary]').textContent=(rangeMode==='week'?'Next 7 days':rangeMode==='month'?'Next 30 days':'Selected dates')+' · '+list.length+' appointments';
    root.querySelectorAll('[data-demo-range]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.demoRange===rangeMode)));
    const dates=root.querySelector('[data-demo-dates]');dates.hidden=rangeMode!=='custom';
    root.querySelector('[data-demo-from]').value=from;root.querySelector('[data-demo-to]').value=to;
    root.querySelector('[data-demo-lookahead-results]').innerHTML=list.length?'<ul class="lookahead-list">'+list.map(x=>'<li><div><b>'+e(label(x.date))+(x.time?' · '+x.time:'')+'</b><span>'+e(x.title)+'</span></div>'+button('pin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 3 8 0-1 6 3 4H6l3-4-1-6M12 13v8"/></svg><span>'+(pinned.has(x.id)?'Pinned':'Pin')+'</span>','class="lookahead-pin" data-demo-id="'+x.id+'" aria-pressed="'+pinned.has(x.id)+'" aria-label="'+(pinned.has(x.id)?'Unpin':'Pin')+' '+e(x.title)+' as example countdown"')+'</li>').join('')+'</ul>':'<p class="lookahead-empty">No example appointments in these dates.</p>';
    root.querySelector('[data-demo-pinned]').innerHTML=pinned.size?'<small>Counting down on your Day page · Example</small>'+events.filter(x=>pinned.has(x.id)).map(x=>'<div><b>'+Math.round((Date.parse(x.date)-Date.parse(day))/86400000)+' days</b><span>'+e(x.title)+'</span></div>').join(''):'';
  }
  function drawUnfinished(){
    root.querySelector('[data-demo-unfinished]').innerHTML=unfinished.map(t=>'<div class="ritual-task-line ritual-evening-pending"><span>'+e(t)+'</span><div class="ritual-task-actions">'+button('tomorrow','Move to tomorrow','data-demo-id="'+e(t)+'"')+'<details class="ritual-pending-option"><summary>Another day</summary><label>Move to date<input type="date" data-no-writing-tools min="'+dateAt(1)+'" value="'+dateAt(2)+'"></label>'+button('move','Move','data-demo-id="'+e(t)+'"')+'</details><details class="ritual-pending-option"><summary>Retire</summary><p>Put this example task to rest.</p>'+button('retire','Confirm retire','data-demo-id="'+e(t)+'"')+'</details></div></div>').join('')||'<p class="ritual-complete">All example tasks reviewed.</p>';
  }
  if(open){
    const glance=doc.createElement('div');glance.dataset.ritualGuideTarget='lookahead';
    glance.innerHTML='<details class="ritual-week-glance appointment-lookahead"><summary><span class="lookahead-summary-icon" aria-hidden="true">▦</span><span class="lookahead-copy"><strong>Look ahead</strong><span class="ritual-week-count" data-demo-lookahead-summary></span><small>Choose dates · Pin countdowns</small></span><span class="lookahead-chevron" aria-hidden="true">⌄</span></summary><div class="lookahead-body"><div class="lookahead-modes" role="group" aria-label="Example appointment range">'+['week','month','custom'].map(v=>button('range',v[0].toUpperCase()+v.slice(1),'data-demo-range="'+v+'" aria-pressed="'+(v==='week')+'"')).join('')+'</div><div class="lookahead-range" data-demo-dates hidden><label>From<input type="date" data-no-writing-tools data-demo-from aria-label="Example look ahead from"></label><label>To<input type="date" data-no-writing-tools data-demo-to aria-label="Example look ahead to"></label>'+button('apply','Show','class="secondary"')+'</div><p class="lookahead-instruction">Tap Pin beside an appointment to count down to it on your day page.</p><div data-demo-lookahead-results></div><div class="ritual-demo-countdowns" data-demo-pinned></div></div></details>';
    root.append(glance);
    root.append(step('today','<div class="ritual-agenda-line"><time>09:00</time><span><span class="ritual-reminder-mark">♧ Reminder: </span>Call the dentist</span></div><div class="ritual-agenda-line"><time>12:30</time><span>Lunch with a friend</span></div><div class="ritual-extra-strip ritual-today-tasks" data-ritual-guide-target="tasks"><span aria-hidden="true">☑</span><strong>Today’s tasks</strong><div class="ritual-task-preview" data-demo-tasks></div></div><div class="ritual-extra-strip ritual-today-tasks ritual-today-habits" data-ritual-guide-target="rituals"><span aria-hidden="true">🌱</span><strong>Daily Rituals</strong><div class="ritual-task-preview"><small>1 of 5 complete</small><ul><li><span>Drink water</span><span class="ritual-preview-progress">1/3</span></li><li><span>Read for 15 minutes</span><span class="ritual-preview-progress">0/1</span></li><li><span>Go to the gym</span><span class="ritual-preview-progress">0/1</span></li></ul></div></div>'));
    root.append(step('yesterday','<div data-demo-yesterday></div>'));
    root.append(step('plan','<div class="ritual-plan-tasks" data-demo-plan></div><h4 data-ritual-guide-target="priorities">Your three priorities</h4><div data-demo-priorities></div><label data-ritual-guide-target="intention">Intention (optional)<textarea rows="2" data-no-writing-tools readonly aria-label="Example intention">Make time for the people who matter.</textarea></label>'));
    const footer=doc.createElement('div');footer.className='ritual-footer';footer.dataset.ritualGuideTarget='finish';
    footer.innerHTML=button('preview','Begin my day','class="primary" aria-label="Example Begin my day"');root.append(footer);
    drawLookahead();drawToday();drawYesterday();drawPlan();
  }else{
    root.append(step('accomplished',['Send the project email','Pick up groceries','Read for 15 minutes'].map(t=>'<div class="ritual-done-row"><span aria-hidden="true">✓</span><span>'+e(t)+'</span></div>').join('')));
    root.append(step('unfinished','<div data-demo-unfinished></div>'));drawUnfinished();
    root.append(step('reflection','<label>Evening note (optional)<textarea rows="3" data-no-writing-tools readonly aria-label="Example evening note">A lovely lunch with a friend. I made time for a walk and felt a little more relaxed.</textarea></label>'));
    const bedtime=doc.createElement('aside');bedtime.className='ritual-nightfall-entry';bedtime.dataset.ritualGuideTarget='bedtime';
    bedtime.innerHTML='<strong>☾ Start bedtime</strong><p>Choose one of your saved Nightfall favourites.</p><div class="nf-bedtime-choices">'+button('preview','<span class="nf-bedtime-choice-kind">☾ Sleep story</span><strong>The Bookshop After Dark</strong><small>To the end · Dark screen</small>','class="nf-bedtime-choice"')+button('preview','<span class="nf-bedtime-choice-kind">♫ Sleep sound</span><strong>Rain at the window</strong><small>30 min · Calming scene</small>','class="nf-bedtime-choice"')+'</div>';root.append(bedtime);
  }
  const feedback=doc.createElement('p');feedback.className='ritual-demo-feedback';feedback.setAttribute('role','status');feedback.hidden=true;root.append(feedback);
  const respond=message=>{feedback.textContent=message;feedback.hidden=false;};
  root.addEventListener('click',event=>{
    // No click from a sample can reach the live notebook's delegated actions.
    event.stopPropagation();
    const b=event.target.closest('button[data-demo-action]');if(!b||!root.contains(b))return;
    event.preventDefault();
    const id=b.dataset.demoId,action=b.dataset.demoAction;
    if(action==='range'){
      rangeMode=b.dataset.demoRange;
      if(rangeMode!=='custom'){from=day;to=dateAt(rangeMode==='month'?29:6);}
      drawLookahead();
    }else if(action==='apply'){
      const start=root.querySelector('[data-demo-from]').value,end=root.querySelector('[data-demo-to]').value;
      if(start&&end&&start<=end){from=start;to=end;drawLookahead();}
    }else if(action==='pin'){pinned.has(id)?pinned.delete(id):pinned.add(id);drawLookahead();}
    else if(action==='bring'||action==='keep'){
      yesterday=yesterday.filter(t=>t!==id);if(action==='bring'&&!today.includes(id))today.push(id);drawYesterday();drawToday();drawPlan();
    }else if(action==='prioritise'){const i=priorities.indexOf('');if(i>=0&&!priorities.includes(id))priorities[i]=id;drawPlan();}
    else if(action==='return'){priorities[Number(b.dataset.demoIndex)]='';drawPlan();}
    else if(['tomorrow','move','retire'].includes(action)){
      if(action==='move'&&!b.closest('details')?.querySelector('input')?.value)return;
      unfinished=unfinished.filter(t=>t!==id);drawUnfinished();
    }else if(action==='preview'){respond('This is an example. Stop the guide to use your own notebook.');}
  });
  root.addEventListener('input',event=>event.stopPropagation());
  root.addEventListener('change',event=>event.stopPropagation());
  real.hidden=true;real.inert=true;real.setAttribute('data-ritual-demo-hidden','');
  real.after(root);
  return {root,advance(target){if(target==='lookahead'){const glance=root.querySelector('.appointment-lookahead');if(glance)glance.open=true;}},
    dispose(){root.remove();note.remove();demoSummary.remove();real.removeAttribute('data-ritual-demo-hidden');real.hidden=oldHidden;real.inert=oldInert;if(actualSummary)actualSummary.hidden=oldSummaryHidden;if(modal?.open)modal.scrollTop=scrollTop;}};
}

// Example-only Meal Planner. No names, IDs or data attributes used by the
// actual event/recipe/shopping handlers are emitted in this separate view.
export function createMealDemonstration(sheet,modal){
 const real=sheet?.querySelector('#event-form.meal-event-form');if(!real)return null;
 const doc=sheet.ownerDocument,root=doc.createElement('div'),grid=real.querySelector('.event-editor-grid');
 const old={hidden:real.hidden,inert:real.inert,scroll:grid?.scrollTop||0};
 const day=/^\d{4}-\d{2}-\d{2}$/.test(real.elements.date?.value||'')?real.elements.date.value:new Date().toISOString().slice(0,10);
 const label=new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
 root.className='meal-event-form meal-guide-demo';root.setAttribute('data-meal-demo','');root.setAttribute('aria-label','Example Meal Planner, nothing is saved');
 const target=k=>'data-ritual-guide-target="'+k+'"';
 const sample=(title,meta,icon,tone)=>'<button type="button" class="mp-picker-row" data-meal-demo-action aria-disabled="true"><span class="mp-picker-placeholder meal-demo-recipe-'+tone+'" aria-hidden="true">'+icon+'</span><span><span class="mp-picker-title">'+title+'</span><small>'+meta+'</small></span><span class="mp-picker-selected" aria-hidden="true">›</span></button>';
 root.innerHTML=`<div class="event-editor-grid form-grid meal-demo-scroll">
 <div class="wide ritual-demo-notice" role="status">Guide mode · Example recipes only</div>
 <section class="wide event-meal-details meal-demo-recipes" ${target('choices')}>
  <div class="mp-calendar-intro" ${target('intro')}><strong>What shall we cook?</strong><span>Pick a favourite or discover something delicious.</span></div>
  <div class="mp-cookbook-choice" ${target('cookbook')}><div class="mp-cookbook-heading"><span>📖 My cookbook</span><small>3 saved recipes</small></div><details open data-meal-demo-cookbook><summary><span>Choose a saved recipe</span><span aria-hidden="true">⌄</span></summary><div class="mp-picker-rows">${sample('Blueberry bowl','Serves 2 · 10 min','🫐','berry')}${sample('Tomato & lentil soup','Serves 2 · 30 min','🍅','tomato')}${sample('Lemon & herb chicken','Serves 4 · 40 min','🍋','lemon')}</div></details></div>
  <div class="mp-calendar-discovery">
   <details class="mp-ai-recipe" data-meal-demo-ai ${target('ai')}><summary><span aria-hidden="true">✦</span> Create recipe with AI</summary><div class="mp-ai-content"><p>Use the assistant you already know.</p><label>Your AI <select aria-label="Example AI assistant"><option>My usual AI assistant</option></select></label><div ${target('ai-copy')} class="mp-actions"><button type="button" class="mp-button" data-meal-demo-action aria-disabled="true">Copy recipe prompt &amp; open AI ↗</button><p class="mp-muted">Paste the copied prompt into your assistant.</p></div><div ${target('ai-paste')} class="mp-actions"><button type="button" class="mp-button mp-light" data-meal-demo-action aria-disabled="true">Paste recipe</button><p class="mp-muted">Return here with the recipe and review it.</p></div></div></details>
   <details class="mp-ai-recipe mp-web-recipe" data-meal-demo-web ${target('web')}><summary>◎ Find recipes on the web</summary><div class="mp-ai-content"><label>What would you like to cook?<input type="search" value="Easy vegetable curry" readonly></label><button type="button" class="mp-button" data-meal-demo-action aria-disabled="true">Search in browser ↗</button><div ${target('web-paste')}><p class="mp-muted">Copy the page link of a recipe you like.</p><button type="button" class="mp-button mp-light" data-meal-demo-action aria-disabled="true">Paste link &amp; import</button></div></div></details>
  </div>
  <div class="form-grid event-meal-fields"><label ${target('type')}>Meal type<select aria-label="Example meal type"><option>Breakfast</option><option>Lunch</option><option selected>Dinner</option><option>Snack</option></select></label><label ${target('portions')}>Meal portions<input aria-label="Example meal portions" type="number" min="1" max="100" value="2"></label></div>
 </section>
 <fieldset class="wide event-editor-card event-editor-when"><legend>▦ When</legend><div class="form-grid"><label ${target('date')}>Date<input aria-label="Example meal date" type="date" value="${day}"></label><label ${target('time')}>Serve at (optional)<input aria-label="Example serving time" value="18:30" readonly></label></div></fieldset>
 <section class="wide event-editor-card meal-demo-shopping" ${target('shopping')} hidden><p class="ritual-demo-notice">After saving · Example Day page</p><div class="daily-shopping-hub"><div class="daily-meal-shopping-row"><button type="button" class="daily-meal-shopping-open" data-meal-demo-action aria-disabled="true" aria-label="Example meal shopping list"><span class="shopping-demo-cart" aria-hidden="true">🛒</span><span class="shopping-day-label"><strong class="small-heading">Shopping List</strong></span><span aria-hidden="true">›</span></button><button type="button" class="shopping-day-action" data-meal-demo-action aria-disabled="true" aria-label="Example move meal shopping to another date"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-9 4v4m-2-2h4"/></svg></button></div></div><div ${target('shopping-date')} data-meal-demo-shopping-date hidden><strong>Shopping day</strong><p class="mp-muted">Choose when to shop for your meals on ${label}. The meals stay unchanged.</p><label>Shopping day<input aria-label="Example shopping day" type="date" value="${day}"></label><button type="button" class="primary" data-meal-demo-action aria-disabled="true">Save shopping day</button></div></section>
 <p class="wide mp-muted meal-demo-finish" ${target('finish')} hidden>A little planning makes mealtimes more enjoyable.</p>
 </div><div class="modal-footer meal-demo-footer" ${target('save')}><button type="button" class="secondary" data-meal-demo-action aria-disabled="true">Cancel</button><button type="button" class="primary" data-meal-demo-action aria-disabled="true">Save meal</button><button type="button" class="secondary mp-add-another" data-meal-demo-action aria-disabled="true">Save &amp; add another</button></div>`;
 // These example controls are visual only. Details can expand/collapse and
 // inputs change independently; no action can reach notebook handlers.
 root.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-meal-demo-action]'))e.preventDefault();});
 for(const type of ['input','change','submit','keydown'])root.addEventListener(type,e=>{if(type==='submit')e.preventDefault();if(type==='keydown'&&e.key==='Escape')return;e.stopPropagation();});
 real.hidden=true;real.inert=true;real.setAttribute('data-meal-demo-hidden','');real.after(root);
 return {root,scroll:root.querySelector('.meal-demo-scroll'),advance(k){
  const cookbook=root.querySelector('[data-meal-demo-cookbook]'),ai=root.querySelector('[data-meal-demo-ai]'),web=root.querySelector('[data-meal-demo-web]');
  cookbook.open=['intro','choices','cookbook'].includes(k);ai.open=k.startsWith('ai');web.open=k.startsWith('web');
  root.querySelector('[data-ritual-guide-target="shopping"]').hidden=!['shopping','shopping-date','finish'].includes(k);
  root.querySelector('[data-meal-demo-shopping-date]').hidden=!['shopping-date','finish'].includes(k);
  root.querySelector('[data-ritual-guide-target="finish"]').hidden=k!=='finish';
 },dispose(){root.remove();real.removeAttribute('data-meal-demo-hidden');real.hidden=old.hidden;real.inert=old.inert;if(grid?.isConnected)grid.scrollTop=old.scroll;}};
}

// A page guide uses its own non-form sample cards, never the user's live
// quick-add forms, Google connection or task / reminder / ritual handlers.
export function createTodoDemonstration(sheet){
 const real=sheet?.querySelector('.todo-view');if(!real)return null;
 const doc=sheet.ownerDocument,root=doc.createElement('div');
 const old={hidden:real.hidden,inert:real.inert};
 const scroll=pageGuideScrollArea(sheet),scrollTop=scroll.scrollTop,header=pageGuideHeaderPosition(sheet,scroll);header.update();
 const dateAt=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
 const day=dateAt(1),label=new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
 const target=k=>'data-ritual-guide-target="'+k+'"',action='type="button" data-todo-demo-action aria-disabled="true"';
 root.className='todo-guide-demo';root.setAttribute('data-todo-demo','');root.setAttribute('aria-label','Example To-Do List; nothing is saved');
 root.innerHTML=`<div class="ritual-demo-notice" role="status">Guide mode · Example entries only</div>
 <section class="todo-demo-card todo-demo-intro" ${target('intro')}><h2>To-Do List</h2><p>Tasks and habits in your notebook.</p></section>
 <section class="todo-demo-card todo-demo-google" ${target('google')}><p class="todo-demo-kicker">Example · Settings</p><h3>Google Calendar, Tasks &amp; Drive</h3><p>Connect your usual Google account in Settings so tasks can be synchronised.</p><button class="primary" ${action}>Connect Google Calendar, Tasks &amp; Drive</button><small>Google Tasks ⇄ Ringbound</small></section>
 <section class="todo-demo-card todo-demo-three" ${target('three')}><h3>Tasks and habits</h3><div class="todo-demo-three-row"><span>☑ Task</span><span>🌱 Habit</span></div></section>
 <section class="todo-demo-card todo-demo-task" ${target('task')}><div class="todo-demo-entry"><span class="todo-demo-symbol" aria-hidden="true">☑</span><label>New task<input value="Return library books" readonly data-no-writing-tools></label><button class="primary todo-demo-plus" ${action} aria-label="Example add task">+</button></div><div class="todo-demo-expanded" data-todo-demo-composer hidden><h3>New task</h3><div ${target('task-input')}><label>Task<input value="Return library books" readonly data-no-writing-tools></label><div class="todo-demo-tools"><span>✎ Pen</span><span>◉ Dictate</span><span>▤ Type</span></div></div><section class="unified-task-when" ${target('task-date')}><strong>When</strong><div class="unified-task-quick-dates"><button class="secondary" ${action}>Today</button><button class="secondary" ${action}>Tomorrow</button><button class="secondary" ${action}>Next week</button><button class="secondary" ${action}>Someday</button></div><div class="unified-task-when-fields"><label>Date<input type="date" aria-label="Example task date" value="${day}" data-no-writing-tools></label><label ${target('task-time')}>Time · optional<div class="unified-task-time"><input type="time" value="10:30" aria-label="Example task time" data-no-writing-tools><button class="secondary" ${action} aria-label="Example clock">◷</button></div></label></div></section><details class="unified-task-details" data-todo-demo-reminder ${target('reminder')}><summary>🔔 Reminder <small>Optional</small></summary><label>Notify me<select data-no-writing-tools aria-label="Example optional task reminder"><option>No reminder</option><option selected>At task time</option><option>15 minutes before</option></select></label></details><details class="unified-task-details" data-todo-demo-details ${target('details')}><summary>≡ Details <small>Optional</small></summary><label>Notes<textarea rows="2" readonly data-no-writing-tools>Bring library card</textarea></label><label>Parent task<select data-no-writing-tools><option>No parent</option></select></label><label>New subtasks<textarea rows="2" readonly data-no-writing-tools>Collect books</textarea></label></details><div ${target('task-save')}><button class="primary" ${action}>Add task</button></div></div></section>
 <section class="todo-demo-card todo-demo-calendar" ${target('task-calendar')} data-todo-demo-task-calendar hidden><p class="todo-demo-kicker">Example · Day page</p><h3>${label}</h3><strong>Things to do</strong><span class="todo-demo-calendar-row">☐ Return library books · 10:30 🔔</span></section>
 <section class="todo-demo-card todo-demo-ritual" ${target('ritual')}><div class="todo-demo-entry" ${target('ritual-plus')}><span class="todo-demo-symbol" aria-hidden="true">🌱</span><label>New habit<input value="Drink water" readonly data-no-writing-tools></label><button class="primary todo-demo-plus" ${action} aria-label="Example add habit">+</button></div><small>Shows in Calendar</small><div class="todo-demo-expanded" data-todo-demo-ritual hidden><h3>Add a Habit</h3><p>Build a routine and track your progress.</p><label>Habit name<input value="Drink water" readonly data-no-writing-tools></label><fieldset class="ritual-frequency" ${target('frequency')}><legend>Frequency</legend><div class="ritual-frequency-options todo-demo-frequencies"><button class="secondary" ${action}>Daily</button><button class="secondary" ${action}>Weekdays</button><button class="secondary" ${action}>Weekends</button><button class="secondary" ${action}>Custom</button><button class="secondary" ${action}>Every…</button></div><label>Every <input type="number" min="1" max="365" value="1" aria-label="Example days between habits" data-no-writing-tools> days</label></fieldset><label class="ritual-target" ${target('repetitions')}>Times per scheduled day<input type="number" min="1" max="99" value="4" aria-label="Example times per scheduled day" data-no-writing-tools><small>One tick box for each repetition.</small></label><label>Start date<input type="date" value="${day}" aria-label="Example habit start date" data-no-writing-tools></label><p>Shows in Calendar on its scheduled days.</p><details class="ritual-more" data-todo-demo-more><summary>More options</summary><label ${target('preferred-time')}>Preferred time<select aria-label="Example preferred time" data-no-writing-tools><option>Anytime</option><option selected>Morning</option><option>Afternoon</option><option>Evening</option></select></label><label>Reminder · optional<input type="time" value="09:00" data-no-writing-tools></label><label>Weekly repetition goal (optional)<input type="number" value="28" data-no-writing-tools></label></details><div ${target('ritual-add')}><button class="primary" ${action}>Add Habit</button></div></div></section>
 <section class="todo-demo-card todo-demo-calendar" ${target('calendar')} data-todo-demo-final-calendar hidden><p class="todo-demo-kicker">Example · Day page</p><h3>${label}</h3><strong>Daily Habits</strong><span class="todo-demo-calendar-row">🌱 Drink water · 0 of 4</span><div class="todo-demo-ticks" aria-label="Four example repetition ticks"><span>☐ 1</span><span>☐ 2</span><span>☐ 3</span><span>☐ 4</span></div><strong>Things to do</strong><span class="todo-demo-calendar-row">☐ Return library books · 10:30 🔔</span></section>
 <p class="todo-demo-card todo-demo-finish" ${target('finish')} hidden>Everything you need to do, remember or practise has its own place.</p>`;
 root.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('[data-todo-demo-action]'))e.preventDefault();});
 for(const type of ['input','change','submit','keydown'])root.addEventListener(type,e=>{if(type==='submit')e.preventDefault();if(type==='keydown'&&e.key==='Escape')return;e.stopPropagation();});
 real.hidden=true;real.inert=true;real.setAttribute('data-todo-demo-hidden','');real.after(root);
 return {root,scroll,advance(k){
  header.update();
  root.querySelector('[data-todo-demo-task-calendar]').hidden=k!=='task-calendar';
  root.querySelector('[data-todo-demo-composer]').hidden=!['task-input','task-date','task-time','reminder','details','task-save'].includes(k);
  root.querySelector('[data-todo-demo-reminder]').open=k==='reminder';
  root.querySelector('[data-todo-demo-details]').open=k==='details';
  root.querySelector('[data-todo-demo-ritual]').hidden=!['frequency','repetitions','preferred-time','ritual-add'].includes(k);
  root.querySelector('[data-todo-demo-more]').open=['preferred-time','ritual-add'].includes(k);
  root.querySelector('[data-todo-demo-final-calendar]').hidden=!['calendar','finish'].includes(k);
  root.querySelector('[data-ritual-guide-target="finish"]').hidden=k!=='finish';
 },dispose(){root.remove();real.removeAttribute('data-todo-demo-hidden');real.hidden=old.hidden;real.inert=old.inert;header.dispose();if(scroll?.isConnected)scroll.scrollTop=scrollTop;}};
}
// Planning Tools already has a real visual library. Highlight its existing
// artwork and controls; never assign a fictional price or entitlement to an app.
export function createPlanningDemonstration(sheet){
 const root=sheet?.querySelector('.planner-library');if(!root)return null;
 const doc=sheet.ownerDocument,scroll=pageGuideScrollArea(sheet),scrollTop=scroll.scrollTop,header=pageGuideHeaderPosition(sheet,scroll);
 header.update();const changes=[];
 const flag=(node,key)=>{if(!node)return;changes.push([node,node.getAttribute('data-ritual-guide-target')]);node.setAttribute('data-ritual-guide-target',key);};
 flag(root.querySelector('.planner-catalogue-heading')||root.querySelector('.library-controls'),'intro');
 flag(root.querySelector('.library-controls'),'categories');
 flag(root.querySelector('.library-search'),'explore');
 const card=doc.createElement('section');card.className='planning-guide-about';card.hidden=true;card.setAttribute('aria-label','Illustration of included and optional tools');
 card.innerHTML='<p class="ritual-demo-notice">Guide · Tool access overview</p><div class="planning-guide-access"><article data-ritual-guide-target="included"><strong>Included with Ringbound</strong><p>Tools that are part of your notebook.</p></article><article data-ritual-guide-target="extras"><strong>Optional extras</strong><p>Try available extras before deciding whether to purchase them.</p></article></div>';
 root.querySelector('#planner-catalogue')?.before(card);root.setAttribute('data-planning-demo','');
 return {root,scroll,advance(k){header.update();card.hidden=!['included','extras'].includes(k);},dispose(){card.remove();for(const [n,v] of changes)if(n.isConnected){if(v===null)n.removeAttribute('data-ritual-guide-target');else n.setAttribute('data-ritual-guide-target',v);}root.removeAttribute('data-planning-demo');header.dispose();if(scroll?.isConnected)scroll.scrollTop=scrollTop;}};
}
// Use an example note instead of touching the user's notebook or paper.
export function createNotesDemonstration(sheet){
 const real=sheet?.querySelector('.launchpad-layout');if(!real)return null;
 const doc=sheet.ownerDocument,root=doc.createElement('div'),scroll=pageGuideScrollArea(sheet),scrollTop=scroll.scrollTop,header=pageGuideHeaderPosition(sheet,scroll);
 const old={hidden:real.hidden,inert:real.inert};header.update();
 root.className='notes-guide-demo';root.setAttribute('data-notes-demo','');root.setAttribute('aria-label','Example Notes & Ideas; nothing is saved');
 root.innerHTML=`<p class="ritual-demo-notice" role="status">Guide mode · Example notes only</p>
 <section class="notes-guide-card" data-ritual-guide-target="intro"><h3>Notes &amp; Ideas</h3><p>Make a little room for your next thought.</p></section>
 <div class="notes-guide-actions" data-ritual-guide-target="capture"><button type="button" aria-disabled="true">✧ New idea</button><button type="button" aria-disabled="true">＋ Quick Notes</button><button type="button" aria-disabled="true">▤ Quick Notes &amp; Collections</button></div>
 <div class="notes-guide-card notes-guide-paper">
  <div class="notes-guide-write" data-ritual-guide-target="writing"><span>✎ Pen</span><span>◉ Dictate</span><span>▤ Type</span></div>
  <div class="notes-guide-example" data-ritual-guide-target="sketch"><h3>Weekend garden ideas</h3><p>A few pots of herbs<br>Find a sunny corner.</p><svg viewBox="0 0 160 100" aria-hidden="true" fill="none" stroke="#55785a" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M58 57h43l-7 35H65zM80 58V22m0 19c-27 2-30-18-45-22 24-6 37 2 45 22Zm0 5c27 2 30-18 45-22-24-6-37 2-45 22Zm0-17c-19-17-8-25 2-27 10 4 13 14-2 27Z"/><path stroke="#a47f55" d="M50 93h68"/></svg></div>
 </div>
 <section class="notes-guide-card notes-guide-collections" data-notes-guide-collections hidden><h3>Quick Notes &amp; Collections</h3><div class="notes-guide-library"><div data-ritual-guide-target="quick"><strong>Quick Notes <small>2</small></strong><p>Ideas for a weekend walk</p><p>Weekend garden ideas</p></div><div data-ritual-guide-target="collections"><strong>Collections</strong><p>🌿 Home &amp; garden</p><p>✦ Creative ideas</p></div></div><div class="notes-guide-revisit" data-ritual-guide-target="revisit"><strong>Weekend garden ideas</strong><small>Saved note · tap to revisit later</small></div></section>
 <section class="notes-guide-card" data-ritual-guide-target="project" data-notes-guide-project hidden><h3>Ideas can grow</h3><p>Revisit your original thought. When you feel ready, use it to inspire a project or decide on a next step.</p></section>
 <p class="notes-guide-card" data-ritual-guide-target="finish" hidden>Not every thought needs to become a plan.</p>`;
 root.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('button'))e.preventDefault();});root.addEventListener('input',e=>e.stopPropagation());
 real.hidden=true;real.inert=true;real.setAttribute('data-notes-demo-hidden','');real.after(root);
 return {root,scroll,advance(k){header.update();root.querySelector('[data-notes-guide-collections]').hidden=!['quick','collections','revisit','project','finish'].includes(k);root.querySelector('[data-notes-guide-project]').hidden=!['project','finish'].includes(k);root.querySelector('[data-ritual-guide-target="finish"]').hidden=k!=='finish';},dispose(){root.remove();real.removeAttribute('data-notes-demo-hidden');real.hidden=old.hidden;real.inert=old.inert;header.dispose();if(scroll?.isConnected)scroll.scrollTop=scrollTop;}};
}
export function pageGuideScrollArea(sheet){
 const doc=sheet.ownerDocument,win=doc.defaultView;
 for(let el=sheet.parentElement;el&&el!==doc.body;el=el.parentElement){const style=win.getComputedStyle(el);if(/auto|scroll/.test(style.overflowY)&&el.clientHeight>0)return el;}
 return doc.scrollingElement||doc.documentElement;
}

// A mobile notebook scrolls with the document beneath the fixed app bar;
// a desktop notebook scrolls within its paper. Keep a guide stop button
// above either scroller without covering the main controls.
export function pageGuideHeaderPosition(sheet,scroll){
 const doc=sheet.ownerDocument,oldTop=sheet.style.getPropertyValue('--page-guide-top');
 return {update(){const bar=doc.querySelector('.app-bar');sheet.style.setProperty('--page-guide-top',scroll===doc.scrollingElement&&bar?Math.max(0,bar.getBoundingClientRect().bottom)+'px':'0px');},dispose(){if(oldTop)sheet.style.setProperty('--page-guide-top',oldTop);else sheet.style.removeProperty('--page-guide-top');}};
}
export function installFeatureHelp(doc=document,win=window) {
  let anchor=null,panel=null,overlay=null,pinned=false,closeTimer=0,ignoreFocus=false,mobile=false,inlineSlot=null,inlineSheet=null,inlineModal=null;
  const narrator=createHelpNarrator(win,updateAudio);
  let guideTimer=0,guideTarget=null,guideMarker=null,guideCue=null,manualScrollUntil=0,headerStop=null,demo=null;
  const clearGuide=()=>{
    win.clearInterval(guideTimer);guideTimer=0;
    guideTarget?.classList.remove('ritual-guide-current');guideMarker?.remove();
    guideTarget=guideMarker=guideCue=null;
    demo?.dispose();demo=null;
  };
  function updateHeaderStop(playing){
    if(!playing){headerStop?.remove();headerStop=null;return;}
    if(headerStop?.isConnected)return;
    const pageGuide=PAGE_GUIDES[anchor?.dataset.featureHelp];
    const head=pageGuide?inlineSheet?.querySelector(pageGuide.heading):inlineModal?.querySelector('.modal-head'),close=pageGuide?head?.querySelector('[data-inline-feature-help]'):head?.querySelector('[data-action="close-modal"]');
    if(!head||!close)return;
    headerStop=doc.createElement('button');headerStop.type='button';headerStop.className='ritual-header-stop';
    headerStop.setAttribute('aria-label','Stop narration');headerStop.title='Stop narration';
    headerStop.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>Stop demo</span>';
    headerStop.addEventListener('click',()=>close(true));
    close.before(headerStop);
  }
  function followGuide(){
    if(!inlineSheet||!inlineModal||narrator.state!=='playing')return;
    const cue=ritualNarrationCue(anchor?.dataset.featureHelp,narrator.currentTime);
    if(cue===guideCue&&(!cue||(guideTarget?.isConnected&&!guideTarget.closest('[hidden]'))))return;
    guideCue=cue;
    guideTarget?.classList.remove('ritual-guide-current');guideMarker?.remove();
    guideTarget=guideMarker=null;
    if(!cue)return;
    demo?.advance(cue.target);
    const selector=key=>'[data-ritual-guide-target="'+key+'"]';
    const locate=key=>demo&&(key!=='intro'||(anchor?.dataset.featureHelp==='meal-guide'||!!PAGE_GUIDES[anchor?.dataset.featureHelp]))?demo.root.querySelector(selector(key)):inlineSheet.querySelector(selector(key));
    const visible=node=>node&&!node.closest('[hidden]')&&node.getClientRects().length;
    let target=locate(cue.target);
    // Keep optional sections hidden if the user chose to hide them.
    if(!visible(target)&&cue.fallback)target=locate(cue.fallback);
    if(!visible(target))return;
    guideTarget=target;target.classList.add('ritual-guide-current');
    guideMarker=doc.createElement('div');guideMarker.className='ritual-guide-pointer';
    guideMarker.setAttribute('role','status');guideMarker.setAttribute('aria-live','polite');
    guideMarker.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v15m-6-6 6 6 6-6"/></svg><span>Now explaining: '+escapeText(cue.label)+'</span>';
    if(anchor?.dataset.featureHelp==='meal-guide'&&demo?.scroll&&cue.target==='save'){const footerLabel=doc.createElement('div');footerLabel.className='meal-demo-footer-marker';demo.scroll.append(footerLabel);footerLabel.append(guideMarker);guideMarker=footerLabel;}else target.before(guideMarker);
    const editing=doc.activeElement?.matches?.('input,textarea,select,[contenteditable="true"]');
    const recentScroll=win.performance.now()<manualScrollUntil;
    const scrollArea=demo?.scroll||inlineModal,modalRect=scrollArea.getBoundingClientRect(),header=PAGE_GUIDES[anchor?.dataset.featureHelp]?inlineSheet.querySelector(PAGE_GUIDES[anchor.dataset.featureHelp].heading)?.getBoundingClientRect():demo?.scroll?null:inlineModal.querySelector('.modal-head')?.getBoundingClientRect();
    const top=Math.max(0,modalRect.top,header?.bottom||0)+8,bottom=Math.min(win.innerHeight,modalRect.bottom)-8;
    const markerRect=guideMarker.getBoundingClientRect();
    const mealTargetClipped=!!demo?.scroll&&cue.target!=='save'&&target.getBoundingClientRect().bottom>bottom&&markerRect.top>top+12;
    if((cue.target!=='intro'||PAGE_GUIDES[anchor?.dataset.featureHelp])&&!editing&&!recentScroll&&(markerRect.top<top||markerRect.bottom+42>bottom||mealTargetClipped)){
      const reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      scrollArea.scrollBy({top:markerRect.top-top-6,behavior:reduce?'instant':'smooth'});
    }
  }
  const userScroll=event=>{if(inlineModal?.contains(event.target))manualScrollUntil=win.performance.now()+3500;};
  doc.addEventListener('wheel',userScroll,{passive:true,capture:true});
  doc.addEventListener('touchmove',userScroll,{passive:true,capture:true});
  const selector='[data-feature-help]';
  const within=(node,target)=>!!node&&!!target&&node.contains(target);
  // A short touch landscape phone needs a bottom sheet as much as a
  // portrait phone. A desktop popover can cover its own tap target between
  // focus and the synthesized click, immediately dismissing the explanation.
  const narrow=()=>win.matchMedia('(max-width: 600px), (max-height: 500px) and (any-pointer: coarse)').matches;
  const hover=()=>win.matchMedia('(any-hover: hover)').matches;
  function updateAudio(state){
    if(!panel)return;
    const status=panel.querySelector('[data-help-status]'), listen=panel.querySelector('[data-help-listen]'), pause=panel.querySelector('[data-help-pause]'),stop=panel.querySelector('[data-help-stop]');
    const item=inlineHelpItem(helpContent[anchor?.dataset.featureHelp],anchor?.dataset.featureHelp,inlineSlot),unavailable=state==='unavailable'||!narrator.supports(item?.audio);
    if(inlineSlot){
      const playing=['loading','playing'].includes(state);
      updateHeaderStop(playing&&!unavailable);
      // One tap plays the narration; there is no extra Listen button.
      // Keep the sheet clear during the guide and remove it at natural end.
      inlineSlot.hidden=playing&&!unavailable;
      if(playing&&!unavailable)panel.querySelector('.ritual-inline-written').open=false;
      if(status)status.textContent=unavailable?'Audio unavailable. Read the explanation or tap Guide & narration again to retry.':state==='loading'?'Loading narration…':state==='playing'?'Follow the arrow':'';
      if(state==='playing'){if(!guideTimer){demo=PAGE_GUIDES[anchor?.dataset.featureHelp]?PAGE_GUIDES[anchor.dataset.featureHelp].create(inlineSheet):anchor?.dataset.featureHelp==='meal-guide'?createMealDemonstration(inlineSheet,inlineModal):createRitualDemonstration(inlineSheet,anchor?.dataset.featureHelp,inlineModal);followGuide();guideTimer=win.setInterval(followGuide,180);}}
      else clearGuide();
      if(state==='ended'){const endedPanel=panel;win.setTimeout(()=>{if(panel===endedPanel&&narrator.state==='ended')close();},0);}
      return;
    }
    status.textContent=unavailable?'Audio is unavailable. You can still read the explanation.':state==='loading'?'Loading explanation…':state==='playing'?'Playing explanation':state==='paused'?'Paused':state==='ended'?'Finished. Listen again if you like.':'';
    if(listen.classList.contains('narration-icon-button')){listen.hidden=unavailable;updateNarrationToggle(listen,['loading','playing'].includes(state),item?.title||'Close the Day');return;}
    listen.hidden=unavailable||['loading','playing','paused'].includes(state);listen.textContent=state==='ended'?'Replay':'Listen';
    pause.hidden=unavailable||!['playing','paused'].includes(state);pause.textContent=state==='paused'?'Resume':'Pause';
    stop.hidden=unavailable||!['loading','playing','paused'].includes(state);
  }
  function position(){
    if(!panel||!anchor||mobile||inlineSlot)return;
    const r=anchor.getBoundingClientRect(),width=panel.offsetWidth,height=panel.offsetHeight;
    panel.style.left=Math.max(8,Math.min(win.innerWidth-width-8,r.left+r.width/2-width/2))+'px';
    const below=r.bottom+7;
    panel.style.top=Math.max(8,Math.min(win.innerHeight-height-8,below+height<=win.innerHeight-8?below:r.top-height-7))+'px';
  }
  function close(restore=false){
    win.clearTimeout(closeTimer);closeTimer=0;
    const old=anchor;anchor=null;clearGuide();manualScrollUntil=0;updateHeaderStop(false);narrator.stop();panel?.remove();overlay?.remove();panel=overlay=null;pinned=false;
    if(inlineSlot){inlineSlot.hidden=true;inlineSheet?.classList.remove('ritual-help-open');inlineModal?.classList.remove('ritual-help-open');}
    inlineSlot=inlineSheet=inlineModal=null;
    if(old){old.setAttribute('aria-expanded','false');old.removeAttribute('aria-controls');}
    if(restore&&old?.isConnected){ignoreFocus=true;old.focus({preventScroll:true});ignoreFocus=false;}
  }
  function show(button,{pin=false,auto=false}={}){
    let item=helpContent[button.dataset.featureHelp]; if(!item)return;
    win.clearTimeout(closeTimer);
    if(anchor===button&&panel){if(pin)pinned=true;return;}
    close();anchor=button;pinned=pin;
    // In an open daily ritual, help is part of the page, not a floating
    // popover. The independent panel can remain open while the user follows
    // the actual calendar controls and scrolls the notebook.
    if(button.hasAttribute('data-inline-feature-help')){
      const mode=button.dataset.featureHelp,pageGuide=PAGE_GUIDES[mode];
      inlineSheet=button.closest(pageGuide?.sheet||(mode==='meal-guide'?'.modal-body':'[data-day-ritual-sheet]'));
      inlineSlot=inlineSheet?.querySelector(pageGuide?.slot||(mode==='meal-guide'?'[data-meal-help-slot]':'[data-ritual-help-slot]'))||null;
      inlineModal=inlineSlot?(pageGuide?pageGuideScrollArea(inlineSheet):button.closest('dialog[open]')):null;
    }
    item=inlineHelpItem(item,button.dataset.featureHelp,inlineSlot);
    mobile=!inlineSlot&&narrow();
    panel=doc.createElement('section');panel.className='feature-help-panel'+(inlineSlot?' feature-help-inline':mobile?' feature-help-sheet':'');panel.id='feature-help-popover';panel.setAttribute('role',inlineSlot?'region':'dialog');panel.setAttribute('aria-labelledby','feature-help-title');panel.setAttribute('aria-describedby','feature-help-description');
    const container=inlineSlot||button.closest('dialog[open]')||doc.body;
    if(mobile){panel.setAttribute('aria-modal','true');overlay=doc.createElement('div');overlay.className='feature-help-scrim';overlay.addEventListener('click',()=>close(true));container.append(overlay);}
    if(inlineSlot){
      panel.innerHTML=`<span class="sr-only" id="feature-help-title">${escapeText(item.title)} narration</span><div class="ritual-inline-controls"><span data-help-status role="status" aria-live="polite"></span><button type="button" data-help-close aria-label="Close explanation">×</button></div><details class="ritual-inline-written"><summary>Read explanation</summary><div><p id="feature-help-description">${escapeText(item.text)}</p>${item.bullets?helpCompactSummaryMarkup(item):''}${item.transcript?helpTranscriptMarkup(item.transcript):''}</div></details>`;
    }else panel.innerHTML=`<div class="feature-help-head"><span class="feature-help-kicker">Your Ringbound guide</span><button type="button" data-help-close aria-label="Close explanation">×</button></div><h2 id="feature-help-title">${escapeText(item.title)}</h2><p id="feature-help-description">${escapeText(item.text)}</p>${item.bullets?helpCompactSummaryMarkup(item):''}<div class="feature-help-audio">${item.compactAudio?narrationToggleMarkup('data-help-listen',item.title):'<button type="button" data-help-listen>Listen</button><button type="button" data-help-pause hidden>Pause</button><button type="button" data-help-stop hidden>Stop</button>'}</div><div class="feature-help-status" data-help-status role="status" aria-live="polite"></div>${item.transcript?helpTranscriptMarkup(item.transcript):''}`;
    container.append(panel);
    if(inlineSlot){
      inlineSheet.classList.add('ritual-help-open');
      inlineModal?.classList.add('ritual-help-open');
      inlineSlot.hidden=false;
    }
    if(!inlineSlot&&container!==doc.body&&typeof panel.showPopover==='function'){
      panel.setAttribute('popover','manual');try{panel.showPopover();}catch{panel.removeAttribute('popover');}
    }
    anchor.setAttribute('aria-controls',panel.id);anchor.setAttribute('aria-expanded','true');
    panel.querySelector('[data-help-close]').addEventListener('click',()=>close(true));
    panel.querySelector('[data-help-listen]')?.addEventListener('click',()=>{pinned=true;if((inlineSlot||item.compactAudio)&&narrator.isPlaying)narrator.stop();else narrator.play(item.narration||item.text,item.audio);});
    panel.querySelector('[data-help-pause]')?.addEventListener('click',()=>narrator.state==='paused'?narrator.resume():narrator.pause());
    panel.querySelector('[data-help-stop]')?.addEventListener('click',()=>narrator.stop());
    panel.addEventListener('toggle',position,true);
    panel.addEventListener('pointerenter',()=>win.clearTimeout(closeTimer));
    panel.addEventListener('pointerleave',e=>{if(!within(anchor,e.relatedTarget))scheduleClose();});
    updateAudio(narrator.supports(item.audio)?'idle':'unavailable');position();
    if(auto&&!inlineSlot&&!item.audio)narrator.play(item.narration||item.text);
    if(mobile)panel.querySelector('[data-help-close]').focus({preventScroll:true});
  }
  function scheduleClose(){win.clearTimeout(closeTimer);if(!pinned)closeTimer=win.setTimeout(()=>{if(!within(panel,doc.activeElement)&&doc.activeElement!==anchor)close();},260);}
  doc.addEventListener('pointerover',e=>{const button=e.target.closest?.(selector);if(button&&!button.hasAttribute('data-inline-feature-help')&&e.pointerType==='mouse'&&hover()&&!narrow()){win.clearTimeout(closeTimer);if(!within(button,e.relatedTarget))show(button);}});
  doc.addEventListener('pointerout',e=>{const button=e.target.closest?.(selector);if(button===anchor&&!within(button,e.relatedTarget)&&!within(panel,e.relatedTarget))scheduleClose();});
  doc.addEventListener('focusin',e=>{const button=e.target.closest?.(selector);if(button&&!button.hasAttribute('data-inline-feature-help')&&!ignoreFocus&&!narrow())show(button);else if(panel&&!within(panel,e.target)&&button!==anchor&&!pinned)close();});
  doc.addEventListener('click',e=>{
    if(headerStop&&headerStop.contains(e.target)){e.preventDefault();e.stopPropagation();close(true);return;}
    const button=e.target.closest?.(selector);
    if(button){e.preventDefault();e.stopPropagation();
      if(anchor===button&&pinned){
        if(inlineSlot&&!narrator.isPlaying){const item=inlineHelpItem(helpContent[button.dataset.featureHelp],button.dataset.featureHelp,inlineSlot);narrator.play(item.narration||item.text,item.audio);headerStop?.focus({preventScroll:true});return;}
        close(true);return;
      }
      show(button,{pin:true,auto:narrow()});if(inlineSlot){
        const item=inlineHelpItem(helpContent[button.dataset.featureHelp],button.dataset.featureHelp,inlineSlot);
        narrator.play(item.narration||item.text,item.audio);
        headerStop?.focus({preventScroll:true});
      }else if(!mobile)panel?.querySelector('[data-help-listen]:not([hidden]),[data-help-close]')?.focus({preventScroll:true});return;}
    if(panel&&!inlineSlot&&!within(panel,e.target)&&!within(overlay,e.target))close();
  },true);
  doc.addEventListener('keydown',e=>{
    if(!panel)return;
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);return;}
    if(e.key==='Tab'&&mobile){
      const buttons=[...panel.querySelectorAll('button:not([hidden]),summary')],first=buttons[0],last=buttons.at(-1);
      if(e.shiftKey&&doc.activeElement===first){e.preventDefault();last.focus();}
      else if(!e.shiftKey&&doc.activeElement===last){e.preventDefault();first.focus();}
    }
  },true);
  win.addEventListener('resize',()=>{if(inlineSlot)return;if(panel&&mobile!==narrow())close();else position();});
  win.addEventListener('scroll',position,true);
  win.addEventListener('pagehide',()=>close());
  doc.addEventListener('visibilitychange',()=>{if(doc.hidden)close();});
  const observer=new win.MutationObserver(()=>{if(anchor&&(!anchor.isConnected||anchor.closest('dialog:not([open])')))close();});
  observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']});
  return {close,closePage(){if(!anchor?.closest('dialog[open]'))close();}};
}
