// Cash-flow projection only: never creates months or writes to the budget ledger.
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const pad = n => String(n).padStart(2, '0');
const monthKeyFor = (year, month) => String(year).padStart(4, '0') + '-' + pad(month);
const parts = key => key.split('-').map(Number);
const utcDate = (year, month, day) => {
 const date = new Date(0);
 date.setUTCFullYear(year, month - 1, day);
 return date;
};
const daysIn = (year, month) => utcDate(year, month + 1, 0).getUTCDate();
const dayKey = (key, day) => key + '-' + pad(day);
const localDate = key => {
 const [year, month, day] = parts(key);
 const date = new Date(0);
 date.setFullYear(year, month - 1, day);
 date.setHours(12, 0, 0, 0);
 return date;
};
const localKey = date => date instanceof Date && !Number.isNaN(date.getTime())
 ? dayKey(monthKeyFor(date.getFullYear(), date.getMonth() + 1), date.getDate())
 : '';
const validatedDate = value => {
 if (typeof value !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)) return '';
 const [year, month, day] = parts(value);
 return day <= daysIn(year, month) ? value : '';
};
const dateKey = value => typeof value === 'string' ? validatedDate(value) : localKey(value);

export function lastWeekdayOfMonth(monthKey) {
 if (!MONTH.test(monthKey)) throw new RangeError('Expected a month in YYYY-MM format.');
 const [year, month] = parts(monthKey);
 let day = daysIn(year, month);
 while ([0, 6].includes(utcDate(year, month, day).getUTCDay())) day--;
 return dayKey(monthKey, day);
}

const intervals = new Map([['Monthly', 1], ['Quarterly', 3], ['Every six months', 6], ['Annually', 12]]);
const monthIndex = key => { const [year, month] = parts(key); return year * 12 + month; };
function recursNext(item, currentKey, nextKey) {
 const interval = intervals.get(item.frequency);
 if (!interval) return false; // Do not invent weekly, fortnightly, custom or one-off occurrences.
 const start = validatedDate(item.startDate).slice(0, 7);
 const end = validatedDate(item.endDate).slice(0, 7);
 const anchor = start || (MONTH.test(item.recurringStartMonth) ? item.recurringStartMonth : currentKey);
 return (!end || nextKey <= end) && nextKey >= anchor && (monthIndex(nextKey) - monthIndex(anchor)) % interval === 0;
}

function eventDate(item, key, type, isProjection, payday) {
 // Some standing orders are triggered by the salary arriving, rather than
 // by a fixed calendar day such as the 26th. The caller supplies the same
 // payday rule used for the opening/closing boundary.
 if (item.paymentTiming === 'payday') return payday;
 const exact = validatedDate(item.dueDate);
 const day = Number(item.dueDay);
 if (Number.isInteger(day) && day >= 1 && day <= 31) {
  return dayKey(key, Math.min(day, daysIn(...parts(key))));
 }
 if (item.dueDayOverridden) return type === 'income' ? payday : '';
 if (exact && !isProjection && (exact.slice(0, 7) === key || !intervals.has(item.frequency))) return exact;
 if (exact) {
  const day = Number(exact.slice(-2));
  return dayKey(key, Math.min(day, daysIn(...parts(key))));
 }
 // Existing payday forecasts treat undated income as deposited on payday.
 return type === 'income' ? payday : '';
}

const amountFor = item => {
 const value = Number(item.planned);
 return Number.isSafeInteger(value) && value > 0 ? value : 0;
};
const entries = data => (data?.categories || []).filter(category => !category.archived).flatMap(category =>
 (category.items || []).map(item => ({ category, item })));
const knownTiming = item => item?.paymentTiming === 'payday'
 || Number.isInteger(Number(item?.dueDay)) && Number(item.dueDay) >= 1 && Number(item.dueDay) <= 31
 || !item?.dueDayOverridden && !!validatedDate(item?.dueDate);
const recurringKey = item => intervals.has(item.frequency) ? (item.recurringId || item.id) : '';
function timingPeers(data) {
 const indexed = new Map();
 for (const {category,item} of entries(data)) {
  const id = recurringKey(item);
  if (!id || category.kind === 'income' || ['savings','transfer'].includes(item.flow) || item.status === 'skipped' || item.deleted || item.archived) continue;
  indexed.set(id, indexed.has(id) ? null : item);
 }
 return indexed;
}
function withPeerTiming(item, peer) {
 // An explicit blank is intentional. Never guess matches from labels or values.
 if (!peer || knownTiming(item) || item.dueDayOverridden || !knownTiming(peer)) return item;
 return {...item, paymentTiming:peer.paymentTiming, dueDay:peer.dueDay, dueDate:peer.dueDate};
}
const openingFor = data => data?.openingBalance == null || data.openingBalance === '' ? null
 : Number.isSafeInteger(Number(data.openingBalance)) ? Number(data.openingBalance) : null;
const latest = (rows, date) => rows.findLast(row => row.dateKey <= date);

// The cycle includes opening payday, and ends just before the next payday.
// Legacy fixed-day mode can retain its existing business-day rule via the supplied callback.
export function paydayCycleTimeline(months, monthKey, options = {}) {
 if (!MONTH.test(monthKey)) throw new RangeError('Expected a month in YYYY-MM format.');
 const { mode = 'last-weekday', paydayDay = 26, today = new Date(), legacyPaydayDate } = options;
 const [year, month] = parts(monthKey);
 const nextKey = month === 12 ? monthKeyFor(year + 1, 1) : monthKeyFor(year, month + 1);
 const payday = key => {
  if (mode !== 'fixed-day') return lastWeekdayOfMonth(key);
  const [y, m] = parts(key);
  if (legacyPaydayDate) return localKey(legacyPaydayDate(y, m, paydayDay));
  const requested = Number(paydayDay);
  let day = Math.min(Number.isInteger(requested) && requested >= 1 && requested <= 31 ? requested : 26, daysIn(y, m));
  const date = utcDate(y, m, day);
  while ([0, 6].includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() - 1);
  return dayKey(monthKeyFor(date.getUTCFullYear(), date.getUTCMonth() + 1), date.getUTCDate());
 };
 const startDate = payday(monthKey), endDate = payday(nextKey);
 const currentMonth = months?.[monthKey], nextMonth = months?.[nextKey];
 const openingBalance = openingFor(currentMonth);
 const openingIncludesIncome = currentMonth?.openingBalanceTiming === 'after-income';
 const currentPeers=timingPeers(currentMonth),nextPeers=timingPeers(nextMonth);
 const events = [], unscheduled = [], missingMonths = [], projectedMonths = [];
 if (!currentMonth) missingMonths.push(monthKey);
 if (!nextMonth) missingMonths.push(nextKey);
 const collect = (data, key, isProjection) => {
  const seen = new Set();
  for (const row of entries(data)) {
   const { item, category } = row;
   if (isProjection && !recursNext(item, monthKey, key)) continue;
   if (item.status === 'skipped' || item.archived || item.deleted) continue;
   const type = category.kind === 'income' ? 'income' : 'cost';
   const peerMap=key===monthKey?nextPeers:currentPeers;
   const timing=type==='cost'&&!isProjection?withPeerTiming(item,peerMap.get(recurringKey(item))):item;
   const explicitlyDated=knownTiming(timing);
   if (type === 'cost' && (item.flow === 'transfer' || item.flow === 'savings' || (!item.fixed&&!explicitlyDated))) continue;
   const amount = amountFor(item);
   if (!amount) continue;
   const date = eventDate(timing, key, type, isProjection, key === monthKey ? startDate : endDate);
   const starts = validatedDate(item.startDate), ends = validatedDate(item.endDate);
   if (date && (date < startDate || date >= endDate || (starts && date < starts) || (ends && date > ends))) continue;
   if (!date && ((starts && starts >= endDate) || (ends && ends < startDate))) continue;
   const id = item.recurringId || item.id;
   if (id && seen.has(id)) continue;
   if (id) seen.add(id);
   const event = { ...row, amount, type, date: date ? localDate(date) : null, dateKey: date, monthKey: key, projected: isProjection, includedInOpening: openingIncludesIncome && type === 'income' && date === startDate };
   if (date) events.push(event);
   else if (!isProjection) unscheduled.push(event);
  }
 };
 collect(currentMonth, monthKey, false);
 if (nextMonth) collect(nextMonth, nextKey, false);
 else if (currentMonth) {
  const before = events.length;
  collect(currentMonth, nextKey, true);
  if (events.length > before) projectedMonths.push(nextKey);
 }
 events.sort((a, b) => a.dateKey.localeCompare(b.dateKey) || (a.type === b.type ? 0 : a.type === 'income' ? -1 : 1));
 const unique = new Set();
 const candidateEvents = events.filter(event => {
  const id = event.item.recurringId || event.item.id;
  if (!id) return true;
  const key = event.dateKey + ':' + event.type + ':' + id;
  if (unique.has(key)) return false;
  unique.add(key);
  return true;
 });
 const groups = new Map();
 for (const event of candidateEvents) {
  if (!groups.has(event.dateKey)) groups.set(event.dateKey, []);
  groups.get(event.dateKey).push(event);
 }
 const total = (values, type) => values.reduce((sum, event) => sum + (event.type === type ? event.amount : 0), 0);
 const income = total(candidateEvents, 'income'), costs = total(candidateEvents, 'cost');
 const openingIncome = total(candidateEvents.filter(event => event.includedInOpening), 'income');
 let balance = openingBalance, futureCosts = costs;
 const projectedEnd = balance === null ? null : balance + income - openingIncome - costs;
 const rows = [...groups].map(([dateKey, list]) => {
  const income = total(list, 'income'), costs = total(list, 'cost');
  if (balance !== null) balance += income - total(list.filter(event => event.includedInOpening), 'income') - costs;
  futureCosts -= costs;
  return { date: localDate(dateKey), dateKey, events: list, income, costs, balance, futureCosts, projectedEnd };
 });
 const timeline = { start: localDate(startDate), end: localDate(endDate), startDate, endDate, rows, events: candidateEvents,
  unscheduled, missingMonths, projectedMonths, income, costs, openingBalance, projectedEnd };
 const current = paydayBalanceAt(timeline, today);
 return { ...timeline, currentBalance: current?.balance ?? null, futureCosts: current?.futureCosts ?? null };
}

export function paydayBalanceAt(timeline, date) {
 const key = dateKey(date);
 if (!key || key < timeline.startDate || key >= timeline.endDate) return null;
 const row = latest(timeline.rows, key);
 return { dateKey: key, balance: row ? row.balance : timeline.openingBalance,
  futureCosts: row ? row.futureCosts : timeline.costs, projectedEnd: timeline.projectedEnd };
}
