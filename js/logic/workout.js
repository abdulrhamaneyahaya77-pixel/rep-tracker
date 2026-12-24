// Déroulement d'une séance : séries, répétitions et repos.
// Fonctions pures : elles renvoient une nouvelle séance sans modifier l'ancienne.
// L'heure (now) est un paramètre, ce qui permet de tester le minuteur sans attendre.

export function createWorkout({ exercise, sets, reps, restSec }, now) {
  return { startedAt: now, exercise, sets, reps, restSec, done: [], current: 0, status: 'active', restEndsAt: null };
}

export function addRep(workout, now) {
  if (workout.status !== 'active') return workout;
  const current = workout.current + 1;
  if (current < workout.reps) return { ...workout, current };

  const done = [...workout.done, current];
  if (done.length === workout.sets) return { ...workout, done, current: 0, status: 'finished' };
  return { ...workout, done, current: 0, status: 'rest', restEndsAt: now + workout.restSec * 1000 };
}

// On garde l'heure de FIN du repos, pas un compteur qui descend :
// le temps reste donc juste si l'app passe en arrière-plan ou redémarre.
export function tick(workout, now) {
  return workout.status === 'rest' && now >= workout.restEndsAt ? skipRest(workout) : workout;
}

export function skipRest(workout) {
  return { ...workout, status: 'active', restEndsAt: null };
}

export function restLeftSec(workout, now) {
  return Math.max(0, Math.ceil((workout.restEndsAt - now) / 1000));
}

export function totalReps(workout) {
  return workout.done.reduce((sum, n) => sum + n, 0) + workout.current;
}

// Ce qui est enregistré dans l'historique.
export function toSession(workout) {
  const sets = workout.current > 0 ? [...workout.done, workout.current] : workout.done;
  return { id: workout.startedAt, date: workout.startedAt, exercise: workout.exercise, sets, reps: totalReps(workout) };
}

// Les nombres viennent d'un formulaire : on les ramène dans des limites raisonnables.
export function cleanPlan(plan) {
  const clamp = (value, min, max, fallback) => {
    const n = Math.round(Number(value));
    return value === '' || !Number.isFinite(n) ? fallback : Math.min(max, Math.max(min, n));
  };
  return {
    exercise: plan.exercise === 'pushup' ? 'pushup' : 'squat',
    sets: clamp(plan.sets, 1, 20, 3),
    reps: clamp(plan.reps, 1, 100, 10),
    restSec: clamp(plan.restSec, 0, 600, 60),
  };
}
