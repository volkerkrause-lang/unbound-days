// The Day timeline is a read-only projection. The caller supplies its existing
// date-filtered agenda (including recurrence exceptions and selected calendars).
// No event, task, calendar, or ink state is copied or modified by this module.
const DEFAULT_START = 7 * 60;
const DEFAULT_END = 21 * 60;
const DAY_END = 24 * 60;
const MINUTES_PER_HOUR = 60;
const HOUR_HEIGHT = 84;
const escapeHTML = (value = '') => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function timelineMinutes(time) {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time || '');
  if (!match) return null;
  const hour = Number(match[1]), minutes = Number(match[2]);
  return hour <= 23 && minutes <= 59 ? hour * 60 + minutes : null;
}

function clockText(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' +
    String(minutes % 60).padStart(2, '0');
}

function occurrence(event, date) {
  const sourceStart = timelineMinutes(event.time);
  if (sourceStart === null || event.allDay) return null;
  const sourceEnd = timelineMinutes(event.endTime);
  const repeating = !!event.repeat && event.repeat !== 'none';
  const fromEarlierDay = repeating ? false : event.date < date;
  // A recurring row represents its occurrence's start, not the original date.
  const untilLaterDay = repeating
    ? (event.endDate || event.lastDate || event.date) > event.date
    : (event.endDate || event.lastDate || event.date) > date;
  const start = fromEarlierDay ? 0 : sourceStart;
  let end = untilLaterDay ? DAY_END : sourceEnd;
  // Legacy rows without an end time are points on the agenda. Give them a
  // small layout-only span, without displaying a made-up appointment end.
  const unknownEnd = end === null || end <= start;
  if (unknownEnd) end = Math.min(DAY_END, start + 30);
  const timeLabel = unknownEnd ? clockText(start) :
    `${fromEarlierDay ? '00:00' : clockText(start)}–${clockText(end)}`;
  return { event, start, end, timeLabel,
    ongoing: fromEarlierDay || untilLaterDay, unknownEnd };
}

// Connected overlap groups share a column system; intervals touching at one
// boundary do not overlap. Within a group, reuse a released column and expand
// into empty columns to the right where possible without obscuring another event.
function placeColumns(items) {
  const sorted = [...items].sort((a, b) => a.start - b.start || b.end - a.end);
  let group = [], groupEnd = -1;
  function finishGroup() {
    if (!group.length) return;
    const ends = [];
    for (const item of group) {
      let column = ends.findIndex(end => end <= item.start);
      if (column < 0) column = ends.length;
      ends[column] = item.end;
      item.column = column;
    }
    for (const item of group) {
      item.columns = ends.length;
      item.span = 1;
      for (let column = item.column + 1; column < item.columns; column++) {
        if (group.some(other => other.column === column &&
          item.start < other.end && other.start < item.end)) break;
        item.span++;
      }
    }
    group = [];
  }
  for (const item of sorted) {
    if (group.length && item.start >= groupEnd) {
      finishGroup();
      groupEnd = -1;
    }
    group.push(item);
    groupEnd = Math.max(groupEnd, item.end);
  }
  finishGroup();
  return sorted;
}

export function layoutDayTimeline(events, date) {
  const allDay = [], timed = [];
  for (const event of events || []) {
    if (event.deleted) continue;
    const item = occurrence(event, date);
    if (item) timed.push(item);
    else allDay.push(event);
  }
  return {
    allDay,
    timed: placeColumns(timed),
    start: Math.min(DEFAULT_START, ...timed.map(item =>
      Math.floor(item.start / MINUTES_PER_HOUR) * MINUTES_PER_HOUR)),
    end: Math.max(DEFAULT_END, ...timed.map(item =>
      Math.ceil(item.end / MINUTES_PER_HOUR) * MINUTES_PER_HOUR)),
  };
}

export function nowLinePosition(date, start, end, now = new Date()) {
  const localDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (date !== localDate || end <= start) return null;
  const minute = now.getHours() * 60 + now.getMinutes();
  if (minute < start || minute > end) return null;
  return (minute - start) / (end - start);
}

export function renderDayTimeline(events, date, {
  eventLabel = event => escapeHTML(event.title),
  eventStyle = () => '',
  eventAttributes = (event, d) =>
    `data-edit-event="${escapeHTML(event.id)}" data-event-day="${escapeHTML(d)}"`,
  now = new Date(),
} = {}) {
  const layout = layoutDayTimeline(events, date);
  const { start, end, allDay, timed } = layout;
  const total = end - start;
  const hours = Array.from({ length: total / 60 + 1 }, (_, i) => start + i * 60);
  const marker = nowLinePosition(date, start, end, now);
  const percent = minute => (minute - start) / total * 100;
  const button = (event, item = null) => {
    const time = item?.timeLabel || 'All day';
    const position = item
      ? `--timeline-top:${percent(item.start)}%;--timeline-height:${(item.end - item.start) / total * 100}%;--timeline-left:${item.column / item.columns * 100}%;--timeline-width:${item.span / item.columns * 100}%`
      : '';
    return `<button type="button" class="day-timeline-event ${item ? 'day-timeline-timed' : 'day-timeline-all-day-event'}" style="${escapeHTML(eventStyle(event))};${position}" ${eventAttributes(event, date)} title="${escapeHTML(`${time} · ${event.title || ''}`)}"><span class="day-timeline-title">${eventLabel(event, date)}</span>${item ? `<span class="day-timeline-time">${escapeHTML(time)}</span>` : ''}</button>`;
  };
  return `<div class="day-timeline" data-timeline-date="${escapeHTML(date)}" data-timeline-start="${start}" data-timeline-end="${end}">
    ${allDay.length ? `<div class="day-timeline-all-day"><span class="day-timeline-all-day-label">All day</span><div class="day-timeline-all-day-list">${allDay.map(event => button(event)).join('')}</div></div>` : ''}
    <div class="day-timeline-scroll" tabindex="0" role="region" aria-label="Time-based agenda">
      <div class="day-timeline-grid" style="--timeline-grid-height:${total / 60 * HOUR_HEIGHT}px">
        ${hours.map(hour => `<div class="day-timeline-hour" style="--timeline-hour:${percent(hour)}%" aria-hidden="true"><span>${clockText(hour)}</span></div>`).join('')}
        <div class="day-timeline-events">
          ${timed.map(item => button(item.event, item)).join('')}
          <div class="day-timeline-now" style="--timeline-now:${(marker ?? 0) * 100}%" ${marker === null ? 'hidden' : ''} aria-hidden="true"><span>Now</span></div>
        </div>
      </div>
    </div>
    ${!timed.length && !allDay.length ? '<p class="day-timeline-empty">Nothing scheduled for this day.</p>' : ''}
  </div>`;
}

export function updateDayTimelineNow(root = document, now = new Date()) {
  const timelines = root.matches?.('.day-timeline') ? [root] : root.querySelectorAll('.day-timeline');
  for (const timeline of timelines) {
    const line = timeline.querySelector('.day-timeline-now');
    if (!line) continue;
    const position = nowLinePosition(timeline.dataset.timelineDate,
      Number(timeline.dataset.timelineStart), Number(timeline.dataset.timelineEnd), now);
    line.hidden = position === null;
    if (position !== null) line.style.setProperty('--timeline-now', `${position * 100}%`);
  }
}
