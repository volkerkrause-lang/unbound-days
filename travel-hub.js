// Derived, read-only notebook calendar view. Trips remain the source of truth.
const validDate = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const day = new Date(value+'T12:00:00Z');
  return Number.isFinite(day.getTime()) && day.toISOString().slice(0,10) === value;
};
const validTime = value => typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const active = item => item && !item.archived && !item.deleted && !item.cancelled;
const text = value => typeof value === 'string' ? value : '';

function projectedEntry(trip, item, kind) {
  const start = kind === 'span' ? trip.startDate : item.date;
  const end = kind === 'span' ? trip.endDate : item.endDate;
  if (!validDate(start)) return null;
  const finish = validDate(end) && end >= start ? end : start;
  const time = kind !== 'span' && validTime(item.time) ? item.time : '';
  const endTime = time && validTime(item.endTime) && (finish > start || item.endTime >= time) ? item.endTime : '';
  const sourceId = kind === 'span' ? trip.id : item.id;
  if (!sourceId || typeof sourceId !== 'string') return null;
  return {
    id: 'travel:' + trip.id + ':' + kind + ':' + sourceId,
    source: 'travel-planner', sourceId, tripId: trip.id, travelKind: kind,
    title: kind === 'span' ? text(trip.name) || 'Trip' : text(item.title) || 'Trip booking',
    date: start, endDate: finish, lastDate: finish, time, endTime, allDay: !time,
    repeat: 'none', category: 'personal',
    location: kind === 'span' ? text(trip.destination) : text(item.location),
  };
}

function sameExport(item, projection, trip, google) {
  const linkedId = item.googleEventId || item.googleEvent?.id;
  const linkedCalendar = item.googleEvent?.calendar;
  if (linkedId && google.google?.id === linkedId && (!linkedCalendar || google.google?.calendar === linkedCalendar)) return true;
  if (!trip.calendarExport) return false;
  // Historical exports may lack the returned link. Do not hide approximate
  // matches; only omit a local projection when the selected remote event
  // has exactly the same identity-bearing visible fields.
  return google.title === projection.title && google.date === projection.date &&
    (google.lastDate || google.endDate || google.date) === projection.lastDate &&
    (google.time || '') === projection.time && (google.location || '') === projection.location;
}

export function projectTripCalendarEvents(travel = {}, cachedGoogle = [], selectedCalendars) {
  const google = cachedGoogle.filter(item => active(item) && item.google &&
    (!Array.isArray(selectedCalendars) || selectedCalendars.includes(item.google.calendar)));
  const result = new Map();
  for (const trip of travel?.trips || []) {
    if (!active(trip) || !trip.showInCalendar || typeof trip.id !== 'string' || !trip.id) continue;
    const span = projectedEntry(trip, trip, 'span');
    if (span) result.set(span.id,span);
    for (const [kind, items] of [['booking',travel.bookings],['activity',travel.activities]]) {
      for (const item of items || []) {
        if (!active(item) || item.tripId !== trip.id) continue;
        const projected = projectedEntry(trip,item,kind);
        if (projected && !google.some(event=>sameExport(item,projected,trip,event))) result.set(projected.id,projected);
      }
    }
  }
  return [...result.values()];
}

export function tripBudgetSummary(travel,trip) {
  const items=(travel?.budgetEntries||[]).filter(item=>item.tripId===trip.id&&active(item));
  const cost=item=>Number.isFinite(Number(item.amount))?Number(item.amount):0;
  return {
    items,
    estimated: items.filter(item=>item.type!=='actual').reduce((sum,item)=>sum+cost(item),0),
    actual: items.filter(item=>item.type==='actual').reduce((sum,item)=>sum+cost(item),0),
    limit: Math.max(0,cost({amount:trip.budget})),
    currency: /^[A-Z]{3}$/.test(trip.currency||'') ? trip.currency : 'GBP'
  };
}

export function linkedPackingLists(travel, tripId, entries, packingRows) {
  const links = (travel?.checklists||[]).filter(link=>link.tripId===tripId && active(link));
  const result = [];
  const seen = new Set();
  for (const link of links) {
    const key=link.formKey;
    if (typeof key!=='string'||!key||seen.has(key)) continue;
    seen.add(key);
    const prefix='form:'+key+':';
    const available=entries[prefix+'type']==='pack-go'&&entries[prefix+'archived']!=='yes'&&entries[prefix+'deleted']!=='yes';
    const rows=available?packingRows(entries,key,link.kind==='before'?'task':'item').filter(row=>row.included):[];
    result.push({...link, available, total:rows.reduce((n,r)=>n+r.quantity,0),packed:rows.reduce((n,r)=>n+r.packed,0)});
  }
  return result;
}
