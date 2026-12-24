import test from 'node:test';
import assert from 'node:assert/strict';
import { jointAngle } from '../js/logic/angle.js';
import { EXERCISES } from '../js/logic/exercises.js';
import { RepCounter } from '../js/logic/repCounter.js';
import { LandmarkSmoother } from '../js/logic/smoothing.js';
import { addRep, cleanPlan, createWorkout, restLeftSec, tick, toSession } from '../js/logic/workout.js';
import { errorPercent, groupByWeek } from '../js/logic/stats.js';
import { toScreen } from '../js/logic/viewport.js';

const run = (angles) => {
  const counter = new RepCounter(EXERCISES.squat.thresholds);
  return angles.map((a) => counter.update(a)).filter(Boolean);
};

test('angle : 90° pour un angle droit, 180° pour une jambe tendue', () => {
  assert.ok(Math.abs(jointAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }) - 90) < 0.01);
  assert.ok(Math.abs(jointAngle({ x: 0, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 1 }) - 180) < 0.01);
  assert.equal(jointAngle({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 }), null);
});

test('compteur : un squat complet compte une répétition', () => {
  assert.deepEqual(run([175, 140, 90, 120, 170]), ['rep']);
});

test('compteur : un squat est compté même si l\'analyse saute les angles intermédiaires', () => {
  assert.deepEqual(run([175, 90, 120, 170]), ['rep']);
});

test('compteur : un squat trop peu profond est signalé et pas compté', () => {
  assert.deepEqual(run([175, 140, 120, 170]), ['shallow']);
});

test('compteur : un angle qui tremble autour des seuils ne compte rien (hystérésis)', () => {
  assert.deepEqual(run([175, 134, 136, 134, 143, 134, 150]), []);
  assert.deepEqual(run([175, 140, 99, 101, 99, 101, 170]), ['rep']);
});

test('compteur : se relever après avoir posé le téléphone ne compte pas', () => {
  assert.deepEqual(run([80, 90, 130, 175]), []);
});

test('lissage : un saut brusque est amorti, puis la position est rattrapée', () => {
  const smoother = new LandmarkSmoother(80);
  const at = (x) => [{ x, y: 0, z: 0, visibility: 1 }];
  smoother.smooth(at(0), 0);
  const first = smoother.smooth(at(1), 33)[0].x;
  assert.ok(first > 0.2 && first < 0.5);
  assert.ok(smoother.smooth(at(1), 1000)[0].x > 0.99);
});

test('séance : séries, repos calculé sur l\'heure, puis fin', () => {
  let w = createWorkout({ exercise: 'squat', sets: 2, reps: 2, restSec: 30 }, 1000);
  w = addRep(addRep(w, 2000), 3000);
  assert.equal(w.status, 'rest');
  assert.equal(addRep(w, 4000), w); // rien n'est compté pendant le repos
  assert.equal(restLeftSec(w, 23000), 10);
  assert.equal(tick(w, 32000).status, 'rest');
  w = tick(w, 33000);
  assert.equal(w.status, 'active');
  w = addRep(addRep(w, 34000), 35000);
  assert.equal(w.status, 'finished');
  assert.deepEqual(toSession(w).sets, [2, 2]);
  assert.equal(toSession(w).reps, 4);
});

test('programme : les valeurs invalides sont corrigées', () => {
  assert.deepEqual(cleanPlan({ exercise: 'x', sets: '-4', reps: '', restSec: '9999' }), { exercise: 'squat', sets: 1, reps: 10, restSec: 600 });
});

test('historique : dimanche et lundi ne sont pas dans la même semaine', () => {
  const at = (day, exercise, reps) => ({ date: new Date(2026, 11, day, 12).getTime(), exercise, reps });
  const weeks = groupByWeek([at(20, 'squat', 10), at(21, 'squat', 5), at(24, 'pushup', 8)]);
  assert.equal(weeks.length, 2);
  assert.deepEqual(weeks[0].totals, { squat: 5, pushup: 8 });
  assert.deepEqual(weeks[0].days, [5, 0, 0, 8, 0, 0, 0]);
  assert.equal(weeks[1].days[6], 10);
});

test('précision : les erreurs en plus et en moins ne se compensent pas', () => {
  assert.equal(errorPercent([{ real: 10, counted: 11 }, { real: 10, counted: 9 }]), 10);
  assert.equal(errorPercent([]), null);
});

test('affichage : la caméra avant est en miroir, avec les bandes noires', () => {
  const video = { width: 100, height: 100 };
  const screen = { width: 100, height: 200 };
  assert.deepEqual(toScreen({ x: 0.25, y: 0 }, video, screen, false), { x: 25, y: 50 });
  assert.deepEqual(toScreen({ x: 0.25, y: 0 }, video, screen, true), { x: 75, y: 50 });
});
