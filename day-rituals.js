import { addDays } from './calendar.js?v=0.4.288';

const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value + 'T12:00:00Z'))
  && new Date(value+'T12:00:00Z').toISOString().slice(0,10) === value;
const liveTask = task => task && typeof task.id === 'string' && !task.deleted && !task.archived;

// These are views over the existing dated tasks; don't infer a completion date
// from the due date. "Completed on this page" means the tasks currently ticked.
export function dayRitualTasks(tasks, day) {
  if (!validDate(day)) return {yesterday:[],unfinished:[],completed:[]};
  const active=(Array.isArray(tasks)?tasks:[]).filter(liveTask);
  return {
    yesterday:active.filter(t=>!t.done&&t.date===addDays(day,-1)),
    unfinished:active.filter(t=>!t.done&&t.date===day),
    completed:active.filter(t=>t.done&&t.date===day),
  };
}

export function ritualTaskDate(task, day, mode) {
  if (!validDate(day) || !liveTask(task) || task.done) return null;
  if (mode==='open' && task.date===addDays(day,-1)) return day;
  if (mode==='close' && task.date===day) return addDays(day,1);
  return null; // stale, already moved or not part of this page
}

export function dayRitualKeys(day) {
  if(!validDate(day))return null;
  return {priorities:[1,2,3].map(n=>`day:${day}:priority:${n}`),intention:`day:${day}:intention`,evening:`day:${day}:evening-note`};
}
