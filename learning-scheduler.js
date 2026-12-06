// SM-2 long-term intervals, based on Piotr Woźniak's published specification:
// https://www.supermemo.com/en/blog/the-true-history-of-spaced-repetition
// The four buttons group the original failure grades; they don't claim FSRS
// or apply arbitrary rating multipliers. Same-session practice is signalled
// separately, so it need not be counted as a second scheduled review.
export const learningSchedulerVersion = 'sm2-v1';

const dayMs = 86_400_000;
const hourMs = 3_600_000;
const qualities = Object.freeze({ again: 2, hard: 3, good: 4, easy: 5 });
export const learningRatings = Object.freeze([
 { id: 'again', label: 'Again', description: 'I couldn’t recall it. Start the review spacing again.' },
 { id: 'hard', label: 'Hard', description: 'I recalled it, but with difficulty.' },
 { id: 'good', label: 'Good', description: 'I recalled it correctly after a moment.' },
 { id: 'easy', label: 'Easy', description: 'I recalled it immediately and confidently.' }
].map(Object.freeze));

const validEpoch = value => Number.isSafeInteger(value) && Math.abs(value) <= 8_640_000_000_000_000;
const counter = value => Number.isSafeInteger(value) && value >= 0 && value < Number.MAX_SAFE_INTEGER ? value : 0;
const priorEase = value => Number.isFinite(value) && value >= 1.3 && Number.isSafeInteger(Math.round(value * 100))
 ? Math.round(value * 100) : 250;

export function scheduleLearningReview(previousSchedule, ratingId, nowEpochMs = Date.now()) {
 if (!Object.hasOwn(qualities, ratingId)) throw new RangeError('Unknown learning rating.');
 if (!validEpoch(nowEpochMs)) throw new RangeError('Invalid review time.');
 if (previousSchedule?.version && previousSchedule.version !== learningSchedulerVersion) {
  throw new RangeError('Unsupported learning scheduler version.');
 }
 const quality = qualities[ratingId];
 const previouslyCorrect = counter(previousSchedule?.repetitions);
 const priorInterval = counter(previousSchedule?.interval);
 const oldEase = priorEase(previousSchedule?.easeFactor);
 const distance = 5 - quality;
 // The hundredths representation prevents floating-point rounding from adding
 // a spurious day when the underlying interval product is exactly integral.
 const ease = quality < 3 ? oldEase : Math.max(130, oldEase + 10 - distance * (8 + distance * 2));
 const repetitions = quality < 3 ? 0 : previouslyCorrect + 1;
 const interval = repetitions < 2 ? 1 : repetitions === 2 ? 6
  : Math.ceil((priorInterval || 6) * ease / 100);
 // A day is a fixed 24 hours. Using the review instant rather than the old
 // due date makes an early/late review schedule from when it really happened.
 const due = nowEpochMs + interval * dayMs;
 if (!validEpoch(due)) throw new RangeError('Learning interval is out of range.');
 return {
  version: learningSchedulerVersion, due, interval, easeFactor: ease / 100, repetitions,
  lapses: counter(previousSchedule?.lapses) + (quality < 3 ? 1 : 0),
  lastReview: nowEpochMs, lastRating: ratingId,
  needsPractice: quality < 4
 };
}

export function learningIntervalLabel(schedule, nowEpochMs = Date.now()) {
 if (!validEpoch(schedule?.due)) return 'New card';
 if (!validEpoch(nowEpochMs)) throw new RangeError('Invalid review time.');
 const remaining = schedule.due - nowEpochMs;
 if (remaining <= 0) return 'Due now';
 if (remaining < hourMs) return 'In less than an hour';
 if (remaining < dayMs) {
  const hours = Math.ceil(remaining / hourMs);
  return hours === 1 ? 'In 1 hour' : 'In ' + hours + ' hours';
 }
 const days = Math.ceil(remaining / dayMs);
 return days === 1 ? 'In 1 day' : 'In ' + days + ' days';
}
