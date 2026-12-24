import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES } from '../js/logic/exercises.js';
import { RepTracker } from '../js/logic/repTracker.js';

// Fabrique un corps avec l'angle voulu au genou (squat) ou au coude (pompes).
function body(angle, { exercise = 'squat', visibility = 0.9, lying = false } = {}) {
  const points = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility }));
  const set = (ids, x, y) => ids.forEach((i) => Object.assign(points[i], { x, y }));
  set([11, 12], lying ? 0.2 : 0.5, lying ? 0.5 : 0.2); // épaules
  set([23, 24], 0.5, 0.5); // hanches
  const rad = (angle * Math.PI) / 180;
  for (const [a, b, c] of Object.values(EXERCISES[exercise].joints)) {
    const from = points[a];
    set([b], from.x, from.y + 0.2);
    set([c], from.x + 0.2 * Math.sin(rad), from.y + 0.2 - 0.2 * Math.cos(rad));
  }
  return points;
}

function play(tracker, angles, options) {
  let time = tracker.testTime ?? 0;
  const results = angles.map((angle) => {
    time += 300;
    const points = angle === null ? null : body(angle, options);
    return tracker.process(points, points, time);
  });
  tracker.testTime = time;
  return results;
}
const events = (results) => results.map((r) => r.event).filter(Boolean);

test('un squat complet est compté du début à la fin de la chaîne', () => {
  assert.deepEqual(events(play(new RepTracker(EXERCISES.squat), [175, 175, 130, 80, 80, 130, 175, 175])), ['rep']);
});

test('sortir du cadre en bas du squat annule la répétition', () => {
  const tracker = new RepTracker(EXERCISES.squat);
  const results = play(tracker, [175, 175, 80, 80, null, null, null, 175, 175]);
  assert.deepEqual(events(results), []);
  assert.equal(results[6].status, 'lost');
});

test('une seule image ratée n\'annule pas la répétition', () => {
  assert.deepEqual(events(play(new RepTracker(EXERCISES.squat), [175, 175, 80, 80, null, 80, 175, 175])), ['rep']);
});

test('une confiance trop faible met le comptage en pause', () => {
  const results = play(new RepTracker(EXERCISES.squat), [175, 80, 80, 175], { visibility: 0.2 });
  assert.ok(results.every((r) => r.status === 'lost' && r.event === null));
});

test('plier les bras debout ne compte pas de pompes', () => {
  const angles = [175, 175, 80, 80, 175, 175];
  assert.deepEqual(events(play(new RepTracker(EXERCISES.pushup), angles, { exercise: 'pushup' })), []);
  assert.deepEqual(events(play(new RepTracker(EXERCISES.pushup), angles, { exercise: 'pushup', lying: true })), ['rep']);
});
