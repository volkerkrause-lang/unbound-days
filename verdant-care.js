// A date-only, local-first planner. These are prompts to inspect a plant, not
// prescriptions to water/fertilise: plant condition always takes priority.
const DAY_MS = 86400000;

export function dateKey(date = new Date()) {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    const [y,m,d] = date.split('-').map(Number);
    const parsed = new Date(date + 'T00:00:00Z');
    if (parsed.getUTCFullYear() === y && parsed.getUTCMonth() + 1 === m && parsed.getUTCDate() === d) return date;
    throw new RangeError('Invalid care date');
  }
  const value = date instanceof Date ? date : new Date(date);
  if (!Number.isFinite(value.getTime())) throw new RangeError('Invalid care date');
  return [String(value.getFullYear()).padStart(4,'0'),String(value.getMonth()+1).padStart(2,'0'),String(value.getDate()).padStart(2,'0')].join('-');
}

function plusDays(date,days) {
  const timestamp = Date.parse(dateKey(date) + 'T00:00:00Z');
  return new Date(timestamp + days * DAY_MS).toISOString().slice(0,10);
}

function interval(value, fallback, minimum=1, maximum=730) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.min(maximum,Math.max(minimum,Math.round(num))) : fallback;
}

const care = (kind, label, days, tip) => ({kind,label,interval:days,tip});
const isCold = (season) => /autumn|winter|cold|cool/i.test(String(season || ''));

export function carePlan(plant = {}) {
  const profile = plant.profile || {};
  const winter = isCold(plant.season);
  const light = String(plant.light || plant.room || plant.location || '').toLowerCase();
  const outside = /outdoor|patio|garden|outside/.test(light);
  const low = /low|shade|dark/.test(light);
  const sunny = !low && !/indirect/.test(light) && /sun|direct|bright|outdoor|outside|patio/.test(light);
  const size = interval(plant.potSize ?? plant.potSizeCm, 15, 4, 100);
  const terracotta = /terra.?cotta|unglazed|clay/i.test(plant.potMaterial || plant.material || '');
  const sizeFactor = size <= 10 ? .75 : size >= 24 ? 1.25 : 1;
  const waterDays = interval(profile.waterDays,7);
  const waterInterval = Math.min(120,Math.max(2,Math.round(waterDays * (winter ? 1.55 : 1) * (low ? 1.25 : sunny ? .8 : 1) * sizeFactor * (terracotta ? .8 : 1))));
  const feedInterval = interval(profile.feedDays,28,0);
  const mistInterval = interval(profile.mistDays,0,0);
  const rawRepot = profile.repotDays ?? profile.repot;
  const repotInterval = interval(rawRepot,180,30);
  const plan = [
    care('water','Check watering',waterInterval,
      'Check the soil and pot drainage first. Water only when appropriate for this species; if still damp, snooze. ' +
      (outside ? 'Consider rainfall before watering.' : winter ? 'Many plants use less water in cooler, darker months.' : 'Check more often in hot or dry weather.')),
  ];
  if (feedInterval) plan.push(care('feed',winter ? 'Review feeding' : 'Check feeding',
    Math.min(365, Math.round(feedInterval * (winter ? 2 : low ? 1.5 : 1))),
    winter ? 'Many plants need little or no fertiliser in autumn and winter. Feed only if this species is actively growing and needs it.' :
      'Check growth and the species’ needs. If appropriate, use a suitable fertiliser as directed on its label; avoid feeding a stressed plant.'));
  if (!outside) plan.push(care('rotate','Check rotation',14,'If light comes from one side, consider gently rotating the pot to encourage even growth. Some plants prefer a stable orientation.'));
  if (mistInterval > 0) plan.push(care('mist','Check humidity',Math.max(3,mistInterval),
    'Check the species’ humidity requirements. Misting is optional and does not provide sustained humidity; avoid keeping foliage wet or causing fungal problems.'));
  plan.push(care('prune','Pruning review',winter ? 60 : 30,'Look for dead or damaged growth and check the right pruning season for this species. Do not prune healthy growth simply because a reminder is due.'));
  plan.push(care('repot','Repotting review',repotInterval,
    'Check whether roots are crowded, drainage is poor or growing medium has deteriorated. Repot only when needed and in the appropriate season.'));
  return plan;
}

export function plantTasks(plant, today = new Date()) {
  const current = dateKey(today);
  const created = plant.createdDate || current;
  return carePlan(plant).map(task => ({
    ...task,
    due: plant.dueOverrides?.[task.kind] ||
      (plant.lastCare?.[task.kind] ? plusDays(plant.lastCare[task.kind],task.interval) : dateKey(created)),
  })).sort((a,b)=>a.due.localeCompare(b.due));
}

export function applyCareAction(plant,kind,action,today = new Date()) {
  const task = carePlan(plant).find(item => item.kind === kind);
  if (!task || !['done','snooze','watered','damp'].includes(action)) return plant;
  const snooze = action === 'snooze' || action === 'damp';
  if (snooze && kind !== 'water') return plant;
  if (action === 'watered' && kind !== 'water') return plant;
  const date = dateKey(today);
  const dueOverrides = {...plant.dueOverrides};
  const lastCare = {...plant.lastCare};
  if (snooze) dueOverrides[kind] = plusDays(date,2);
  else {
    lastCare[kind] = date;
    delete dueOverrides[kind];
  }
  return {...plant,lastCare,dueOverrides,
    history:[...(Array.isArray(plant.history) ? plant.history : []),{kind,action:snooze?'snooze':'done',date}]};
}

// Calendar is a read-only projection of opted-in garden records. It never
// generates appointments, Google Tasks or additional notebook task records.
export function projectVerdantCalendar(entries, today = new Date()) {
  const current = dateKey(today), byDay = new Map();
  for (const [key,value] of Object.entries(entries || {})) {
    if (!key.startsWith('verdant:plant:')) continue;
    try {
      const plant = JSON.parse(value);
      if (!plant || plant.showInCalendar !== true || plant.sample || plant.isSample ||
          plant.archived || typeof plant.id !== 'string' || plant.id.startsWith('verdant-sample-') ||
          key !== 'verdant:plant:' + plant.id || !plant.name || !plant.profile) continue;
      for (const task of plantTasks(plant,current)) {
        // Uncompleted past-due checks are surfaced today; no alarm is inferred
        // for future cycles until the current check is actually completed.
        const due = dateKey(task.due);
        const date = due < current ? current : due;
        if (!byDay.has(date)) byDay.set(date,[]);
        byDay.get(date).push({...task,due,plantId:plant.id,plantName:String(plant.name),overdue:due < current});
      }
    } catch {
      // A malformed imported plant must not stop the calendar rendering.
    }
  }
  return byDay;
}
