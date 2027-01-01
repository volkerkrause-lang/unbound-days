import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarDateKey,parseCalendarDate,calendarMonth,calendarMonthCells} from '../task-date-picker.js';
test('calendar date keys round trip and reject invalid dates',()=>{
 assert.equal(calendarDateKey(parseCalendarDate('2027-01-05')),'2027-01-05');
 assert.equal(parseCalendarDate('2027-02-29'),null);
 assert.equal(parseCalendarDate('2024-02-30'),null);
 assert.equal(calendarDateKey(parseCalendarDate('2024-02-29')),'2024-02-29');
});
test('whole Monday-first month has each day exactly once',()=>{
 const dates=calendarMonthCells(parseCalendarDate('2027-01-05'));
 assert.equal(dates.length,35);assert.equal(dates[4],'2027-01-01');assert.equal(dates[34],'2027-01-31');
 assert.equal(dates.filter(Boolean).length,31);
 assert.equal(calendarMonthCells(parseCalendarDate('2027-05-15')).length,42);
});
test('calendar month movement traverses years and leap February',()=>{
 const jan=parseCalendarDate('2024-01-31');
 assert.equal(calendarDateKey(calendarMonth(jan,-1)),'2023-12-01');
 assert.equal(calendarDateKey(calendarMonth(jan,1)),'2024-02-01');
 assert.equal(calendarMonthCells(calendarMonth(jan,1)).filter(Boolean).length,29);
});
