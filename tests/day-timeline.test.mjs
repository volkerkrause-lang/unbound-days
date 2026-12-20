import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutDayTimeline, nowLinePosition, renderDayTimeline, timelineMinutes, updateDayTimelineNow } from '../day-timeline.js';

const date = '2026-12-20';
const event = (id, time, endTime, extra = {}) => ({
  id, title: id, date, time, endTime, ...extra,
});

test('day starts at 07:00 and ends at 21:00, only expanding for earlier or later events', () => {
  const defaultDay = layoutDayTimeline([event('a', '12:30', '14:00')], date);
  assert.equal(defaultDay.start, 420);
  assert.equal(defaultDay.end, 1260);
  const expanded = layoutDayTimeline([event('early', '06:05', '07:15'), event('late', '20:30', '22:01')], date);
  assert.equal(expanded.start, 360);
  assert.equal(expanded.end, 1380);
  assert.deepEqual(expanded.timed.map(({start,end}) => [start,end]), [[365,435],[1230,1321]]);
});

test('only genuinely overlapping appointments form columns; touching or separate appointments occupy full width', () => {
  const layout = layoutDayTimeline([
    event('a', '08:00', '09:00'), event('b', '09:00', '10:00'),
    event('c', '11:00', '12:30'), event('d', '11:30', '12:00'),
    event('e', '14:00', '15:00')
  ], date);
  const byId = Object.fromEntries(layout.timed.map(x => [x.event.id,x]));
  assert.equal(byId.a.columns, 1);
  assert.equal(byId.b.columns, 1);
  assert.equal(byId.c.columns, 2);
  assert.equal(byId.d.columns, 2);
  assert.notEqual(byId.c.column, byId.d.column);
  assert.equal(byId.e.columns, 1);
});

test('chain overlaps use reusable columns, and a later event can expand into genuinely empty columns', () => {
  const layout = layoutDayTimeline([
    event('long', '10:00', '12:00'), event('one', '10:00', '10:20'),
    event('two', '10:10', '10:30'), event('three', '10:30', '11:00')
  ], date);
  const byId = Object.fromEntries(layout.timed.map(x => [x.event.id,x]));
  assert.equal(byId.long.columns, 3);
  assert.equal(byId.one.column, byId.three.column);
  assert.equal(byId.three.span, 2);
});

test('all-day and deleted entries do not alter the timeline range; no source data is mutated', () => {
  const events = [
    event('all-day', '', ''),
    event('deleted', '00:00', '23:59', { deleted:true }),
    event('explicit all-day', '00:00', '16:00', { allDay:true }),
    event('actual', '10:00','10:30'),
  ];
  const snapshot = JSON.stringify(events);
  const layout = layoutDayTimeline(events, date);
  assert.deepEqual(layout.allDay.map(e => e.id), ['all-day','explicit all-day']);
  assert.deepEqual(layout.timed.map(x => x.event.id), ['actual']);
  assert.equal(layout.start, 420);
  assert.equal(layout.end, 1260);
  assert.equal(JSON.stringify(events), snapshot);
});

test('multi-day event is clipped to each day and recurring event renders at occurrence time', () => {
  const trip = event('trip', '20:00','08:30', {date:'2026-12-19', endDate:'2026-12-21',lastDate:'2026-12-21'});
  assert.deepEqual(layoutDayTimeline([trip], '2026-12-19').timed.map(x=>[x.start,x.end]), [[1200,1440]]);
  assert.deepEqual(layoutDayTimeline([trip], date).timed.map(x=>[x.start,x.end]), [[0,1440]]);
  assert.deepEqual(layoutDayTimeline([trip], '2026-12-21').timed.map(x=>[x.start,x.end]), [[0,510]]);
  const repeating = event('repeat','12:00','12:30', {date:'2026-12-10',endDate:'2026-12-10',repeat:'daily'});
  assert.deepEqual(layoutDayTimeline([repeating], date).timed.map(x=>[x.start,x.end]), [[720,750]]);
  const midnight = event('midnight','23:30','00:00',{endDate:'2026-12-21',lastDate:date});
  assert.deepEqual(layoutDayTimeline([midnight], date).timed.map(x=>[x.start,x.end]), [[1410,1440]]);
});

test('missing end time uses a visual duration without inventing an end label', () => {
  const [item] = layoutDayTimeline([event('legacy','10:00','')],date).timed;
  assert.equal(item.end, 630);
  assert.equal(item.timeLabel, '10:00');
  assert.equal(timelineMinutes('25:99'), null);
});

test('Now line uses the local occurrence date and is hidden outside the visible range', () => {
  const now = new Date(2026,11,20,14,0);
  assert.equal(nowLinePosition(date,420,1260,now),0.5);
  assert.equal(nowLinePosition('2026-12-21',420,1260,now),null);
  assert.equal(nowLinePosition(date,900,1260,now),null);
  assert.equal(nowLinePosition(date,420,1260,new Date(2026,11,20,7,0)),0);
  assert.equal(nowLinePosition(date,420,1260,new Date(2026,11,20,21,0)),1);
});

test('renderer escapes default event text and attributes, supports alternate routing, and respects date',()=>{
  const markup = renderDayTimeline([event('<script>', '10:00','11:00')],date,{now:new Date(2026,11,21,10)});
  assert.match(markup, /&lt;script&gt;/);
  assert.doesNotMatch(markup, /<script>/);
  assert.match(markup, /data-edit-event="&lt;script&gt;"/);
  assert.match(markup, /class="day-timeline-now"[^>]+hidden/);
  const custom = renderDayTimeline([event('trip','10:00','11:00')],date,{
    eventLabel:()=>'<span>Trip</span>',eventStyle:()=>'--event-background:#eeeeee',
    eventAttributes:()=> 'data-open-trip="42"'
  });
  assert.match(custom,/data-open-trip="42"/);
  assert.match(custom,/--event-background:#eeeeee/);
  assert.match(custom,/<span>Trip<\/span>/);
});

test('Now marker updates in place without replacing the markup', () => {
  let css;
  const line = { hidden:true, style:{setProperty:(key,value)=>css=[key,value]} };
  const node = {matches:()=>true, dataset:{timelineDate:date,timelineStart:'420',timelineEnd:'1260'},querySelector:()=>line};
  updateDayTimelineNow(node,new Date(2026,11,20,14));
  assert.equal(line.hidden,false);
  assert.deepEqual(css,['--timeline-now','50%']);
  updateDayTimelineNow(node,new Date(2026,11,21,14));
  assert.equal(line.hidden,true);
});
