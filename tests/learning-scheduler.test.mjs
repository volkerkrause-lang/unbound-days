import test from 'node:test';
import assert from 'node:assert/strict';
import { learningRatings, learningSchedulerVersion, scheduleLearningReview, learningIntervalLabel } from '../learning-scheduler.js';

const day = 86_400_000;
const now = Date.UTC(2027, 2, 27, 23, 30); // UK DST changes during this one-day interval.

test('ratings explain recall and standardized 1, 6, and later intervals', () => {
 assert.deepEqual(learningRatings.map(x => x.id), ['again', 'hard', 'good', 'easy']);
 assert.ok(learningRatings.every(x => x.label && x.description));
 const first = scheduleLearningReview(null, 'good', now);
 assert.deepEqual(first, { version: learningSchedulerVersion, due: now + day, interval: 1,
  easeFactor: 2.5, repetitions: 1, lapses: 0, lastReview: now, lastRating: 'good', needsPractice: false });
 const second = scheduleLearningReview(first, 'good', now + day);
 assert.equal(second.interval, 6);
 assert.equal(second.due, now + 7 * day);
 const third = scheduleLearningReview(second, 'good', second.due);
 assert.equal(third.interval, 15);
 assert.equal(third.repetitions, 3);
 assert.equal(first.interval, 1, 'input schedule was not changed');
});

test('Hard, Good and Easy have useful differences without changing initial SM-2 intervals', () => {
 const first = scheduleLearningReview(null, 'easy', now);
 assert.equal(first.interval, 1);
 assert.equal(first.easeFactor, 2.6);
 const second = scheduleLearningReview(first, 'easy', first.due);
 assert.equal(second.interval, 6);
 assert.equal(second.easeFactor, 2.7);
 const hard = scheduleLearningReview(second, 'hard', second.due);
 const good = scheduleLearningReview(second, 'good', second.due);
 const easy = scheduleLearningReview(second, 'easy', second.due);
 assert.deepEqual([hard.easeFactor, good.easeFactor, easy.easeFactor], [2.56, 2.7, 2.8]);
 assert.deepEqual([hard.interval, good.interval, easy.interval], [16, 17, 17]);
 assert.ok(hard.needsPractice);
 assert.ok(!easy.needsPractice);
});

test('Again restarts spacing and records lapses without discarding the difficulty estimate', () => {
 const previous = Object.freeze({ version: learningSchedulerVersion, repetitions: 5, interval: 65, easeFactor: 1.91, lapses: 2 });
 const lapse = scheduleLearningReview(previous, 'again', now);
 assert.equal(lapse.interval, 1);
 assert.equal(lapse.due, now + day);
 assert.equal(lapse.repetitions, 0);
 assert.equal(lapse.lapses, 3);
 assert.equal(lapse.easeFactor, previous.easeFactor);
 assert.ok(lapse.needsPractice);
 assert.equal(scheduleLearningReview(lapse, 'good', lapse.due).interval, 1);
});

test('minimum ease is stable and review intervals use fixed days from the actual review', () => {
 let check = scheduleLearningReview({ interval: 6, repetitions: 2, easeFactor: 1.32, due: now - 100 * day }, 'hard', now);
 assert.equal(check.easeFactor, 1.3);
 assert.equal(check.interval, 8);
 assert.equal(check.due, now + 8 * day);
 check = scheduleLearningReview({ interval: 10, repetitions: 5, easeFactor: 1.3 }, 'good', now);
 assert.equal(check.interval, 13, 'exact products are not rounded up an extra day');
});

test('label distinguishes new, elapsed and upcoming deadlines', () => {
 assert.equal(learningIntervalLabel(undefined, now), 'New card');
 assert.equal(learningIntervalLabel({ due: now }, now), 'Due now');
 assert.equal(learningIntervalLabel({ due: now - day }, now), 'Due now');
 assert.equal(learningIntervalLabel({ due: now + day }, now), 'In 1 day');
 assert.equal(learningIntervalLabel({ due: now + 6 * day }, now), 'In 6 days');
 assert.equal(learningIntervalLabel({ due: now + 2 * 3_600_000 }, now), 'In 2 hours');
 assert.equal(learningIntervalLabel({ due: now + 500 }, now), 'In less than an hour');
});

test('review cannot record an unknown rating, incompatible schedule or invalid instant', () => {
 assert.throws(() => scheduleLearningReview(null, 'toString', now), /rating/);
 assert.throws(() => scheduleLearningReview(null, 'good', NaN), /time/);
 assert.throws(() => scheduleLearningReview({ version: 'different-scheduler' }, 'good', now), /version/);
});
